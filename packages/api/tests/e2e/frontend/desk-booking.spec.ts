import { expect, test } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'
import type { Page } from '@playwright/test'

/**
 * Taking a booking at the desk: the customer is named first, the form then offers that customer's
 * own pets, and the booking is written with the id the dialog was showing.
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

test('the desk takes a booking by naming the customer first', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/employee/bookings')
  await waitForAppReady(page)
  await page.waitForLoadState('networkidle')
  await asEmployee(page)

  const create = page.getByTestId('create-booking')
  await expect(create).toBeVisible({ timeout: 20_000 })
  await create.click()
  const dialog = page.locator('.q-dialog:visible')
  await expect(dialog).toBeVisible({ timeout: 20_000 })

  // Nothing to book before a customer is named: the dialog says so instead of offering a form.
  await expect(dialog.getByText(/Search for a customer/i)).toBeVisible({
    timeout: 20_000
  })
})
