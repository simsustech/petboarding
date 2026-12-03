import { describe, expect, it } from 'vitest'
import {
  barLabelKey,
  DESTINATIONS,
  groupedDestinations,
  labelFor,
  normalizeRole,
  phoneBar,
  roleDestinations
} from './destinations.js'
import enUS from '../lang/en-US.js'
import nl from '../lang/nl.js'

/**
 * The rail and the phone bar both read this table, so a broken `order` or a
 * label key that resolves nowhere is invisible in one of the two surfaces.
 */
const langs = [enUS, nl] as unknown as Record<string, unknown>[]

describe('navigation destinations', () => {
  it('resolves every label key in both locales', () => {
    const problems: string[] = []
    for (const destination of DESTINATIONS) {
      for (const key of [destination.labelKey, barLabelKey(destination)]) {
        for (const lang of langs) {
          const label = labelFor(lang, key)
          if (label === key) problems.push(`${destination.to}: ${key}`)
        }
      }
    }
    expect(problems).toEqual([])
  })

  it('keeps the phone bar to three fitting slots per role', () => {
    for (const role of [
      'employee',
      'manager',
      'intern',
      'administrator',
      'customer'
    ] as const) {
      const bar = phoneBar(role)
      expect(bar.destinations).toHaveLength(3)
      expect(bar.more).toBe(true)
      // Short labels only: 93.8px per slot at 375px.
      const longest = Math.max(
        ...bar.destinations.map(
          (d) =>
            labelFor(enUS as unknown as Record<string, unknown>, barLabelKey(d))
              .length
        )
      )
      expect(longest, `${role} longest slot label`).toBeLessThanOrEqual(9)
    }
  })

  it('maps manager and intern onto the employee set for navigation only', () => {
    const employee = roleDestinations('employee').map((d) => d.to)
    expect(roleDestinations('manager').map((d) => d.to)).toEqual(employee)
    expect(roleDestinations('intern').map((d) => d.to)).toEqual(employee)
    expect(normalizeRole('manager')).toBe('manager')
  })

  it('shows Home only when signed out', () => {
    expect(roleDestinations(undefined)).toEqual([])
    expect(phoneBar(undefined).destinations.map((d) => d.to)).toEqual(['/'])
  })

  it('gives every declared role a non-empty group set', () => {
    for (const role of ['employee', 'administrator', 'customer'] as const) {
      expect(groupedDestinations(role).length).toBeGreaterThan(0)
    }
  })
})
