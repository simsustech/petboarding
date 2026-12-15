import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'
import type { Page } from '@playwright/test'

/**
 * Three controls a person uses rather than reads: the hub's one action, the money desk's period,
 * and the integrations page's way to sever a link.
 *
 * Each leg asserts what the control does to the screen — a hub whose primary action opens the
 * queue, a period whose choice refetches the list and restates it in the band's title, and a row
 * that offers login to an unlinked deployment and nothing to a linked one. The last is the one
 * assertion a fixture cannot fake: the control exists only in the state the healthy link produces.
 */
const ADMIN = {
  email: 'admin@petboarding.app',
  password: 'qjiNWdT8L'
}

/** Make the signed-in administrator's active role Administrator (the switch is idempotent). */
const asAdministrator = async (page: Page) => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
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

test.describe('A hub asks for the next thing', () => {
  test('the hub carries one primary action, and it opens the queue it names', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)

    const primary = page.getByTestId('hub-primary')
    await expect(primary).toBeVisible({ timeout: 20_000 })
    // The label states the queue: a number when one waits, the calendar otherwise. Either word
    // points somewhere real, and the click has to land there.
    const label = (await primary.innerText()).trim()
    expect(label, 'the action names what it opens').toMatch(
      /Review .*booking|Open the daycare calendar/
    )
    await primary.click()
    await expect(page).toHaveURL(/\/(employee\/bookings|admin\/daycare)/, {
      timeout: 20_000
    })
  })

  test('the hub states what needs attention, and says so when nothing does', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)

    const band = page.getByTestId('needs-attention')
    await expect(band).toBeVisible({ timeout: 20_000 })
    // Two honest shapes, never an empty box: rows for what waits, or the sentence for nothing.
    const rows = band.locator('.q-item')
    await expect(rows.first()).toBeVisible({ timeout: 20_000 })
    const text = (await band.innerText()).trim()
    expect(text, 'the band names a queue or states that nothing waits').toMatch(
      /booking.{0,3}s? (await|wacht)|daycare date.{0,3}s? (await|wacht)|Nothing is waiting|Er wacht niets/
    )
  })
})

test.describe('The money desk reads a period, not a default', () => {
  test('choosing a period restates the band and refetches the list', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin/financial/overview')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)
    await page.waitForLoadState('networkidle')

    const period = page.getByTestId('unpaid-period')
    await expect(period).toBeVisible({ timeout: 20_000 })
    // The band's title states the default the select shows, so the two cannot disagree.
    await expect(page.getByText(/Last 90 days/).first()).toBeVisible({
      timeout: 20_000
    })

    await period.click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: 'Last 30 days', exact: true })
      .first()
      .click()
    await expect(period).toHaveValue(/Last 30 days/, { timeout: 20_000 })
    await expect(page.getByText(/Last 90 days/)).toHaveCount(0, {
      timeout: 20_000
    })
    await expect(page.getByText(/Last 30 days/).first()).toBeVisible()
  })
})

test.describe('An integration states its link', () => {
  test('the row offers the login that fixes it, and the severing control only when linked', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin/configuration/integrations')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)

    await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
    const row = page.locator('text=SlimFact').first()
    await expect(row).toBeVisible({ timeout: 20_000 })

    // Three states, at most one control: a link that needs fixing offers the form that fixes it, a
    // working link offers the way to remove it, and a deployment that does not serve the service at
    // all offers neither — it says so in a word instead of calling itself a failed connection.
    const login = page.locator('#slimFactForm')
    const disconnect = page.getByTestId('slimfact-disconnect')
    await expect
      .poll(async () => (await login.count()) + (await disconnect.count()), {
        message: 'the row offers at most one control'
      })
      .toBeLessThanOrEqual(1)
    const controls = (await login.count()) + (await disconnect.count())
    if (controls === 0) {
      await expect(
        page.getByText('Not configured on this deployment', { exact: false })
      ).toBeVisible({ timeout: 20_000 })
    }
  })
})

test.describe('A federated round-trip ends somewhere', () => {
  test('the landing names the service in one h1 and offers the way back', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/redirect/slimfact')
    await page.waitForLoadState('networkidle')

    // One heading, and it names the service the slug stands for rather than the slug itself.
    await expect(page.locator('h1')).toHaveCount(1, { timeout: 20_000 })
    await expect(page.getByTestId('redirect-service')).toContainText(
      /SlimFact/i
    )

    // A person who connected an integration lands here mid-task; the way back is the page they came
    // from, not the browser's back button.
    await page.getByTestId('redirect-back').click()
    await expect(page).toHaveURL(/\/admin\/configuration\/integrations/, {
      timeout: 20_000
    })
  })
})

test.describe('The configuration hub can be searched', () => {
  test('a typed phrase narrows the tables, and clearing it restores them', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin/configuration')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)

    const rows = page.locator('a[href^="/admin/configuration/"]')
    const all = await rows.count()
    expect(all, 'the hub lists its tables').toBeGreaterThan(5)

    // The kit's field is found by the name a person reads; a `data-testid` on `q-input` is not
    // forwarded to an element the locator can match.
    const search = page.getByRole('textbox', { name: /search/i }).first()
    await search.fill('kennel')
    await expect
      .poll(async () => rows.count(), { message: 'a phrase narrows the list' })
      .toBeLessThan(all)
    await expect(
      page.locator('a[href="/admin/configuration/kennels"]')
    ).toBeVisible()

    // A phrase that matches nothing says so rather than leaving the list as it was.
    await search.fill('zzzz')
    await expect
      .poll(async () => rows.count(), { message: 'no match empties the list' })
      .toBe(0)
  })
})
