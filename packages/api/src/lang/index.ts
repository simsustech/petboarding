const langs: Record<
  'nl-NL' | 'en-US',
  () => Promise<{
    default: { booking: { cancelationCosts: string; downPayment: string } }
  }>
> = {
  'nl-NL': () => import('./nl.js'),
  'en-US': () => import('./en-US.js')
}

export const SUPPORTED_LOCALES = Object.keys(langs) as ('nl-NL' | 'en-US')[]

export type Locale = (typeof SUPPORTED_LOCALES)[number]

/**
 * The locale a deployment asked for, or a startup error naming what it may ask for.
 *
 * `VITE_LANG` has to be a full supported locale: the language files, `@modular-api/fastify-oidc`'s
 * `lang/<code>.js` import and the app's string files each key off it, and a base code (`nl`) is
 * missing from every one of those maps — the app then silently rendered English.
 */
export const resolveLocale = (locale?: string): Locale => {
  if (!locale?.trim()) return 'en-US'
  const match = SUPPORTED_LOCALES.find(
    (supported) => supported.toLowerCase() === locale.trim().toLowerCase()
  )
  if (!match) {
    throw new Error(
      `VITE_LANG="${locale}" is not a supported locale. Set VITE_LANG to one of: ${SUPPORTED_LOCALES.join(', ')}`
    )
  }
  return match
}

export async function getLang(locale: Locale) {
  return langs[locale]()
}
