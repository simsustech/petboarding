import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * Three answers the index called untested, each a single screen: the customer list's empty phrase
 * before anything is typed, the occupancy popover speaking the app's own language, and a document
 * row's own "Open" control. Short legs on purpose — this host spends 15-25 s transforming a page's
 * module graph, and a leg that needs four round-trips times out before it finishes.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

test('the customer list states its empty answer before a phrase is typed', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/admin/customers')
  await page.waitForTimeout(1500)

  // Search-first: with no phrase the page states the sentence, and every row appears only after a
  // search. A list that renders an empty table instead reads as "no customers exist".
  await expect(
    page.getByText(/search for a customer|geen klanten|no customers/i).first()
  ).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('[data-testid^="customer-row-"]')).toHaveCount(0, {
    timeout: 20_000
  })
})

test('the occupancy date popover speaks the app language', async ({
  browser
}) => {
  // The locale lives in Quasar's own storage (`quasar:locale`); setting it before the first load is
  // how a leg asks the app to speak Dutch without clicking through the overflow menu.
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.addInitScript(() =>
    window.localStorage.setItem('quasar:locale', 'nl')
  )
  await page.goto('/admin/occupancy')
  await page.waitForTimeout(1500)

  await page
    .getByRole('button', { name: /datum|date/i })
    .first()
    .click()
  const popover = page.locator('.q-menu:visible, .q-dialog:visible').first()
  await expect(popover).toBeVisible({ timeout: 20_000 })
  // The popover's own control is the word the defect was: a hardcoded `Close` in a Dutch app.
  await expect(
    popover.getByRole('button', { name: /sluiten/i }).first()
  ).toBeVisible({ timeout: 20_000 })
})

test('a document row opens the document it names', async ({ browser }) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/admin/configuration/documents')
  await page.waitForTimeout(1500)

  // `readAt` is the row's own link to the published sheet; a row that names a document and cannot
  // open it is a list a person has to retype.
  const open = page.getByRole('link', { name: /open/i }).first()
  await expect(open).toBeVisible({ timeout: 20_000 })
  const href = await open.getAttribute('href')
  expect(href, 'the row states where its document is').toMatch(/\/print\//)
  await page.goto(href!)
  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
})
