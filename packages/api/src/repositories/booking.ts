import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres'
import { type Database, db } from '../kysely/index.js'
import { config } from '../env.js'
import { getLang } from '../lang/index.js'
import {
  getOverlappingDaysInIntervals,
  parse,
  isBefore,
  isAfter,
  isWithinInterval,
  parseISO,
  subMonths,
  subDays,
  differenceInDays
} from 'date-fns'
import Holidays from 'date-holidays'
import { findCategories } from './category.js'

import {
  BOOKING_STATUS,
  DAYCARE_DATE_STATUS,
  PERIOD_TYPE
} from '../zod/index.js'
import type { OpeningTime } from './openingTime.js'
import {
  withValidVaccinations,
  withAlerts,
  checkVaccinations,
  type ParsedPet
} from './pet.js'
import type { ParsedCategory } from './category.js'
import {
  type Insertable,
  type Selectable,
  type Updateable,
  type ExpressionBuilder,
  sql
} from 'kysely'
import type { Service } from './service.js'
import type {
  Bookings,
  BookingStatus as BookingStatusDb
} from '../kysely/types.ts'
import {
  type RawInvoiceLine,
  type RawInvoiceDiscount,
  type RawInvoiceSurcharge,
  computeInvoiceCosts,
  type Invoice
} from '@modular-api/fastify-checkout'
import { InvoiceStatus } from '@modular-api/fastify-checkout/types'
import { isDownPaymentCovered } from '../slimfact/paymentState.js'
import type { FastifyInstance } from 'fastify'
import { bookingEmailTemplates } from '../templates/email/bookings/index.js'
import { compileEmail } from '../trpc/admin/bookings.js'
import { findCustomer } from './customer.js'
import { bookingTemplates } from '../templates/booking/index.js'
import { eachDayOfInterval } from '../tools.js'
import { findVacations } from './vacation.js'
import {
  bookingCancelationHandler,
  bookingCostsHandler
} from '../api.config.js'

export type Booking = Selectable<Bookings>
type NewBooking = Insertable<Bookings>
type BookingUpdate = Updateable<Bookings>

type BookingOpeningTime = Pick<
  OpeningTime,
  'id' | 'name' | 'startTime' | 'startDayCounted' | 'endDayCounted' | 'endTime'
> | null

type BookingStatus = Selectable<BookingStatusDb> & {
  startTime: BookingOpeningTime | null
  endTime: BookingOpeningTime | null
}

export interface BookingCostItem {
  name: string
  price: number | null
  quantity?: number
  discount?: number
}

// export interface BookingCosts {
//   lines: RawInvoiceLine[]
//   discounts: RawInvoiceDiscount[]
//   surcharges: RawInvoiceSurcharge[]
// }
export interface BookingCosts {
  lines: ReturnType<typeof computeInvoiceCosts>['computedLines']
  discounts: ReturnType<typeof computeInvoiceCosts>['computedDiscounts']
  surcharges: ReturnType<typeof computeInvoiceCosts>['computedSurcharges']
  taxSummary: ReturnType<typeof computeInvoiceCosts>['taxSummary']
  totalIncludingTax: ReturnType<typeof computeInvoiceCosts>['totalIncludingTax']
  totalExcludingTax: ReturnType<typeof computeInvoiceCosts>['totalExcludingTax']
  requiredDownPaymentAmount?: number
}

export interface BookingService {
  id: number
  bookingId: number
  serviceId: number
  comments: string | null
  price: number | null
  listPrice: number | null
  // `withServices` joins this with `jsonObjectFrom`, which kysely types as
  // `Service | null` (a `jsonObjectFrom` can be empty by construction); readers
  // guard it (`service.service?.name`).
  service: Service | null
}

export type BookingPets = Pick<
  ParsedPet,
  'id' | 'name' | 'categoryId' | 'alerts'
>[]
interface BookingCustomer {
  id: number
  gender: string
  firstName: string
  lastName: string
  address: string
  postalCode: string
  city: string
  telephoneNumber: string
  veterinarian: string
  accountId: number | null
}

export interface ParsedBooking extends Booking {
  days: number
  costs: BookingCosts | null
  startTime: BookingOpeningTime | null
  endTime: BookingOpeningTime | null
  customer: BookingCustomer | null
  pets: BookingPets
  services: BookingService[]
  status: BookingStatus | null
  statuses: BookingStatus[]
  invoice?: Invoice | null
}

const defaultSelect = [
  'id',
  'startDate',
  'startTimeId',
  'endDate',
  'endTimeId',
  'comments',
  'customerId',
  'invoiceUuid'
] as (keyof Booking)[]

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

export function calculateBookingDays(
  booking: Pick<
    ParsedBooking,
    | 'startTime'
    | 'startTimeId'
    | 'endTime'
    | 'endTimeId'
    | 'startDate'
    | 'endDate'
  >
) {
  if (booking.startTime && booking.endTime) {
    return (
      Math.ceil(
        (Date.parse(booking.endDate) - Date.parse(booking.startDate)) /
          (1000 * 3600 * 24)
      ) -
      1 +
      booking.startTime.startDayCounted +
      booking.endTime.endDayCounted
    )
  }
  return 0
}

