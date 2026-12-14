import { TRPCError } from '@trpc/server'
import type { t } from '../index.js'
import * as z from 'zod'
import { BOOKING_STATUS, bookingService } from '../../zod/booking.js'
import handlebars from 'handlebars'
import { format, parseISO, subDays } from 'date-fns'
import type { FastifyInstance } from 'fastify'
import {
  createBookingStatus,
  findBooking,
  findBookings,
  getBookingsCount,
  updateBookingService,
  cancelBooking,
  BookingRefusalError,
  updateBooking
} from '../../repositories/booking.js'
import type { ParsedBooking } from '../../repositories/booking.js'
import { findCustomer } from '../../repositories/customer.js'
import { config } from '../../env.js'
import { InvoiceStatus } from '@modular-api/fastify-checkout/types'
import type { Customer } from '../../zod/customer.js'
import {
  createOrUpdateSlimfactInvoice,
  syncBookingInvoice
} from './slimfactInvoice.js'
import { bookingEmailTemplates } from 'src/templates/email/bookings/index.js'

const downPaymentPaymentTermDays = config.downPaymentPaymentTermDays

export const compileEmail = async ({
  booking,
  subjectTemplate,
  bodyTemplate,
  localeCode,
  variables
}: {
  booking: ParsedBooking
  subjectTemplate: string
  bodyTemplate: string
  localeCode?: string
  variables?: Record<string, string>
}) => {
  const locale = await Promise.any(
    [
      localeCode,
      (localeCode || process.env.VITE_LANG || 'en-US').slice(0, 2),
      'en-US'
    ]
      .filter(Boolean)
      .map(async (code) => (await import(`date-fns/locale/${code}`)).default)
  )

  const context = {
    customer: {
      firstName: booking.customer?.firstName,
      lastName: booking.customer?.lastName
    },
    pets: booking.pets.map((pet) => pet.name).join(', '),
    startDate: format(parseISO(booking.startDate), 'EEEE dd MMM yyyy', {
      locale
    }),
    endDate: format(parseISO(booking.endDate), 'EEEE dd MMM yyyy', {
      locale
    }),
    startTime: booking.startTime?.name,
    endTime: booking.endTime?.name,
    downPaymentPaymentTermDays,
    ...variables
  }
  const subject = handlebars.compile(subjectTemplate)(context)
  const body = handlebars.compile(bodyTemplate)(context)

  return {
    subject,
    body
  }
}

