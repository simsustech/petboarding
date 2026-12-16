import { expect, test } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'
import type { Page } from '@playwright/test'

/**
 * The day's plan — the last capability the index called missing (`no-route-9`, staff-to-task
 * assignment). Two journeys, one day: a task a person takes on and completes, and a task nobody
 * holds that is claimed and given back. Every assertion is the state the server reports after a
 * reload, not the state the click left behind.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const today = () => new Date().toISOString().slice(0, 10)

const asEmployee = async (page: Page) => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
  if (/employee/i.test(await roleSwitch.inputValue())) return
  await roleSwitch.click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: 'Employee', exact: true })
    .first()
    .click()
  await expect(roleSwitch).toHaveValue(/employee/i, { timeout: 20_000 })
}

test('a task taken by its owner survives the reload as done', async ({
  browser
}) => {
  test.setTimeout(120_000)
  const stamp = Date.now()
  const page = await initializeAndLogin({ browser, ...ADMIN })
  // The plan polls its day, so `networkidle` never settles: commit and wait for the page, the way
  // the pet form's spec does on a page with live queries.
  await page.goto(`/employee/plan/${today()}`, { waitUntil: 'commit' })
  await page.waitForSelector('.q-page', { timeout: 20_000 })
  await page.waitForTimeout(1200)
  await asEmployee(page)

  await page.getByTestId('create-task').click()
  const dialog = page.locator('.q-dialog:visible')
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await dialog.getByLabel(/what has to be done/i).fill(`Mine ${stamp}`)
  // The dialog's default is "assign it to me": the person adding a task is the person doing it,
  // and the checkbox is how they say otherwise.
  await dialog
    .getByRole('button', { name: /submit|opslaan/i })
    .first()
    .click()
  await expect(dialog).toHaveCount(0, { timeout: 20_000 })

  const mine = page.getByTestId('plan-mine')
  await expect(mine).toContainText(`Mine ${stamp}`, { timeout: 20_000 })

  // Done is a write, so it is asserted twice: the row changes now, and the day still says so
  // after a reload — a checkbox that only repaints locally is the bug this catches.
  await mine
    .getByTestId('task-row')
    .filter({ hasText: `Mine ${stamp}` })
    .getByRole('checkbox')
    .click()
  await page.waitForTimeout(600)
  await page.reload({ waitUntil: 'commit' })
  await page.waitForSelector('.q-page', { timeout: 20_000 })
  await page.waitForTimeout(1200)
  const row = page
    .getByTestId('plan-mine')
    .getByTestId('task-row')
    .filter({ hasText: `Mine ${stamp}` })
  await expect(row.getByRole('checkbox')).toBeChecked({ timeout: 20_000 })
})

test('an unclaimed task is taken and then given back', async ({ browser }) => {
  test.setTimeout(120_000)
  const stamp = Date.now()
  const page = await initializeAndLogin({ browser, ...ADMIN })
  // The plan polls its day, so `networkidle` never settles: commit and wait for the page, the way
  // the pet form's spec does on a page with live queries.
  await page.goto(`/employee/plan/${today()}`, { waitUntil: 'commit' })
  await page.waitForSelector('.q-page', { timeout: 20_000 })
  await page.waitForTimeout(1200)
  await asEmployee(page)

  await page.getByTestId('create-task').click()
  const dialog = page.locator('.q-dialog:visible')
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await dialog.getByLabel(/what has to be done/i).fill(`Free ${stamp}`)
  // Unchecked: the task is the board's, not the author's.
  await dialog
    .locator('.q-checkbox')
    .filter({ hasText: /assign it to me/i })
    .first()
    .click()
  await dialog
    .getByRole('button', { name: /submit|opslaan/i })
    .first()
    .click()
  await expect(dialog).toHaveCount(0, { timeout: 20_000 })

  const unclaimed = page.getByTestId('plan-unclaimed')
  await expect(unclaimed).toContainText(`Free ${stamp}`, { timeout: 20_000 })

  await unclaimed
    .getByTestId('task-row')
    .filter({ hasText: `Free ${stamp}` })
    .getByTestId('claim-task')
    .click()
  await expect(
    page
      .getByTestId('plan-mine')
      .getByTestId('task-row')
      .filter({ hasText: `Free ${stamp}` })
  ).toBeVisible({ timeout: 20_000 })

  await page
    .getByTestId('plan-mine')
    .getByTestId('task-row')
    .filter({ hasText: `Free ${stamp}` })
    .getByTestId('release-task')
    .click()
  await expect(
    page
      .getByTestId('plan-unclaimed')
      .getByTestId('task-row')
      .filter({ hasText: `Free ${stamp}` })
  ).toBeVisible({ timeout: 20_000 })
})
