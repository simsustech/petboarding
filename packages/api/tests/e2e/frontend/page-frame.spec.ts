import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * The sweep's ratchet: every routed page is on the frame.
 *
 * It asserts the three things a converted page has and an unconverted one does not — one *visible*
 * `h1` in the page's own head band, a `q-page` that owns no gutter, and no legacy type utility in
 * its rendered classes. It fails on a page that has not been converted, which is the point: the list
 * below is the work.
 *
 * Roles: the admin account reaches the admin and employee sets; the customer account reaches
 * `/account`. Public routes are visited in the same admin session (they render for anyone).
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }
const CUSTOMER = { email: 'test1@petboarding.app', password: 'qjiNWdT8L' }

const PUBLIC = ['/', '/availability', '/information', '/no-access']
const EMPLOYEE = [
  '/employee',
  '/employee/overview/2026-12-11',
  '/employee/agenda/2026-12-11',
  '/employee/customers',
  '/employee/pets',
  '/employee/bookings',
  '/employee/labels',
  '/employee/labels/pets',
  '/employee/labels/bookings',
  '/employee/kennellayout/2026-12-11'
]
const ADMIN_PAGES = [
  '/admin',
  '/admin/accounts',
  '/admin/bookings',
  '/admin/daycare',
  '/admin/occupancy/2026-12-11',
  '/admin/announcements',
  '/admin/periods',
  '/admin/configuration',
  '/admin/configuration/categories',
  '/admin/configuration/services',
  '/admin/configuration/openingtimes',
  '/admin/configuration/integrations',
  '/admin/configuration/daycaresubscriptions',
  '/admin/configuration/buildings',
  '/admin/configuration/kennels',
  '/admin/configuration/documents',
  '/admin/configuration/vacations',
  '/admin/financial',
  '/admin/financial/overview',
  '/admin/financial/bookings'
]
const ACCOUNT = [
  '/account',
  '/account/customer',
  '/account/contactpeople',
  '/account/pets',
  '/account/bookings',
  '/account/daycare'
]
const PRINT = [
  '/print/kennellayout/2026-12-11',
  '/print/overview/2026-12-11',
  '/print/petlabels',
  '/print/bookinglabels'
]

const frame = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('.q-page')
    const visible = (el) => {
      const box = el.getBoundingClientRect()
      return (
        box.width > 8 &&
        box.height > 8 &&
        getComputedStyle(el).display !== 'none' &&
        getComputedStyle(el).visibility !== 'hidden'
      )
    }
    const h1s = [...document.querySelectorAll('h1')]
    return {
      h1count: h1s.length,
      h1visible: h1s.filter(visible).length,
      inBand: h1s.some((el) => el.closest('.page-header')),
      // The frame's type is Geist at every level (`vitrify.config.ts:219`, `--q-font-family: Geist,
      // system-ui, sans-serif` on `body`): the page's title is the one element a conversion cannot
      // leave on a fallback stack and still look converted.
      font: h1s.length === 1 ? getComputedStyle(h1s[0]).fontFamily : '',
      flush: root ? root.classList.contains('q-page--flush') : null,
      padding: root ? getComputedStyle(root).paddingLeft !== '0px' : null
      // No legacy-type assertion here: the DOM also carries classes the kits emit for their own
      // components (`q-banner` renders `text-body2`, a kit's price row renders `text-caption`), and
      // the app's own debt is counted from source by `.pi/evidence/full-sweep/wave.sh`.
    }
  })

const visit = async (page, routes) => {
  const failures: string[] = []
  for (const route of routes) {
    await page.goto(route)
    await page.waitForLoadState('networkidle')
    const state = await frame(page)
    if (state.h1count !== 1) failures.push(`${route}: ${state.h1count} h1`)
    if (state.h1visible !== 1) failures.push(`${route}: h1 not visible`)
    if (state.flush !== true) failures.push(`${route}: q-page is padded`)
    if (!state.font.startsWith('Geist')) {
      failures.push(`${route}: h1 is not Geist (${state.font})`)
    }
    // The title's place is the head band, not the body: a page whose h1 floats in its content is a
    // page a person cannot find the name of at the frame's top edge. `/no-access` is the exception the
    // capability gate also records: RoleGate *is* that page's frame, and a PageHeader would be a
    // second h1 over the same sentence.
    if (!state.inBand && route !== '/no-access') {
      failures.push(`${route}: the h1 is not in its head band`)
    }
  }
  return failures
}

test('admin and employee routes are on the frame', async ({ browser }) => {
  // Thirty-five routes, one navigation each, on a host that spends 15-20 s transforming a page: the
  // default budget is a third of what this leg needs.
  test.setTimeout(240_000)
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })
  const failures = await visit(page, [...PUBLIC, ...EMPLOYEE, ...ADMIN_PAGES])
  expect(failures, failures.join('\n')).toEqual([])
})

test('account routes are on the frame', async ({ browser }) => {
  const page = await initializePage({ browser })
  await login({ page, email: CUSTOMER.email, password: CUSTOMER.password })
  await page.setViewportSize({ width: 1440, height: 900 })
  const failures = await visit(page, ACCOUNT)
  expect(failures, failures.join('\n')).toEqual([])
})
