import { TRPCError } from '@trpc/server'
import type { t } from '../index.js'
import * as z from 'zod'
import { pet } from '../../zod/pet.js'
import {
  PET_ALERT_CONDITIONS,
  VACCINATION_IMAGE_SIZE
} from '@petboarding/tools/constants'
import { vaccination } from '../../zod/vaccination.js'
import sharp from 'sharp'
import { subYears } from 'date-fns'
import {
  createPet,
  deletePet,
  findPet,
  findPets,
  searchPets,
  setPetRelation,
  updatePet
} from '../../repositories/pet.js'
import { findCustomer } from '../../repositories/customer.js'
import { db } from '../../kysely/index.js'
import {
  createVaccination,
  findVaccinations,
  updateVaccination
} from '../../repositories/vaccination.js'
import { convertPetImage } from '../user/pets.js'
import type { FastifyInstance } from 'fastify'

const employeePetValidation = pet.omit({
  customer: true,
  customerId: true,
  relations: true
})

// A pet the desk creates belongs to a customer the desk is holding, so `customerId` is a required
// input rather than something derived from the caller's session. Vaccinations, alerts and relations
// are separate procedures; `id` and `rating` are the record's own, not the creation's.
const employeePetCreateValidation = pet
  .omit({
    customer: true,
    relations: true,
    vaccinations: true,
    alerts: true,
    id: true,
    rating: true
  })
  .required({ customerId: true })

