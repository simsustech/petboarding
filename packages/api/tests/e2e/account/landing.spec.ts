import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

let page: Page
let firstRunPage: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({
    browser,
    email: 'test2@petboarding.app',
    password: 'qjiNWdT8L'
  })
  firstRunPage = await initializeAndLogin({
    browser,
    email: 'new-customer@petboarding.app',
    password: 'qjiNWdT8L'
  })
})

test.describe('The landing answers where a customer stands', () => {
  test('five bands, each naming the thing it summarises', async () => {
    // AccountPage.vue: the landing is a summary of the customer's own records (details, pets, the
    // next stay, contact people, daycare), not the index of rail links it used to be.
    await page.goto('/account')
    await page.waitForLoadState('networkidle')

    const titles = page.locator('section h2')
    await expect(titles.first()).toBeVisible({ timeout: 15000 })
    expect((await titles.allInnerTexts()).map((text) => text.trim())).toEqual([
      'Your details',
      'Your pets',
      'Next stay',
      'Contact people',
      'Daycare'
    ])
  })

  test('the bands read their own record, with the action to change it', async () => {
    // The values are the seeded customer 2 (`seeds/test.ts`), read back through the API the page
    // itself calls; the links are the page's own route to each record.
    await expect(
      page.getByText('firstName2 lastName2').first(),
      'the details band reads the customer the API returns'
    ).toBeVisible({ timeout: 15000 })
    await expect(
      page.locator('section a[href="/account/customer"]')
    ).toHaveCount(1)
    await expect(page.locator('section a[href="/account/pets"]')).toHaveCount(1)
    await expect(
      page.locator('section a[href="/account/bookings"]')
    ).toHaveCount(1)
    await expect(
      page.locator('section a[href="/account/contactpeople"]')
    ).toHaveCount(1)
    await expect(
      page.locator('section a[href="/account/daycare"]')
    ).toHaveCount(1)

    // The nearest stay is named by its dates ("from Dec …, … until Jan …") rather than by the
    // service the desk booked: `lang.account.overview.staysFrom`/`staysUntil` frame the pair.
    // The band is never an empty box: it names the next stay by its dates, or it says there is
    // none. The seeded customer's only stays are in the past, so this asserts the invariant rather
    // than a date the seed would have to keep moving (`date`-relative fixtures belong to the
    // bookings spec, which reads the rows it finds).
    const nextStay = page
      .locator('section')
      .filter({ has: page.locator('h2', { hasText: 'Next stay' }) })
    await expect(nextStay).toBeVisible({ timeout: 15000 })
    const body = await nextStay.innerText()
    expect(
      /Nothing booked yet\.|from.*until/s.test(body.replace(/\n/g, ' ')),
      `the next-stay band states a stay or says there is none, got "${body}"`
    ).toBe(true)
  })

  test('the context column carries the customer own two items, with counts', async () => {
    // CustomerContextItems.vue: an unapproved booking and a vaccination to check are what the
    // column asks a customer to look at. It used to show the back-office queues and, for a
    // customer, "Nothing needs you" under their own rail.
    const column = page.locator('.q-drawer--right')
    await expect(column).toHaveCount(1)
    await expect(column).toContainText('Needs you')
    await expect(column).toContainText('Bookings to approve')
    await expect(column).toContainText('Vaccinations to check')
    await expect(column).not.toContainText('Daycare to confirm')
  })
})

test.describe('A customer who has just registered is told what to do first', () => {
  test('every empty band carries a first action', async () => {
    // AccountPage.vue's first-run buttons: a bare text link in the corner of an empty band does not
    // read as the next step for a person who has just signed up.
    await firstRunPage.goto('/account')
    await firstRunPage.waitForLoadState('networkidle')

    await expect(
      firstRunPage.getByTestId('first-run-details'),
      'no details yet: the band offers to add them'
    ).toBeVisible({ timeout: 15000 })
    await expect(firstRunPage.getByTestId('first-run-pets')).toBeVisible()
    await expect(firstRunPage.getByTestId('first-run-bookings')).toBeVisible()
    await expect(
      firstRunPage.getByTestId('first-run-contact-people')
    ).toBeVisible()
    await expect(firstRunPage.getByTestId('first-run-daycare')).toBeVisible()

    await expect(
      firstRunPage.getByText('We do not have your details yet.')
    ).toBeVisible()
    await expect(
      firstRunPage.getByText('You have not told us about a pet yet.')
    ).toBeVisible()
  })

  test('the first action leads to the page that owns it', async () => {
    await firstRunPage.getByTestId('first-run-pets').click()
    await firstRunPage.waitForURL(/\/account\/pets$/, { timeout: 15000 })
    await expect(firstRunPage.locator('h1')).toHaveText('Pets')
  })
})
