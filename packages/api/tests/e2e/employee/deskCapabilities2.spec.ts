import { test, expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'

/**
 * The employee desk rows `page-capabilities.md` still lists as `untested`: the row menus that hand a
 * booking, a customer or a pet to its page, the four bands the booking list is read by, the pet
 * index that lists one line per pet until one is chosen, the vaccination a card records, and the
 * customer record's own hand-over to the pets page. Every assertion is the sentence, the word or
 * the destination the page states — never a component's internals.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

/** The seeded day the desk fixtures are written for (`employee.spec.ts:29`). */
const SEEDED_DAY = '2024-01-02'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({
    browser,
    email: ADMIN.email,
    password: ADMIN.password
  })
  await page.setViewportSize({ width: 1440, height: 900 })
})

/** A page band, addressed by the heading it states (`SectionBand.vue`). */
const band = (title: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })

/** The row menu Quasar opens at the pointer (`BookingItem.vue`, `BookingExpansionItem.vue`). */
const rightClickMenu = async (target: Locator) => {
  await target.click({ button: 'right' })
  const menu = page.locator('.q-menu:visible')
  await expect(menu).toBeVisible({ timeout: 15000 })
  return menu
}

test.describe('The day overview hands a row over', () => {
  test('a row opens its booking', async () => {
    await page.goto(`/employee/overview/${SEEDED_DAY}`)
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    // The day's arrivals are rows of the first band (`OverviewPage.vue:106-203`); a booking row is
    // the element that carries the context menu, so the first one is a booking and not a label.
    const row = page.locator('#print-area .q-list .q-item').first()
    await expect(row).toBeVisible({ timeout: 15000 })

    const menu = await rightClickMenu(row)
    await menu.getByText('Open booking', { exact: true }).click()

    await page.waitForURL(/\/employee\/bookings\/\d+$/)
    await expect(page.locator('.page-header h1')).toHaveText('Bookings')
  })

  test('a row opens the customer record', async () => {
    await page.goto(`/employee/overview/${SEEDED_DAY}`)
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const row = page.locator('#print-area .q-list .q-item').first()
    await expect(row).toBeVisible({ timeout: 15000 })

    const menu = await rightClickMenu(row)
    await menu.getByText('Open customer details', { exact: true }).click()

    await page.waitForURL(/\/employee\/customers\/\d+$/)
    // The record is the customer's own name in the page's single `h1`, and a band titled "Customer"
    // holding that record (`pages/employee/CustomersPage.vue:7,46` — the *account* page's band is
    // the one titled "Customer details").
    await expect(page.locator('.page-header h1')).toHaveCount(1)
    await expect(page.locator('.page-header h1')).not.toBeEmpty()
    await expect(band('Customer')).toBeVisible({ timeout: 15000 })
  })
})

test.describe('The booking list is read by band', () => {
  test('each band states its name and every row states its status', async () => {
    test.setTimeout(120_000)
    await page.goto('/employee/bookings')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    // The first band is always rendered (`BookingsPage.vue:23-111`); the other three appear only
    // when they hold something, and each states its own name when it does.
    const inHouse = band('In house now')
    await expect(inHouse).toBeVisible({ timeout: 15000 })

    const rows = inHouse.locator('.q-expansion-item')
    const rowCount = await rows.count()
    if (!rowCount) {
      await expect(inHouse).toContainText('No bookings yet.')
    } else {
      for (const row of await rows.all()) {
        // A row is read across: a status *word* (the in-house list renders the badge without the
        // `booking-item-status-*` test id the ended list uses, so the word is the honest assertion)
        // and a stay that names a year.
        await expect(row).toContainText(
          /Pending|Approved|Reserve list|In house|Canceled|Rejected/
        )
        await expect(row).toContainText(/\d{4}/)
      }
    }

    for (const title of ['Upcoming bookings', 'Ended', 'Canceled']) {
      const other = band(title)
      if (await other.count())
        await expect(other.locator('h2')).toHaveText(title)
    }
  })

  test('a row hands its customer record over', async () => {
    // One booking by id: the window list is the API's two-years-back window, and a route that names
    // the booking is the fixture this leg reads (`bookings.spec.ts:15`).
    await page.goto('/employee/bookings/7')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const row = page.locator('.q-expansion-item').first()
    await expect(row).toBeVisible({ timeout: 15000 })

    // The customer entry lives on the row's own header menu (`BookingExpansionItem.vue:10-22`).
    const menu = await rightClickMenu(row.locator('.q-item').first())
    await menu.getByText('Open customer details', { exact: true }).click()

    await page.waitForURL(/\/employee\/customers\/\d+$/)
    // The desk's record is the customer's name in the single `h1` and a band titled "Customer"
    // (`pages/employee/CustomersPage.vue:7,46`); "Customer details" is the customer's own page.
    await expect(page.locator('.page-header h1')).toHaveCount(1)
    await expect(band('Customer')).toBeVisible({ timeout: 15000 })
  })
})

