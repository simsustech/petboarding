import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Browser, type Page } from '@playwright/test'

/**
 * Reusable logins: every test currently pays the full OIDC round-trip in
 * `login()`, which was measurable at ~1s per test (122 tests ≈ 2 minutes).
 * `global-setup` logs the seeded roles in once and writes their `storageState`
 * here; `login()` applies the saved state instead of signing in again.
 *
 * The state holds the `_session` / `_interaction` cookies *and* the lionel
 * client's localStorage tokens, so both have to be replayed.
 */

// Outside the dev server's watched root, for the same reason as the reports: writing state into
// `packages/api` made vitrify restart fastify while a spec was talking to it.
const AUTH_DIR = process.env.E2E_AUTH_DIR ?? '/tmp/pw-rv2/auth'

// `global-setup` has no test `use.baseURL`, so the state helper navigates by
// absolute URL.
const BASE_URL =
  process.env.PETBOARDING_E2E_BASE_URL ?? 'https://petboarding.localhost'

/** The seeded password, shared by every role the suite signs in as. */
export const E2E_PASSWORD = 'qjiNWdT8L'

/** The roles `global-setup` pre-authenticates. */
export const E2E_ROLES = [
  'admin@petboarding.app',
  'admin-profileless@petboarding.app',
  'manager@petboarding.app',
  'test1@petboarding.app',
  // A customer with a profile, pets and bookings (the account pages' journeys) and one who has
  // just registered and owns nothing (the first-run journey).
  'test2@petboarding.app',
  'new-customer@petboarding.app',
  'first-run-b@petboarding.app',
  // A session that exists to be ended: the sign-out leg consumes this one, so no other spec's
  // replayed state is invalidated by it.
  'sign-out@petboarding.app'
]

interface AuthCookie {
  name: string
  value: string
  domain: string
  path: string
  expires: number
  httpOnly: boolean
  secure: boolean
  sameSite: 'Strict' | 'Lax' | 'None'
}

export interface AuthState {
  cookies: AuthCookie[]
  origins: {
    origin: string
    localStorage: { name: string; value: string }[]
  }[]
  /**
   * Session-scoped tokens, which Playwright's `storageState` never serialises. A dev build keeps
   * the OIDC tokens in `sessionStorage` (packages/app/src/oauth.ts), so without this field a saved
   * login replays every cookie and no token — the app renders signed out and every spec that asserts
   * a signed-in shell fails at its first line. The built image keeps the same tokens in
   * `localStorage` instead (measured 2026-12-15: `localStorage` holds `<origin>/oidc-…-accessToken`,
   * `sessionStorage` holds only `vue-router:scroll`), which `storageState` does carry — so both
   * places are searched and both are replayed.
   */
  sessionStorage?: { name: string; value: string }[]
}

const slug = (email: string) => email.replace(/[^a-zA-Z0-9]+/g, '-')

const statePath = (email: string) => join(AUTH_DIR, `${slug(email)}.json`)

/** The saved state for `email`, or `null` when it has not been captured. */
export function readAuthState(email: string): AuthState | null {
  const path = statePath(email)
  if (!existsSync(path)) return null
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as AuthState
  } catch {
    return null
  }
}

/**
 * Whether a saved state can still sign a request in.
 *
 * A captured state decays: the OIDC access token is what the app sends as a bearer, and the API
 * answers `401` the moment it is past `accessTokenExpires` (epoch *seconds*, which the client
 * compares as such). Replaying a stale state therefore renders the signed-out shell — the failure
 * looks like a UI assertion ("the customer card must name the customer") while the cause is a
 * two-hour-old file. Five minutes of margin covers a slow run.
 */
export function authStateIsFresh(
  state: AuthState,
  marginSeconds = 300
): boolean {
  // The dev build stores the tokens in sessionStorage, the built image in localStorage, so a
  // freshness check that read only one of them answered "stale" for the other's captures.
  const tokens = [
    ...(state.sessionStorage ?? []),
    ...(state.origins ?? []).flatMap((origin) => origin.localStorage ?? [])
  ]
  const expires = tokens
    .filter((item) => {
      try {
        return atob(item.name).endsWith('accessTokenExpires')
      } catch {
        return false
      }
    })
    .map((item) => Number(item.value))
    .filter((value) => Number.isFinite(value))
  if (!expires.length) return false
  return Math.max(...expires) - marginSeconds > Date.now() / 1000
}

