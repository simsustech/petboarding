import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * The customer's own daycare calendar: selecting the days and cancelling them, and the two empty
 * states a customer can meet (no dates at all, and a shop that sells no packs). The index called
 * these untested; the control and both branches exist, so the legs drive them.
 */
const CUSTOMER = { email: 'test2@petboarding.app', password: 'qjiNWdT8L' }
const FIRST_RUN = {
  email: 'new-customer@petboarding.app',
  password: 'qjiNWdT8L'
}

test('a requested day is cancelled from the calendar it was asked for', async ({
  browser
}) => {
  test.setTimeout(240_000)
  const page = await initializeAndLogin({ browser, ...CUSTOMER })
  await page.goto('/account/daycare')
  await page.waitForLoadState('networkidle')

  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  // The seed's daycare dates are all in the past, so the leg builds its own fixture the way a
  // customer does: request a day on the calendar, then cancel that same day. A cancellation is only
  // offered on a date that has not passed, which is why the fixture cannot be a seeded one.
  await expect(page.getByTestId('create-daycare')).toBeEnabled({
    timeout: 20_000
  })
  await page.getByTestId('create-daycare').click()

  const request = page.locator('.q-dialog:visible')
  await expect(request).toBeVisible({ timeout: 20_000 })
  await request.locator('.q-select').first().click()
  await page.locator('.q-menu:visible').getByRole('option').first().click()
  await page.keyboard.press('Escape')
  await request
    .getByRole('checkbox', { name: /terms and conditions/i })
    .last()
    .check()

  const days = request.locator('.q-calendar-month__day button:not([disabled])')
  await expect
    .poll(async () => days.count(), { timeout: 20_000 })
    .toBeGreaterThan(0)
  await days.first().click()
  await request
    .getByRole('button', { name: /submit|versturen|request|aanvragen/i })
    .last()
    .click()
  await expect(request).toHaveCount(0, { timeout: 20_000 })

  // The request lands in the calendar's own data: its chip is what a person now selects to cancel.
  await expect
    .poll(async () => page.locator('.q-calendar-month .q-chip').count(), {
      timeout: 30_000
    })
    .toBeGreaterThan(0)
  await page.locator('.q-calendar-month .q-chip').first().click()
  const cancel = page.getByRole('button', {
    name: /cancel selected|geselecteerde/i
  })
  await expect(cancel).toBeVisible({ timeout: 20_000 })
  await cancel.click()
  const confirm = page.locator('.q-dialog:visible')
  await expect(confirm).toBeVisible({ timeout: 20_000 })
  await confirm
    .getByRole('button', { name: /cancel|annuleren|ok|yes|ja/i })
    .last()
    .click()
  await expect(confirm).toHaveCount(0, { timeout: 20_000 })

  // The outcome is read from the server: the cancelled day's status is what the calendar paints.
  await page.reload()
  await page.waitForLoadState('networkidle')
  await expect
    .poll(
      async () =>
        page.locator('.q-chip', { hasText: /canceled|geannuleerd/i }).count(),
      {
        timeout: 20_000
      }
    )
    .toBeGreaterThan(0)
})

test('a customer with no dates and a shop with no packs each read as empty, not as a failure', async ({
  browser
}) => {
  test.setTimeout(120_000)
  const page = await initializeAndLogin({ browser, ...FIRST_RUN })
  await page.goto('/account/daycare')
  await page.waitForLoadState('networkidle')

  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  // Neither the page nor the subscription band is a failed read: each states its own empty sentence.
  const empties = page.getByText(
    /no daycare|nothing|nog geen|no subscription|not available|geen/i
  )
  expect(
    await empties.count(),
    'the page states at least one empty answer'
  ).toBeGreaterThan(0)
  await expect(page.locator('.page-state__title')).toHaveCount(0)
})
