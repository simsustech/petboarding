import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * Two rows that were only halves, and one that needed a failure to happen on purpose:
 *
 * - the configuration hub lists its tables, and each row is a door (`admin-configuration-1`,
 *   `admin-configuration-group-1`);
 * - the daycare page states what the last action did when a write fails (`admin-daycare-6`) — the
 *   failure is forced at the network, because an `actionError` line nobody can reach is a line
 *   nobody has ever read.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

test('every configuration table the hub lists opens its own page', async ({
  browser
}) => {
  test.setTimeout(240_000)
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/admin/configuration')
  await page.waitForTimeout(1500)

  const links = page.locator('.q-list a.q-item[href]')
  const count = await links.count()
  expect(count, 'the hub lists its configuration tables').toBeGreaterThan(3)

  // The hrefs are read before anything navigates: the first `goto` replaces the page, so a loop that
  // re-resolved the locator afterwards would be asking the destination for the hub's rows.
  const hrefs = await links.evaluateAll((els) =>
    els.map((el) => el.getAttribute('href') ?? '')
  )
  const failures: string[] = []
  for (const href of hrefs) {
    if (!href) {
      failures.push('a table row carries no href')
      continue
    }
    await page.goto(href, { waitUntil: 'commit' })
    const arrived = await page
      .waitForSelector('h1', { timeout: 15_000 })
      .then(() => true)
      .catch(() => false)
    if (!arrived) failures.push(`${href}: no page`)
  }
  expect(failures, failures.join('\n')).toEqual([])
})

test('a daycare write that fails is stated where the last action is', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  // The write is refused at the network: the page's own `actionError` line is what tells a person
  // that the action did not happen, and no seed can produce it.
  await page.route('**/trpc/admin.approveDaycareDateIds**', (route) =>
    route.abort()
  )
  await page.goto('/admin/daycare/2024-02-02')
  await page.waitForTimeout(1500)

  // Acting on a date is the page's own control; whichever it is, a refused write has to surface.
  const chips = page.locator('.q-calendar-month .q-chip')
  await expect
    .poll(async () => chips.count(), { timeout: 20_000 })
    .toBeGreaterThan(0)
  await chips.first().click()
  const action = page
    .getByRole('button', { name: /approve dates|goedkeuren|approve/i })
    .first()
  if ((await action.count()) === 0) {
    test.skip(
      true,
      'the date is already approved, so the page offers no action to fail'
    )
  }
  await action.click()
  await page
    .getByRole('button', { name: /ok|yes|ja/i })
    .last()
    .click()

  // The refused write leaves the page's own error line, not a silent no-op.
  await expect(
    page.getByText(/went wrong|could not|failed|mislukt|error/i).first()
  ).toBeVisible({ timeout: 20_000 })
  await page.unroute('**/trpc/admin.approveDaycareDateIds**')
})
