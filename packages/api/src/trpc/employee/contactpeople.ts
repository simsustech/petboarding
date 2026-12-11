import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import * as z from 'zod'

import type { FastifyInstance } from 'fastify'
import {
  createContactPerson,
  findContactPeople
} from '../../repositories/contactPerson.js'
import { contactPerson } from '../../zod/contactperson.js'
import { findCustomer } from '../../repositories/customer.js'

// The desk adds the neighbour who collects the dog: `customerId` is the customer the desk is holding,
// passed in explicitly, because the session's own customer is the user-side rule.
const contactPersonCreateValidation = contactPerson
  .omit({ id: true })
  .required({ customerId: true })

export const employeeContactPeopleRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  createContactPerson: procedure
    .input(contactPersonCreateValidation)
    .mutation(async ({ input }) => {
      const customer = await findCustomer({
        criteria: { id: input.customerId }
      })
      if (!customer?.id) throw new TRPCError({ code: 'NOT_FOUND' })

      return createContactPerson({
        firstName: input.firstName,
        lastName: input.lastName,
        telephoneNumber: input.telephoneNumber,
        customerId: input.customerId
      })
    }),
  getContactPeopleByCustomerId: procedure
    .input(
      z.object({
        customerId: z.number()
      })
    )
    .query(async ({ input }) => {
      const { customerId } = input
      if (customerId) {
        const contactPeople = await findContactPeople({
          criteria: {
            customerId
          }
        })
        if (contactPeople) return contactPeople
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    })
})
