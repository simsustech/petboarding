import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import { customer } from '../../zod/customer.js'

import {
  createCustomer,
  deleteCustomer,
  findCustomer,
  updateCustomer
} from '../../repositories/customer.js'
import { db } from '../../kysely/index.js'
import type { FastifyInstance } from 'fastify'

export const userCustomerValidation = customer.omit({
  comments: true,
  accountId: true,
  account: true,
  rating: true,
  bookings: true,
  pets: true
})

export const userCustomerRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getCustomer: procedure.query(async ({ ctx }) => {
    if (ctx.account?.id) {
      const customer = await findCustomer({
        criteria: {
          accountId: Number(ctx.account.id)
        }
      })
      return customer
    }
    throw new TRPCError({ code: 'BAD_REQUEST' })
  }),
  createCustomer: procedure
    .input(userCustomerValidation)
    .mutation(async ({ input, ctx }) => {
      if (ctx.account?.id) {
        const customer = await createCustomer({
          ...input,
          accountId: Number(ctx.account.id)
        })
        return customer
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  /**
   * Erasing the customer's own record. A record with pets or bookings is not removable here: those
   * are facts a shop keeps (a booking is an invoice line and a kennel history), so the refusal is a
   * sentence naming what has to go first, not a failed constraint.
   */
  deleteCustomer: procedure.mutation(async ({ ctx }) => {
    if (!ctx.account?.id) throw new TRPCError({ code: 'UNAUTHORIZED' })
    const customer = await findCustomer({
      criteria: { accountId: Number(ctx.account.id) }
    })
    if (!customer?.id) throw new TRPCError({ code: 'NOT_FOUND' })

    const pets = await db
      .selectFrom('pets')
      .select('id')
      .where('customerId', '=', customer.id)
      .execute()
    const bookings = await db
      .selectFrom('bookings')
      .select('id')
      .where('customerId', '=', customer.id)
      .execute()

    if (pets.length || bookings.length) {
      const parts = []
      if (pets.length)
        parts.push(`${pets.length} pet${pets.length === 1 ? '' : 's'}`)
      if (bookings.length)
        parts.push(
          `${bookings.length} booking${bookings.length === 1 ? '' : 's'}`
        )
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message:
          `Your details cannot be removed while they still hold ${parts.join(' and ')}. ` +
          `Remove the pets and let the shop close the bookings first.`
      })
    }

    const removed = await deleteCustomer({
      id: customer.id,
      accountId: Number(ctx.account.id)
    })
    if (!removed) throw new TRPCError({ code: 'NOT_FOUND' })
    return true
  }),
  updateCustomer: procedure
    .input(userCustomerValidation.required({ id: true }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.account?.id) {
        const customer = await updateCustomer(
          {
            accountId: Number(ctx.account.id)
          },
          input
        )

        return customer
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    })
})