export async function calculateBookingCosts({
  booking,
  categories,
  withServices,
  bookingStatus,
  lastApprovedBooking
}: {
  booking: Omit<ParsedBooking, 'costs' | 'status' | 'statuses' | 'invoiceUuid'>
  categories: ParsedCategory[]
  withServices?: boolean
  bookingStatus?: string
  lastApprovedBooking?: {
    costs: { totalIncludingTax: number; requiredDownPaymentAmount?: number }
    startDate: string
    endDate: string
    days: number
  }
}): Promise<BookingCosts | null> {
  let lines: RawInvoiceLine[] = []
  let discounts: RawInvoiceDiscount[] = []
  let surcharges: RawInvoiceSurcharge[] = []
  let requiredDownPaymentAmount: number = 0
  if (
    booking.startDate &&
    booking.endDate &&
    booking.startTime &&
    booking.endTime &&
    booking.pets
  ) {
    if (!categories) {
      categories = await findCategories({
        criteria: {
          date: booking.startDate
        }
      })
    }
    const days = booking.days
    if (days && booking.pets && categories) {
      if (!booking.pets.every((pet) => pet.categoryId)) {
        return null
      }

      const vacations = await findVacations({
        from: booking.startDate,
        until: booking.endDate
      })

      ;({
        lines,
        discounts,
        surcharges,
        requiredDownPaymentAmount = 0
      } = bookingCostsHandler({
        period: {
          startDate: booking.startDate,
          endDate: booking.endDate,
          days,
          startDayCounted: booking.startTime?.startDayCounted,
          endDayCounted: booking.endTime?.endDayCounted
        },
        services: booking.services,
        pets: booking.pets,
        categories,
        withServices,
        vacations,
        dateFns: {
          eachDayOfInterval,
          getOverlappingDaysInIntervals,
          parse,
          isWithinInterval,
          isAfter,
          isBefore,
          parseISO,
          subMonths,
          subDays,
          differenceInDays
        },
        dateHolidays: Holidays,
        computeInvoiceCosts,
        locale: config.lang,
        country: config.country,
        bookingStatus,
        lastApprovedBooking,
        ctx: {
          BOOKING_STATUS,
          // Labels come from the deployment's language bundle (see lang/index.ts),
          // so a Dutch deployment gets 'Annuleringskosten' / 'Aanbetaling'.
          lang: { booking: (await getLang(config.lang)).default.booking }
        }
      }))
    }
  }

  const {
    computedLines,
    computedDiscounts,
    computedSurcharges,
    taxSummary,
    totalExcludingTax,
    totalIncludingTax
  } = computeInvoiceCosts({
    lines,
    discounts,
    surcharges
  })
  return {
    lines: computedLines,
    discounts: computedDiscounts,
    surcharges: computedSurcharges,
    taxSummary,
    totalExcludingTax,
    totalIncludingTax,
    requiredDownPaymentAmount
  }
}

/**
 * Compute a booking's costs as if it held `status`. Used at approval so the
 * invoice syncs to the approved costs — a modification inside the cancelation
 * period adds its cancelation fee — instead of the pre-approval pending costs.
 */
export async function calculateBookingCostsForStatus(
  booking: any,
  status: BOOKING_STATUS | string | undefined,
  categories?: ParsedCategory[]
): Promise<BookingCosts | null> {
  categories ??= await findCategories({ criteria: {} })
  const days = calculateBookingDays(booking)
  const lastApprovedBooking = await getCancelationReferenceForBooking(
    booking,
    categories
  )
  return calculateBookingCosts({
    booking: { ...booking, days },
    categories,
    withServices: true,
    bookingStatus: status,
    lastApprovedBooking
  })
}

async function getBookingInvoice({
  booking,
  fastify
}: {
  booking: Booking
  fastify?: FastifyInstance
}) {
  try {
    if (!booking.invoiceUuid || !fastify?.slimfact)
      throw new Error('Invoice UUID or fastify not defined')

    const invoice = await fastify.slimfact.admin.getInvoice.query({
      uuid: booking.invoiceUuid
    })
    if (invoice?.status !== InvoiceStatus.CANCELED) return invoice
  } catch (e) {
    fastify?.log.debug(e)
    return null
  }
}

function withCustomer(eb: ExpressionBuilder<Database, 'bookings'>) {
  return jsonObjectFrom(
    eb
      .selectFrom('customers')
      .select([
        'customers.id',
        'customers.accountId',
        'customers.firstName',
        'customers.lastName',
        'customers.gender',
        'customers.address',
        'customers.city',
        'customers.postalCode',
        'customers.telephoneNumber',
        'customers.veterinarian'
      ])
      .whereRef('bookings.customerId', '=', 'customers.id')
  ).as('customer')
}

function withPets(eb: ExpressionBuilder<Database, 'bookings'>) {
  return jsonArrayFrom(
    eb
      .selectFrom('pets')
      .innerJoin('bookingPetKennel', 'pets.id', 'bookingPetKennel.petId')
      .innerJoin('customers', 'pets.customerId', 'customers.id')
      .select(({ eb: ceb }) => [
        'pets.id',
        'pets.species',
        'pets.name',
        'pets.categoryId',
        'pets.breed',
        'pets.sterilized',
        'pets.gender',
        'pets.medicines',
        'pets.food',
        withValidVaccinations,
        // Scoped to the stay: an alert that closed before it is history, not a
        // warning on this booking.
        withAlerts({
          from: sql`bookings.start_date`,
          to: sql`bookings.end_date`
        }),
        jsonObjectFrom(
          ceb
            .selectFrom('customers')
            .select(['customers.id', 'customers.lastName'])
            .whereRef('customers.id', '=', 'pets.customerId')
        ).as('customer')
      ])
      .whereRef('bookings.id', '=', 'bookingPetKennel.bookingId')
  ).as('pets')
}

function withOpeningTime(
  eb: ExpressionBuilder<Database, 'bookings'>,
  timeIdColumn: 'startTimeId' | 'endTimeId',
  alias: 'startTime' | 'endTime'
) {
  return jsonObjectFrom(
    eb
      .selectFrom('openingTimes')
      .select([
        'openingTimes.id',
        'openingTimes.name',
        'openingTimes.startTime',
        'openingTimes.endTime',
        'openingTimes.startDayCounted',
        'openingTimes.endDayCounted'
      ])
      .whereRef(`bookings.${timeIdColumn}`, '=', 'openingTimes.id')
  ).as(alias)
}

