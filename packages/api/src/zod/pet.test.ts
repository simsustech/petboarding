import { describe, expect, it } from 'vitest'
import { pet } from './pet.js'

// The vaccination-status flag is computed, never stored, and its name is what
// the app's chip, card and booking guards key on. Pin the name so a rename on
// one side of the api/app boundary cannot land without the other.
describe('pet schema', () => {
  it('carries the computed vaccination-status flag under its own name', () => {
    const parsed = pet.parse({
      species: 'dog',
      name: 'Rex',
      breed: 'mixed',
      gender: 'male',
      sterilized: true,
      chemicalSterilizationDate: null,
      birthDate: '2020-01-01',
      food: { timesADay: 2, amount: 200, amountUnit: 'gram', kind: 'dry' },
      hasRequiredVaccinations: false
    })

    expect(parsed.hasRequiredVaccinations).toBe(false)
  })

  it('exposes exactly one vaccination-status flag', () => {
    const keys = Object.keys(pet.shape).filter((key) =>
      /vaccination/i.test(key)
    )

    expect(keys).toEqual(['vaccinations', 'hasRequiredVaccinations'])
  })
})
