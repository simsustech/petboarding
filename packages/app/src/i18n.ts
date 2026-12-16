import type { QVueGlobals } from 'quasar'
import { Lang } from 'quasar'
import { onMounted, ref, watch } from 'vue'
import {
  configuration,
  languageImports,
  quasarLanguageMap,
  toQuasarLocale
} from './configuration.js'
import { loadLang } from './lang/index.js'
import {
  loadLang as loadComponentsFormLang,
  type Locales
} from '@simsustech/quasar-components/form'
import { loadLang as loadModularApiQuasarComponentsCheckoutLang } from '@modular-api/quasar-components/checkout'

/**
 * Load the app's strings, the two libraries' strings and Quasar's own pack for a deployment's
 * language.
 *
 * Awaitable and Quasar-instance-free so that `bootstrap.ts` can call it inside the router's first
 * navigation — the only place an `await` runs before the first render. It ran from a `watch`
 * callback before, which never fired: the layout's ref started at the deployment's own value, so
 * there was no change to observe and every string stayed the module's English default. `Lang.set`
 * also sets the `lang` HTML attribute, so doing it here rather than after the first render keeps the
 * client's markup identical to the server's (a deferred set hydrates against `en-US`).
 */
export const applyLocale = async (isoName?: string) => {
  const locale = toQuasarLocale(isoName)
  const quasarLang = locale ? quasarLanguageMap[locale] : undefined
  if (!quasarLang) return locale

  await Promise.all([
    loadLang(quasarLang),
    loadComponentsFormLang(quasarLang),
    loadModularApiQuasarComponentsCheckoutLang(quasarLang)
  ])

  // @ts-expect-error string
  const { default: pack } = await languageImports.value[quasarLang]()
  Lang.set(pack)

  return locale
}

/**
 * The shell's language ref and the user's own choice of it.
 *
 * The value is seeded from the deployment, so the language select shows what the page renders; a
 * stored choice is applied on mount, because it is client-only state and applying it during setup
 * would make the client's first render disagree with the server's.
 */
export const useLocale = ($q: QVueGlobals) => {
  const locale = ref<Locales>(
    toQuasarLocale(configuration.value.LANG) ??
      toQuasarLocale($q.lang.isoName) ??
      'en-US'
  )

  // Quasar writes the `lang` attribute from its pack's `isoName` (the base code) when the app is
  // created, which is after the guard and before `onMounted`; the deployment's locale is re-stated
  // here so the attribute names it (`nl-NL`), not Quasar's default or the base code.
  const stateDocumentLang = () => {
    if (typeof document !== 'undefined')
      document.documentElement.lang = locale.value
  }

  watch(locale, (value, oldValue) => {
    if (value === oldValue) return
    void applyLocale(value).then(stateDocumentLang)
  })

  const updateLocale = (value: Locales) => {
    locale.value = value
    $q.localStorage.set('locale', value)
  }

  onMounted(() => {
    stateDocumentLang()

    const stored = $q.localStorage.getItem('locale') as Locales | null
    if (stored && stored !== locale.value) locale.value = stored
  })

  return { locale, updateLocale }
}