function withStartTime(eb: ExpressionBuilder<Database, 'bookings'>) {
  return withOpeningTime(eb, 'startTimeId', 'startTime')
}

function withEndTime(eb: ExpressionBuilder<Database, 'bookings'>) {
  return withOpeningTime(eb, 'endTimeId', 'endTime')
}

const bookingStatusBaseSelect = [
  'bookingStatus.id',
  'bookingStatus.status',
  'bookingStatus.startDate',
  'bookingStatus.endDate',
  'bookingStatus.startTimeId',
  'bookingStatus.endTimeId',
  'bookingStatus.comments',
  'bookingStatus.modifiedAt',
  'bookingStatus.petIds',
  'bookingStatus.createdAt',
  'bookingStatus.bookingId'
] as const

function withBookingStatusOpeningTimes(
  eb1: ExpressionBuilder<Database, 'bookingStatus'>
) {
  return [
    jsonObjectFrom(
      eb1
        .selectFrom('openingTimes')
        .select([
          'openingTimes.id',
          'openingTimes.name',
          'openingTimes.startTime',
          'openingTimes.endTime',
          'openingTimes.startDayCounted',
          'openingTimes.endDayCounted'
        ])
        .whereRef('bookingStatus.startTimeId', '=', 'openingTimes.id')
    ).as('startTime'),
    jsonObjectFrom(
      eb1
        .selectFrom('openingTimes')
        .select([
          'openingTimes.id',
          'openingTimes.name',
          'openingTimes.startTime',
          'openingTimes.endTime',
          'openingTimes.startDayCounted',
          'openingTimes.endDayCounted'
        ])
        .whereRef('bookingStatus.endTimeId', '=', 'openingTimes.id')
    ).as('endTime'),
    sql<number>`booking_status.end_date - 
      booking_status.start_date - 1
      + (select "opening_times"."start_day_counted" from "opening_times" where "booking_status"."start_time_id" = "opening_times"."id")
      + (select "opening_times"."end_day_counted" from "opening_times" where "booking_status"."end_time_id" = "opening_times"."id")
      `.as('days')
  ] as const
}

function withStatuses(eb: ExpressionBuilder<Database, 'bookings'>) {
  return jsonArrayFrom(
    eb
      .selectFrom('bookingStatus')
      .select(bookingStatusBaseSelect)
      .select((eb1) => withBookingStatusOpeningTimes(eb1))
      .whereRef('bookings.id', '=', 'bookingStatus.bookingId')
      .orderBy('bookingStatus.modifiedAt', 'desc')
  ).as('statuses')
}

function withStatus(eb: ExpressionBuilder<Database, 'bookings'>) {
  return jsonObjectFrom(
    eb
      .selectFrom('bookingStatus')
      .whereRef('bookingStatus.bookingId', '=', 'bookings.id')
      .whereRef(
        'bookingStatus.modifiedAt',
        '=',
        sql`(select max(modified_at) from booking_status where booking_status.booking_id = bookings.id)`
      )
      .select(bookingStatusBaseSelect)
      .select((eb1) => withBookingStatusOpeningTimes(eb1))
  ).as('status')
}

function withServices(eb: ExpressionBuilder<Database, 'bookings'>) {
  return jsonArrayFrom(
    eb
      .selectFrom('bookingService')
      .innerJoin('services', 'bookingService.serviceId', 'services.id')
      .select(({ eb: seb, fn }) => [
        'bookingService.id',
        'bookingService.bookingId',
        'bookingService.price',
        'bookingService.serviceId',
        'bookingService.comments',
        fn
          .coalesce('bookingService.price', 'services.listPrice')
          .as('listPrice'),
        jsonObjectFrom(
          seb
            .selectFrom('services')
            .select([
              'services.id',
              'services.name',
              'services.type',
              'services.listPrice',
              'services.description',
              'services.disabled',
              'services.hidden',
              'services.createdAt'
            ])
            .whereRef('services.id', '=', 'bookingService.serviceId')
        ).as('service')
      ])
      .whereRef('bookings.id', '=', 'bookingService.bookingId')
  ).as('services')
}

function withIsDoubleBooked(eb: ExpressionBuilder<Database, 'bookings'>) {
  return eb
    .exists(
      eb
        .selectFrom('daycareDates')
        .select([
          'daycareDates.date',
          'daycareDates.status',
          'daycareDates.customerId'
        ])
        .where('daycareDates.status', '=', DAYCARE_DATE_STATUS.APPROVED)
        .whereRef('daycareDates.customerId', '=', 'bookings.customerId')
        .whereRef('daycareDates.date', '>=', 'bookings.startDate')
        .whereRef('daycareDates.date', '<=', 'bookings.endDate')
    )
    .or(
      eb.exists(
        eb
          .selectFrom('bookings as b')
          .select(['b.id', 'b.startDate', 'b.endDate', 'b.customerId'])
          .leftJoin('bookingStatus', 'b.id', 'bookingStatus.bookingId')
          .whereRef(
            'bookingStatus.modifiedAt',
            '=',
            sql<string>`(select max(modified_at) from booking_status where booking_status.booking_id = b.id)`
          )
          .where('bookingStatus.status', '=', BOOKING_STATUS.APPROVED)
          .whereRef('bookings.id', '!=', 'b.id')
          .whereRef('bookings.customerId', '=', 'b.customerId')
          .whereRef('bookings.startDate', '<=', 'b.endDate')
          .whereRef('bookings.endDate', '>=', 'b.startDate')
      )
    )
    .as('isDoubleBooked')
}

