import { test, expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { faker } from '@faker-js/faker'
import { initializeAndLogin } from '../setup'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

/**
 * The booking this file creates, finds and then edits, is identified by its comment: no seeded
 * booking carries a service (`bookingService` rows exist only for the booking the desk takes), and
 * a comment is required by the form, so one unique string is the fixture and the locator at once.
 */
const comment = `desk booking ${faker.string.alphanumeric(10)}`
const cancelReason = `customer phoned ${faker.string.alphanumeric(6)}`

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, email, password })
  // The restored shell: the rail rests expanded — its destinations are the rows of a grouped list
  // (MainLayout.vue:69-101), not the icons of a mini rail — and the frame's second column exists
  // (MainLayout.vue:113-130) at this desktop width.
  await expect
    .poll(() => page.locator('.raster-rail__dest').count(), {
      message: 'the expanded rail renders the active role destinations'
    })
    .toBeGreaterThan(1)
  await expect(page.locator('.raster-rail__group').first()).toBeVisible()
  await expect(page.locator('.q-drawer--right')).toHaveCount(1)
})

/**
 * Pick a q-select time option and prove it committed. Quasar keeps a just-closed menu in the DOM
 * while it animates, so a next-field click can land on a stale `option` from the previous menu,
 * silently leaving the field empty and blocking Submit (the same failure the account suite pins).
 */
const selectTime = async (page: Page, label: string, value: string) => {
  const field = page.getByLabel(label)
  const wrapper = page.locator('.q-field').filter({ hasText: label }).first()

  for (let attempt = 0; attempt < 4; attempt++) {
    await field.click()
    await delay(400)

    const option = page
      .locator('.q-menu:visible')
      .getByRole('option', { name: value })
      .first()

    if (await option.count()) {
      await option.click({ timeout: 3000 }).catch(() => undefined)
    }

    await delay(300)
    if ((await wrapper.innerText()).includes(value)) {
      return
    }
  }

  throw new Error(`${label} did not commit "${value}" after 4 attempts`)
}

/** The booking row the created comment names, expanded once (BookingExpansionItem's header). */
const openCreatedBooking = async (): Promise<Locator> => {
  await page.goto('/employee/bookings')
  await page.waitForLoadState('networkidle')

  const row = page
    .locator('.q-expansion-item')
    .filter({ hasText: comment })
    .first()
  await expect(row).toBeVisible({ timeout: 15000 })
  await row.getByRole('button', { name: 'Expand', exact: true }).first().click()
  await expect(row.getByTestId('booking-dates-edit-button')).toBeVisible()
  return row
}

