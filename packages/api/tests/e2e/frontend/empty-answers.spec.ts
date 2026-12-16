import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * The three empty answers the index still had unwritten, one leg each: a customer who has no pets
 * (the first-run account), a day with no bookings or daycare (a date in the future the seed cannot
 * reach), and a daycare month with no dates. An empty answer that reads like a loaded one is the
 * defect all three pages warn about in their own comments, so each asserts the sentence rather than
 * an absence of rows.
 */
const FIRST_RUN = {
  email: 'new-customer@petboarding.app',
  password: 'qjiNWdT8L'
}
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

// Far enough out that no seed, fixture or earlier spec writes there.
const EMPTY_DATE = '2030-01-02'

test('a customer with no pets is told so, not shown an empty card', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...FIRST_RUN })
  await page.goto('/account/pets')
  await page.waitForLoadState('networkidle')

  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  await expect(
    page.getByText(/no pets yet|nog geen huisdier/i).first()
  ).toBeVisible({ timeout: 20_000 })
  // The page's own create control is what makes the sentence actionable (a page states its create
  // action in its head band, never as a floating button).
  await expect(
    page.getByRole('button', { name: /add|toevoegen/i }).first()
  ).toBeVisible({ timeout: 20_000 })
})

test('an empty day states itself instead of rendering zero arrivals', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto(`/employee/overview/${EMPTY_DATE}`)
  await page.waitForLoadState('networkidle')

  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  // The empty answer is the page's `page-state`, with the clear-filters control beside it.
  await expect(page.locator('.page-state__message')).toBeVisible({
    timeout: 20_000
  })
  // `PageState`'s `empty` voice states "No results" (the page has no filters to clear on a date the
  // seed never wrote), which is the page's own sentence rather than a band of zeros.
  await expect(page.locator('.page-state__title')).toContainText(
    /no results|geen resultaten/i,
    { timeout: 20_000 }
  )
})

test('a daycare month with no dates says so above the grid it still shows', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto(`/admin/daycare/${EMPTY_DATE}`)
  await page.waitForLoadState('networkidle')

  await expect(
    page.getByText(/nothing here yet|nog niets|no dates/i).first()
  ).toBeVisible({ timeout: 20_000 })
  // The calendar survives the empty month: the operator came for the grid, and hiding it would make
  // "nothing here" indistinguishable from "the page did not load".
  await expect(page.locator('.q-calendar-month')).toBeVisible({
    timeout: 20_000
  })
})
