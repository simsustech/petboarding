import { test, expect, type Page } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * Mobile shell guard — 375×812.
 *
 * The preset replaced quasar.css and, before the screen breakpoints were restored,
 * emitted the component size scale on Quasar's reserved `--q-size-*` names, so every
 * viewport reported `xl`: the drawer covered the page, its scroll area swallowed
 * pointer events, and login at 375px was impossible. These four assertions guard the
 * fix — `$q.screen` reports mobile, the drawer does not cover content, the sticky FAB
 * is clickable, and login succeeds. `$q` is read via the root `#app` instance.
 */

// Same seeded credentials as screenshots-audit.spec.ts (ADMIN / CUSTOMER).
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }
const CUSTOMER = { email: 'test1@petboarding.app', password: 'qjiNWdT8L' }

const MOBILE = { width: 375, height: 812 } as const

async function openAtMobile(page: Page) {
  await page.setViewportSize({ width: MOBILE.width, height: MOBILE.height })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
}

const screenState = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('#app')
    if (!root || !(root as any).__vue_app__) {
      throw new Error(
        'E-stop: #app (or its Vue app instance) is missing — ask, do not assert a negative'
      )
    }
    const $q = (root as any).__vue_app__.config.globalProperties.$q
    return { name: $q.screen.name as string, ltSm: $q.screen.lt.sm as boolean }
  })

test.describe('mobile shell at 375px', () => {
  test('$q.screen reports the phone breakpoint, not xl', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await openAtMobile(page)

    const state = await screenState(page)
    expect(state.name).not.toBe('xl')
    expect(state.ltSm).toBe(true)
    await page.context().close()
  })

  test('login succeeds at 375px', async ({ browser }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: MOBILE.width, height: MOBILE.height })
    await login({ page, email: ADMIN.email, password: ADMIN.password })

    await expect(page).toHaveURL(/.*user/)
    await page.context().close()
  })

  /**
   * The phone rail is Quasar's own overlay: it is *over* the page it overlays, never a column that
   * squeezes it. Below the rail's breakpoint (1023) Quasar adds `q-drawer--on-top`
   * (`QDrawer.js:325`), so an open rail dims and covers the page instead of shrinking it, and the
   * page keeps its width whether the rail is open or shut.
   *
   * The old assertion read "the shell has one drawer, hidden" — the phone has two (the rail and the
   * context column, `MainLayout.vue:48-112`) and the design says so.
   */
  test('the rail opens as an overlay and the page keeps its width', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: MOBILE.width, height: MOBILE.height })
    await login({ page, email: ADMIN.email, password: ADMIN.password })

    // The drawer element exists before the shell has hydrated, and a click on the bar's control
    // during hydration is swallowed: wait for the rail's own rows to exist first (measured: the
    // drawer then opens from x=-232 to x=0).
    await expect(page.locator('.raster-rail__dest').first()).toBeAttached({
      timeout: 20_000
    })
    const rail = page.locator('.q-drawer--left')
    await expect(rail).toBeHidden()
    // Two drawers, so two backdrops; the rail's is the first declared (`MainLayout.vue:47` before :104).
    await expect(page.locator('.q-drawer__backdrop').first()).toBeHidden()

    const readWidth = () =>
      page.evaluate(() =>
        Math.round(
          document.querySelector('.q-page-container')!.getBoundingClientRect()
            .width
        )
      )
    const closedWidth = await readWidth()

    // Open it the only way a phone can: the bar's own control. Under a parallel suite the first
    // click can land while the shell is still hydrating and be swallowed (it passes alone and
    // failed in the seven-file run), so the toggle is pressed until the drawer answers — a second
    // press when the first worked closes it again, so each attempt is followed by a visibility read.
    await expect(page.locator('.raster-layout__menu').first()).toHaveClass(
      /q-btn--actionable/,
      { timeout: 20_000 }
    )
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.locator('.raster-layout__menu').first().click()
      if (await rail.isVisible().catch(() => false)) break
      await page.waitForTimeout(1200)
    }
    await expect(rail).toBeVisible({ timeout: 10_000 })
    await expect(rail).toHaveClass(/q-drawer--on-top/)

    const withDrawerOpen = await readWidth()
    expect(
      withDrawerOpen,
      `an overlay rail changed the page width (${closedWidth} → ${withDrawerOpen})`
    ).toBeGreaterThanOrEqual(closedWidth - 1)

    // Shut it again by dismissing the overlay (Quasar's backdrop, which is what a thumb taps).
    await page
      .locator('.q-drawer__backdrop')
      .first()
      .click({ position: { x: 340, y: 300 } })
    await expect(rail).toBeHidden({ timeout: 10000 })
    await expect(page.locator('.q-drawer__backdrop').first()).toBeHidden()
    expect(
      await readWidth(),
      'closing the rail did not restore the page width'
    ).toBeGreaterThanOrEqual(closedWidth - 1)
    await page.context().close()
  })

  test('the account create action is reachable on a phone', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: MOBILE.width, height: MOBILE.height })
    await login({ page, email: CUSTOMER.email, password: CUSTOMER.password })
    await page.goto('/account/pets')
    await page.waitForLoadState('networkidle')

    // The account pages carry their create action in the page header (`create-pet`), not in a
    // floating button: the old FAB rendered below 600px only, so a laptop had no add control at
    // all. A phone keeps the same labelled header action.
    const add = page.getByTestId('create-pet')
    await expect(
      add,
      'the account create action must exist at 375px'
    ).toBeVisible({ timeout: 15000 })

    // Actionability check: fails if anything intercepts the pointer at the control's centre.
    await add.click({ trial: true })
    await page.context().close()
  })

  test('visible primary controls are at least 44px tall', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: MOBILE.width, height: MOBILE.height })

    // Probe heights of every visible interactive control (audit at 375px: buttons 40px,
    // round 42px, dense-round 33.6px, dense rect 30px, fields 40px).
    const measure = () =>
      page.evaluate(() => {
        const els = Array.from(
          document.querySelectorAll('button, input, select, textarea')
        )
        return els
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return (
              r.width > 0 &&
              r.height > 0 &&
              getComputedStyle(el).visibility !== 'hidden'
            )
          })
          .map((el) => ({
            h: Math.round(el.getBoundingClientRect().height * 10) / 10,
            cls: String(el.className).replace(/\s+/g, ' ').slice(0, 60)
          }))
      })

    // Logged out: the Menu button, the Login button and the credential fields.
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    const loggedOut = await measure()
    expect(loggedOut.length, 'the login view renders controls').toBeGreaterThan(
      0
    )
    for (const control of loggedOut) {
      expect(control.h, `${control.cls} at 375px`).toBeGreaterThanOrEqual(44)
    }

    // Logged in: the round user-menu button.
    await login({ page, email: ADMIN.email, password: ADMIN.password })
    await page.waitForTimeout(1000)
    const loggedIn = await measure()
    expect(loggedIn.length, 'the app renders controls').toBeGreaterThan(0)
    for (const control of loggedIn) {
      expect(control.h, `${control.cls} at 375px`).toBeGreaterThanOrEqual(44)
    }
    await page.context().close()
  })
})