test.describe('The pet index', () => {
  test('lists one line per pet until a line is chosen', async () => {
    await page.goto('/employee/pets')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    // Nothing selected is a list, not a card per pet (`PetsPage.vue:78-99`).
    const list = page.getByTestId('pets-list')
    await expect(list).toBeVisible({ timeout: 15000 })
    await expect(page.getByTestId('pets-cards')).toHaveCount(0)

    const lines = list.locator('.q-item')
    expect(await lines.count()).toBeGreaterThan(0)

    await lines.first().click()
    await page.waitForURL(/\/employee\/pets\/\d+$/)
    await expect(page.getByTestId('pets-cards')).toBeVisible({ timeout: 15000 })
    await expect(page.getByTestId('pets-back')).toBeVisible()

    // The way back is the band's own control, and it returns the index.
    await page.getByTestId('pets-back').click()
    await expect(page.getByTestId('pets-list')).toBeVisible({ timeout: 15000 })
  })

  test('a card offers the vaccination form, and that form names what it needs', async () => {
    test.setTimeout(120_000)
    await page.goto('/employee/pets/2')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const card = page.getByTestId('pets-cards').first()
    await expect(card).toBeVisible({ timeout: 15000 })
    // The card's own vaccination action (`PetCard.vue:81-88`), named for assistive technology.
    await card.getByRole('button', { name: 'Add — Vaccinations' }).click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })

    // The form is a required type and a required expiration, and the types are the closed enum the
    // API validates (`VACCINATION_TYPE`). The *write* is not driven from this leg: the customer's
    // own path (`user.createVaccination`) is covered by `account/records.spec.ts`, and the desk
    // control's job is to open this form with these two fields.
    const types = dialog
      .locator('.q-field')
      .filter({ hasText: 'Vaccinations' })
      .first()
    const expiration = dialog
      .locator('.q-field')
      .filter({ hasText: 'Expiration Date' })
      .first()
    await expect(types).toBeVisible({ timeout: 15_000 })
    await expect(expiration).toBeVisible({ timeout: 15_000 })

    await types.click()
    const options = page.locator('.q-menu:visible').getByRole('option')
    await expect(options.first()).toBeVisible({ timeout: 15_000 })
    const labels = (await options.allInnerTexts()).map((text) => text.trim())
    expect(
      labels.length,
      'the closed set of vaccination types'
    ).toBeGreaterThan(0)
    for (const label of labels)
      expect(
        label,
        `an empty type label in ${JSON.stringify(labels)}`
      ).not.toBe('')
    await page.keyboard.press('Escape')
    await expect(page.locator('.q-menu:visible')).toHaveCount(0)
    await expect(dialog).toBeVisible()
  })
})

test.describe('The customer record hands its pets over', () => {
  test("the pets band's Open is the pet index for this customer", async () => {
    await page.goto('/employee/customers/2')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const petsBand = band('Pets')
    await expect(petsBand).toBeVisible({ timeout: 15000 })
    // The band names its action rather than a glyph, so "Open" is the pets band's own word.
    await petsBand.getByRole('button', { name: 'Open', exact: true }).click()

    await page.waitForURL(/\/employee\/pets\/\d+$/)
    // The index states it is narrowed: the back control says how to see every pet again.
    await expect(page.locator('.page-header h1')).toHaveText('Pets')
    await expect(page.getByTestId('pets-back')).toBeVisible({ timeout: 15000 })
  })
})
