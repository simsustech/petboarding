import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

// import { format } from 'date-fns'
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const CURRENT_YEAR = new Date().getFullYear()

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

let page: Page

/** The pet of the administrator's own customer profile (customer 6, pet 6). */
const ADMIN_PET = 'Buddy'

/** The customer form's and the admin month's own month control. */
const NEXT_MONTH = /^Next/

/**
 * Ask for one daycare date through the customer page, `dayIndex` enabled days into the month its
 * calendar opens on, and report how many months the board had to advance to find that day. The
 * administrator's own customer is used because the seeded pending dates are in 2024 while the
 * admin's daycare view shows the current month — and a bulk action on a date nobody is looking at
 * proves nothing.
 *
 * Different calls use different days: asking twice for one date merges the request into the first
 * one (`createOrUpdateDaycareDates`), so there would be nothing new to act on.
 */
const requestDaycareDate = async (dayIndex: number) => {
  await page.goto('/account/daycare')
  await page.waitForLoadState('networkidle')

  const fab = page.getByTestId('create-daycare')
  await expect(fab).toBeEnabled({ timeout: 15000 })
  await page
    .locator('.q-loading__backdrop')
    .waitFor({ state: 'detached', timeout: 15000 })
    .catch(() => {})
  await fab.click({ force: true })

  // The administrator's profile has two pets; every date this helper asks for belongs to one pet,
  // so one chip name identifies the whole fixture.
  await page.locator('.q-dialog .q-select').first().click()
  await page.getByRole('option', { name: ADMIN_PET, exact: true }).click()
  await page.keyboard.press('Escape')

  await page
    .getByRole('checkbox', { name: /terms and conditions/i })
    .last()
    .check()

  const day = page.locator(
    '.q-dialog .q-calendar-month__day button:not([disabled])'
  )
  await expect
    .poll(async () => await day.count(), { timeout: 20000 })
    .toBeGreaterThan(0)

  let months = 0
  while ((await day.count()) <= dayIndex && months < 3) {
    await page
      .locator('.q-dialog')
      .getByRole('button', { name: NEXT_MONTH })
      .click()
    months += 1
    await page.waitForTimeout(1500)
    await expect
      .poll(async () => await day.count(), { timeout: 20000 })
      .toBeGreaterThan(0)
  }
  expect(
    await day.count(),
    'E-stop: the daycare month has too few open days to pick a unique one'
  ).toBeGreaterThan(dayIndex)

  await day.nth(dayIndex).click()

  const submit = page.getByRole('button', { name: /Add daycare/ }).last()
  await expect(submit).toBeEnabled({ timeout: 15000 })
  await submit.click()
  await expect(page.locator('text=Daycare dates added').last()).toBeVisible({
    timeout: 15000
  })

  return months
}

/** The day-care month for `status`, advanced `months` months to match the requested dates. */
const openDaycareMonth = async (
  status: 'Pending' | 'Approved' | 'Rejected' | 'Reserve list',
  months: number
) => {
  await page.goto('/admin/daycare')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('Status').click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: status })
    .click()

  for (let step = 0; step < months; step++) {
    await page.getByRole('button', { name: NEXT_MONTH }).click()
    await page.waitForTimeout(1500)
  }
}

/**
 * Bulk-act on one requested date and measure where it landed: the chip leaves the month it was
 * pending in and appears in the month of the status the action implies.
 */
const bulkAct = async (
  action: 'Approve dates' | 'Reject dates' | 'Dates on reserve list',
  landedStatus: 'Approved' | 'Rejected' | 'Reserve list',
  dayIndex: number
) => {
  const months = await requestDaycareDate(dayIndex)

  await openDaycareMonth('Pending', months)
  const pendingChips = page.locator('.q-chip', { hasText: ADMIN_PET })
  await expect
    .poll(async () => await pendingChips.count(), { timeout: 15000 })
    .toBeGreaterThan(0)
  const pendingBefore = await pendingChips.count()

  // The chip is the selection: one click selects that date, and the band then offers the action.
  await pendingChips.first().click()
  await expect(page.locator('text=dates selected')).toBeVisible({
    timeout: 10000
  })
  await page.getByRole('button', { name: action }).click()
  await page.getByRole('button', { name: 'OK', exact: true }).click()

  // The outcome: the date is no longer pending.
  await expect
    .poll(async () => await pendingChips.count(), { timeout: 20000 })
    .toBe(pendingBefore - 1)

  await openDaycareMonth(landedStatus, months)
  const landedChips = page.locator('.q-chip', { hasText: ADMIN_PET })
  await expect
    .poll(async () => await landedChips.count(), { timeout: 15000 })
    .toBeGreaterThan(0)
}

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

test.describe('Accounts', async () => {
  test('Search account', async () => {
    await page.goto('/admin/accounts')
    await page.waitForLoadState('networkidle')

    await page.getByTestId('search-button').click()

    await page.getByLabel('Email').click()
    await page.getByLabel('Email').fill('admin@petboarding.app')

    await expect(page.locator(`text=admin@petboarding.app`)).toBeVisible()
  })
})

test.describe('Bookings', async () => {
  test('Check bookings', async () => {
    await page.goto('admin/bookings')
    await page.waitForLoadState('networkidle')

    // The queue is another spec's fixture too: by the time this file runs, `bookings.spec` may
    // have answered every pending request. What this test proves is that the back office states
    // the answer either way — rows carrying the facts a person reads before replying, or the
    // sentence that says there is nothing to answer.
    const rows = page.locator('.q-expansion-item')
    // An answered queue renders the page's own empty state (`PageState`, `BookingsPage.vue:61`) —
    // the band is the populated shape, so the frame assertion is "the page states one of the two".
    await expect(
      page
        .locator('.q-expansion-item, .page-state__message, section h2')
        .first()
    ).toBeVisible({ timeout: 10_000 })
    if ((await rows.count()) > 0) {
      const row = rows.first()
      await expect(row).toContainText(/pending|standby/i)
      await expect(row).toContainText(/\d{4}/)
    } else {
      await expect(
        page.locator('.page-state__message').first(),
        'a queue with nothing pending states it'
      ).toBeVisible({ timeout: 10_000 })
    }
  })
})
test.describe('Occupancy', async () => {
  test('Check booking occupancy', async () => {
    await page.goto(`admin/occupancy/2024-01-01`)
    await page.waitForLoadState('networkidle')

    await page.getByText(`2024/01/01`).isVisible()
    await expect(
      page
        .locator('div:nth-child(2) > .q-calendar-month__day--content > .column')
        .first()
    ).toHaveText('1 + 0')
  })

  test('Check daycare occupancy', async () => {
    await page.goto(`admin/occupancy/2024-02-01`)
    await page.waitForLoadState('networkidle')

    await page.getByText(`2024/02/01`).isVisible()
    await expect(
      page
        .locator('div:nth-child(5) > .q-calendar-month__day--content > .column')
        .first()
    ).toHaveText('0 + 1')
  })
})

test.describe('Daycare confirmations in bulk', () => {
  test('approving one requested date moves it into the approved month', async () => {
    test.setTimeout(180000)
    await bulkAct('Approve dates', 'Approved', 0)
  })

  test('rejecting one requested date moves it into the rejected month', async () => {
    test.setTimeout(180000)
    await bulkAct('Reject dates', 'Rejected', 1)
  })

  test('placing one requested date on the reserve list moves it there', async () => {
    test.setTimeout(180000)
    await bulkAct('Dates on reserve list', 'Reserve list', 2)
  })
})