test.describe('sign out from the phone shell', () => {
  test('signing out returns the shell to the Login state', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: MOBILE.width, height: MOBILE.height })
    await login({ page, email: ADMIN.email, password: ADMIN.password })

    // The user menu is the only sign-out affordance in the shell; on a phone it sits in the
    // toolbar, next to the more-menu.
    const userMenu = page
      .locator('.q-header')
      .getByRole('button', { name: 'Account', exact: true })
    await expect(userMenu).toBeVisible({ timeout: 15000 })
    await userMenu.click()
    // The menu's own sign-out row: `/user` carries a second one (`[data-testid="sign-out"]`),
    // so the query names the menu rather than the string (`#q-portal--menu--*`).
    await page
      .locator('#q-portal--menu--1')
      .getByText('Sign out', { exact: true })
      .click()

    // The outcome: the shell is signed out — the menu is gone and the Login entry is back. The
    // sign-out goes through the provider's end-session endpoint, so the shell is re-entered
    // rather than assumed.
    await expect(userMenu).toHaveCount(0, { timeout: 30000 })
    await page.goto('/')
    await expect(page.locator('text=Login').first()).toBeVisible({
      timeout: 30000
    })
    await expect(userMenu).toHaveCount(0, { timeout: 15000 })

    // And a reload does not bring the session back: the saved state is replayed once per tab, and
    // the sign-out cleared what the client held.
    await page.reload()
    await expect(page.locator('text=Login').first()).toBeVisible({
      timeout: 15000
    })
    await expect(userMenu).toHaveCount(0, { timeout: 15000 })
  })
})

/**
 * The shell owns no scroll: a route that widens the document past the viewport makes the
 * phone's layout viewport pan, and the fixed header/footer slide along with the content.
 * Every mobile destination must keep the document at viewport width; a wide data surface
 * (the agenda's 600px canvas) scrolls inside a container it owns instead.
 */
const WIDTH_ROUTES = [
  '/employee/agenda',
  '/employee/overview',
  '/employee/bookings',
  '/employee/pets',
  '/employee/customers',
  '/admin/bookings',
  '/admin/daycare',
  '/admin/occupancy',
  '/admin/configuration',
  '/account'
]

test.describe('no route widens the document at 375px', () => {
  test('every mobile destination keeps its width', async ({ browser }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: MOBILE.width, height: MOBILE.height })
    await login({ page, email: ADMIN.email, password: ADMIN.password })

    const widened: string[] = []
    for (const route of WIDTH_ROUTES) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      // `networkidle` can settle before the SPA has mounted, which makes the
      // hasPage guard below race the render (observed as a false E-stop on a
      // loaded machine). Wait for the page element itself before measuring.
      await page
        .locator('.q-page')
        .first()
        .waitFor({ state: 'attached', timeout: 15000 })
      const measured = await page.evaluate(() => ({
        hasPage: Boolean(document.querySelector('.q-page')),
        scrollWidth: document.scrollingElement!.scrollWidth,
        innerWidth: window.innerWidth
      }))
      expect(
        measured.hasPage,
        `E-stop: ${route} rendered no .q-page — ask, do not assert a negative`
      ).toBe(true)
      if (measured.scrollWidth > measured.innerWidth + 1) {
        widened.push(
          `${route} → ${measured.scrollWidth}px on a ${measured.innerWidth}px viewport`
        )
      }
    }

    expect(
      widened,
      `routes widening the document:\n${widened.join('\n')}`
    ).toEqual([])
  })

  test('the agenda scrolls its canvas inside a container it owns', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: MOBILE.width, height: MOBILE.height })
    await login({ page, email: ADMIN.email, password: ADMIN.password })
    await page.goto('/employee/agenda/2030-01-01')
    await page.waitForLoadState('networkidle')

    const container = await page.evaluate(() => {
      const el = document.querySelector('.agenda-scroll')
      if (!el) return null
      return {
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        tabindex: el.getAttribute('tabindex')
      }
    })
    expect(
      container,
      'E-stop: .agenda-scroll is missing — ask, do not assert a negative'
    ).not.toBe(null)
    expect(
      container!.scrollWidth,
      'the 600px canvas stays wider than the phone'
    ).toBeGreaterThan(container!.clientWidth)
    expect(
      container!.tabindex,
      'the scroll container is keyboard-reachable'
    ).toBe('0')
  })
})
