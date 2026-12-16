import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * The desk's customer record hands off to the two things it lists. The index called this row `partial`
 * because only the pets band was driven; both bands have the same control, and this leg proves both —
 * a record that lists bookings but cannot open them is a list a person has to copy out by hand.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }
// Customer 2 is the seeded record with an upcoming booking: the bookings band lists what has not
// ended yet, so a customer whose stays are all past renders its empty state and proves nothing.
const CUSTOMER_ID = 2

test('the record opens its pets and its bookings', async ({ browser }) => {
  test.setTimeout(120_000)
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto(`/employee/customers/${CUSTOMER_ID}`)
  await page.waitForLoadState('networkidle')

  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })

  // The bands' controls are labelled with the same word ("Open"); the band's own heading is what
  // tells them apart, so the leg addresses each control through its band.
  const band = (title: RegExp) =>
    page
      .locator('section')
      .filter({ has: page.locator('h2', { hasText: title }) })
      .first()
  const openPets = band(/pets|huisdieren/i)
    .getByRole('button', { name: /open/i })
    .first()
  await expect(openPets).toBeVisible({ timeout: 20_000 })
  await openPets.click()
  await expect(page).toHaveURL(/\/employee\/pets\/\d+/, { timeout: 20_000 })

  await page.goBack()
  await page.waitForLoadState('networkidle')
  const openBookings = band(/bookings|boekingen/i)
    .getByRole('button', { name: /open/i })
    .first()
  // Both halves are driven: the record's own bands are the doors, and the fixtures are chosen so
  // neither can be absent (customer 2 holds an upcoming booking, and every seeded customer has pets).
  await expect(openBookings).toBeVisible({ timeout: 20_000 })
  await openBookings.click()
  await expect(page).toHaveURL(/\/employee\/bookings\/\d+/, { timeout: 20_000 })
})
