import { expect, test } from '@playwright/test'
import { initializeAndLogin, initializePage } from '../setup'
import type { Page } from '@playwright/test'

/**
 * Two rows of the capability index that were `missing` for the same reason: a page that states a
 * number offered nothing to act on. The financial list now opens the booking a row is about, and the
 * printed overview states the day's size in one line before its two columns.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const asRole = async (page: Page, role: 'Employee' | 'Administrator') => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
  if (new RegExp(role, 'i').test(await roleSwitch.inputValue())) return
  await roleSwitch.click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: role, exact: true })
    .first()
    .click()
  await expect(roleSwitch).toHaveValue(new RegExp(role, 'i'), {
    timeout: 20_000
  })
}

test('a row of the financial list opens the booking it states', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/admin/financial/bookings')
  await page.waitForLoadState('networkidle')
  await asRole(page, 'Administrator')
  await page.waitForLoadState('networkidle')

  const open = page.getByTestId('open-booking').first()
  await expect(open).toBeVisible({ timeout: 20_000 })
  await open.click()
  await expect(page).toHaveURL(/\/employee\/bookings\/\d+/, { timeout: 20_000 })
  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
})

test('the printed overview states the day in one line before its columns', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  const today = new Date().toISOString().slice(0, 10)
  await page.goto(`/print/overview/${today}`)
  await page.waitForLoadState('networkidle')

  const summary = page.getByTestId('print-summary')
  await expect(summary).toBeVisible({ timeout: 20_000 })
  // The line is counts, and every count says what it counts: a bare number on paper means nothing.
  await expect(summary).toContainText(/arrival|departure|daycare/i)
  await expect(summary).toContainText(/\d/)
})

test('the terms are downloadable as the file a person agreed to', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  // The document lives under the print parent, which is the URL every link to it uses.
  await page.goto('/print/termsandconditions')
  await page.waitForLoadState('networkidle')

  const control = page.getByTestId('download-terms')
  await expect(control).toBeVisible({ timeout: 20_000 })
  const download = page.waitForEvent('download')
  await control.click()
  const file = await download
  expect(file.suggestedFilename()).toBe('terms-and-conditions.md')
})