function withOverlapsWithUnavailablePeriod(
  eb: ExpressionBuilder<Database, 'bookings'>
) {
  return eb
    .and([
      eb.exists(
        eb
          .selectFrom('periods')
          .where((web) =>
            web.or([
              web('periods.type', '=', PERIOD_TYPE.UNAVAILABLE_FOR_ALL),
              web('periods.type', '=', PERIOD_TYPE.UNAVAILABLE_FOR_BOOKINGS)
            ])
          )
          .whereRef('periods.startDate', '<=', 'bookings.endDate')
          .whereRef('periods.endDate', '>=', 'bookings.startDate')
      ),
      eb.exists(
        eb
          .selectFrom('bookingStatus')
          .whereRef('bookingStatus.bookingId', '=', 'bookings.id')
          .whereRef(
            'bookingStatus.modifiedAt',
            '=',
            sql<string>`(select max(modified_at) from booking_status where booking_status.booking_id = bookings.id)`
          )
          .where('bookingStatus.status', '!=', BOOKING_STATUS.APPROVED)
      )
    ])
    .as('overlapsWithUnavailablePeriod')
}

function find({
  criteria,
  select,
  pagination
}: {
  criteria: Partial<Booking> & {
    status?: BOOKING_STATUS
    statuses?: BOOKING_STATUS[]
    ids?: number[]
    from?: string
    until?: string
    invoiceUuids?: string[]
  }
  select?: (keyof Booking)[]
  pagination?: {
    limit: number
    offset: number
    sortBy: 'startDate' | 'endDate' | null
    descending: boolean
  }
}) {
  if (select) select = [...defaultSelect, ...select]
  else select = [...defaultSelect]

  let query = db.selectFrom('bookings')

  if (criteria.ids && !criteria.ids.length) {
    throw new Error('ids array cannot be empty')
  }

  if (criteria.status) {
    query = query.where(({ eb, selectFrom }) =>
      eb(
        'bookings.id',
        '=',
        selectFrom('bookingStatus')
          .whereRef('bookingStatus.bookingId', '=', 'bookings.id')
          .where(
            'bookingStatus.modifiedAt',
            '=',
            sql<string>`(select max(modified_at) from booking_status where booking_status.booking_id = bookings.id)`
          )
          .where('bookingStatus.status', '=', criteria.status!)
          .select('bookingStatus.bookingId')
      )
    )
  } else if (criteria.statuses) {
    query = query.where(({ eb, selectFrom }) =>
      eb(
        'bookings.id',
        '=',
        selectFrom('bookingStatus')
          .whereRef('bookingStatus.bookingId', '=', 'bookings.id')
          .where(
            'bookingStatus.modifiedAt',
            '=',
            sql<string>`(select max(modified_at) from booking_status where booking_status.booking_id = bookings.id)`
          )
          .where((web) =>
            web.or(
              criteria.statuses!.map((status) =>
                web('bookingStatus.status', '=', status)
              )
            )
          )
          .select('bookingStatus.bookingId')
      )
    )
  }

  if (criteria.id) {
    query = query.where('id', '=', criteria.id)
  } else if (criteria.ids) {
    query = query.where('id', 'in', criteria.ids)
  }

  if (criteria.from) {
    query = query.where('endDate', '>=', criteria.from)
  }

  if (criteria.until) {
    query = query.where('startDate', '<=', criteria.until)
  }

  if (criteria.startDate) {
    query = query.where('startDate', '>=', criteria.startDate)
  }

  if (criteria.endDate) {
    query = query.where('endDate', '<=', criteria.endDate)
  }

  if (criteria.customerId) {
    query = query.where('customerId', '=', criteria.customerId)
  }

  if (criteria.invoiceUuid) {
    if (criteria.invoiceUuid === '*') {
      query = query.where('invoiceUuid', 'is not', null)
    } else {
      query = query.where('invoiceUuid', '=', criteria.invoiceUuid)
    }
  }

  // A set of invoices is a filter on the row set, not on the page: the admin financial view asks
  // for "bookings whose invoice is paid", and an empty set has to answer no rows rather than no
  // filter (`in [null]` keeps that true without a special case at the call site).
  if (criteria.invoiceUuids) {
    query = query.where(
      'invoiceUuid',
      'in',
      criteria.invoiceUuids.length ? criteria.invoiceUuids : [null]
    )
  }

  if (pagination) {
    if (pagination.sortBy)
      query = query.orderBy(
        pagination.sortBy,
        pagination.descending ? 'desc' : 'asc'
      )

    query = query.limit(pagination.limit).offset(pagination.offset)
  }

  return query
    .select(select)
    .select(({ selectFrom }) => [
      selectFrom('openingTimes')
        .select('openingTimes.startDayCounted')
        .whereRef('bookings.startTimeId', '=', 'openingTimes.id')
        .as('startDayCounted'),
      selectFrom('openingTimes')
        .select('openingTimes.endDayCounted')
        .whereRef('bookings.endTimeId', '=', 'openingTimes.id')
        .as('endDayCounted'),
      withCustomer,
      withPets,
      withStartTime,
      withEndTime,
      withServices,
      withStatuses,
      withStatus,
      withIsDoubleBooked,
      withOverlapsWithUnavailablePeriod,
      sql<number>`bookings.end_date - 
      bookings.start_date - 1
      + (select "opening_times"."start_day_counted" from "opening_times" where "bookings"."start_time_id" = "opening_times"."id")
      + (select "opening_times"."end_day_counted" from "opening_times" where "bookings"."end_time_id" = "opening_times"."id")
      `.as('days')
    ])
    .$if(pagination !== void 0, (qb) =>
      qb.select((seb) =>
        seb.cast<number>(seb.fn.count('id').over(), 'integer').as('total')
      )
    )
    .orderBy('startDate', 'asc')
}

