import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import * as z from 'zod'
import { pet } from '../../zod/pet.js'
import sharp from 'sharp'
import { PET_IMAGE_SIZE } from '../../zod/pet.js'
import {
  findPets,
  findPet,
  createPet,
  updatePet,
  deletePet
} from '../../repositories/pet.js'
import { createVaccination as createVaccinationRecord } from '../../repositories/vaccination.js'
import type { Pet } from '../../repositories/pet.js'
import type { FastifyInstance } from 'fastify'
import { findCustomer } from '../../repositories/customer.js'
import { vaccination } from '../../zod/vaccination.js'
import { convertVaccinationImage } from '../employee/pets.js'

export const userPetValidation = pet.omit({
  customerId: true,
  customer: true,
  vaccinations: true,
  comments: true,
  rating: true,
  categoryId: true
})

export const convertPetImage = async (uri: string) => {
  const buffer = sharp(Buffer.from(uri, 'base64'))
    .rotate()
    .resize(PET_IMAGE_SIZE.width, PET_IMAGE_SIZE.height, {
      fit: 'inside'
    })
    .toFormat('jpeg', { mozjpeg: true })
    .toBuffer()
  return buffer
}

export const userPetRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getPets: procedure.query(async ({ ctx }) => {
    // A staff account has no customer profile — that is valid, so return empty;
    // BAD_REQUEST is only for unauthenticated callers.
    if (!ctx.account?.id) throw new TRPCError({ code: 'BAD_REQUEST' })

    const customer = await findCustomer({
      criteria: {
        accountId: Number(ctx.account.id)
      }
    })
    if (!customer?.id) return []

    return findPets({
      criteria: {
        customerId: customer.id,
        deceased: false
      },
      select: ['image'],
      relations: {
        vaccinations: true
      }
    })
  }),
  // A customer keeps their pet's vaccination certificate, not only staff: the record was readable
  // (`getPets` selects `relations.vaccinations`) and could not be written, so the account page had
  // a list nobody could fill. Ownership is the guard — the pet must be the account's own.
  createVaccination: procedure
    .input(vaccination)
    .mutation(async ({ input, ctx }) => {
      if (!ctx.account?.id) throw new TRPCError({ code: 'UNAUTHORIZED' })
      const customer = await findCustomer({
        criteria: { accountId: Number(ctx.account.id) }
      })
      if (!customer?.id) throw new TRPCError({ code: 'BAD_REQUEST' })

      const own = await findPets({
        criteria: { customerId: customer.id, id: input.petId }
      })
      if (!own?.length) throw new TRPCError({ code: 'NOT_FOUND' })

      const uri = input.image?.split(';base64,').pop()
      if (!uri) throw new TRPCError({ code: 'BAD_REQUEST' })
      const image = await convertVaccinationImage(uri)

      return createVaccinationRecord({
        expirationDate: input.expirationDate,
        types: JSON.stringify(input.types),
        petId: input.petId,
        image
      })
    }),
  createPet: procedure
    .input(userPetValidation)
    .mutation(async ({ input, ctx }) => {
      if (ctx.account?.id) {
        const customer = await findCustomer({
          criteria: {
            accountId: Number(ctx.account.id)
          }
        })

        if (customer?.id) {
          let image: Buffer
          let pet: Pet
          if (input.image) {
            const uri = input.image.split(';base64,').pop()
            if (uri) {
              image = await convertPetImage(uri)
              pet = await createPet({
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
                customerId: customer.id,
                image
              })
              return pet
            }
          } else {
            pet = await createPet({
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
              customerId: customer.id,
              image: null,
              insured: input.insured
            })
            return pet
          }
        }
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  updatePet: procedure
    .input(userPetValidation.required({ id: true }))
    .mutation(async ({ input, ctx }) => {
      if (input.id && ctx.account?.id) {
        const customer = await findCustomer({
          criteria: {
            accountId: Number(ctx.account.id)
          }
        })

        if (customer) {
          let image: Buffer
          let pet: Pet
          if (input.image) {
            const uri = input.image.split(';base64,').pop()
            if (uri) {
              image = await convertPetImage(uri)

              pet = await updatePet(
                {
                  id: input.id
                },
                {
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
                  insured: input.insured,
                  image,
                  customerId: customer.id
                }
              )
              return pet
            }
          } else {
            pet = await updatePet(
              {
                id: input.id
              },
              {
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
                insured: input.insured,
                image: null,
                customerId: customer.id
              }
            )
            return pet
          }
        }
      }
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }),
  // A pet the customer added themselves; the ownership check is the customer's own record, so an id
  // from another account answers NOT_FOUND rather than deleting somebody's dog.
  deletePet: procedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.account?.id) throw new TRPCError({ code: 'UNAUTHORIZED' })
      const customer = await findCustomer({
        criteria: { accountId: Number(ctx.account.id) }
      })
      if (!customer?.id) throw new TRPCError({ code: 'BAD_REQUEST' })

      const pet = await findPet({ criteria: { id: input.id } })
      if (!pet || pet.customerId !== customer.id)
        throw new TRPCError({ code: 'NOT_FOUND' })

      await deletePet(input.id)
      return true
    })
})
