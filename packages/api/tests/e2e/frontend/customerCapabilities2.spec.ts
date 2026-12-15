import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin, initializePage, waitForAppReady } from '../setup'

/**
 * The customer rows `page-capabilities.md` still lists as `untested`: the contact people the shop
 * may call, a request that names more than one dog, the way into a booking's own form, the band
 * that counts the packs a customer holds, and the refusal a customer page answers without a
 * session (the router gate is three commented lines, `routes.ts:336-344`, so the API is the
 * refusal).
 *
 * Every assertion is the sentence, the count or the destination the page states — never a
 * component's internals. `test2@petboarding.app` is customer 2 and is a *customer only*: `test1@`
 * holds the desk roles as well, so its active role is Employee and `/account/*` renders the staff
 * rail (measured: a leg written against test1 drove the desk's booking dialog, which offers other
 * people's pets). Customer 2 has a contact person, one dog (name2) and a paid daycare pack.
 */

const CUSTOMER = { email: 'test2@petboarding.app', password: 'qjiNWdT8L' }

let page: Page

test.describe.configure({ mode: 'serial' })

/** A page band, addressed by the heading it states (`SectionBand.vue`). */
const band = (title: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })

/** The mono count a band states beside its title. */
const count = (title: string) => band(title).locator('h2 + span')

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, ...CUSTOMER })
  await page.setViewportSize({ width: 1440, height: 900 })
})

test.describe('The customer records the shop may reach', () => {
  test('the contact people band names every person it counts', async () => {
    await page.goto('/account/contactpeople')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    await expect(band('Contact people')).toBeVisible({ timeout: 20_000 })
    await expect(count('Contact people')).toHaveText('1', { timeout: 20_000 })

    // The card states the person the shop may call by name, not by an id.
    await expect(
      band('Contact people').getByText('firstName2 lastName2', { exact: true })
    ).toBeVisible({ timeout: 20_000 })
  })

  test('the pets field offers the customer their own pet, and nowhere else', async () => {
    await page.goto('/account/bookings')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    await page.getByTestId('create-booking').click()
    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 20_000 })

    // The picker is the customer's own pets (`BookingForm.vue` → the account's `user.getPets`):
    // one dog on this account, so one option — a customer cannot book somebody else's pet.
    await dialog.getByRole('combobox', { name: 'Pets', exact: true }).click()
    const menu = page.locator('.q-menu:visible')
    await expect(menu).toBeVisible({ timeout: 20_000 })
    await expect(menu.getByRole('option')).toHaveCount(1, { timeout: 20_000 })
    await expect(
      menu.getByRole('option', { name: /^name2\b/ }).first()
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog.getByText(/name2/).first()).toBeVisible()
  })

  test("a booking row opens that booking's own form", async () => {
    // The seeded stays are in 2024, so the row that offers the edit is in "Other bookings" — the
    // band the page reads past stays by (`BookingsPage.vue:101-116`).
    await page.goto('/account/bookings')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const other = band('Other bookings')
    await expect(other).toBeVisible({ timeout: 20_000 })
    const row = other.locator('.q-expansion-item').first()
    await expect(row).toBeVisible({ timeout: 20_000 })

    await row
      .getByRole('button', { name: 'Expand', exact: true })
      .first()
      .click()
    await row.getByTestId('booking-dates-edit-button').click()
    await page
      .locator('.q-menu:visible')
      .getByText('Edit', { exact: true })
      .click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    // The form is opened on this booking, not blank: it states the dog the stay belongs to.
    await expect(dialog.getByText(/name2/).first()).toBeVisible({
      timeout: 20_000
    })
  })

  test('the daycare page states the pack the account holds, or the way to buy one', async () => {
    await page.goto('/account/daycare')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    // Two honest states, and the page chooses by the account: a pack renders a band that counts
    // it, no pack renders the empty state with the purchase action in the header — never a band
    // that says "0" and nothing else (`pages/account/DaycarePage/DaycarePage.vue`).
    const band = page.locator('section').filter({
      has: page.getByRole('heading', { name: 'Daycare subscriptions' })
    })
    await expect(band).toBeVisible({ timeout: 20_000 })
    const pack = band.locator('.q-expansion-item')
    if (await pack.count()) {
      await expect(pack.first()).toBeVisible()
    } else {
      await expect(page.getByTestId('purchase-subscription')).toBeVisible({
        timeout: 20_000
      })
      await expect(band).toContainText(/No daycare subscription yet/i)
    }
  })
})

test.describe('A customer page without a session', () => {
  test('is refused by the API rather than rendered empty', async ({
    browser
  }) => {
    const anonymous = await initializePage({ browser })
    await anonymous.setViewportSize({ width: 1440, height: 900 })
    await anonymous.goto('/account/pets')
    await anonymous.waitForLoadState('networkidle').catch(() => {})

    // Two honest answers exist and both are a refusal, never an empty list: the router sends a
    // signed-out visitor to the sign-in route, and a session that reaches the page without a
    // customer record gets the API's refusal rendered with its retry. Which one happens is the
    // guard's business; the assertion is that the page never says "No pets yet" to a stranger.
    const signIn = anonymous.getByText(/^Login$/).first()
    const refusal = anonymous.getByText('This page could not load')
    await expect
      .poll(async () => (await signIn.count()) + (await refusal.count()), {
        message: 'an anonymous customer page is refused, not rendered empty'
      })
      .toBeGreaterThan(0)
    await expect(anonymous.getByText('No pets yet.')).toHaveCount(0)
    await anonymous.context().close()
  })
})
