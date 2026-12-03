import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * Nav drift: a navigation item once pointed at `/admin/vacations`, which no route
 * defines. The configuration children now live on the hub page rather than in the
 * drawer, so the guard follows the link where it is rendered today.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

test('the configuration hub links Vacations at the route that exists', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })

  // The configuration children are no longer drawer entries: they are the hub page's
  // own list (the rail carries one Configure destination). The guard is unchanged —
  // a nav link must point at a route that exists — so it reads the hub's list now.
  await page.goto('/admin/configuration')
  await page.waitForLoadState('networkidle')

  const vacationsItem = page
    .locator('a.q-item, a[href="/admin/configuration/vacations"]')
    .filter({ hasText: 'Vacations' })
    .first()
  await expect(vacationsItem).toHaveAttribute(
    'href',
    '/admin/configuration/vacations'
  )

  await vacationsItem.click()
  await expect(page).toHaveURL(/\/admin\/configuration\/vacations$/)
  // The 404 page is the failure mode this guards against.
  await expect(page.locator('.q-page')).not.toContainText('404')
})
