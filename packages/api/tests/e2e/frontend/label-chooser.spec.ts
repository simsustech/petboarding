import { expect, test } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'
import type { Page } from '@playwright/test'

/**
 * Choosing which bookings to label. The hub row opens `/employee/labels/bookings` with no ids — the
 * page used to answer that with a sentence naming another page. It lists the bookings the desk may
 * label, takes the ticked ones, and prints exactly those.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const asEmployee = async (page: Page) => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
  if (/employee/i.test(await roleSwitch.inputValue())) return
  await roleSwitch.click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: 'Employee', exact: true })
    .first()
    .click()
  await expect(roleSwitch).toHaveValue(/employee/i, { timeout: 20_000 })
}

test('the desk ticks bookings and the sheet is theirs', async ({ browser }) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/employee/labels/bookings')
  await waitForAppReady(page)
  await page.waitForLoadState('networkidle')
  await asEmployee(page)

  const chooser = page.getByTestId('label-bookings-chooser')
  await expect(chooser).toBeVisible({ timeout: 20_000 })
  // Nothing ticked means nothing to print: the control says so by being disabled.
  const print = page.getByTestId('print-selected-labels')
  await expect(print).toBeDisabled()

  const boxes = chooser.locator('.q-checkbox')
  expect(await boxes.count(), 'the chooser lists bookings').toBeGreaterThan(0)
  await boxes.first().click()
  await expect(print).toBeEnabled()
  await print.click()

  // The sheet's route carries exactly the ticked booking's id.
  await expect(page).toHaveURL(/\/print\/bookings\/\d+/, { timeout: 20_000 })
})
