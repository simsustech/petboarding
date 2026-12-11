import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * Every configuration screen is one frame. Buildings was the only converted page when this spec was
 * written; the rest were hand-copied approximations — a padding `q-page`, a toolbar with a disabled
 * search button, no heading, a `@create` on an element that emits nothing. The guards below are the
 * frame's guards, checked on every route rather than on one, because the copies drifted one at a
 * time and a page that is left behind is invisible until someone opens it.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

/** Every CRUD screen that renders through `ResourceScreen`, with the `h1` it must state. */
const ROUTES: [route: string, title: string][] = [
  ['/admin/configuration/categories', 'Categories'],
  ['/admin/configuration/services', 'Services'],
  ['/admin/configuration/openingtimes', 'Opening times'],
  ['/admin/configuration/daycaresubscriptions', 'Daycare subscriptions'],
  ['/admin/configuration/buildings', 'Buildings'],
  ['/admin/configuration/kennels', 'Kennels'],
  ['/admin/configuration/vacations', 'Vacations'],
  ['/admin/periods', 'Periods'],
  ['/admin/announcements', 'Announcements']
]

test('every configuration screen owns one visible h1 and no page padding', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })

  for (const [route, title] of ROUTES) {
    await page.goto(route)
    await page.waitForLoadState('networkidle')

    // The head band owns the page's identity, and the shell does not name it a second time.
    await expect(page.locator('.page-header h1'), route).toHaveText(title)
    await expect(page.locator('h1'), `${route} renders one h1`).toHaveCount(1)

    // The frame's own rule: the page owns no gutter class, the band does.
    const frame = await page.evaluate(() => {
      const el = document.querySelector('.q-page')
      if (!el) return null
      return {
        flush: el.classList.contains('q-page--flush'),
        padding:
          getComputedStyle(el).paddingLeft !== '0px' ||
          getComputedStyle(el).paddingRight !== '0px',
        band: Boolean(el.querySelector('.page-header'))
      }
    })
    expect(frame, `${route} renders a q-page`).not.toBeNull()
    expect(frame!.flush, `${route} q-page carries q-page--flush`).toBe(true)
    expect(frame!.padding, `${route} q-page owns no gutter`).toBe(false)
    expect(frame!.band, `${route} opens with the head band`).toBe(true)

    // A page that still carries the old vocabulary has not been converted. Counted from source,
    // not from the DOM: a kit's own components emit `text-body2`/`text-caption` for their internals
    // (the daycare screen's info banner is one), and that debt belongs to the kit.
  }
})

test('the head band creates through the entity dialog', async ({ browser }) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })

  for (const route of [
    '/admin/configuration/categories',
    '/admin/configuration/kennels'
  ]) {
    await page.goto(route)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(page.locator('.q-dialog'), route).toBeVisible()
    await page.keyboard.press('Escape')
  }
})

test('a failed request renders the error state with a retry', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.route('**/trpc/**', (route) => route.abort())
  await page.goto('/admin/configuration/categories')
  await page.waitForLoadState('networkidle')

  // Not an empty list: the page says what happened and offers the way out.
  await expect(
    page.getByText(/could not load|Failed to fetch/i).first()
  ).toBeVisible()
  await expect(page.getByRole('button', { name: /retry/i })).toBeVisible()
})
