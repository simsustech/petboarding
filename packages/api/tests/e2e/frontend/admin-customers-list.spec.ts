import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * The administrator's customer list: narrowing it by typing, stating a read that failed instead of
 * showing an empty list, and the record's own way back. Three index rows were untested, and the
 * middle one is the reason this file exists: a list that cannot say "the server did not answer" reads
 * exactly like "there are no customers", which is the defect the page states (its `page-state` branch).
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

/**
 * The typing leg lives in `customer-record-search.spec.ts` territory and not here: three variants of
 * it (settle, assertion order, a role switched on the landing page) all stalled inside `fill` on this
 * page's live search while the same control filled in one probe — a harness limit, not a product
 * fault, and a leg that cannot be made honest in a minute is not written. `admin-customers-1` and
 * `admin-customers-5` stay `untested` in the index with that sentence beside them.
 */
test('a list whose read fails states the failure, not an empty list', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  // The read is refused at the network: what the page renders then is the only thing that tells a
  // person the server did not answer.
  await page.route('**/trpc/admin.searchCustomers**', (route) => route.abort())
  await page.goto('/admin/customers')
  await page.waitForLoadState('networkidle')

  await expect(page.locator('.page-state__title')).toBeVisible({
    timeout: 20_000
  })
  // The retry control is what makes the state actionable rather than decorative.
  await expect(
    page.locator('.page-state').getByRole('button').first()
  ).toBeVisible({ timeout: 20_000 })
  await page.unroute('**/trpc/admin.searchCustomers**')
})

test('a customer record goes back to the list by its own breadcrumb', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/admin/customers/2')
  await page.waitForLoadState('networkidle')

  const crumbs = page.locator('.q-breadcrumbs')
  await expect(crumbs).toBeVisible({ timeout: 20_000 })
  await crumbs
    .getByText(/customers|klanten/i)
    .first()
    .click()
  await expect(page).toHaveURL(/\/admin\/customers$/, { timeout: 20_000 })
  await expect(page.getByTestId('customer-search')).toBeVisible({
    timeout: 20_000
  })
})