export const adminBookingRoutes = ({
  fastify,
  procedure
}: {
  fastify: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getBookings: procedure
    .input(
      z.object({
        from: z.string().optional().nullable(),
        until: z.string().optional().nullable(),
        status: z.enum(BOOKING_STATUS).optional(),
        customerId: z.number().optional().nullable(),
        invoice: z
          .object({
            status: z.enum(InvoiceStatus).optional(),
            statuses: z.enum(InvoiceStatus).array().optional(),
            paid: z.boolean().optional()
          })
          .optional(),
        pagination: z
          .object({
            limit: z.number(),
            offset: z.number(),
            sortBy: z
              .union([z.literal('startDate'), z.literal('endDate')])
              .nullable(),
            descending: z.boolean()
          })
          .optional()
      })
    )
    .query(async ({ input }) => {
      const { from, until, status, customerId, invoice, pagination } = input

      // The invoice filter decides *which bookings belong to this query*, so it has to be resolved
      // before the page is taken: filtering a page afterwards answered "no results" whenever that
      // window held none of the matching invoices — an administrator with 20 bookings and a paid
      // filter saw an empty page (`.pi/evidence/slimfact/shots/admin-financial-bookings-1440.png`).
      // `getInvoices` is unpaginated here on purpose: the uuid set becomes the WHERE clause below,
      // and the database pages over it (`total` comes from the window count).
      let invoiceUuids: string[] | undefined
      if (invoice && fastify.slimfact) {
        const bills = await fastify.slimfact.admin.getInvoices.query({
          statuses: invoice.statuses,
          paid: invoice.paid,
          pagination: { limit: 1000, offset: 0, sortBy: 'id', descending: true }
        })
        invoiceUuids = (bills ?? []).map((bill) => bill.uuid)
        if (!invoiceUuids.length) return []
      }

      return findBookings({
        criteria: {
          from: from ? from : undefined,
          until: until ? until : undefined,
          status,
          customerId: customerId ? customerId : undefined,
          invoiceUuids
        },
        pagination,
        fastify
      })
    }),
  getBookingEmail: procedure
    .input(
      z.object({
        id: z.number(),
        type: z.enum(['approve', 'reject', 'reply', 'standby']),
        localeCode: z.string().optional()
      })
    )
    .query(async ({ input }) => {
      const { id, type, localeCode = config.lang } = input
      const booking = await findBooking({
        criteria: {
          id
        }
      })
      if (booking) {
        let template: { subject: string; body: string }
        try {
          template = await bookingEmailTemplates[`./${type}/${localeCode}.ts`]()
        } catch (e) {
          template = await bookingEmailTemplates[`./${type}/en-US.ts`]()
        }

        if (template) {
          const { subject: subjectTemplate, body: bodyTemplate } = template

          if (subjectTemplate !== null && bodyTemplate !== null) {
            const { subject, body } = await compileEmail({
              booking,
              subjectTemplate,
              bodyTemplate,
              localeCode
            })

            return {
              subject,
              body
            }
          }
        }
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  approveBooking: procedure
    .input(
      z.object({
        id: z.number(),
        emailText: z.string(),
        emailSubject: z.string(),
        skipDownPayment: z.boolean().optional()
      })
    )
    .mutation(async ({ input }) => {
      let { emailText, emailSubject } = input
      const { id } = input
      const { skipDownPayment = false } = input
      const booking = await findBooking({
        criteria: {
          id
        },
        fastify
      })

      if (booking) {
        if (!booking.pets.every((pet) => pet.categoryId)) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Not all pets have not been assigned to a cateogry'
          })
        }

        if (booking?.customerId) {
          const customer = await findCustomer({
            criteria: {
              id: booking.customerId
            }
          })

          let requiredDownPaymentAmount, invoiceUrl
          if (customer && fastify.slimfact && booking.costs) {
            requiredDownPaymentAmount =
              (booking.costs.requiredDownPaymentAmount || 0) -
              (booking.invoice?.amountPaid || 0)
            if (skipDownPayment) requiredDownPaymentAmount = 0

            // Approve first, then sync the invoice against the booking's own
            // costs for the new status — a modification inside the cancelation
            // period is billed here with its cancelation fee rather than the
            // pre-approval pending costs.
            const approvedStatus =
              requiredDownPaymentAmount > 0
                ? BOOKING_STATUS.AWAITING_DOWNPAYMENT
                : BOOKING_STATUS.APPROVED
            await createBookingStatus({
              booking,
              status: approvedStatus,
              petIds: booking.pets.map((pet) => pet.id)
            })

            const synced = await syncBookingInvoice({ fastify, bookingId: id })
            const invoice =
              synced.sync === 'written' ? synced.invoice : undefined
            if (invoice) {
              invoiceUrl = `https://${config.slimfactHost}/invoice/${invoice.uuid}`
            } else {
              // No invoice could be opened — approve outright rather than leave
              // the booking awaiting a payment it cannot make.
              requiredDownPaymentAmount = undefined
              if (approvedStatus !== BOOKING_STATUS.APPROVED) {
                await createBookingStatus({
                  booking,
                  status: BOOKING_STATUS.APPROVED,
                  petIds: booking.pets.map((pet) => pet.id)
                })
              }
            }
          }

          if (customer?.account?.email) {
            if (fastify?.mailer) {
              emailText = handlebars.compile(emailText)({
                invoiceUrl,
                requiredDownPaymentAmount
              })
              emailSubject = handlebars.compile(emailSubject)({
                invoiceUrl,
                requiredDownPaymentAmount
              })
              await fastify.mailer.sendMail({
                from: `Petboarding <noreply@petboarding.app>`,
                replyTo: config.mailReplyTo,
                to: customer.account.email,
                subject: emailSubject,
                html: emailText
              })
            }
          }
        }
        return true
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  rejectBooking: procedure
    .input(
      z.object({
        id: z.number(),
        emailText: z.string(),
        emailSubject: z.string()
      })
    )
    .mutation(async ({ input }) => {
      const { id, emailText, emailSubject } = input
      const booking = await findBooking({
        criteria: {
          id
        }
      })
      if (booking) {
        await createBookingStatus({
          booking,
          status: BOOKING_STATUS.REJECTED,
          petIds: booking.pets.map((pet) => pet.id)
        })
        // The transition above already happened, so an invoice that refused the write must not
        // undo it: `syncBookingInvoice` warns with the booking id and the reason, and the row keeps
        // the status a person chose (`sync === 'none'` covers the routine "never invoiced").
        await syncBookingInvoice({ fastify, bookingId: id })
        if (booking?.customerId) {
          const customer = await findCustomer({
            criteria: {
              id: booking.customerId
            }
          })
          if (customer?.account?.email) {
            if (fastify?.mailer) {
              await fastify.mailer.sendMail({
                from: `Petboarding <noreply@petboarding.app>`,
                replyTo: config.mailReplyTo,
                to: customer.account.email,
                subject: emailSubject,
                html: emailText
              })
            }
            return true
          }
        }

        return true
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  standbyBooking: procedure
    .input(
      z.object({
        id: z.number(),
        emailText: z.string(),
        emailSubject: z.string()
      })
    )
    .mutation(async ({ input }) => {
      const { id, emailText, emailSubject } = input
      const booking = await findBooking({
        criteria: {
          id
        }
      })
      if (booking) {
        await createBookingStatus({
          booking,
          status: BOOKING_STATUS.STANDBY,
          petIds: booking.pets.map((pet) => pet.id)
        })
        // The transition above already happened, so an invoice that refused the write must not
        // undo it: `syncBookingInvoice` warns with the booking id and the reason, and the row keeps
        // the status a person chose (`sync === 'none'` covers the routine "never invoiced").
        await syncBookingInvoice({ fastify, bookingId: id })
        if (booking?.customerId) {
          const customer = await findCustomer({
            criteria: {
              id: booking.customerId
            }
          })
          if (customer?.account?.email) {
            if (fastify?.mailer) {
              await fastify.mailer.sendMail({
                from: `Petboarding <noreply@petboarding.app>`,
                replyTo: config.mailReplyTo,
                to: customer.account.email,
                subject: emailSubject,
                html: emailText
              })
            }
            return true
          }
        }

        return true
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  replyBooking: procedure
    .input(
      z.object({
        id: z.number(),
        emailText: z.string(),
        emailSubject: z.string()
      })
    )
    .mutation(async ({ input }) => {
      const { id, emailText, emailSubject } = input
      const booking = await findBooking({
        criteria: {
          id
        }
      })
      if (booking) {
        if (booking?.customerId) {
          const customer = await findCustomer({
            criteria: {
              id: booking.customerId
            }
          })
          if (customer?.account?.email) {
            if (fastify?.mailer) {
              await fastify.mailer.sendMail({
                from: `Petboarding <noreply@petboarding.app>`,
                replyTo: config.mailReplyTo,
                to: customer.account.email,
                subject: emailSubject,
                html: emailText
              })
            }
            return true
          }
        }
      }

      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  // getOccupancy: procedure
  //   .input(
  //     z.object({
  //       date: z.string(),
  //       status: z.enum(BOOKING_STATUS)
  //     })
  //   )
  //   .query(async ({ input }) => {
  //     const { date, status } = input
  //     const parsedDate = parseISO(date)
  //     const from = startOfMonth(parsedDate).toISOString().slice(0, 10)
  //     const until = endOfMonth(parsedDate).toISOString().slice(0, 10)

  //     const bookings = await findBookings({
  //       criteria: {
  //         from,
  //         until,
  //         status
  //       }
  //     })

  //     const occupancy: Record<string, number> =
  //       bookings?.reduce(
  //         (acc, cur) => {
  //           const dates = eachDayOfInterval({
  //             start: new Date(cur.startDate),
  //             end: new Date(cur.endDate)
  //           })
  //           for (const date of dates) {
  //             const dateString = date.toISOString().slice(0, 10)
  //             acc[dateString] = acc[dateString] ? acc[dateString] + 1 : 1
  //           }
  //           return acc
  //         },
  //         {} as Record<string, number>
  //       ) || {}
  //     return occupancy
  //   }),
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
    }),
  getBookingsCount: procedure
    .input(
      z.object({
        status: z.enum(BOOKING_STATUS)
      })
    )
    .query(async ({ input }) => {
      const { status } = input
      if (status) {
        const count = await getBookingsCount(status)
        return count
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  settleBookingCancelation: procedure
    .input(
      z.object({
        id: z.number()
      })
    )
    .mutation(async ({ input }) => {
      const { id } = input
      let success: unknown
      try {
        success = await cancelBooking({ id }, '', {
          allowPastStartDate: true
        })
      } catch (e) {
        if (e instanceof BookingRefusalError)
          throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: e.message
          })
        throw e
      }
      if (success) {
        // The transition above already happened, so an invoice that refused the write must not
        // undo it: `syncBookingInvoice` warns with the booking id and the reason, and the row keeps
        // the status a person chose (`sync === 'none'` covers the routine "never invoiced").
        await syncBookingInvoice({ fastify, bookingId: id })
        return true
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getUnpaidBookings: procedure
    .input(
      z.object({
        days: z.number()
      })
    )
    .query(async ({ input }) => {
      const { days } = input
      const bookings = await findBookings({
        criteria: {
          until: new Date().toISOString().slice(0, 10),
          from: subDays(new Date(), days).toISOString().slice(0, 10),
          statuses: [
            BOOKING_STATUS.APPROVED,
            BOOKING_STATUS.CANCELED_OUTSIDE_PERIOD
          ]
        }
      })

      const unpaidBookingUuids = bookings
        .map((booking) => booking.invoiceUuid)
        .filter((uuid): uuid is string => !!uuid)
      if (fastify.slimfact && unpaidBookingUuids?.length) {
        const chunkSize = 10
        const unpaidBillUuids: string[] = []
        for (let i = 0; i < unpaidBookingUuids.length; i += chunkSize) {
          const chunk = unpaidBookingUuids.slice(i, i + chunkSize)

          const unpaidBills = await fastify.slimfact.admin.getInvoices.query({
            uuids: chunk,
            status: InvoiceStatus.BILL,
            paid: false
          })

          if (unpaidBills)
            unpaidBillUuids.push(...unpaidBills?.map((bill) => bill.uuid))
        }

        const ids = bookings
          .filter(
            (booking) =>
              booking.invoiceUuid &&
              unpaidBillUuids?.includes(booking.invoiceUuid)
          )
          .map((booking) => booking.id)

        if (ids.length) {
          return findBookings({
            criteria: {
              ids: bookings
                .filter(
                  (booking) =>
                    booking.invoiceUuid &&
                    unpaidBillUuids?.includes(booking.invoiceUuid)
                )
                .map((booking) => booking.id)
            },
            fastify
          })
        }
        return []
      }
    }),
  getBookingInvoices: procedure
    .input(
      z.object({
        days: z.number()
      })
    )
    .query(async ({ input }) => {
      const { days } = input
      const bookings = await findBookings({
        criteria: {
          until: new Date().toISOString().slice(0, 10),
          from: subDays(new Date(), days).toISOString().slice(0, 10),
          status: BOOKING_STATUS.APPROVED
        }
      })
      const unpaidBookingUuids = bookings
        .map((booking) => booking.invoiceUuid)
        .filter((uuid): uuid is string => !!uuid)
      if (fastify.slimfact && unpaidBookingUuids.length) {
        const unpaidBills = await fastify.slimfact.admin.getInvoices.query({
          uuids: unpaidBookingUuids,
          status: InvoiceStatus.BILL,
          paid: false
        })

        const unpaidBillUuids = unpaidBills?.map((bill) => bill.uuid)

        return findBookings({
          criteria: {
            ids: bookings
              .filter(
                (booking) =>
                  booking.invoiceUuid &&
                  unpaidBillUuids?.includes(booking.invoiceUuid)
              )
              .map((booking) => booking.id)
          },
          fastify
        })
      }
    })
})
