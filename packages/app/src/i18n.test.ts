import { describe, expect, it, vi } from 'vitest'

/**
 * A deployment writes `LANG` in whichever bcp47 shape it likes; the app has one string file per
 * language. The lookup used to be keyed by the full code only, so `VITE_LANG=nl` loaded nothing and
 * the page stayed English (`.pi/notes/vite-lang-ignored.md`).
 */
vi.mock('./lang/index.js', () => ({
  useLang: () => ({ value: {} })
}))

const { toQuasarLocale } = await import('./configuration.js')

describe('toQuasarLocale', () => {
  it('accepts the short and the full code for each language', () => {
    expect(toQuasarLocale('nl')).toBe('nl-NL')
    expect(toQuasarLocale('nl-NL')).toBe('nl-NL')
    expect(toQuasarLocale('en')).toBe('en-US')
    expect(toQuasarLocale('en-US')).toBe('en-US')
  })

  it('ignores case and surrounding space', () => {
    expect(toQuasarLocale(' NL-nl ')).toBe('nl-NL')
    expect(toQuasarLocale('EN-gb')).toBe('en-US')
  })

  it('answers nothing for a language the app does not ship', () => {
    expect(toQuasarLocale('de-DE')).toBeUndefined()
    expect(toQuasarLocale(undefined)).toBeUndefined()
    expect(toQuasarLocale('')).toBeUndefined()
  })
})
