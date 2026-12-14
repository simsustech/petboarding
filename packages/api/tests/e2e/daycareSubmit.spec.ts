import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializePage, login, waitForAppReady } from './setup'

/**
 * Regression for the reported production error "done is not a function (in
 * 'done')" when a customer submitted daycare dates.
 *
 * The customer path has exactly one visible submit affordance: the `type="submit"`
 * button inside `DaycareForm`'s own `<q-form>` (the dialog's header submit is
 * hidden with `:display="true"` on `/account/daycare`). So this test must click
 * *that* button — the dialog header button would exercise a different code path.
 */
test('customer submits daycare dates through the form submit button', async ({
  browser
}) => {
  test.setTimeout(240000)
  const page = await initializePage({ browser })
  await login({ page, email: 'test1@petboarding.app', password: 'qjiNWdT8L' })

  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(String(error)))

  await page.goto('/account/daycare')
  // The page is server-rendered, so the button is visible before Vue mounts and a click that lands
  // first opens nothing (the same hydration race `daycareMonthNavigation` guards).
  await waitForAppReady(page)
  const fab = page.getByTestId('create-daycare')
  await fab.waitFor({ state: 'visible', timeout: 15000 })
  // The FAB is disabled until the pets query answers — its label then names the
  // prerequisite — and a click on a disabled button opens no dialog at all.
  await expect(fab).toBeEnabled({ timeout: 15000 })
  // The FAB carries the "seek attention" pulse while the customer has no daycare
  // dates, which makes Playwright's stability check never settle, and the app's
  // global loading backdrop can briefly sit on top of it.
  await page
    .locator('.q-loading__backdrop')
    .waitFor({ state: 'detached', timeout: 15000 })
    .catch(() => {})
  await fab.click({ force: true })

  // Pick a pet so the calendar and the submit button become usable. The picker is
  // scoped to the dialog: the rail's role switch is a `.q-select` too, and it is
  // earlier in the document than the dialog's teleported content.
  const petSelect = page.locator('.q-dialog .q-select').first()
  await petSelect.waitFor({ state: 'visible', timeout: 15000 })
  await petSelect.click()
  await page.getByRole('option').first().click()
  await page.keyboard.press('Escape')

  // The dialog's calendar — scoped to `.q-dialog` because the page behind it
  // renders its own (non-interactive) calendar.
  // The form's own validation gates the submit: without the terms checkbox the
  // `else` branch runs instead (`done(false)`).
  await page
    .getByRole('checkbox', { name: /terms and conditions/i })
    .last()
    .check()

  const day = page.locator(
    '.q-dialog .q-calendar-month__day button:not([disabled])'
  )
  await expect
    .poll(async () => await day.count(), { timeout: 20000 })
    .toBeGreaterThan(0)
  await day.first().click()

  await expect(page.locator('text=1 date selected').last()).toBeVisible({
    timeout: 15000
  })

  const submit = page.getByRole('button', { name: /Add daycare/ }).last()
  await expect(submit).toBeEnabled({ timeout: 15000 })
  await submit.click()

  // The reported symptom: the parent's `done()` call throws because the form
  // emitted the QForm event payload instead of `{ data, done }`.
  await expect(
    page.locator('.q-notification', { hasText: 'is not a function' })
  ).toHaveCount(0, { timeout: 15000 })

  await expect(page.locator('text=Daycare dates added').last()).toBeVisible({
    timeout: 15000
  })

  expect(
    pageErrors.filter((error) => error.includes('is not a function'))
  ).toEqual([])
})

/** Open the customer's "add daycare dates" dialog, pick the pet at `petIndex`, and name it. */
const openDaycareDialog = async (page: Page, petIndex: number) => {
  await page.goto('/account/daycare')
  await waitForAppReady(page)
  const fab = page.getByTestId('create-daycare')
  await expect(fab).toBeEnabled({ timeout: 15000 })
  await page
    .locator('.q-loading__backdrop')
    .waitFor({ state: 'detached', timeout: 15000 })
    .catch(() => {})
  await fab.click({ force: true })

  const petSelect = page.locator('.q-dialog .q-select').first()
  await expect(petSelect).toBeVisible({ timeout: 15000 })
  await petSelect.click()
  const option = page.getByRole('option').nth(petIndex)
  const name = (await option.innerText()).trim()
  await option.click()
  await page.keyboard.press('Escape')

  await page
    .getByRole('checkbox', { name: /terms and conditions/i })
    .last()
    .check()

  return name
}

