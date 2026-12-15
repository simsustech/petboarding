import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'
import type { Page } from '@playwright/test'

/**
 * The frame's second column says what the screen needs. On one customer's record that is what the
 * record holds — the pets and the open bookings — which the page itself does not list; on any other
 * screen the shell's own list stays, so the column is never a second copy of the page.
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

test('a customer record contributes its own context column', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  // A seeded record by its own id: the search-first list is another spec's subject, and the id is
  // the same fixture the visibility spec reads.
  await page.goto('/admin/customers/2')
  await page.waitForLoadState('networkidle')

  // The frame names the column with its own title ("Needs you"), which is what a person reads.
  const context = page.getByRole('complementary', { name: /needs you/i })
  await expect(context).toBeVisible({ timeout: 20_000 })
  // The column lists the record's pets as links to their own records, and its bookings under their
  // own heading — the facts the record's band does not carry.
  const petLink = context.locator('a[href^="/employee/pets/"]').first()
  await expect(petLink).toBeVisible({ timeout: 20_000 })
  await expect(context.getByText('Bookings', { exact: true })).toBeVisible({
    timeout: 20_000
  })

  // A screen that names no context keeps the shell's list: the same column, a different body.
  await page.goto('/admin/accounts')
  await page.waitForLoadState('networkidle')
  await expect(context.locator('a[href^="/employee/pets/"]')).toHaveCount(0)
})
