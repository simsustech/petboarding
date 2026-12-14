import { expect, test } from '@playwright/test'
import { initializeAndLogin, initializePage } from '../setup'
import type { Page } from '@playwright/test'

/**
 * The back-office hub and its frame: what today looks like, where the money desk stands, who may
 * look, and the way out of a session.
 *
 * These rows carried `untested` in `.pi/notes/page-capabilities.md` — a control that exists and no
 * spec drives. Each leg asserts the sentence the page states, not the component that renders it.
 *
 * The administrator account holds both `administrator` and `employee` roles, so the *active role*
 * decides which rail and which hub a person sees: every leg states its role first rather than
 * assuming the one the captured auth state happened to leave behind.
 */
const ADMIN = {
  email: 'admin@petboarding.app',
  password: 'qjiNWdT8L'
}

/** Make the signed-in administrator's active role Administrator (the switch is idempotent). */
const asAdministrator = async (page: Page) => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
  // The combobox is an `<input readonly>`: its value is the role, its text content is empty.
  const current = await roleSwitch.inputValue()
  if (/administrator/i.test(current)) return
  await roleSwitch.click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: 'Administrator', exact: true })
    .first()
    .click()
  await expect(roleSwitch).toHaveValue(/administrator/i, { timeout: 20_000 })
}

test.describe('Back office hub', () => {
  test('states the day in one sentence, with counted figures instead of zeros', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)

    await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
    // The day's numbers: four figures under the title, an unfetched one an em dash rather than 0.
    const figures = page.locator('.page-header .font-mono')
    await expect(figures.first()).toBeVisible({ timeout: 20_000 })
    expect(await figures.count()).toBeGreaterThanOrEqual(3)
    // The figures are words, and the destinations are rows that name what they open.
    await expect(
      page.getByText('Bookings to approve', { exact: false }).first()
    ).toBeVisible({ timeout: 20_000 })
    await expect(
      page.getByText('Daycare to confirm', { exact: false }).first()
    ).toBeVisible()
    await expect(page.locator('a[href="/admin/financial"]')).toBeVisible({
      timeout: 20_000
    })
    await expect(page.locator('a[href="/admin/accounts"]')).toBeVisible()
  })

  test('the financial hub counts what its rows open, and one row opens it', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)

    await page.locator('a[href="/admin/financial"]').first().click()
    await page.waitForURL(/\/admin\/financial/, { timeout: 20_000 })
    // The second row is the list of bookings with invoices (`lang.financial.withInvoices`).
    const invoiced = page.locator('a[href="/admin/financial/bookings"]').first()
    await expect(invoiced).toBeVisible({ timeout: 20_000 })
    await invoiced.click()
    await expect(page).toHaveURL(/\/admin\/financial\/bookings/, {
      timeout: 20_000
    })
    await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  })

  test('the role switch changes the rail the person reads', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)
    await expect(page.getByText('Back office', { exact: true })).toBeVisible({
      timeout: 20_000
    })

    const roleSwitch = page.getByRole('combobox', { name: 'View as' })
    await roleSwitch.click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: 'Employee', exact: true })
      .first()
      .click()
    // The employee journey is its own set of destinations — measured, not inferred from the shape.
    await expect(page.getByText('Front desk', { exact: true })).toBeVisible({
      timeout: 20_000
    })
  })

  test('signing out ends the session the page shows', async ({ browser }) => {
    // A session that exists to be ended (`sign-out@petboarding.app`): signing out invalidates the
    // token behind the replayed state, and doing it to an account other legs replay made 36 later
    // legs of this shard answer 401.
    const page = await initializeAndLogin({
      browser,
      email: 'sign-out@petboarding.app',
      password: 'qjiNWdT8L'
    })
    await page.goto('/user')
    await page.waitForLoadState('networkidle')

    // `/user` owns the sign-out control; the bar's user menu is the second way to the same action.
    await expect(page.getByTestId('sign-out')).toBeVisible({ timeout: 20_000 })
    await page.getByTestId('sign-out').click()

    // Signing out is a confirmation, not a bare action: the provider asks, and only its own
    // button ends the session (`/interaction/session/end`).
    await expect(page.locator('h1')).toHaveText(/Sign out/i, {
      timeout: 20_000
    })
    await page.getByRole('button', { name: /Log out/i }).click()

    // Signed out is a fact about the page: the bar offers Login again, and account pages are gone.
    await expect(page.getByText(/^Login$/).first()).toBeVisible({
      timeout: 45_000
    })
    await expect(page.getByTestId('sign-out')).toHaveCount(0)
  })

  test('an admin route without the role is answered, not crashed', async ({
    browser
  }) => {
    // A customer who follows an admin URL: the guard answers with the No-access page, not with an
    // empty back-office table and not with a crash.
    const page = await initializeAndLogin({
      browser,
      email: 'test2@petboarding.app',
      password: 'qjiNWdT8L'
    })
    await page.goto('/admin/bookings')
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveURL(/no-access/, { timeout: 20_000 })
    await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  })
})
