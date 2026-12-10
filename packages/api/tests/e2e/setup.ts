import { type Browser, expect, Locator, Page } from '@playwright/test'
import { applyAuthState, authStateIsFresh, readAuthState } from './auth-state'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function dragAndDrop({
  page,
  locatorToDrag,
  distance
}: {
  page: Page
  locatorToDrag: Locator
  distance: number
}) {
  const toDragBox = await locatorToDrag.boundingBox()

  await locatorToDrag.hover()
  await page.mouse.down()
  await delay(200)
  await page.mouse.move(
    toDragBox!.x + distance,
    toDragBox!.y + toDragBox!.height / 2,
    { steps: 10 }
  )
  await page.mouse.up()
}

/**
 * Wait until the app has mounted, i.e. the server-rendered markup now has its handlers.
 *
 * The home page is SSR output: its Login button is in the DOM long before Vue attaches the click
 * handler, and a click that lands first is a silent no-op — the run then waits for a page that
 * never navigates (measured 2026-12-10: a click at 0 ms or 200 ms does nothing, one at 1.5 s
 * starts the OIDC flow). Vue marks its mount container, so wait for that marker.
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
  await waitForAppReady(page)

  // `.first()`: a bare `text=Login` click resolved to two elements and died in strict
  // mode before any assertion ran. Stays safe if the drawer renders at login time.
  await page.locator('text=Login').first().click()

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

  await page.waitForURL(/.*user/)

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
  await waitForAppReady(page)

  await page.locator('text=Login').first().click()

  await page.waitForLoadState('networkidle')
  await page.click('text=Create account')

  // The button is a router link: prefilling the form before the register route renders put the
  // values on the login page and left the register form empty (the email field exists on both).
  await page.waitForURL(/.*register/)

  await delay(200)
  await page.locator('text="Email"').first().fill(email)
  await page.locator('text="Password"').first().fill(password)
  await page.locator('text="Repeat password"').first().fill(password)

  // The verification slider asks for "all the way to the right" and only reports verified above
  // 80 of 100: a fixed 300px drag ends at 39 once the form sits at the redesigned 48rem measure
  // (768px track), leaving Submit permanently disabled. Drag to the track's right edge instead.
  const track = page.locator('.q-slider')
  const trackBox = await track.boundingBox()
  const slider = page.locator('.q-slider__thumb')

  await dragAndDrop({
    page,
    locatorToDrag: slider,
    distance: trackBox!.width - 2
  })

  const submit = page.locator('button >> text=Submit').first()

  // Wait for the state the drag must produce, so a slider that did not register fails here instead
  // of at the 60 s hook budget with an unclickable Submit.
  await expect(submit).toBeEnabled({ timeout: 10_000 })

  await submit.click()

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
