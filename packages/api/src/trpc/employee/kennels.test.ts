import { describe, expect, it } from 'vitest'
import { mergePetKennels } from './kennels.js'

/**
 * The board renders one chip per row, so the booking list and the daycare list
 * must collapse to one entry per pet. A dirty daycare row (the same pet on the
 * same date twice) has to be hidden here even before the data is cleaned.
 */

const booking = (overrides: { id: number; kennelId: number | null }) => ({
  id: overrides.id,
  kennelId: overrides.kennelId,
  bookingId: 100 + overrides.id,
  name: 'pet'
})

const daycare = (overrides: { id: number; kennelId: number | null }) => ({
  id: overrides.id,
  kennelId: overrides.kennelId,
  daycareDateId: 200 + overrides.id,
  name: 'pet'
})

describe('mergePetKennels', () => {
  it('keeps one entry for a pet that appears twice', () => {
    const entries = [
      daycare({ id: 1, kennelId: null }),
      daycare({ id: 1, kennelId: null })
    ]
    expect(mergePetKennels(entries)).toHaveLength(1)
  })

  it('prefers the entry that has a kennel', () => {
    const withKennel = daycare({ id: 1, kennelId: 7 })
    const withoutKennel = daycare({ id: 1, kennelId: null })
    expect(mergePetKennels([withoutKennel, withKennel])).toEqual([withKennel])
  })

  it('prefers the booking entry over the daycare entry', () => {
    const bookingEntry = booking({ id: 1, kennelId: null })
    const daycareEntry = daycare({ id: 1, kennelId: null })
    expect(mergePetKennels([daycareEntry, bookingEntry])).toEqual([
      bookingEntry
    ])
  })

  it('leaves distinct pets untouched', () => {
    const entries = [
      booking({ id: 1, kennelId: 3 }),
      daycare({ id: 2, kennelId: null })
    ]
    expect(mergePetKennels(entries)).toEqual(entries)
  })
})
