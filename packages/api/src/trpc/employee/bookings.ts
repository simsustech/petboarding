import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import * as z from 'zod'
import { booking, BOOKING_STATUS, bookingService } from '../../zod/booking.js'
import type { FastifyInstance } from 'fastify'
import {
  cancelBooking,
  BookingRefusalError,
  createBooking,
  findBooking,
  findBookings,
  findBookingService,
  updateBooking,
  updateBookingService
} from '../../repositories/booking.js'
import { findCustomer } from 'src/repositories/customer.js'
import {
  createOrUpdateSlimfactInvoice,
  syncBookingInvoice
} from '../admin/slimfactInvoice.js'

export const employeeBookingValidation = booking
  .omit({
    customer: true,
    orderId: true,
    pets: true,
    status: true,
    statuses: true,
    startTime: true,
    endTime: true,
    services: true,
    days: true
  })
  .required({
    customerId: true
  })

export const employeeUpdateBookingValidation = employeeBookingValidation.omit({
  customerId: true
})

export const employeeBookingRoutes = ({
  fastify,
  procedure
}: {
  fastify: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  createBooking: procedure
    .input(employeeBookingValidation)
    .mutation(async ({ input }) => {
      const booking = await createBooking({
        booking: {
          startDate: input.startDate,
          endDate: input.endDate,
          startTimeId: input.startTimeId,
          endTimeId: input.endTimeId,
          comments: input.comments,
          customerId: input.customerId
        },
        serviceIds: input.serviceIds || [],
        status: BOOKING_STATUS.PENDING,
        petIds: input.petIds
      })
      return booking
    }),
  getBooking: procedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const { id } = input
      if (id) {
        const booking = findBooking({
          criteria: {
            id
          },
          fastify
        })

        return booking
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getBookingsByIds: procedure
    .input(z.object({ ids: z.number().array() }))
    .query(async ({ input }) => {
      const { ids } = input
      // The labels page opens with nothing selected and asks for its (empty) id set: `findBookings`
      // answers that with an error the client renders as 500, so the page's own first frame looked
      // broken. An empty selection is a real request with an empty answer.
      if (ids.length === 0) return []
      if (ids) {
        const bookings = findBookings({
          criteria: {
            ids
          },
          fastify
        })

        return bookings
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getBookings: procedure
    .input(
      z.object({
        from: z.string(),
        until: z.string(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        status: z.enum(BOOKING_STATUS).optional(),
        statuses: z.enum(BOOKING_STATUS).array().optional(),
        customerId: z.number().optional()
      })
    )
    .query(async ({ input }) => {
      const { from, until, startDate, endDate, status, statuses, customerId } =
        input
      if (from && until) {
        const bookings = findBookings({
          criteria: {
            startDate,
            endDate,
            from,
            until,
            status,
            statuses,
            customerId
          },
          fastify
        })
        return bookings
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getBookingService: procedure
    .input(
      z.object({
        id: z.number()
      })
    )
    .query(async ({ input }) => {
      const { id } = input
      if (id) {
        const bookingService = await findBookingService({
          criteria: {
            id
          }
        })
        return bookingService
      }

      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  updateBooking: procedure
    .input(employeeUpdateBookingValidation.required({ id: true }))
    .mutation(async ({ input }) => {
      if (input.id) {
        const booking = await updateBooking(
          {
            id: input.id
          },
          {
            booking: {
              startDate: input.startDate,
              endDate: input.endDate,
              startTimeId: input.startTimeId,
              endTimeId: input.endTimeId,
              comments: input.comments
            },
            petIds: input.petIds,
            serviceIds: input.serviceIds!
          }
          // {
          //   skipStatusUpdate: true
          // }
        )
        return booking
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  cancelBooking: procedure
    .input(
      z.object({
        id: z.number(),
        reason: z.string()
      })
    )
    .mutation(async ({ input }) => {
      if (input.id) {
        const { id, reason } = input

        if (id) {
          try {
            await cancelBooking({ id }, reason, { allowPastStartDate: true })
          } catch (e) {
            if (e instanceof BookingRefusalError)
              throw new TRPCError({
                code: 'PRECONDITION_FAILED',
                message: e.message
              })
            throw e
          }
          // A refusal is logged by `syncBookingInvoice`; the cancellation stands either way.
          await syncBookingInvoice({ fastify, bookingId: id })
          return true
        }
        throw new TRPCError({ code: 'BAD_REQUEST' })
      }
    }),
  updateBookingInvoice: procedure
    .input(
      z.object({
        id: z.number()
      })
    )
    .mutation(async ({ input }) => {
      if (fastify.slimfact) {
        const { id } = input
        const booking = await findBooking({
          criteria: {
            id
          }
        })

        const customer = await findCustomer({
          criteria: {
            id: booking?.customerId
          }
        })

        if (booking?.costs && customer) {
          const result = await createOrUpdateSlimfactInvoice({
            fastify,
            booking,
            customer
          })
          if (!result.success) {
            fastify.log.debug(result.errorMessage)
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: result.errorMessage
            })
          }
        }
      }
    }),
  updateBookingService: procedure
    .input(bookingService)
    .mutation(async ({ input }) => {
      const { id } = input
      if (id) {
        const updatedBookingService = await updateBookingService(
          {
            id
          },
          {
            comments: input.comments || null,
            price: input.price || null
          }
        )

        const booking = await findBooking({
          criteria: {
            id: updatedBookingService.bookingId
          }
        })
        const customer = await findCustomer({
          criteria: {
            id: booking?.customerId
          }
        })

        if (fastify.slimfact && booking?.costs && customer) {
          const result = await createOrUpdateSlimfactInvoice({
            fastify,
            booking,
            customer
          })
          if (!result.success) fastify.log.debug(result.errorMessage)
        }

        if (updatedBookingService) return updatedBookingService
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    })
})
