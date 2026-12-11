import { type Browser, expect, Locator, Page } from '@playwright/test'
import {
  applyAuthState,
  authStateIsFresh,
  openLogin,
  readAuthState
} from './auth-state'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function dragAndDrop({
  page,
  locatorToDrag
}: {
  page: Page
  locatorToDrag: Locator
}) {
  const toDragBox = await locatorToDrag.boundingBox()

  await locatorToDrag.hover()
  await page.mouse.down()
  delay(200)
  await page.mouse.move(
    toDragBox!.x + 300,
    toDragBox!.y + toDragBox!.height / 2
  )
  await page.mouse.up()
}

/**
 * Wait until the app has mounted, i.e. the server-rendered markup now has its handlers.
 *
 * The home page is SSR output: its Login button is in the DOM long before Vue attaches the click
 * handler, and a click that lands first is a silent no-op — the run then waits for a page that never
 * navigates (measured 2026-12-10: a click at 0 ms or 200 ms does nothing, one at 1.5 s starts the
 * OIDC flow). Vue marks its mount container, so wait for that marker.
 */
export const waitForAppReady = async (page: Page) => {
  await page.waitForFunction(
    () =>
      Boolean(
        (document.getElementById('app') as { __vue_app__?: unknown } | null)
          ?.__vue_app__
      ),
    undefined,
    { timeout: 60_000 }
  )
}

export const initializeAndLogin = async ({
  browser,
  email,
  password
}: {
  browser: Browser
  email: string
  password: string
}) => {
  const page = await initializePage({ browser })
  await login({ page, email, password })

  return page
}

export const initializePage = async ({ browser }: { browser: Browser }) => {
  const context = await browser.newContext({
    serviceWorkers: 'block'
  })
  const page = await context.newPage()

  page.on('pageerror', (exception) => {
    console.log(`Uncaught exception: "${exception}"`)
  })

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log(`Console error: "${msg.text()}"`)
    }
  })

  // Log all warnings too (Vue hydration mismatches are logged as warnings)
  page.on('console', (msg) => {
    if (msg.type() === 'warning') {
      console.log(`Console warning: "${msg.text()}"`)
    }
  })

  page.on('response', async (response) => {
    if (
      !response.ok() &&
      ['xhr', 'fetch'].includes(response.request().resourceType())
    ) {
      try {
        const body = await response.text()
        console.log(
          `Network error: ${response.status()} ${response.url()} — "${body.slice(0, 500)}"`
        )
      } catch {
        // ignore if body can't be read
      }
    }
  })

  return page
}

export const login = async ({
  page,
  email,
  password
}: {
  page: Page
  email: string
  password: string
}) => {
  // Replay the state `global-setup` captured for this role (auth-state.ts); the
  // full OIDC round-trip below is only the fallback when it is missing.
  const state = readAuthState(email)
  // A state whose token has expired replays every cookie and a dead bearer: the app renders the
  // signed-out shell and the failure surfaces as a UI assertion. Fall back to the real flow instead.
  if (state && authStateIsFresh(state)) {
    await applyAuthState(page, state)
    return
  }
  await page.goto('/')

  // `.first()`: a bare `text=Login` click resolved to two elements and died in strict
  // mode before any assertion ran. Stays safe if the drawer renders at login time.
  await openLogin(page)

  // Wait for the login form itself instead of `networkidle`: the field is the
  // real precondition, and networkidle adds its full 500ms floor to every test.
  const emailField = page.locator('text="Email"').first()
  // The interaction page is its own app through the same dev server; a cold hit transforms its
  // modules while the form is still absent. 45 s is the same budget the capture uses.
  await emailField.waitFor({ state: 'visible', timeout: 45_000 })

  await expect(page).toHaveURL(/.*login/)

  await emailField.fill(email)
  await page.locator('text="Password"').first().fill(password)

  await page.locator('button >> text=Login').first().click()

  // The landing depends on the account: a complete customer lands on `/user`, a staff role on its
  // own hub, and an account without roles on the landing page. Waiting only for `/user` timed out
  // for a manager, which is a wait about the wrong fact.
  await page.waitForURL(/.*(user|account|employee|admin|availability)/, {
    timeout: 60_000
  })

  return
}

export const registerAndLogin = async ({
  page,
  email,
  password
}: {
  page: Page
  email: string
  password: string
}) => {
  await page.goto('/')

  await page.locator('text=Login').first().click()

  await page.waitForLoadState('networkidle')
  // The interaction app's register link is still rendered, but its label went missing in
  // `@modular-api/oidc-interactions` 0.7.28: the page passes `label: <LoginForm>.variables.createAccount`
  // (a computed, not the string), so the button has no readable name. The affordance is the link to
  // the interaction's own `register` route, so that is what this flow selects.
  await page.locator('a[href$="register"]').first().click()

  await delay(200)
  await page.locator('text="Email"').first().fill(email)
  await page.locator('text="Password"').first().fill(password)
  await page.locator('text="Repeat password"').first().fill(password)

  const slider = page.locator('.q-slider__thumb')

  await dragAndDrop({ page, locatorToDrag: slider })

  await page.locator('button >> text=Submit').first().click()

  const dialog = page.locator(
    'text="Your account has been sucessfully created. You can now login with your credentials."'
  )
  const okButton = dialog.locator('../div/button')
  await okButton.click()

  await expect(page).toHaveURL(/.*login/)

  await page.locator('text="Email"').first().fill(email)
  await page.locator('text="Password"').first().fill(password)

  await page.locator('button >> text=Login').first().click()

  await page.waitForURL(/.*user/)

  return
}
