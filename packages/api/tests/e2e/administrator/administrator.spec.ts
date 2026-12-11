import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

// import { format } from 'date-fns'
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const CURRENT_YEAR = new Date().getFullYear()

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

    // The row states the pets first, then the owner, joined by `·` since the list became one
    // column-per-fact line (BookingItemContent.vue:28), so the pet's name and the owner's are no
    // longer one text node: the assertion is that a row naming both facts is listed.
    await expect(
      page
        .locator('.q-expansion-item')
        .filter({ hasText: 'name5' })
        .filter({ hasText: 'lastName5' })
        .first()
    ).toBeVisible()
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