/**
 * Click the app's Login entry until the OIDC flow actually starts.
 *
 * The entry calls `oAuthClient.value.signIn()`, and the client is created after the app boots: a
 * click before that is a silent no-op that is never retried, so the interaction page never opens
 * and the Email field never appears. Click until the URL leaves `/`.
 */
export async function openLogin(page: Page) {
  const link = page.locator('text=Login').first()
  await link.waitFor({ state: 'visible', timeout: 20_000 })
  const deadline = Date.now() + 20_000
  while (Date.now() < deadline && new URL(page.url()).pathname === '/') {
    await link.click({ force: true }).catch(() => undefined)
    await page.waitForTimeout(500)
  }
}

/** Sign `email` in through the UI and persist its state for later runs. */
export async function saveAuthState(browser: Browser, email: string) {
  const context = await browser.newContext({
    serviceWorkers: 'block',
    ignoreHTTPSErrors: true
  })
  const page = await context.newPage()

  await page.goto(BASE_URL)
  await openLogin(page)
  const emailField = page.locator('text="Email"').first()
  // 45 s, not 15: the interaction page is a second app rendered through the same dev server, and
  // a cold first hit transforms its modules while the form is still absent (measured ~7 s warm,
  // more on the first navigation of a run).
  await emailField.waitFor({ state: 'visible', timeout: 45_000 })
  await expect(page).toHaveURL(/.*login/)
  await emailField.fill(email)
  await page.locator('text="Password"').first().fill(E2E_PASSWORD)
  await page.locator('button >> text=Login').first().click()

  // Wait for the state that matters — the client having stored its token — not for a route.
  // `/user` is where a *complete* profile lands; a profileless or customer role lands elsewhere
  // (or on `/`), and a capture that waited for `/user` timed out for two of the three roles, so
  // those files aged out while only the admin's was refreshed.
  await page.waitForFunction(
    () =>
      Object.keys(sessionStorage)
        .concat(Object.keys(localStorage))
        .some((key) => {
          try {
            return atob(key).endsWith('accessToken')
          } catch {
            return false
          }
        }),
    undefined,
    { timeout: 30_000 }
  )

  mkdirSync(AUTH_DIR, { recursive: true })
  const state = await context.storageState()
  state.sessionStorage = await page.evaluate(() =>
    Object.entries(sessionStorage).map(([name, value]) => ({ name, value }))
  )
  writeFileSync(statePath(email), JSON.stringify(state, null, 2))
  await context.close()
}

/** Replay a saved state onto an existing context, then land on the app. */
export async function applyAuthState(page: Page, state: AuthState) {
  await page.context().addCookies(state.cookies)
  await page.addInitScript((s: AuthState) => {
    // Run once per tab: a test that signs out must stay signed out.
    if (sessionStorage.getItem('__e2eAuthApplied') === '1') return
    sessionStorage.setItem('__e2eAuthApplied', '1')
    for (const origin of s.origins ?? []) {
      for (const item of origin.localStorage ?? []) {
        try {
          localStorage.setItem(item.name, item.value)
        } catch {
          // ignore storage failures (e.g. private mode)
        }
      }
    }
    // The dev build's tokens live here; the init script runs before any app code, so the client
    // finds a session instead of starting signed out.
    for (const item of s.sessionStorage ?? []) {
      try {
        sessionStorage.setItem(item.name, item.value)
      } catch {
        // ignore storage failures (e.g. private mode)
      }
    }
  }, state)
  // Land where the full flow ends (`login()` waits for `/user`): the home page
  // renders the drawer *and* the tablist, so tests that disambiguate those two
  // (`.or()` + strict mode) would see two matches there.
  await page.goto(`${BASE_URL}/user`)
  // The full flow reached `/user` through the SPA, so its shell was already
  // mounted; a direct goto can resolve first, and probes that read the layout
  // immediately (e.g. `headerControlHits`) would see it half-built.
  await page
    .locator('.q-drawer')
    .first()
    .waitFor({ state: 'attached', timeout: 15000 })
    .catch(() => undefined)
}
