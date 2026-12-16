import { configuration, loadConfiguration } from '../configuration.js'
import { applyLocale } from '../i18n.js'
import { initializeTRPCClient } from '../trpc.js'

let booted: Promise<void> | undefined

/**
 * Load what the first render needs, before there is a first render.
 *
 * Both live in a router guard rather than in a layout's `setup()` because a `setup()` that awaits
 * makes its layout hydrate *after* the app mounts, and the client's first render then carries data
 * the server's render did not have. Awaiting inside the initial navigation puts this work where
 * Quasar CLI puts its boot files and `preFetch` — inside `router.isReady()` — so the app mounts on a
 * configuration that is already there.
 *
 * It never rejects: a deployment that cannot serve its configuration must still render, and a guard
 * that throws aborts the navigation and leaves the page permanently server-rendered.
 */
export const bootstrap = () =>
  (booted ??= (async () => {
    try {
      await loadConfiguration()
      // The deployment's language has to be in place before the first render, server side too, and
      // the guard is the only place an await runs that early.
      await applyLocale(configuration.value.LANG)
      const apiHost = configuration.value.API_HOST
      if (apiHost) await initializeTRPCClient(apiHost)
    } catch (err) {
      console.error('[bootstrap] the first render renders without it:', err)
    }
  })())
