import { afterAll, describe, expect, it } from 'vitest'
import { initTRPC } from '@trpc/server'
import { sql } from 'kysely'
import { db } from '../../kysely/index.js'
import { employeePetRoutes } from './pets.js'

/**
 * The `searchPets` procedure owns the minimum query length: a 1-character query
 * would otherwise match the seeded `xena` token via the `x:*` prefix.
 */

const t = initTRPC.create()
const caller = t
  .router(employeePetRoutes({ procedure: t.procedure }))
  .createCaller({})

const SEED_PREFIX = 'Floortest'

async function seedPetNamed(name: string): Promise<void> {
  const customer = await sql<{ id: number }>`
    insert into customers
      (gender, first_name, last_name, address, postal_code, city, telephone_number, veterinarian)
    values ('female', ${SEED_PREFIX}, 'Tester', 'Teststraat 1', '0000', 'Teststad', '000', 'vet')
    returning id`.execute(db)

  await sql`
    insert into pets
      (species, name, breed, gender, sterilized, birth_date, customer_id)
    values ('dog', ${name}, 'mix', 'female', false, '2020-01-01', ${customer.rows[0].id})`.execute(
    db
  )
}

afterAll(async () => {
  // pets cascade from customers
  await sql`delete from customers where first_name like ${SEED_PREFIX + '%'}`.execute(
    db
  )
})

describe('employee.getPets pages the index', () => {
  it('returns pets without being given any ids, and honours the page size', async () => {
    await seedPetNamed('Floortest Alpha')
    await seedPetNamed('Floortest Beta')

    const one = await caller.getPets({ limit: 1, offset: 0 })
    expect(one.length).toBe(1)
    expect(one[0].name).toContain(SEED_PREFIX)

    const both = await caller.getPets({ limit: 2, offset: 0 })
    expect(both.length).toBe(2)
    // Newest first, and no row repeated across the page boundary.
    expect(both.map((pet) => pet.id)).toEqual(
      [...both.map((pet) => pet.id)].sort((a, b) => b - a)
    )
    const second = await caller.getPets({ limit: 2, offset: 2 })
    expect(second.map((pet) => pet.id)).not.toContain(both[0].id)
  })
})

describe('employee.searchPets minimum query length', () => {
  it('returns nothing for a 1-character query but passes a 2-character one', async () => {
    await seedPetNamed('Xena')

    expect(await caller.searchPets('x')).toEqual([])

    const pets = await caller.searchPets('xe')
    expect(pets.length).toBeGreaterThan(0)
  })
})