export async function findBooking({
  criteria,
  select,
  fastify
}: {
  criteria: Partial<Booking> & {
    status?: BOOKING_STATUS
    statuses?: BOOKING_STATUS[]
    ids?: number[]
    from?: string
    until?: string
  }
  select?: (keyof Booking)[]
  fastify?: FastifyInstance
}): Promise<ParsedBooking | undefined> {
  const query = find({ criteria, select })

  const result = await query.executeTakeFirst()

  if (result) {
    result.pets = result.pets.map((pet) => {
      return {
        ...pet,
        hasRequiredVaccinations: checkVaccinations({
          species: pet.species,
          validVaccinations: pet.validVaccinations
        })
      }
    })

    const categories = await findCategories({
      criteria: {}
    })

    return {
      ...result,
      costs: await calculateBookingCostsForStatus(
        result,
        result.status?.status,
        categories
      ),
      invoice: await getBookingInvoice({ booking: result, fastify })
    }
  } else {
    return result
  }
}

export async function findBookings({
  criteria,
  select,
  pagination,
  fastify
}: {
  criteria: Partial<Booking> & {
    status?: BOOKING_STATUS
    statuses?: BOOKING_STATUS[]
    ids?: number[]
    from?: string
    until?: string
  }
  select?: (keyof Booking)[]
  pagination?: {
    limit: number
    offset: number
    sortBy: 'startDate' | 'endDate' | null
    descending: boolean
  }
  fastify?: FastifyInstance
}): Promise<ParsedBooking[]> {
  const query = find({
    criteria,
    select,
    pagination
  })

  const results = await query.orderBy('id', 'desc').execute()

  const categories = await findCategories({
    criteria: {}
  })

  if (results) {
    results.forEach((booking) => {
      booking.pets = booking.pets.map((pet) => {
        return {
          ...pet,
          hasRequiredVaccinations: checkVaccinations({
            species: pet.species,
            validVaccinations: pet.validVaccinations
          })
        }
      })
    })
  }
  const parsedResults = await Promise.all(
    results.map(async (result) => {
      const costs = await calculateBookingCostsForStatus(
        result,
        result.status?.status,
        categories
      )

      const invoice = await getBookingInvoice({ booking: result, fastify })

      return {
        ...result,
        costs,
        invoice
      }
    })
  )
  return parsedResults
}

export async function findBookingService({
  criteria
}: {
  criteria: Partial<BookingService>
}) {
  let query = db.selectFrom('bookingService')

  if (criteria.id) {
    query = query.where('id', '=', criteria.id)
  }

  return query.selectAll().executeTakeFirstOrThrow()
}

export async function createBookingStatus({
  booking,
  petIds,
  status
}: {
  booking: Booking
  petIds: number[]
  status: BOOKING_STATUS
}) {
  await db
    .insertInto('bookingStatus')
    .values({
      bookingId: booking.id,
      startDate: booking.startDate,
      endDate: booking.endDate,
      startTimeId: booking.startTimeId,
      endTimeId: booking.endTimeId,
      comments: booking.comments,
      petIds: JSON.stringify(petIds),
      modifiedAt: new Date().toISOString(),
      status
    })
    .executeTakeFirstOrThrow()
}

export async function createBooking({
  booking,
  petIds,
  serviceIds,
  status
}: {
  booking: NewBooking
  petIds: number[]
  serviceIds: number[]
  status?: BOOKING_STATUS
}) {
  const newBooking = await db
    .insertInto('bookings')
    .values(booking)
    .returningAll()
    .executeTakeFirstOrThrow()

  await db
    .insertInto('bookingPetKennel')
    .values(
      petIds.map((petId) => ({
        petId,
        bookingId: newBooking.id
      }))
    )
    .executeTakeFirstOrThrow()

  if (serviceIds.length) {
    await db
      .insertInto('bookingService')
      .values(
        serviceIds.map((serviceId) => ({
          bookingId: newBooking.id,
          serviceId
        }))
      )
      .executeTakeFirstOrThrow()
  }

  await createBookingStatus({
    booking: newBooking,
    petIds,
    status: status || BOOKING_STATUS.PENDING
  })

  return newBooking
}

/**
 * Update a booking, optionally as a conditional write on the invoice link.
 *
 * `onlyIfInvoiceUuidNull` adds `WHERE invoiceUuid IS NULL` and resolves to
 * `null` instead of writing when the row is already linked: that is how a
 * request that lost a concurrent invoice-creation race is detected, rather than
 * silently overwriting the winner's `invoiceUuid` and orphaning the winner's
 * bill. Callers then cancel the bill they just created and continue on the
 * winner's (see `cancelOrphanAndFollowWinner`).
 *
 * The guard lives in the primary-key branch, so `criteria.id` is required —
 * the call is rejected instead of degrading to an unguarded update.
 */
