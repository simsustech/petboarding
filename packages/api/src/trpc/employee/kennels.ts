import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import * as z from 'zod'

import type { FastifyInstance } from 'fastify'
import {
  findKennels,
  getDaycareDatePetKennels,
  setBookingPetKennel,
  setBookingPetKennelForDate,
  clearForwardBookingPetKennelOverrides,
  setDaycareDatePetKennel
} from '../../repositories/kennel.js'
import { getBookingPetKennels } from '../../repositories/kennel.js'
import { findBuildings } from '../../repositories/building.js'
import { checkVaccinations } from '../../repositories/pet.js'

export type PetKennelEntry = {
  id: number
  kennelId: number | null
  bookingId?: number | null
  daycareDateId?: number | null
}

/**
 * Collapse the booking and daycare lists to one entry per pet, so a pet with a
 * booking and a daycare date (or a duplicated daycare row) renders one chip.
 */
export function mergePetKennels<T extends PetKennelEntry>(entries: T[]): T[] {
  const rank = (entry: T) =>
    (entry.kennelId === null ? 0 : 2) +
    (entry.bookingId === null || entry.bookingId === undefined ? 0 : 1)

  const byPetId = new Map<number, T>()
  for (const entry of entries) {
    const current = byPetId.get(entry.id)
    if (!current || rank(entry) > rank(current)) byPetId.set(entry.id, entry)
  }
  return [...byPetId.values()]
}

export const employeeKennelRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getBuildings: procedure.query(async () => {
    const buildings = await findBuildings({ criteria: {} })
    if (buildings) return buildings
    throw new TRPCError({
      code: 'BAD_REQUEST'
    })
  }),
  getKennels: procedure.query(async () => {
    const kennels = await findKennels({
      criteria: {}
    })
    if (kennels) return kennels
    throw new TRPCError({
      code: 'BAD_REQUEST'
    })
  }),
  getPetKennels: procedure
    .input(
      z.object({
        date: z.string()
      })
    )
    .query(async ({ input }) => {
      const { date } = input
      const bookingPetKennels = await getBookingPetKennels(date)
      const daycareDatePetKennels = await getDaycareDatePetKennels(date)
      return mergePetKennels([
        ...bookingPetKennels,
        ...daycareDatePetKennels
      ]).map((pet) => ({
        ...pet,
        hasRequiredVaccinations: checkVaccinations({
          species: pet.species,
          validVaccinations: pet.validVaccinations
        })
      }))
    }),
  setBookingPetKennel: procedure
    .input(
      z.object({
        id: z.number(),
        kennelId: z.number().nullable(),
        bookingId: z.number()
      })
    )
    .mutation(async ({ input }) => {
      await setBookingPetKennel(input)
    }),
  setBookingPetKennelForDate: procedure
    .input(
      z.object({
        bookingId: z.number(),
        petId: z.number(),
        date: z.string(),
        kennelId: z.number().nullable()
      })
    )
    .mutation(async ({ input }) => {
      if (input.kennelId === null) {
        await clearForwardBookingPetKennelOverrides({
          bookingId: input.bookingId,
          petId: input.petId,
          fromDate: input.date
        })
      } else {
        await setBookingPetKennelForDate({
          bookingId: input.bookingId,
          petId: input.petId,
          date: input.date,
          kennelId: input.kennelId
        })
      }
    }),
  setDaycareDatePetKennel: procedure
    .input(
      z.object({
        id: z.number(),
        kennelId: z.number().nullable(),
        daycareDateId: z.number()
      })
    )
    .mutation(async ({ input }) => {
      await setDaycareDatePetKennel(input)
    })
})
