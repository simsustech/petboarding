import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

/** The seeded approved daycare date this file reads: 2024-02-02 belongs to customer 2's pet. */
const SEEDED_PET = 'name2'
const SEEDED_MONTH = 'February 2024'

let page: Page

test.describe.configure({ mode: 'serial' })

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The queue row of the request this file created, by the comment that names it. */

test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000)
  page = await initializeAndLogin({
    browser,
    email: ADMIN.email,
    password: ADMIN.password
  })
  await page.setViewportSize({ width: 1440, height: 900 })

  // The administrator holds both roles, and the *active* role decides the rail: the replayed
  // session left "Employee" active, and `/admin/*` would then answer No access.
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if (
    (await roleSwitch.count()) &&
    !/administrator/i.test(await roleSwitch.inputValue())
  ) {
    await roleSwitch.click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: 'Administrator', exact: true })
      .first()
      .click()
    await expect(roleSwitch).toHaveValue(/administrator/i, { timeout: 20_000 })
  }
})

test.describe('The daycare month', () => {
  test('a daycare date hands its pets to the pet index', async () => {
    test.setTimeout(180_000)

    // The board opens on the day the URL names (`/admin/daycare/:date?`), so a date thirty months
    // back is one navigation instead of thirty `Previous` clicks.
    await page.goto('/admin/daycare/2024-02-02')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    // The status is the page's context (`DaycarePage.vue:7-15`); the approved dates are the ones
    // a person reads the day's pets from.
    await page.getByLabel('Status').click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: 'Approved' })
      .click()

    const title = page.getByText(/Daycare - \w+ \d{4}/).first()
    await expect(title).toHaveText(/February 2024/, { timeout: 20_000 })

    // The chip is the date, and its own context menu is the way to the pets that day holds.
    const chip = page.locator('.q-chip').filter({ hasText: SEEDED_PET }).first()
    await expect(chip).toBeVisible({ timeout: 20_000 })
    await chip.click({ button: 'right' })

    const menu = page.locator('.q-menu:visible')
    await expect(menu).toBeVisible({ timeout: 20_000 })
    await menu.getByText('Open pets', { exact: true }).click()

    await page.waitForURL(/\/employee\/pets\/\d+/, { timeout: 20_000 })
    await expect(page.locator('.page-header h1')).toBeVisible({
      timeout: 20_000
    })
  })
})