export async function updateBooking(
  criteria: Partial<Booking>,
  updateWith: {
    booking: BookingUpdate
    petIds: number[]
    serviceIds: number[]
    status?: BOOKING_STATUS
  },
  options?: {
    skipStatusUpdate?: boolean
    onlyIfInvoiceUuidNull?: false
  }
): Promise<Selectable<Booking>>
export async function updateBooking(
  criteria: Partial<Booking>,
  updateWith: {
    booking: BookingUpdate
    petIds: number[]
    serviceIds: number[]
    status?: BOOKING_STATUS
  },
  options: {
    skipStatusUpdate?: boolean
    onlyIfInvoiceUuidNull: true
  }
): Promise<Selectable<Booking> | null>
export async function updateBooking(
  criteria: Partial<Booking>,
  updateWith: {
    booking: BookingUpdate
    petIds: number[]
    serviceIds: number[]
    status?: BOOKING_STATUS
  },
  options?: {
    skipStatusUpdate?: boolean
    onlyIfInvoiceUuidNull?: boolean
  }
) {
  if (options?.onlyIfInvoiceUuidNull && !criteria.id) {
    throw new Error('updateBooking: onlyIfInvoiceUuidNull requires criteria.id')
  }

  let query = db.updateTable('bookings')

  if (criteria.id) {
    query = query.where('id', '=', criteria.id)

    if (criteria.customerId) {
      query = query.where('customerId', '=', criteria.customerId)
    }
    if (options?.onlyIfInvoiceUuidNull) {
      query = query.where('invoiceUuid', 'is', null)
    }
    const updateQuery = query
      .set({
        startDate: updateWith.booking.startDate,
        startTimeId: updateWith.booking.startTimeId,
        endDate: updateWith.booking.endDate,
        endTimeId: updateWith.booking.endTimeId,
        comments: updateWith.booking.comments,
        invoiceUuid: updateWith.booking.invoiceUuid,
        customerId: updateWith.booking.customerId
      })
      .returningAll()
    const updatedBooking = options?.onlyIfInvoiceUuidNull
      ? await updateQuery.executeTakeFirst()
      : await updateQuery.executeTakeFirstOrThrow()
    if (!updatedBooking) return null

    if (Array.isArray(updateWith.petIds)) {
      await db.transaction().execute(async (trx) => {
        await trx
          .deleteFrom('bookingPetKennel')
          .where('bookingId', '=', updatedBooking.id)
          .executeTakeFirstOrThrow()

        await trx
          .deleteFrom('bookingPetKennelOverride')
          .where('bookingId', '=', updatedBooking.id)
          .executeTakeFirstOrThrow()

        await trx
          .insertInto('bookingPetKennel')
          .values(
            updateWith.petIds.map((petId) => ({
              petId,
              bookingId: updatedBooking.id
            }))
          )
          .executeTakeFirstOrThrow()
      })
    }

    if (Array.isArray(updateWith.serviceIds)) {
      const currentServiceIds = (
        await db
          .selectFrom('bookingService')
          .select('id')
          .where('bookingService.bookingId', '=', updatedBooking.id)
          .execute()
      ).map(({ id }) => id)

      const { createdIds: newServiceIds, deletedIds: deletedServiceIds } =
        findIds({
          currentIds: currentServiceIds,
          newIds: updateWith.serviceIds
        })

      if (deletedServiceIds.length)
        await db
          .deleteFrom('bookingService')
          .where('id', 'in', deletedServiceIds)
          .execute()

      if (newServiceIds.length)
        await db
          .insertInto('bookingService')
          .values(
            newServiceIds.map((id) => ({
              serviceId: id,
              bookingId: updatedBooking.id
            }))
          )
          .execute()
    }

    if (!options?.skipStatusUpdate) {
      const lastApprovedStatus = await db
        .selectFrom('bookingStatus')
        .selectAll()
        .where('bookingId', '=', criteria.id)
        .where('status', '=', BOOKING_STATUS.APPROVED)
        .orderBy('modifiedAt', 'desc')
        .limit(1)
        .executeTakeFirst()

      if (
        lastApprovedStatus &&
        updatedBooking.startDate === lastApprovedStatus.startDate &&
        updatedBooking.endDate === lastApprovedStatus.endDate &&
        updatedBooking.startTimeId === lastApprovedStatus.startTimeId &&
        updatedBooking.endTimeId === lastApprovedStatus.endTimeId
      ) {
        await createBookingStatus({
          booking: updatedBooking,
          petIds: updateWith.petIds,
          status: updateWith.status || BOOKING_STATUS.APPROVED
        })
      } else {
        await createBookingStatus({
          booking: updatedBooking,
          petIds: updateWith.petIds,
          status: updateWith.status || BOOKING_STATUS.PENDING
        })
      }
    }

    return updatedBooking
  }
}

/**
 * Cancel a booking and record the status the cancelation period implies — the
 * same status `bookingCancelationHandler` derives from the clock, which is what
 * the financial overview filters on and what the billed cancelation tier is
 * computed from. The two must agree, or a billed fee goes uncollected.
 *
 * `allowPastStartDate` permits cancelling a stay that already started (staff
 * no-shows, an expired down payment). It does not change how the cancelation is
 * billed or recorded.
 *
 * A refusal (`BookingRefusalError`) is the shop's rule speaking, not a crash: the routes turn it
 * into `PRECONDITION_FAILED` with the sentence, so the customer reads "You cannot cancel dates in
 * the past." instead of "Something went wrong…" on a bare 500.
 */
