import { TRPCError } from '@trpc/server'
import * as z from 'zod'
import { t } from '../index.js'
import { contactPerson } from '../../zod/contactperson.js'
import { findCustomer } from '../../repositories/customer.js'
import {
  createContactPerson,
  deleteContactPerson,
  findContactPeople,
  updateContactPerson
} from '../../repositories/contactPerson.js'

import type { FastifyInstance } from 'fastify'

export const userContactPersonValidation = contactPerson.omit({
  customerId: true
})

export const userContactPeopleRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getContactPeople: procedure.query(async ({ ctx }) => {
    // A staff account has no customer profile — that is valid, so return empty;
    // BAD_REQUEST is only for unauthenticated callers.
    if (!ctx.account?.id) throw new TRPCError({ code: 'BAD_REQUEST' })

    const customer = await findCustomer({
      criteria: {
        accountId: Number(ctx.account.id)
      }
    })
    if (!customer?.id) return []

    return findContactPeople({
      criteria: {
        customerId: customer.id
      }
    })
  }),
  createContactPerson: procedure
    .input(userContactPersonValidation)
    .mutation(async ({ input, ctx }) => {
      if (ctx.account?.id) {
        const customer = await findCustomer({
          criteria: {
            accountId: Number(ctx.account.id)
          }
        })

        if (customer?.id) {
          const contactPerson = await createContactPerson({
            ...input,
            customerId: Number(customer.id)
          })
          return contactPerson
        }
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  updateContactPerson: procedure
    .input(userContactPersonValidation.required({ id: true }))
    .mutation(async ({ input, ctx }) => {
      if (input.id && ctx.account?.id) {
        const id = input.id
        const customer = await findCustomer({
          criteria: {
            accountId: Number(ctx.account.id)
          }
        })

        if (customer) {
          const contactPerson = await updateContactPerson(
            {
              id
            },
            {
              ...input,
              customerId: Number(customer.id)
            }
          )
          return contactPerson
        }
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  /**
   * A person the customer added themselves. The record is looked up first and its owner compared
   * with the caller's own customer row, so an id from another account answers NOT_FOUND instead of
   * removing somebody else's contact — the same shape the pet delete uses.
   */
  deleteContactPerson: procedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.account?.id) throw new TRPCError({ code: 'UNAUTHORIZED' })
      const customer = await findCustomer({
        criteria: { accountId: Number(ctx.account.id) }
      })
      if (!customer?.id) throw new TRPCError({ code: 'BAD_REQUEST' })

      const existing = await findContactPeople({
        criteria: { id: input.id },
        select: ['customerId']
      })
      const person = existing?.at(0)
      if (!person || person.customerId !== customer.id)
        throw new TRPCError({ code: 'NOT_FOUND' })

      await deleteContactPerson({ id: input.id })
      return true
    })
})
