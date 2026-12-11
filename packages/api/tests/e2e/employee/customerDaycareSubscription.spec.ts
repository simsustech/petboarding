import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, email, password })
  // The restored shell: the rail rests expanded — its destinations are the rows of a grouped list
  // (MainLayout.vue:69-101), not the icons of a mini rail — and the frame's second column exists
  // (MainLayout.vue:113-130) at this desktop width.
  await expect
    .poll(() => page.locator('.raster-rail__dest').count(), {
      message: 'the expanded rail renders the active role destinations',
      timeout: 15000
    })
    .toBeGreaterThan(1)
  await expect(page.locator('.raster-rail__group').first()).toBeVisible()
  await expect(page.locator('.q-drawer--right')).toHaveCount(1)
})

test.describe('Customer daycare subscription', async () => {
  test('Edit expiration date', async () => {
    await page.goto('/employee/customers/1')
    await page.waitForLoadState('networkidle')

    // Toggle "show all" to ensure the subscription is visible
    const showAllToggle = page.getByLabel('Show all')
    if (await showAllToggle.isVisible()) {
      await showAllToggle.click()
    }

    // Open the more options menu
    await page
      .locator('[data-testid="daycare-subscription-more-button"]')
      .first()
      .click()

    // Click the edit button inside the menu
    await page
      .locator('[data-testid="daycare-subscription-edit-button"]')
      .first()
      .click()

    // Wait for the dialog to appear
    const dialog = page.locator('.q-dialog')
    await expect(dialog).toBeVisible()

    // Change the expiration date
    const newExpirationDate = '2030-12-31'
    await page.getByLabel('Expiration date').fill(newExpirationDate)

    // Submit the form
    await dialog.locator('text=Submit').click()

    // Wait for dialog to close
    await expect(dialog).not.toBeVisible()

    // Verify the new date appears (date format is locale-dependent, check for year)
    await expect(page.getByText('2030')).toBeVisible()
  })
})
