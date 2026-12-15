import { t } from '../index.js'
import * as z from 'zod'
import { BOOKING_STATUS } from '../../zod/booking.js'
import { parseISO, startOfMonth, endOfMonth } from 'date-fns'

import { findBookings } from '../../repositories/booking.js'
import { findDaycareDates } from '../../repositories/daycare.js'
import { db } from '../../kysely/index.js'
import type { FastifyInstance } from 'fastify'
import { DAYCARE_DATE_STATUS } from '@petboarding/tools/constants'
import { eachDayOfInterval } from '../../tools.js'

export const adminOccupancyRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getBookingOccupancy: procedure
    .input(
      z.object({
        date: z.string(),
        status: z.enum(BOOKING_STATUS)
      })
    )
    .query(async ({ input }) => {
      const { date, status } = input
      const parsedDate = parseISO(date)
      const from = startOfMonth(parsedDate).toISOString().slice(0, 10)
      const until = endOfMonth(parsedDate).toISOString().slice(0, 10)

      const bookings = await findBookings({
        criteria: {
          from,
          until,
          status
        }
      })

      const occupancy: Record<string, number> =
        bookings?.reduce(
          (acc, cur) => {
            const dates = eachDayOfInterval({
              start: new Date(cur.startDate),
              end: new Date(cur.endDate)
            })
            for (const date of dates) {
              const dateString = date.toISOString().slice(0, 10)
              acc[dateString] = acc[dateString]
                ? acc[dateString] + cur.pets.length
                : cur.pets.length
            }
            return acc
          },
          {} as Record<string, number>
        ) || {}
      return occupancy
    }),
  getDaycareOccupancy: procedure
    .input(
      z.object({
        date: z.string(),
        status: z.enum(DAYCARE_DATE_STATUS)
      })
    )
    .query(async ({ input }) => {
      const { date, status } = input
      const parsedDate = parseISO(date)
      const from = startOfMonth(parsedDate).toISOString().slice(0, 10)
      const until = endOfMonth(parsedDate).toISOString().slice(0, 10)

      const daycareDates = await findDaycareDates({
        criteria: {
          from,
          until,
          status
        }
      })

      const occupancy: Record<string, number> =
        daycareDates?.reduce(
          (acc, cur) => {
            acc[cur.date] = acc[cur.date]
              ? acc[cur.date] + cur.pets.length
              : cur.pets.length
            return acc
          },
          {} as Record<string, number>
        ) || {}
      return occupancy
    }),
  /**
   * One day, split by the building the pet sleeps in — the number a manager asks for when a month
   * total says nothing ("which building is full"). A pet whose kennel names no building is counted
   * under `building: null`, labelled "Unassigned" by the page: an unplaced pet is a fact, not a zero.
   */
  getDayOccupancyByBuilding: procedure
    .input(
      z.object({
        date: z.string(),
        kind: z.enum(['booking', 'daycare'])
      })
    )
    .query(async ({ input }) => {
      const { date, kind } = input
      if (kind === 'daycare') {
        const rows = await db
          .selectFrom('daycareDates')
          .innerJoin(
            'daycareDatePetKennel',
            'daycareDatePetKennel.daycareDateId',
            'daycareDates.id'
          )
          .leftJoin('kennels', 'kennels.id', 'daycareDatePetKennel.kennelId')
          .leftJoin('buildings', 'buildings.id', 'kennels.buildingId')
          .select((eb) => [
            'buildings.name as building',
            eb.fn.count('daycareDatePetKennel.petId').as('pets')
          ])
          .where('daycareDates.date', '=', date)
          .where('daycareDates.status', '=', 'CONFIRMED')
          .groupBy('buildings.name')
          .execute()
        return rows.map((row) => ({
          building: row.building ?? null,
          pets: Number(row.pets ?? 0)
        }))
      }

      // A booking covers the night between its start and its end, so `date` is inside the stay.
      const rows = await db
        .selectFrom('bookings')
        .innerJoin(
          'bookingPetKennel',
          'bookingPetKennel.bookingId',
          'bookings.id'
        )
        .leftJoin('kennels', 'kennels.id', 'bookingPetKennel.kennelId')
        .leftJoin('buildings', 'buildings.id', 'kennels.buildingId')
        .select((eb) => [
          'buildings.name as building',
          eb.fn.count('bookingPetKennel.petId').as('pets')
        ])
        .where('bookings.status', '=', 'CONFIRMED')
        .where('bookings.startDate', '<=', date)
        .where('bookings.endDate', '>=', date)
        .groupBy('buildings.name')
        .execute()
      return rows.map((row) => ({
        building: row.building ?? null,
        pets: Number(row.pets ?? 0)
      }))
    })
})
