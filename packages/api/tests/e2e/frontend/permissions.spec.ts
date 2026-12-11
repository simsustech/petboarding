import { test, expect, type Page } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * The rail and the API agree on who may work the front desk. `manager` and `intern` read the
 * employee set in `navigation/destinations.ts:39` and the router sends them to `/employee`
 * (`router/index.ts:33-38`); `employeeProcedure` answers the same three roles
 * (`packages/api/src/trpc/index.ts`). A manager who sees the UI and gets UNAUTHORIZED is the
 * defect this file pins, and so is a print sheet that any signed-in role may open.
 */

const MANAGER = { email: 'manager@petboarding.app', password: 'qjiNWdT8L' }
// `test1` holds administrator+employee in the seed, so it is staff: the customer this spec needs
// is the account with no roles at all.
const CUSTOMER = { email: 'test2@petboarding.app', password: 'qjiNWdT8L' }

/** Every `/trpc/employee.*` response the page draws, split by outcome. */
const trackEmployeeTraffic = (page: Page) => {
  const unauthorized: string[] = []
  page.on('response', (res) => {
    const url = res.url()
    if (!url.includes('/trpc/employee.')) return
    if (res.status() === 401) unauthorized.push(url)
  })
  return { unauthorized }
}

test.describe('role gates', () => {
  test('a manager reaches the employee pages it is offered', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    const { unauthorized } = trackEmployeeTraffic(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await login({ page, email: MANAGER.email, password: MANAGER.password })

    // The rail offers the front desk, not a blank shell.
    await expect
      .poll(() => page.locator('.q-drawer .q-item').count(), {
        message: 'a manager sees the employee destinations in the rail'
      })
      .toBeGreaterThan(1)

    await page.goto('/employee/overview/2024-01-02')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1500)

    // The page answers instead of refusing: the failure used to be UNAUTHORIZED on every query.
    await expect(
      page.locator('.q-notification', { hasText: 'UNAUTHORIZED' }),
      '/employee/overview must not raise an UNAUTHORIZED toast for a manager'
    ).toHaveCount(0)
    expect(
      unauthorized,
      'no /trpc/employee.* response may be 401 for a manager'
    ).toEqual([])

    // An administrator-only area is still refused, on a named gate rather than a blank page.
    await page.goto('/admin/bookings')
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveURL(/.*no-access/)
  })

  test('a print sheet is staff-only', async ({ browser }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: 1440, height: 900 })
    await login({ page, email: CUSTOMER.email, password: CUSTOMER.password })

    await page.goto('/print/overview/2024-01-02')
    await page.waitForLoadState('networkidle')
    await expect(
      page,
      '/print/* carries the same role gate as the staff routes'
    ).toHaveURL(/.*no-access/)
  })
})
