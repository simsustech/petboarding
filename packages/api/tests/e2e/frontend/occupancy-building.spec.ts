import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'
import type { Page } from '@playwright/test'

/**
 * The month calendar counts a day; the band under it says where those pets are. The inventory called
 * the split `missing`: a manager could see a full month and not which building was full.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const asAdministrator = async (page: Page) => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
  if (/administrator/i.test(await roleSwitch.inputValue())) return
  await roleSwitch.click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: 'Administrator', exact: true })
    .first()
    .click()
  await expect(roleSwitch).toHaveValue(/administrator/i, { timeout: 20_000 })
}

test('the occupancy page splits the selected day by building', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/admin/occupancy')
  await page.waitForLoadState('networkidle')
  await asAdministrator(page)
  await page.waitForLoadState('networkidle')

  const band = page.getByTestId('occupancy-by-building')
  await expect(band).toBeVisible({ timeout: 30_000 })
  // Two columns, one per kind of stay, each naming the buildings it counted — and a column with
  // nobody in it states that in a sentence rather than as an empty box.
  await expect(band.getByText('Bookings', { exact: true })).toBeVisible()
  await expect(band.getByText('Daycare', { exact: true })).toBeVisible()
  const lists = band.locator('.q-list')
  expect(await lists.count()).toBe(2)
  for (const list of await lists.all()) {
    const rows = await list.locator('.q-item').count()
    expect(
      rows,
      'each column names at least one building, or says nobody'
    ).toBeGreaterThan(0)
  }
})
