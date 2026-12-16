import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * The back office's booking queue when the read does not answer. The index called this row untested
 * and the page states it plainly: a failed read takes the page and offers the retry, because a queue
 * rendered as "nothing pending" is the one failure an approval desk cannot afford to mistake for calm.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

test('a queue whose read fails states the failure and offers the retry', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  // The refusal is at the network, which is the only way to make the queue fail on demand.
  await page.route('**/trpc/admin.getBookings**', (route) => route.abort())
  await page.goto('/admin/bookings')
  await page.waitForTimeout(1500)

  await expect(page.locator('.page-state__title')).toBeVisible({
    timeout: 20_000
  })
  await expect(
    page.locator('.page-state').getByRole('button', { name: /retry|opnieuw/i })
  ).toBeVisible({ timeout: 20_000 })
  await page.unroute('**/trpc/admin.getBookings**')
})
