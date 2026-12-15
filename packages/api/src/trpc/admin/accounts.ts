import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import * as z from 'zod'
import { PETBOARDING_ACCOUNT_ROLES } from '@petboarding/tools/constants'
import {
  findAccount,
  findAccounts,
  getAccountsCount,
  updateAccount
} from '../../repositories/account.js'
import type { FastifyInstance } from 'fastify'
import { hashPassword } from '@vitrify/tools/scrypt'
import { db } from '../../kysely/index.js'

const passwordSchema = z
  .string()
  .min(8, 'A password needs at least eight characters.')
  .max(72, 'A password may hold at most 72 characters.')

export const adminAccountRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getAccount: procedure
    .input(
      z.object({
        id: z.number()
      })
    )
    .query(async ({ input }) => {
      const { id } = input
      if (id) {
        const account = await findAccount({
          criteria: {
            id
          }
        })
        return account
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getAccounts: procedure
    .input(
      z.object({
        criteria: z
          .object({
            name: z.string().optional(),
            email: z.string().optional(),
            roles: z.array(z.enum(PETBOARDING_ACCOUNT_ROLES)).optional()
          })
          .optional(),
        pagination: z
          .object({
            limit: z.number(),
            offset: z.number(),
            sortBy: z
              .union([z.literal('id'), z.literal('email'), z.literal('name')])
              .nullable(),
            descending: z.boolean()
          })
          .optional()
      })
    )
    .query(async ({ input }) => {
      const { criteria, pagination } = input
      const audits = await findAccounts({
        criteria: criteria || {},
        pagination
      })
      if (audits) return audits
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getAccountsCount: procedure
    .input(
      z
        .object({
          criteria: z
            .object({
              name: z.string().optional(),
              email: z.string().optional(),
              roles: z.array(z.enum(PETBOARDING_ACCOUNT_ROLES)).optional()
            })
            .optional()
        })
        .optional()
    )
    .query(async ({ input }) => {
      const criteria = input?.criteria || {}
      const count = await getAccountsCount({ criteria })
      return count
    }),
  findAccounts: procedure
    .input(
      z.object({
        ids: z.number().array().optional(),
        email: z.string().optional(),
        searchPhrase: z.string().optional()
      })
    )
    .query(async ({ input }) => {
      const { ids, email, searchPhrase } = input
      if (
        (email && email.length > 2) ||
        (searchPhrase && searchPhrase.length > 2)
      ) {
        const accounts = await findAccounts({
          criteria: {
            email,
            searchPhrase
          }
        })
        return accounts
      } else if (ids) {
        const accounts = await findAccounts({
          criteria: {
            ids
          }
        })
        return accounts
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  addRole: procedure
    .input(
      z.object({
        id: z.number(),
        role: z.enum(PETBOARDING_ACCOUNT_ROLES)
      })
    )
    .mutation(async ({ input }) => {
      const { id, role } = input
      const account = await findAccount({
        criteria: {
          id
        }
      })
      if (account) {
        const roles = account.roles || []
        roles.push(role)
        if (account) {
          await updateAccount(
            {
              id
            },
            {
              roles: JSON.stringify(roles)
            }
          )
          return true
        }
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  removeRole: procedure
    .input(
      z.object({
        id: z.number(),
        role: z.enum(PETBOARDING_ACCOUNT_ROLES)
      })
    )
    .mutation(async ({ input }) => {
      const { id, role } = input
      const account = await findAccount({
        criteria: {
          id
        }
      })
      if (account) {
        const roles = account.roles || []
        const roleIndex = roles.indexOf(role)
        if (roleIndex !== -1) {
          roles.splice(roleIndex, 1)
        }
        await updateAccount(
          {
            id
          },
          {
            roles: JSON.stringify(roles)
          }
        )
        return true
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  /**
   * An account an administrator creates for a colleague. The credential is written the way the seed
   * writes one — the native authentication method with a scrypt hash — so the person can sign in at
   * once; a duplicate email is a CONFLICT with the sentence that says which field clashed, not a
   * database error on the page.
   */
  createAccount: procedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().trim().min(1),
        roles: z.array(z.enum(PETBOARDING_ACCOUNT_ROLES)).default([]),
        password: passwordSchema
      })
    )
    .mutation(async ({ input }) => {
      const email = input.email.toLowerCase()
      try {
        const account = await db
          .insertInto('accounts')
          .values({
            email,
            name: input.name,
            // `accounts.roles` is NOT NULL in this schema: an account with no roles is the empty
            // list, written the way the seed writes one (`["customer"]`), not null.
            roles: JSON.stringify(input.roles)
          })
          .returning(['id', 'email', 'name', 'roles'])
          .executeTakeFirstOrThrow()

        await db
          .insertInto('authenticationMethods')
          .values({
            accountId: account.id,
            provider: 'native',
            password: await hashPassword(input.password)
          })
          .executeTakeFirstOrThrow()

        return account
      } catch (error) {
        if ((error as { code?: string })?.code === '23505') {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `An account with the email address ${email} already exists.`
          })
        }
        throw error
      }
    }),
  /**
   * A new credential for an existing account. This is the reset an administrator performs at the
   * desk: the row's own sign-in method is replaced, and a person who could not get in can.
   */
  resetAccountPassword: procedure
    .input(
      z.object({
        email: z.string().email(),
        password: passwordSchema
      })
    )
    .mutation(async ({ input }) => {
      // The account is named by its address, which is what the desk has in front of it: a picker
      // limited to the visible page of the table could not reach an account that was not on it.
      const email = input.email.toLowerCase()
      const account = await findAccount({ criteria: { email } })
      if (!account?.id) throw new TRPCError({ code: 'NOT_FOUND' })

      const hashed = await hashPassword(input.password)
      const existing = await db
        .selectFrom('authenticationMethods')
        .select('accountId')
        .where('accountId', '=', account.id)
        .where('provider', '=', 'native')
        .executeTakeFirst()

      if (existing) {
        await db
          .updateTable('authenticationMethods')
          .set({ password: hashed })
          .where('accountId', '=', account.id)
          .where('provider', '=', 'native')
          .execute()
      } else {
        await db
          .insertInto('authenticationMethods')
          .values({
            accountId: account.id,
            provider: 'native',
            password: hashed
          })
          .execute()
      }
      return true
    })
})