export class BookingRefusalError extends Error {}
export async function cancelBooking(
  criteria: Partial<Booking>,
  reason: string,
  options?: { allowPastStartDate?: boolean }
) {
  const booking = await findBooking({ criteria })
  const vacations = await findVacations({
    from: booking?.startDate,
    until: booking?.endDate
  })

  // A stay that starts *today* has not begun: the room is occupied from the start time, and the
  // customer can still change their mind in the morning. Only a start date that has passed is
  // untouchable — `<=` refused today's arrivals too, which is the case the account's own spec
  // books when its calendar opens on the current day.
  if (
    booking?.startDate &&
    booking.startDate < new Date().toISOString().slice(0, 10) &&
    !options?.allowPastStartDate
  ) {
    throw new BookingRefusalError('You cannot cancel dates in the past.')
  }

  if (booking?.status?.status === BOOKING_STATUS.REJECTED) {
    throw new BookingRefusalError('You cannot cancel rejected bookings.')
  }

  if (booking) {
    // The status `bookingCancelationHandler` derives from the clock, kept as the
    // fallback for a booking the handler cannot price (below). The handler is a
    // compiled-in import: there is no mountable `api.config.mjs` to be missing, so
    // nothing here has to defend against one.
    let status = isAfter(
      new Date(),
      subMonths(parseISO(booking.startDate), config.cancelationPeriodMonths)
    )
      ? BOOKING_STATUS.CANCELED_OUTSIDE_PERIOD
      : BOOKING_STATUS.CANCELED
    let cancelationCosts
    const days = booking.days

    // `getLastApprovedForBooking` is async, and falls back to the booking itself
    // when it was never approved. Awaiting it is load-bearing: the handler reads
    // `booking.costs`, so an unawaited promise makes it throw.
    const lastApprovedBooking = await getLastApprovedForBooking(booking)

    // `costs` is null for a booking whose pets are not all categorised (see
    // `calculateBookingCosts`), and a cancelation cannot be priced from nothing.
    if (days && lastApprovedBooking?.costs) {
      const locale = config.lang
      const resolvedLang = await getLang(locale)
      ;({ status, cancelationCosts } = bookingCancelationHandler({
        period: {
          startDate: booking.startDate,
          endDate: booking.endDate,
          days
        },
        dateFns: {
          isBefore,
          isAfter,
          isWithinInterval,
          parse,
          parseISO,
          subMonths,
          subDays,
          differenceInDays
        },
        booking: lastApprovedBooking,
        BOOKING_STATUS,
        vacations,
        lang: resolvedLang.default.booking
      }))
    }

    const petIds = booking.pets.map((pet) => pet.id)

    await createBookingStatus({
      booking: {
        ...booking,
        comments: reason
      },
      petIds,
      status
    })
    return { status, cancelationCosts }
  }
}

export async function updateBookingService(
  criteria: Partial<Booking>,
  updateWith: Partial<BookingService>
) {
  let query = db.updateTable('bookingService')

  if (criteria.id) {
    query = query.where('id', '=', criteria.id)
  }

  return query.set(updateWith).returningAll().executeTakeFirstOrThrow()
}

export async function getBookingsCount(status: BOOKING_STATUS) {
  let count = (
    await db
      .selectFrom('bookings')
      .where(({ eb, selectFrom }) =>
        eb(
          'bookings.id',
          '=',
          selectFrom('bookingStatus')
            .whereRef('bookingStatus.bookingId', '=', 'bookings.id')
            .where(
              'bookingStatus.modifiedAt',
              '=',
              sql<string>`(select max(modified_at) from booking_status where booking_status.booking_id = bookings.id)`
            )
            .where('bookingStatus.status', '=', status!)
            .select('bookingStatus.bookingId')
        )
      )
      .select(({ fn }) => [fn.count<number>('bookings.id').as('count')])
      .executeTakeFirst()
  )?.count

  if (typeof count === 'string') count = Number(count)
  return count
}

export const downPaymentPaymentTermDays = config.downPaymentPaymentTermDays
export async function checkDownPayments({
  fastify
}: {
  fastify: FastifyInstance
}) {
  const bookings = await db
    .selectFrom('bookings')
    .where(({ eb, selectFrom }) =>
      eb(
        'bookings.id',
        '=',
        selectFrom('bookingStatus')
          .whereRef('bookingStatus.bookingId', '=', 'bookings.id')
          .where(
            'bookingStatus.modifiedAt',
            '=',
            sql<string>`(select max(modified_at) from booking_status where booking_status.booking_id = bookings.id)`
          )
          .where(
            'bookingStatus.status',
            '=',
            BOOKING_STATUS.AWAITING_DOWNPAYMENT
          )
          .select('bookingStatus.bookingId')
      )
    )
    .select([withPets, withStatus])
    .selectAll()
    .execute()

  const localeCode = config.lang

  let reason: string
  try {
    ;({ reason } =
      await bookingTemplates[`./downPaymentNotReceived/${localeCode}.ts`]())
  } catch {
    ;({ reason } =
      await bookingTemplates[`./downPaymentNotReceived/en-US.ts`]())
  }
  for (const booking of bookings) {
    const invoice = await getBookingInvoice({ booking, fastify })
    // The arrival date is the hard rule; the money is the soft one. `isDownPaymentCovered` reads
    // SlimFact's `amountPaid`/`amountDue`, which only reach the proxy because it asks for them —
    // and treats a missing balance as unknown, never as paid.
    if (
      isDownPaymentCovered(invoice) ||
      booking.startDate <= new Date().toISOString()
    ) {
      createBookingStatus({
        booking,
        petIds: booking.pets.map((pet) => pet.id),
        status: BOOKING_STATUS.APPROVED
      })
    } else if (
      booking.status?.status &&
      new Date(booking.status?.modifiedAt) <
        subDays(new Date(), downPaymentPaymentTermDays)
    ) {
      await cancelBooking({ id: booking.id }, reason, {
        allowPastStartDate: true
      })
      if (fastify?.mailer) {
        const localeCode = config.lang
        let template: { subject: string; body: string }
        try {
          template = await bookingEmailTemplates[`./cancel/${localeCode}.ts`]()
        } catch {
          template = await bookingEmailTemplates[`./cancel/en-US.ts`]()
        }
        const parsedBooking = await findBooking({
          criteria: {
            id: booking.id
          }
        })
        const customer = await findCustomer({
          criteria: {
            id: booking.customerId
          }
        })
        if (template && parsedBooking && customer) {
          const { subject: subjectTemplate, body: bodyTemplate } = template

          if (subjectTemplate !== null && bodyTemplate !== null) {
            const { subject, body } = await compileEmail({
              booking: parsedBooking,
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
              bcc: config.mailBcc,
              subject,
              html: body
            })
          }
        }
      }
    }
  }
}

