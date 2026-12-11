import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * `/admin/financial/overview` groups the unpaid bookings of the last 90 days; with
 * none (the seeded state) the page read as broken rather than empty, so it now says
 * why the list is empty.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

test('financial overview explains an empty list', async ({ browser }) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })

  await page.goto('/admin/financial/overview')
  await page.waitForLoadState('networkidle')

  // The session-creation redirect settles on `/user`; navigating before it lands gets
  // overridden by the app's own push, so wait for the route to stick first.
  await expect(page).toHaveURL(/financial\/overview/, { timeout: 10000 })
  await page.waitForTimeout(2000)

  // The page keeps its own header ...
  await expect(page.getByText('Unpaid bookings of last 90 days.')).toBeVisible()
  // ... and says why the list is empty.
  await expect(
    page.getByText('No unpaid bookings in the last 90 days.')
  ).toBeVisible()
})

test('the invoiced bookings list states its result and its filters', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })

  await page.goto('/admin/financial/bookings')
  await page.waitForLoadState('networkidle')
  await expect(page).toHaveURL(/financial\/bookings/, { timeout: 10000 })
  await page.waitForTimeout(2000)

  // The page names what it lists and the period it lists it for.
  await expect(page.locator('.page-header h1')).toHaveText('Bookings')
  await expect(page.locator('.page-header')).toContainText('Financial')

  // This stack configures no invoice provider, so no booking carries an invoice and the list is
  // empty. What the page owes a person either way is a stated answer: the table with its total
  // row, or the reason the list is empty and the way out of the filters.
  if (await page.locator('tbody tr').count()) {
    await expect(page.locator('tbody tr').first()).toBeVisible()
    // The band's summary row is the fact the page exists for: what these bookings are worth.
    await expect(page.locator('text=Total:')).toBeVisible()
  } else {
    await expect(page.getByText('No results')).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Clear filters' })
    ).toBeVisible()
  }
  // Never a blank band: an empty list is a page state, not nothing.
  await expect(page.locator('.page-header')).toBeVisible()

  // The filters the list narrows by: a customer and a date range.
  await page.getByLabel('Search').click()
  const menu = page.locator('.q-menu:visible')
  await expect(menu.getByText('Customer', { exact: true })).toBeVisible()
  await expect(menu.getByText('From', { exact: true })).toBeVisible()
  await expect(menu.getByText('Until', { exact: true })).toBeVisible()
})
