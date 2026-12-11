import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * An urgent announcement is meant to interrupt the person once, on the landing page
 * (`pages/IndexPage.vue:60` opens one persistent dialog per unseen urgent announcement from
 * `onMounted`). `administrator/announcements.spec.ts` writes announcements and never reloads the
 * home page, so the dialog itself was never exercised: neither its title, nor the acknowledgment
 * that keeps it from interrupting the same account a second time.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const RUN = Date.now()
const urgent = {
  title: `E2E urgent ${RUN}`,
  message: `The kennel is closed tomorrow (e2e ${RUN}).`
}

test('an urgent announcement interrupts the home page once', async ({
  browser
}) => {
  test.setTimeout(180000)
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })

  // Write the announcement through the frame's own create action in the head band — the same dialog
  // the rail FAB opens, and the affordance the restored page owns.
  await page.goto('/admin/announcements')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Add', exact: true }).first().click()
  const dialog = page.locator('.q-dialog').last()
  await expect(dialog).toBeVisible()
  // The form labels its fields with the announcement vocabulary (`en-US.ts:496-506`): Title,
  // Message, Type, Expiration date. It said "Status" while the field is "Type", which hung the
  // locator until the test's ceiling.
  await dialog.getByLabel('Title').fill(urgent.title)
  await dialog.getByLabel('Type').click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: 'Urgent' })
    .click()
  await dialog.getByLabel('Message').fill(urgent.message)
  const [YYYY, MM, DD] = '2040-01-01'.split('-')
  await dialog.getByPlaceholder('DD').first().fill(DD)
  await dialog.getByPlaceholder('MM').first().fill(MM)
  await dialog.getByPlaceholder('YYYY').first().fill(YYYY)
  await dialog.locator('text=Submit').click()

  // The announcement exists before the home page is asked to show it.
  await expect(page.getByText(urgent.message).first()).toBeVisible({
    timeout: 15000
  })

  // The landing page is the three-band frame — the identity strip, the Menu band and the
  // Announcements band — and it interrupts the person with the urgent one.
  await page.goto('/')
  await expect(page.locator('section h2', { hasText: 'Menu' })).toBeVisible({
    timeout: 15000
  })
  await expect(
    page.locator('section h2', { hasText: 'Announcements' })
  ).toBeVisible({ timeout: 15000 })

  const urgentDialog = page.locator('.q-dialog', { hasText: urgent.message })
  await expect(urgentDialog).toBeVisible({ timeout: 30000 })
  await expect(urgentDialog).toContainText(urgent.title)
  await urgentDialog.getByRole('button', { name: 'OK', exact: true }).click()
  await expect(urgentDialog).toHaveCount(0, { timeout: 15000 })

  // Once, not on every visit: the acknowledgment is remembered per account.
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(2000)
  await expect(
    page.locator('.q-dialog', { hasText: urgent.message })
  ).toHaveCount(0, { timeout: 15000 })

  // Clean up: an urgent announcement nobody acknowledged interrupts every later spec that opens
  // the home page, so this one is removed before the test ends.
  await page.goto('/admin/announcements')
  await page.waitForLoadState('networkidle')
  await page
    .getByRole('button', {
      name: `More options — ${urgent.title}`,
      exact: true
    })
    .click()
  await page.locator('.q-menu').last().getByTestId('delete-button').click()
  const confirm = page.locator('.q-dialog').last()
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: 'OK', exact: true }).click()
  await expect(page.getByText(urgent.message)).toHaveCount(0, {
    timeout: 15000
  })
})