export async function getLastApprovedForBooking(booking: ParsedBooking) {
  const lastApprovedStatus = booking.statuses
    .filter((status) => status.status === BOOKING_STATUS.APPROVED)
    .sort((a, b) => {
      if (a.modifiedAt < b.modifiedAt) return -1
      if (a.modifiedAt > b.modifiedAt) return 1
      return 0
    })
    .at(-1)

  if (lastApprovedStatus) {
    const lastApprovedBookingDays = calculateBookingDays({
      startDate: lastApprovedStatus.startDate,
      endDate: lastApprovedStatus.endDate,
      startTime: lastApprovedStatus.startTime,
      endTime: lastApprovedStatus.endTime,
      startTimeId: lastApprovedStatus.startTimeId,
      endTimeId: lastApprovedStatus.endTimeId
    })
    const categories = await findCategories({
      criteria: {
        date: lastApprovedStatus.startDate
      }
    })
    const lastApprovedBookingCosts = await calculateBookingCosts({
      booking: {
        ...lastApprovedStatus,
        days: lastApprovedBookingDays,
        customer: booking.customer,
        customerId: booking.customerId,
        pets: booking.pets,
        services: booking.services
      },
      categories
    })
    return {
      ...lastApprovedStatus,
      days: lastApprovedBookingDays,
      customer: booking.customer,
      customerId: booking.customerId,
      pets: booking.pets,
      services: booking.services,
      costs: lastApprovedBookingCosts
    }
  }
  return booking
}

/**
 * The approved version a modification is billed against: the booking state in
 * effect when the cancelation period began. Anything removed before that point
 * was free (the change fell outside the period) and must not be charged again.
 *
 * `periodStart` is the start of the cancelation window for the booking
 * (startDate minus 2 months, or 4 during the summer vacation). Returns the
 * latest approved status at or before it, or the earliest approved status when
 * the booking was created inside the period.
 */
export function pickCancelationReferenceStatus(
  statuses: { status: string; modifiedAt: string }[],
  periodStart: Date
): any {
  const approved = statuses
    .filter((s) => s.status === BOOKING_STATUS.APPROVED)
    .sort((a, b) =>
      a.modifiedAt < b.modifiedAt ? -1 : a.modifiedAt > b.modifiedAt ? 1 : 0
    )

  if (!approved.length) return undefined

  return (
    approved.filter((s) => new Date(s.modifiedAt) <= periodStart).at(-1) ??
    approved[0]
  )
}

async function getCancelationReferenceForBooking(
  result: any,
  categories: ParsedCategory[]
) {
  if (!result.statuses?.length) return undefined

  const vacations = await findVacations({
    from: result.startDate,
    until: result.endDate
  })
  const start = parse(result.startDate, 'yyyy-MM-dd', new Date())
  const end = parse(result.endDate, 'yyyy-MM-dd', new Date())
  const isInSummerVacation = vacations
    .filter((vacation) => vacation.name === 'Zomervakantie')
    .some(
      (vacation) =>
        isWithinInterval(start, {
          start: parse(vacation.startDate, 'yyyy-MM-dd', new Date()),
          end: parse(vacation.endDate, 'yyyy-MM-dd', new Date())
        }) ||
        isWithinInterval(end, {
          start: parse(vacation.startDate, 'yyyy-MM-dd', new Date()),
          end: parse(vacation.endDate, 'yyyy-MM-dd', new Date())
        })
    )
  const periodStart = subMonths(
    parseISO(result.startDate),
    isInSummerVacation ? 4 : 2
  )

  const refStatus = pickCancelationReferenceStatus(result.statuses, periodStart)
  if (!refStatus) return undefined
  if (
    refStatus.startDate === result.startDate &&
    refStatus.endDate === result.endDate
  )
    return undefined

  const refDays = calculateBookingDays(refStatus)
  const refCosts = await calculateBookingCosts({
    booking: {
      ...result,
      days: refDays,
      startDate: refStatus.startDate,
      endDate: refStatus.endDate
    },
    categories,
    withServices: true
  })

  if (!refCosts?.totalIncludingTax) return undefined

  return {
    costs: {
      totalIncludingTax: refCosts.totalIncludingTax,
      requiredDownPaymentAmount: refCosts.requiredDownPaymentAmount
    },
    startDate: refStatus.startDate,
    endDate: refStatus.endDate,
    days: refDays
  }
}

export const createReceiptsForBookings = async ({
  fastify
}: {
  fastify: FastifyInstance
}) => {
  const threeMonthsInThePast = subMonths(new Date(), 3)
  const oneWeekInThePast = subDays(new Date(), 7)
  const pastBookings = await findBookings({
    criteria: {
      from: threeMonthsInThePast.toISOString().slice(0, 10),
      endDate: oneWeekInThePast.toISOString().slice(0, 10)
    },
    fastify
  })

  const pastBookingsWithBills = pastBookings.filter(
    (booking) => booking.invoice?.status === InvoiceStatus.BILL
  )

  for (const booking of pastBookingsWithBills) {
    const invoiceId = booking.invoice?.id
    if (invoiceId) {
      // A refusal is an answer, not a throw: `setInvoiceStatus` resolves
      // `{ success: false, errorMessage }` (an unpaid bill cannot become a receipt), so the
      // receipt line is only written when the bill actually became one.
      const result = await fastify.slimfact?.admin.setInvoiceStatus.mutate({
        id: invoiceId,
        status: InvoiceStatus.RECEIPT
      })
      if (result && !result.success) {
        fastify.log.warn(
          `Receipt refused for booking ${booking.id}: ${result.errorMessage}`
        )
        continue
      }
      fastify.log.info(`Created receipt for booking: ${booking.id}`)
    }
  }
}
