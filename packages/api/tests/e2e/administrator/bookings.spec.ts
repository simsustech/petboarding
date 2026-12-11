import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, email, password })
  // Signed out, the rail renders Home only; a signed-in role renders its own set.
  await expect
    .poll(() => page.locator('.q-drawer .q-item').count(), {
      message: 'the navigation rail renders the active role destinations'
    })
    .toBeGreaterThan(1)
})

test.describe('Booking approve/reject', async () => {
  test('Approve a pending booking', async () => {
    await page.goto('admin/bookings')
    await page.waitForLoadState('networkidle')

    // The first request in the pending queue, whatever customer it belongs to: a name written
    // here by hand went stale when the seed's future-dated requests moved (the admin list does not
    // print the owner on the row's own line — `BookingItemContent.vue:21-40`).
    const bookingItem = page.locator('.q-expansion-item').first()

    const approvalButton = bookingItem.locator(
      '[data-testid="booking-approval-button"]'
    )
    await expect(approvalButton).toBeVisible({ timeout: 5000 })
    await approvalButton.click()

    // Click "Approve booking" in the opened menu
    await page.getByText('Approve booking').click()

    // Wait for the responsive dialog to appear with the email editor
    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 10000 })

    // Click Send to approve the booking
    await dialog.locator('button').filter({ hasText: 'Send' }).click()

    // Wait for dialog to close after successful mutation
    await expect(dialog).not.toBeVisible({ timeout: 15000 })
  })

  test('Reject a pending booking', async () => {
    await page.goto('admin/bookings')
    await page.waitForLoadState('networkidle')

    // Booking #5 (PENDING, customer "firstName5", CURRENT_YEAR dates) — visible after approve test
    const bookingItem = page
      .locator('.q-expansion-item')

      .first()
    await expect(bookingItem).toBeVisible({ timeout: 5000 })

    const approvalButton = bookingItem.locator(
      '[data-testid="booking-approval-button"]'
    )
    await expect(approvalButton).toBeVisible({ timeout: 5000 })
    await approvalButton.click()

    // Click "Reject booking" in the opened menu
    await page.getByText('Reject booking').click()

    // Wait for the responsive dialog to appear
    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 10000 })

    // Click Send to reject the booking
    await dialog.locator('button').filter({ hasText: 'Send' }).click()

    // Wait for dialog to close after successful mutation
    await expect(dialog).not.toBeVisible({ timeout: 15000 })
  })

  test('Replying to a pending booking keeps it on the request list', async () => {
    await page.goto('admin/bookings')
    await page.waitForLoadState('networkidle')

    // Booking #8 (PENDING, pet "name2", CURRENT_YEAR dates) — the approve/reject tests above
    // consume the two name5 bookings, so this is the request that still needs an answer.
    const bookingItem = page
      .locator('.q-expansion-item')
      .filter({ hasText: 'name2' })
      .first()
    await expect(bookingItem).toBeVisible({ timeout: 5000 })

    await bookingItem.locator('[data-testid="booking-approval-button"]').click()
    await page.getByText('Reply to booking').click()

    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 10000 })
    // The dialog carries the booking's own template, so a person can send it as it stands.
    await expect(dialog.locator('.q-editor')).toBeVisible()

    await dialog.locator('button').filter({ hasText: 'Send' }).click()

    // A reply changes no status: the request stays on the list, and the dialog closing is the
    // API having accepted the send (a refused send keeps the dialog open).
    await expect(dialog).not.toBeVisible({ timeout: 15000 })
    await expect(bookingItem).toBeVisible()
    await expect(
      bookingItem.locator('[data-testid="booking-item-status-pending"]')
    ).toBeVisible()
  })

  test('A standby booking leaves the request list and lands on the reserve list', async () => {
    await page.goto('admin/bookings')
    await page.waitForLoadState('networkidle')

    const bookingItem = page
      .locator('.q-expansion-item')
      .filter({ hasText: 'name2' })
      .first()
    await expect(bookingItem).toBeVisible({ timeout: 5000 })

    await bookingItem.locator('[data-testid="booking-approval-button"]').click()
    await page.getByText('Place booking on reserve list').click()

    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 10000 })
    await dialog.locator('button').filter({ hasText: 'Send' }).click()
    await expect(dialog).not.toBeVisible({ timeout: 15000 })

    // The outcome the applicant cares about: the request is no longer waiting for an answer.
    await expect(
      page.locator('.q-expansion-item').filter({ hasText: 'name2' })
    ).toHaveCount(0, { timeout: 15000 })

    // And it is on the reserve list the status filter shows — a fresh read of the API state.
    await page.goto('admin/bookings')
    await page.waitForLoadState('networkidle')
    await page.getByLabel('Search').click()
    await page.locator('.q-menu:visible').getByLabel('Status').click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: 'Reserve list' })
      .click()

    const standbyItem = page
      .locator('.q-expansion-item')
      .filter({ hasText: 'name2' })
      .first()
    await expect(standbyItem).toBeVisible({ timeout: 15000 })
    await expect(
      standbyItem.locator('[data-testid="booking-item-status-standby"]')
    ).toBeVisible()
  })
})
