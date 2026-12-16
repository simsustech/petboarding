import {
  createMemoryHistory,
  createRouter as _createRouter,
  createWebHistory
} from 'vue-router'
import routes from './routes'
import { bootstrap } from '../boot/bootstrap.js'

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

  // Registered here, not in a layout: `router.isReady()` awaits this, so the app is mounted only
  // once the configuration it renders is loaded (see `bootstrap.ts`).
  router.beforeEach(() => bootstrap())

  return router
}
