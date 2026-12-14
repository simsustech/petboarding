import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

// One request per leg, named by the comment that is its fixture. `Date.now()` keeps two runs from
// answering each other's rows.
const now = Date.now()
const commentA = `approve ${now}`
const commentB = `reply ${now}`
const commentC = `reject ${now}`
const commentD = `standby ${now}`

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

/**
 * Take one request at the desk, so this file's fixtures are its own.
 *
 * The file used to act on the seed's pending requests by position ("the first request", then
 * "booking #8"). A shard consumes them: the queue was empty by the time this file ran, and the same
 * legs passed alone and failed in a run. A request the file creates cannot be consumed by a neighbour.
 */
const createRequest = async (comment: string) => {
  await page.goto('/employee/customers/2')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Add booking' }).click()

  const dialog = page.locator('.q-dialog:visible')
  await expect(dialog).toBeVisible({ timeout: 20_000 })

  // A range is two clicks: a day, then a day in the next month.
  const calendar = dialog.locator('.q-date')
  await calendar
    .locator('.q-date__calendar-item--in .q-btn:not([disabled])')
    .first()
    .click()
  await calendar
    .locator('.q-date__navigation > div:nth-child(3) > .q-btn')
    .click()
  await calendar
    .locator('.q-date__calendar-item--in .q-btn:not([disabled])')
    .first()
    .click()

  await dialog.getByRole('combobox', { name: 'Pets', exact: true }).click()
  await page.locator('.q-menu:visible').getByRole('option').first().click()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)

  // The times are required: a booking without them leaves the dialog open with "Field is required".
  for (const [label, value] of [
    ['Start time*', 'Morning'],
    ['End time*', 'Evening']
  ] as const) {
    await page.getByLabel(label).click()
    await page.waitForTimeout(400)
    const option = page
      .locator('.q-menu:visible')
      .getByRole('option', { name: value })
    if (await option.count()) await option.first().click()
    await page.waitForTimeout(300)
  }

  await dialog.getByLabel('Comments').fill(comment)
  await dialog.locator('text=Submit').click()
  await expect(page.locator('.q-dialog:visible')).toHaveCount(0, {
    timeout: 20_000
  })

  // It lands in the queue, named by its comment.
  await page.goto('/admin/bookings')
  await page.waitForLoadState('networkidle')
  const row = page
    .locator('.q-expansion-item')
    .filter({ hasText: comment })
    .first()
  await expect(row).toBeVisible({ timeout: 20_000 })
  return row
}

test.describe('Booking approve/reject', async () => {
  test('Approve a pending booking', async () => {
    const bookingItem = await createRequest(commentA)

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

    // A third request of this file's own: the two above are answered, and the seed's queue is not a
    // fixture a shard can promise.
    const bookingItem = await createRequest(commentC)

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

    // The request this file answered last, whatever customer it belongs to. Naming booking #8 by
    // hand made the leg depend on how many of the seed's requests the legs above (and the rest of
    // the shard) had already consumed — it passed alone and failed in a run.
    const bookingItem = await createRequest(commentB)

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
    // This file's own fourth request: the leg asserts about a row it can name, not about however
    // many other requests happen to be pending in the same database.
    const bookingItem = await createRequest(commentD)

    await bookingItem.locator('[data-testid="booking-approval-button"]').click()
    await page.getByText('Place booking on reserve list').click()

    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 10000 })
    await dialog.locator('button').filter({ hasText: 'Send' }).click()
    await expect(dialog).not.toBeVisible({ timeout: 15000 })

    // The outcome the applicant cares about: this request is no longer waiting for an answer.
    await expect(
      page.locator('.q-expansion-item').filter({ hasText: commentD })
    ).toHaveCount(0, { timeout: 15_000 })

    // And it is on the reserve list the status filter shows — a fresh read of the API state.
    await page.goto('/admin/bookings')
    await page.waitForLoadState('networkidle')
    await page.getByLabel('Search').click()
    await page.locator('.q-menu:visible').getByLabel('Status').click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: 'Reserve list' })
      .click()

    await expect(
      page.locator('.q-expansion-item').filter({ hasText: commentD }).first()
    ).toBeVisible({ timeout: 20_000 })
  })
})
