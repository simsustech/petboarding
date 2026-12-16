import { describe, expect, it } from 'vitest'
import { getLang, resolveLocale, SUPPORTED_LOCALES } from './index.js'

describe('getLang', () => {
  it('resolves each supported locale to its own bundle', async () => {
    expect((await getLang('nl-NL')).default.booking.cancelationCosts).toBe(
      'Annuleringskosten'
    )
    expect((await getLang('en-US')).default.booking.downPayment).toBe(
      'Down payment'
    )
  })
})

// Regression: a deployment that set `VITE_LANG` to a base code (`nl`) rendered the app in English,
// and handed `nl` to `@modular-api/fastify-oidc`, which imports `lang/<code>.js` by path and ships
// `nl-NL` only — the api died at startup (`Cannot find module …/dist/lang/nl.js`).
describe('resolveLocale', () => {
  it('accepts every supported locale', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(resolveLocale(locale)).toBe(locale)
    }
  })

  it('is case-insensitive and trims', () => {
    expect(resolveLocale(' NL-nl ')).toBe('nl-NL')
  })

  it('defaults to en-US when VITE_LANG is unset', () => {
    expect(resolveLocale(undefined)).toBe('en-US')
    expect(resolveLocale('  ')).toBe('en-US')
  })

  it('refuses anything else, naming what it may be', () => {
    for (const locale of ['nl', 'en', 'en-GB', 'de-DE']) {
      expect(() => resolveLocale(locale)).toThrow(
        /VITE_LANG=".*" is not a supported locale/
      )
    }
    expect(() => resolveLocale('nl')).toThrow(
      /Set VITE_LANG to one of: nl-NL, en-US/
    )
  })
})
