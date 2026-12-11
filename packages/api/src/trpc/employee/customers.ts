import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import * as z from 'zod'
import { customer } from '../../zod/customer.js'
import {
  createCustomer,
  findCustomer,
  updateCustomer,
  searchCustomers,
  findCustomers
} from '../../repositories/customer.js'
import type { FastifyInstance } from 'fastify'

const customerInput = customer.omit({
  account: true
})

// The desk creates the record a person dictating their details produces. `accountId` stays an input
// so the record can be tied to an account the desk already has open, and stays optional because a
// phone-in customer has none yet. No field is read from the session: the user-side route derives
// the owner from the session, which is exactly what must not happen here.
const customerCreateInput = customer.omit({
  account: true,
  id: true,
  bookings: true,
  pets: true
})

export const employeeCustomerRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  // `employee.updateCustomer` (:71 below) had no sibling, so a customer who phoned in could be
  // edited by the desk only after they had invented an account and typed their own details.
  createCustomer: procedure
    .input(customerCreateInput)
    .mutation(async ({ input }) => {
      return createCustomer({
        rating: input.rating ?? null,
        gender: input.gender,
        firstName: input.firstName,
        lastName: input.lastName,
        address: input.address,
        postalCode: input.postalCode,
        city: input.city,
        telephoneNumber: input.telephoneNumber,
        veterinarian: input.veterinarian,
        comments: input.comments ?? null,
        accountId: input.accountId ?? null
      })
    }),
  searchCustomers: procedure
    .input(
      z.object({
        ids: z.number().array().optional(),
        searchPhrase: z.string()
      })
    )
    .query(async ({ input }) => {
      const { ids, searchPhrase } = input
      if (searchPhrase.length > 1) {
        const customers = await searchCustomers(searchPhrase)
        return customers
      } else if (ids) {
        const customers = await findCustomers({
          criteria: {
            ids
          }
        })
        return customers
      }
      return []
      // throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getCustomer: procedure
    .input(
      z.object({
        id: z.number()
      })
    )
    .query(async ({ input }) => {
      const { id } = input

      if (id) {
        const customer = await findCustomer({
          criteria: {
            id
          },
          select: ['rating', 'comments'],
          relations: {
            pets: true,
            bookings: true
          }
        })
        return customer
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  updateCustomer: procedure.input(customerInput).mutation(async ({ input }) => {
    const { id } = input
    if (id) {
      const customer = await updateCustomer(
        {
          id
        },
        {
          rating: input.rating,
          firstName: input.firstName,
          lastName: input.lastName,
          gender: input.gender,
          address: input.address,
          postalCode: input.postalCode,
          city: input.city,
          telephoneNumber: input.telephoneNumber,
          veterinarian: input.veterinarian,
          comments: input.comments
        }
      )

      return customer
    }

    throw new TRPCError({ code: 'BAD_REQUEST' })
  })
})
