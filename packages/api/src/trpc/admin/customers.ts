import { TRPCError } from '@trpc/server'
import type { FastifyInstance } from 'fastify'
import * as z from 'zod'
import { customer } from '../../zod/customer.js'
import {
  createCustomer,
  findCustomer,
  findCustomers,
  searchCustomers,
  updateCustomer
} from '../../repositories/customer.js'
import { t } from '../index.js'

/**
 * The administrator's side of the customer record, including the address block an employee may
 * neither read nor write (ADR 007). Creating a customer lives here for the same reason: a new
 * record needs the address, so the act belongs to the role that may hold it.
 */
const customerCreateInput = customer.omit({
  account: true,
  id: true,
  bookings: true,
  pets: true
})
const customerUpdateInput = customer.omit({ account: true })

export const adminCustomerRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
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
      if (searchPhrase.length > 1) return searchCustomers(searchPhrase)
      if (ids) return findCustomers({ criteria: { ids } })
      return []
    }),
  getCustomer: procedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      if (!input.id) throw new TRPCError({ code: 'BAD_REQUEST' })
      return findCustomer({
        criteria: { id: input.id },
        select: ['rating', 'comments'],
        relations: { pets: true, bookings: true }
      })
    }),
  updateCustomer: procedure
    .input(customerUpdateInput)
    .mutation(async ({ input }) => {
      if (!input.id) throw new TRPCError({ code: 'BAD_REQUEST' })
      return updateCustomer(
        { id: input.id },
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
    })
})
