import {
  createMemoryHistory,
  createRouter as _createRouter,
  createWebHistory
} from 'vue-router'
import { watch } from 'vue'
import routes from './routes'
import { bootstrap } from '../bootstrap.js'
import { user } from '../oauth.js'

export default function createRouter() {
  const router = _createRouter({
    // use appropriate history implementation for server/client
    // import.meta.env.SSR is injected by Vite.
    history: import.meta.env.SSR
      ? createMemoryHistory(__BASE_URL__)
      : createWebHistory(__BASE_URL__),
    routes,
    scrollBehavior() {
      return { top: 0 }
    }
  })

  let pendingGate: string | undefined

  router.beforeEach((to) => {
    // A staff/admin page a role cannot use lands on a named gate, not a blank shell.
    const required = to.matched.find((record) => record.meta?.role)?.meta
      ?.role as string | undefined
    if (!required) return true
    // Roles are unknown until getUserInfo resolves, and a guard that shrugs at that moment lets the
    // first navigation of a fresh document through: a customer who deep-linked a print sheet read it
    // (its `employee.*` queries answering 401) instead of landing on the gate. The route is sent on
    // and re-checked the moment the account arrives (`recheckGateBelow`), so an authorized first
    // navigation is not bounced and an unauthorized one does not stay.
    if (!user.value) {
      pendingGate = to.fullPath
      return true
    }
    const roles = (user.value?.roles ?? []) as string[]
    const satisfies =
      required === 'administrator'
        ? roles.includes('administrator')
        : roles.includes('employee') ||
          roles.includes('manager') ||
          roles.includes('intern')
    if (satisfies) return true
    return {
      path: '/no-access',
      query: {
        role: required,
        lang: String(to.meta?.lang ?? ''),
        next: to.fullPath
      }
    }
  })

  // Registered here, not in a layout: `router.isReady()` awaits this, so the app is mounted only
  // once the configuration it renders is loaded (see `bootstrap.ts`).
  router.beforeEach(() => bootstrap())

  // The second pass of the same rule: the account arrives after the first navigation, and a gated
  // route that was let through while the caller was unknown is re-checked here — once.
  watch(user, (value) => {
    if (!value || !pendingGate) return
    const target = pendingGate
    pendingGate = undefined
    const required = router
      .resolve(target)
      .matched.find((record) => record.meta?.role)?.meta?.role as
      | string
      | undefined
    if (!required) return
    const roles = (value.roles ?? []) as string[]
    const satisfies =
      required === 'administrator'
        ? roles.includes('administrator')
        : roles.includes('employee') ||
          roles.includes('manager') ||
          roles.includes('intern')
    if (!satisfies) {
      router.replace({
        path: '/no-access',
        query: { role: required, lang: '', next: target }
      })
    }
  })

  return router
}