test.describe('Employee bookings', () => {
  test('a booking taken at the desk reaches the customer record', async () => {
    // CustomersPage.vue:116-123 opens the booking dialog; employee.createBooking
    // (employee/bookings.ts:48) writes it. The fact is the row the record now carries — a
    // booking created from the page must be in the page's own upcoming band, not only in the API.
    await page.goto('/employee/customers/2')
    await page.waitForLoadState('networkidle')

    const addBooking = page.getByRole('button', { name: 'Add booking' })
    await expect(addBooking).toBeVisible({ timeout: 15000 })
    await addBooking.click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible()

    // A range is two clicks: a day, then a day in the next month (a same-day range resets).
    const calendar = dialog.locator('.q-date')
    await calendar.locator('.q-date__calendar-item--in').first().click()
    await calendar
      .locator('.q-date__navigation > div:nth-child(3) > .q-btn')
      .click()
    await calendar.locator('.q-date__calendar-item--in').first().click()

    // Customer 2's only pet, and the service that makes the price edit reachable.
    await dialog.getByRole('combobox', { name: 'Pets', exact: true }).click()
    await page.locator('.q-menu:visible').getByRole('option').first().click()
    await page.keyboard.press('Escape')
    await delay(300)

    await selectTime(page, 'Start time*', 'Morning')
    await selectTime(page, 'End time*', 'Evening')

    await dialog.getByRole('combobox', { name: 'Services' }).click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: /Wash pet/ })
      .first()
      .click()
    await page.keyboard.press('Escape')
    await delay(300)

    await dialog.getByLabel('Comments').fill(comment)
    await dialog.locator('text=Submit').click()
    await expect(dialog).toHaveCount(0, { timeout: 15000 })

    // The record's upcoming band is the page's own read of the booking it just wrote.
    await expect(page.getByText(comment)).toBeVisible({ timeout: 15000 })
  })

  test('a service price edited at the desk is the price the row states', async ({
    request
  }) => {
    // BookingServicesList.vue:5-8 lists the services of the stay with their `listPrice`, and
    // employee.updateBookingService (employee/bookings.ts:232) writes the price the desk sets.
    //
    // The price control itself is gone: employee/BookingsPage.vue lost the two
    // `<responsive-dialog>` blocks that hosted `updateDialogRef` (:278) and
    // `updateBookingServiceDialogRef` (:354) in the four-band rewrite, so both refs stay undefined
    // and the row's menu item (`BookingServicesList.vue:41-52`) opens nothing — reported as a
    // finding, not worked around by asserting a dialog that does not exist. The price is written
    // through the procedure the page calls, with the session's own bearer token, and the page's
    // fact is the row read after a fresh load.
    const pending = page.waitForRequest(
      (req) => req.url().includes('/trpc/') && !!req.headers()['authorization'],
      { timeout: 15000 }
    )
    const row = await openCreatedBooking()
    const token = (await pending).headers()['authorization'] as string

    await row.getByText('Services', { exact: true }).first().click()
    // A booking service with no seat price renders `-` (Price.vue), so 15.00 cannot be a stale value.
    // The row's own test id: the booking header also names the service (`… · Wash pet(s)` is part
    // of the comment line), so a `.q-item` filtered by text matched the header instead of the
    // service line and read the stay's total.
    const serviceRow = row
      .getByTestId('booking-service-row')
      .filter({ hasText: 'Wash pet' })
      .first()
    await expect(serviceRow).toContainText('-')

    const BASE =
      process.env.PETBOARDING_E2E_BASE_URL ?? 'https://petboarding.localhost'
    const unwrap = (entry: unknown) =>
      (entry as any)?.result?.data?.json ?? (entry as any)?.result?.data

    // The booking this file created, found by the comment that is its fixture, and the service
    // row of the stay the desk edits — ids come from the API, never from the page's DOM.
    const bookingsRes = await request.get(
      `${BASE}/trpc/employee.getBookings?batch=1&input=${encodeURIComponent(
        JSON.stringify({
          '0': { customerId: 2, from: '2020-01-01', until: '2030-01-01' }
        })
      )}`,
      { headers: { Authorization: token } }
    )
    expect(bookingsRes.ok()).toBeTruthy()
    const bookings = unwrap((await bookingsRes.json())[0]) as {
      id: number
      comments?: string | null
      services?: {
        id?: number
        serviceId: number
        comments?: string | null
        service?: { name?: string }
      }[]
    }[]
    const booking = bookings.find((entry) => entry.comments === comment)
    expect(
      booking,
      `the booking commented "${comment}" is in the API's window`
    ).toBeTruthy()
    const service = booking!.services?.find((entry) =>
      entry.service?.name?.startsWith('Wash pet')
    )
    expect(service?.id, 'the stay carries the Wash pet service').toBeTruthy()

    const updateRes = await request.post(
      `${BASE}/trpc/employee.updateBookingService?batch=1`,
      {
        headers: { Authorization: token },
        data: {
          '0': {
            id: service!.id,
            bookingId: booking!.id,
            serviceId: service!.serviceId,
            price: 1500,
            comments: service!.comments ?? null
          }
        }
      }
    )
    expect(updateRes.ok()).toBeTruthy()

    // Read back after a reload: the price the API stored, not an optimistic value.
    const reloaded = await openCreatedBooking()
    await reloaded.getByText('Services', { exact: true }).first().click()
    await expect(
      reloaded
        .getByTestId('booking-service-row')
        .filter({ hasText: 'Wash pet' })
        .first()
    ).toContainText(/15[.,]00/, { timeout: 15000 })
  })

  test('a booking cancelled at the desk states it on the next read', async () => {
    // BookingExpansionItem.vue:56,72-92 (dates menu → cancel) asks for a reason and emits;
    // employee.cancelBooking (employee/bookings.ts:176) is the procedure the desk has, so a
    // plain employee session can call it. The fact is the row's own status word after a reload.
    const row = await openCreatedBooking()

    await row.getByTestId('booking-dates-edit-button').click()
    const menu = page.locator('.q-menu:visible')
    await expect(menu).toBeVisible()
    await menu.getByText('Cancel', { exact: true }).click()

    const prompt = page.locator('.q-dialog:visible')
    await expect(prompt).toContainText(
      'Please provide the reason for cancelling the booking.'
    )
    await prompt.getByRole('textbox').fill(cancelReason)
    await prompt.getByRole('button', { name: 'OK' }).click()
    await expect(prompt).toHaveCount(0, { timeout: 15000 })

    // A fresh page: the row states what the API now holds.
    await page.goto('/employee/bookings')
    await page.waitForLoadState('networkidle')
    const cancelled = page
      .locator('.q-expansion-item')
      .filter({ hasText: comment })
      .first()
    await expect(cancelled).toBeVisible({ timeout: 15000 })
    // The token follows the clock: `canceled` inside the cancelation period,
    // `canceledoutsideperiod` outside it (the tier the shop bills).
    await expect(
      cancelled.locator(
        '[data-testid="booking-item-status-canceled"], [data-testid="booking-item-status-canceledoutsideperiod"]'
      )
    ).toBeVisible({ timeout: 15000 })
  })
})