export const convertVaccinationImage = async (uri: string) => {
  const buffer = await sharp(Buffer.from(uri, 'base64'))
    .rotate()
    .resize(VACCINATION_IMAGE_SIZE.width, VACCINATION_IMAGE_SIZE.height, {
      fit: 'inside'
    })
    .toFormat('jpeg', { mozjpeg: true })
    .toBuffer()
  return buffer
}
export const employeePetRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  // The Pets page is an index: it has to say what exists before it can filter anything. `getPetsByIds`
  // answers a set of ids and an empty set with nothing at all, so a page that opened on it could only be
  // used by somebody who already knew a name. One page of the newest pets, with the search narrowing it.
  getPets: procedure
    .input(
      z
        .object({
          limit: z.number().int().positive().max(200),
          offset: z.number().int().min(0).default(0)
        })
        .optional()
    )
    .query(async ({ input }) => {
      return findPets({
        criteria: {},
        select: ['rating', 'comments'],
        relations: {
          vaccinations: true,
          relations: true,
          alerts: true
        },
        limit: input?.limit,
        offset: input?.offset
      })
    }),
  searchPets: procedure.input(z.string()).query(async ({ input }) => {
    const searchPhrase = input
    if (input && input.length > 1) {
      const pets = searchPets(searchPhrase)
      return pets
    }
    return []
    // throw new TRPCError({ code: 'BAD_REQUEST' })
  }),
  getPet: procedure
    .input(
      z.object({
        id: z.number()
      })
    )
    .query(async ({ input }) => {
      const { id } = input

      if (id) {
        const pet = await findPet({
          criteria: {
            id
          },
          select: ['rating', 'comments'],
          relations: {
            vaccinations: true
          }
        })
        return pet
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getPetsByIds: procedure
    .input(
      z.object({
        ids: z.number().array()
      })
    )
    .query(async ({ input }) => {
      const { ids } = input

      if (ids && ids.length) {
        const pets = await findPets({
          criteria: {
            ids
          },
          select: ['rating', 'comments'],
          relations: {
            vaccinations: true,
            relations: true,
            alerts: true
          }
        })
        return pets
      }
      return []
      // throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getPetsByCustomerId: procedure
    .input(
      z.object({
        customerId: z.number().optional()
      })
    )
    .query(async ({ input }) => {
      const { customerId } = input

      if (customerId) {
        const pets = await findPets({
          criteria: {
            customerId
          },
          select: ['rating', 'comments'],
          relations: {
            vaccinations: true,
            relations: true
          }
        })
        return pets
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  // The desk takes a booking by phone, so it has to be able to take the pet with it: the customer
  // it is looking at is an input, never the session's own customer.
  createPet: procedure
    .input(employeePetCreateValidation)
    .mutation(async ({ input }) => {
      const customer = await findCustomer({
        criteria: { id: input.customerId }
      })
      if (!customer?.id) throw new TRPCError({ code: 'NOT_FOUND' })

      const createWith = {
        name: input.name,
        birthDate: input.birthDate,
        breed: input.breed,
        gender: input.gender,
        species: input.species,
        sterilized: input.sterilized,
        chemicalSterilizationDate: input.chemicalSterilizationDate,
        chipNumber: input.chipNumber,
        color: input.color,
        food: input.food,
        medicines: input.medicines,
        particularities: input.particularities,
        weight: input.weight,
        comments: input.comments ?? null,
        insured: input.insured ?? null,
        customerId: input.customerId,
        image: null
      }

      const uri = input.image?.split(';base64,').pop()
      if (!uri) return createPet(createWith)

      return createPet({
        ...createWith,
        image: await convertPetImage(uri)
      })
    }),
  updatePet: procedure
    .input(employeePetValidation)
    .mutation(async ({ input }) => {
      let image: Buffer
      const { id } = input
      if (id) {
        const updateWith = {
          rating: input.rating,
          name: input.name,
          breed: input.breed,
          birthDate: input.birthDate,
          gender: input.gender,
          sterilized: input.sterilized,
          categoryId: input.categoryId,
          chemicalSterilizationDate: input.chemicalSterilizationDate,
          chipNumber: input.chipNumber,
          color: input.color,
          comments: input.comments,
          deceased: input.deceased,
          food: input.food,
          medicines: input.medicines,
          particularities: input.particularities,
          species: input.species,
          weight: input.weight,
          insured: input.insured
        }

        if (input.image) {
          const uri = input.image.split(';base64,').pop()
          if (uri) {
            image = await convertPetImage(uri)

            const pet = await updatePet(
              {
                id
              },
              {
                ...updateWith,
                image
              }
            )
            return pet
          }
        } else {
          const pet = await updatePet(
            {
              id
            },
            {
              ...updateWith
            }
          )
          return pet
        }
      }

      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  // The Pets page's delete control belongs to the person looking at the record, not to the
  // administrator role: an employee without `administrator` used to get UNAUTHORIZED here.
  deletePet: procedure
    .input(
      z.object({
        id: z.number()
      })
    )
    .mutation(async ({ input }) => {
      if (!input.id) throw new TRPCError({ code: 'BAD_REQUEST' })
      await deletePet(input.id)
      return true
    }),
  createVaccination: procedure
    .input(vaccination)
    .mutation(async ({ input }) => {
      let image: Buffer
      if (input.image) {
        const uri = input.image.split(';base64,').pop()
        if (uri) {
          image = await convertVaccinationImage(uri)

          const vaccination = createVaccination({
            expirationDate: input.expirationDate,
            types: JSON.stringify(input.types),
            petId: input.petId,
            image
          })

          return vaccination
        }
      }

      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  updateVaccination: procedure
    .input(vaccination)
    .mutation(async ({ input }) => {
      let image: Buffer
      const { id } = input

      if (id && input.image) {
        const uri = input.image.split(';base64,').pop()
        if (uri) {
          image = await convertVaccinationImage(uri)

          const vaccination = await updateVaccination(
            { id },
            {
              expirationDate: input.expirationDate,
              types: JSON.stringify(input.types),
              petId: input.petId,
              image
            }
          )

          return vaccination
        }
      }

      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  getVaccinationsByPetId: procedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const { id } = input
      const threeYearsInThePast = subYears(new Date(), 3)
        .toISOString()
        .slice(0, 10)
      const vaccinations = findVaccinations({
        criteria: {
          expirationDate: threeYearsInThePast,
          petId: id
        }
      })

      if (vaccinations) return vaccinations
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  setPetRelation: procedure
    .input(
      z.object({
        petId1: z.number(),
        petId2: z.number(),
        rating: z.number()
      })
    )
    .mutation(async ({ input }) => {
      const { petId1, petId2, rating } = input
      return setPetRelation({ petId1, petId2, rating })
    }),
  createAlert: procedure
    .input(
      z.object({
        petId: z.number(),
        condition: z.nativeEnum(PET_ALERT_CONDITIONS),
        startDate: z.string().nullable().optional(),
        endDate: z.string().nullable().optional()
      })
    )
    .mutation(async ({ input }) => {
      const { petId, condition, startDate, endDate } = input
      return db
        .insertInto('petAlerts')
        .values({
          petId,
          condition,
          startDate: startDate ?? null,
          endDate: endDate ?? null
        })
        .returningAll()
        .executeTakeFirst()
    }),
  updateAlert: procedure
    .input(
      z.object({
        id: z.number(),
        condition: z.string(),
        startDate: z.string().nullable().optional(),
        endDate: z.string().nullable().optional()
      })
    )
    .mutation(async ({ input }) => {
      const { id, condition, startDate, endDate } = input
      return db
        .updateTable('petAlerts')
        .set({
          condition,
          startDate: startDate ?? null,
          endDate: endDate ?? null
        })
        .where('id', '=', id)
        .returningAll()
        .executeTakeFirst()
    }),
  deleteAlert: procedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const { id } = input
      return db.deleteFrom('petAlerts').where('id', '=', id).execute()
    })
})
