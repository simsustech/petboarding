import {
  createMemoryHistory,
  createRouter as _createRouter,
  createWebHistory
} from 'vue-router'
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

  router.beforeEach((to) => {
    // A staff/admin page a role cannot use lands on a named gate, not a blank shell.
    const required = to.matched.find((record) => record.meta?.role)?.meta
      ?.role as string | undefined
    if (!required) return true
    // Roles are unknown until getUserInfo resolves; gating on them then would
    // bounce every first navigation, including a legitimately authorized one.
    if (!user.value) return true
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

  return router
}
