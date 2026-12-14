import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import { booking, BOOKING_STATUS } from '../../zod/booking.js'
import * as z from 'zod'
import type { FastifyInstance } from 'fastify'
import {
  cancelBooking,
  BookingRefusalError,
  createBooking,
  findBooking,
  findBookings,
  updateBooking
} from '../../repositories/booking.js'
import { findCustomer } from '../../repositories/customer'
import { config } from '../../env.js'
import { compileEmail } from '../admin/bookings'
import { syncBookingInvoice } from '../admin/slimfactInvoice.js'
import { bookingEmailTemplates } from 'src/templates/email/bookings/index.js'

const MAIL_BCC = config.mailBcc

export const findIds = ({
  currentIds,
  newIds
}: {
  currentIds: number[]
  newIds: number[]
}) => {
  const createdIds = newIds.filter(
    (serviceId) => !currentIds.includes(serviceId)
  )
  const deletedIds = currentIds.filter(
    (serviceId) => !newIds.includes(serviceId)
  )
  return {
    createdIds,
    deletedIds
  }
}

export const userBookingValidation = booking.omit({
  customerId: true,
  orderId: true,
  pets: true,
  status: true,
  statuses: true,
  startTime: true,
  endTime: true,
  services: true,
  days: true
})

export const userBookingRoutes = ({
  fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getBookings: procedure.query(async ({ ctx }) => {
    // A staff account has no customer profile — that is valid, so return empty;
    // BAD_REQUEST is only for unauthenticated callers.
    if (!ctx.account?.id) throw new TRPCError({ code: 'BAD_REQUEST' })

    const customer = await findCustomer({
      criteria: {
        accountId: Number(ctx.account.id)
      }
    })
    if (!customer?.id) return []

    return findBookings({
      criteria: {
        customerId: customer.id
      },
      fastify
    })
  }),
  createBooking: procedure
    .input(userBookingValidation)
    .mutation(async ({ input, ctx }) => {
      if (ctx.account?.id) {
        const customer = await findCustomer({
          criteria: {
            accountId: Number(ctx.account.id)
          }
        })
        if (customer?.id) {
          const booking = await createBooking({
            booking: {
              startDate: input.startDate,
              endDate: input.endDate,
              startTimeId: input.startTimeId,
              endTimeId: input.endTimeId,
              comments: input.comments,
              customerId: customer.id
            },
            serviceIds: input.serviceIds || [],
            status: BOOKING_STATUS.PENDING,
            petIds: input.petIds
          })
          return booking
        }
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  updateBooking: procedure
    .input(userBookingValidation.required({ id: true }))
    .mutation(async ({ input, ctx }) => {
      if (input.id && ctx.account?.id) {
        const customer = await findCustomer({
          criteria: {
            accountId: Number(ctx.account.id)
          }
        })

        if (customer) {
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
                comments: input.comments,
                customerId: customer.id
              },
              petIds: input.petIds,
              // status: BOOKING_STATUS.PENDING,
              serviceIds: input.serviceIds || []
            }
          )
          return booking
        }
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  cancelBooking: procedure
    .input(
      z.object({
        id: z.number(),
        reason: z.string(),
        localeCode: z.string().optional()
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (input.id && ctx.account?.id) {
        const { id, reason, localeCode = config.lang } = input
        const customer = await findCustomer({
          criteria: {
            accountId: Number(ctx.account.id)
          }
        })

        if (customer?.id) {
          try {
            await cancelBooking(
              {
                id,
                customerId: customer.id
              },
              reason
            )
          } catch (e) {
            // The shop's rule, stated: a past stay and a rejected booking are answers, not server
            // failures, and the toast repeats the sentence the repository wrote.
            if (e instanceof BookingRefusalError)
              throw new TRPCError({
                code: 'PRECONDITION_FAILED',
                message: e.message
              })
            throw e
          }
          const booking = await findBooking({
            criteria: {
              id
            }
          })
          if (booking) {
            if (fastify) {
              // A refusal is logged by `syncBookingInvoice`; the cancellation stands either way.
              await syncBookingInvoice({ fastify, bookingId: id })
            }
            if (fastify?.mailer) {
              let template: { subject: string; body: string }
              try {
                template =
                  await bookingEmailTemplates[`./cancel/${localeCode}.ts`]()
              } catch (e) {
                template = await bookingEmailTemplates[`./cancel/en-US.ts`]()
              }

              if (template) {
                const { subject: subjectTemplate, body: bodyTemplate } =
                  template

                if (subjectTemplate !== null && bodyTemplate !== null) {
                  const { subject, body } = await compileEmail({
                    booking,
                    subjectTemplate,
                    bodyTemplate,
                    localeCode,
                    variables: {
                      reason
                    }
                  })

                  await fastify.mailer.sendMail({
                    from: `Petboarding <noreply@petboarding.app>`,
                    replyTo: config.mailReplyTo,
                    to: customer.account?.email,
                    bcc: MAIL_BCC,
                    subject,
                    html: body
                  })
                }
              }
            }
          }
          return true
        }
        throw new TRPCError({ code: 'BAD_REQUEST' })
      }
    })
})