test('customer cancels a daycare date and the row states it', async ({
  browser
}) => {
  test.setTimeout(240000)
  const page = await initializePage({ browser })
  await login({ page, email: 'test1@petboarding.app', password: 'qjiNWdT8L' })

  const petName = await openDaycareDialog(page, 1)

  // The last free day of the calendar view, so the date does not collide with the leg above.
  const day = page.locator(
    '.q-dialog .q-calendar-month__day button:not([disabled])'
  )
  await expect
    .poll(async () => await day.count(), { timeout: 20000 })
    .toBeGreaterThan(0)
  await day.last().click()

  const submit = page.getByRole('button', { name: /Add daycare/ }).last()
  await expect(submit).toBeEnabled({ timeout: 15000 })
  await submit.click()

  // Creation ends in its own dialog; the list is behind it, so it has to be acknowledged first.
  const added = page.locator('.q-dialog', { hasText: 'Daycare dates added' })
  await expect(added).toBeVisible({ timeout: 15000 })
  await added.getByRole('button', { name: 'OK', exact: true }).click()
  await expect(added).not.toBeVisible({ timeout: 15000 })

  // The date is listed in the customer's own upcoming dates, with a way to withdraw it.
  const rows = page.locator('.q-list .q-item').filter({ hasText: petName })
  const cancelled = rows.filter({ hasText: 'Canceled' })
  const before = await cancelled.count()
  await expect(rows.first()).toBeVisible({ timeout: 15000 })
  await rows
    .first()
    .getByRole('button', { name: /Cancel this date/ })
    .click()

  const confirm = page.locator('.q-dialog').last()
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: 'OK', exact: true }).click()

  await expect(
    page.locator('.q-notification', { hasText: 'Daycare dates cancelled.' })
  ).toBeVisible({ timeout: 15000 })

  // The outcome is the page's own state after a fresh read, not the toast: one more row for this
  // pet now states that it is cancelled.
  await page.goto('/account/daycare')
  await page.waitForLoadState('networkidle')
  await expect(
    page
      .locator('.q-list .q-item')
      .filter({ hasText: petName })
      .filter({ hasText: 'Canceled' })
  ).toHaveCount(before + 1, { timeout: 15000 })
})

test('a subscription purchase always ends in a stated answer', async ({
  browser
}) => {
  test.setTimeout(240000)
  const page = await initializePage({ browser })
  await login({ page, email: 'test1@petboarding.app', password: 'qjiNWdT8L' })

  // The purchase is a row of the pack band, offered once the covering pack is nearly used up
  // (`DaycarePage.vue:567`), so ask for one date first to spend a day.
  await openDaycareDialog(page, 1)
  const day = page.locator(
    '.q-dialog .q-calendar-month__day button:not([disabled])'
  )
  await expect
    .poll(async () => await day.count(), { timeout: 20000 })
    .toBeGreaterThan(0)
  await day.first().click()
  const submit = page.getByRole('button', { name: /Add daycare/ }).last()
  await expect(submit).toBeEnabled({ timeout: 15000 })
  await submit.click()
  const added = page.locator('.q-dialog', { hasText: 'Daycare dates added' })
  await expect(added).toBeVisible({ timeout: 15000 })
  await added.getByRole('button', { name: 'OK', exact: true }).click()
  await expect(added).not.toBeVisible({ timeout: 15000 })

  await page.goto('/account/daycare')
  await page.waitForLoadState('networkidle')

  const purchase = page.getByRole('button', {
    name: 'Purchase subscription',
    exact: true
  })
  if (!(await purchase.count())) {
    test.skip(true, 'the pack still covers five days — no purchase is offered')
    return
  }
  await purchase.first().click()

  const dialog = page.locator('.q-dialog').last()
  await expect(dialog).toBeVisible({ timeout: 10000 })
  // Step 1 picks the pack, step 2 the effective date, step 3 confirms.
  await dialog
    .getByRole('button', { name: 'Purchase', exact: true })
    .first()
    .click()
  await dialog.getByRole('button', { name: 'Next', exact: true }).click()
  await dialog.getByTestId('purchase-daycare-subscription-button').click()

  // This stack has no payment provider (`SLIMFACT_HOST` is unset, `user/customerDaycareSubscriptions.ts:266`),
  // so the purchase cannot be completed here — but it must never end silently: the customer is told
  // what happened, and the page does not navigate away to a checkout that does not exist.
  const notice = page
    .locator('.q-notification')
    .filter({ hasText: /Subscription purchase started|Saving failed/ })
    .first()
  await expect(notice).toBeVisible({ timeout: 30000 })
  await expect(page).toHaveURL(/account\/daycare/)
})
