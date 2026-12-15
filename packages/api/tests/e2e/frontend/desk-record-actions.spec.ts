import { expect, test } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'
import type { Page } from '@playwright/test'

/**
 * Three capabilities the inventory called `missing` and which now exist:
 *
 * - the agenda prints (its own sheet, `/print/agenda/<date>`, with a control on the screen),
 * - the desk edits a contact person (it could only add one),
 * - a customer deletes their own pet, behind a prompt that names it.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }
const CUSTOMER = { email: 'test2@petboarding.app', password: 'qjiNWdT8L' }

const asRole = async (page: Page, role: 'Employee' | 'Administrator') => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
  if (new RegExp(role, 'i').test(await roleSwitch.inputValue())) return
  await roleSwitch.click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: role, exact: true })
    .first()
    .click()
  await expect(roleSwitch).toHaveValue(new RegExp(role, 'i'), {
    timeout: 20_000
  })
}

test.describe('Desk and customer record actions', () => {
  test('the agenda prints its own day', async ({ browser }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await asRole(page, 'Employee')
    await page.goto('/employee/agenda')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const print = page.getByTestId('print-agenda')
    await expect(print).toBeVisible({ timeout: 20_000 })
    await print.click()

    await expect(page).toHaveURL(/\/print\/agenda\/\d{4}-\d{2}-\d{2}/, {
      timeout: 20_000
    })
    // The sheet states its day, offers the way back, and reads the opening times the desk works in.
    await expect(page.locator('h1')).toContainText(/Agenda/, {
      timeout: 20_000
    })
    await expect(page.locator('[data-print-back]')).toBeVisible()
    await expect(page.getByText('Morning').first()).toBeVisible()
  })

  test('the desk edits a contact person, and the band states the change', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await asRole(page, 'Employee')
    await page.goto('/employee/customers/2')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const edit = page.locator('[data-testid^="edit-contact-person-"]').first()
    await expect(edit).toBeVisible({ timeout: 20_000 })
    await edit.click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toContainText('Edit contact person', {
      timeout: 15_000
    })
    // The form arrives filled with the row it was opened from — a title alone is not an edit.
    const firstName = dialog
      .locator('.q-field')
      .filter({ hasText: 'First name' })
      .first()
    await expect(firstName.locator('input')).not.toHaveValue('')
    await firstName.locator('input').fill('EditedFirst')
    await dialog.locator('text=Submit').click()
    await expect(dialog).toHaveCount(0, { timeout: 20_000 })

    // The band reads the record back from the API, not from the local copy.
    await page.reload()
    await waitForAppReady(page)
    await expect(
      page.locator('section').filter({ hasText: 'Contact people' }).first()
    ).toContainText('EditedFirst', { timeout: 20_000 })
  })

  test('a customer deletes their own pet behind a prompt that names it', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...CUSTOMER })
    await page.goto('/account/pets')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    // The card is the element that carries the delete control; the page has no list id of its own.
    const card = page
      .locator('.q-card')
      .filter({ has: page.locator('[data-testid^="delete-pet-"]') })
      .first()
    await expect(card).toBeVisible({ timeout: 20_000 })
    const petName = (await card.innerText()).split('\n')[0].trim()

    await page.locator('[data-testid^="delete-pet-"]').first().click()
    const prompt = page.locator('.q-dialog:visible')
    await expect(prompt).toContainText('Delete pet', { timeout: 15_000 })
    await expect(prompt).toContainText(petName)
    await prompt.getByRole('button', { name: 'OK', exact: true }).click()

    await expect(
      page
        .locator('.q-card')
        .filter({ has: page.locator('[data-testid^="delete-pet-"]') })
    ).toHaveCount(0, { timeout: 20_000 })
    await expect(page.locator('.q-notification')).toContainText(/deleted/i, {
      timeout: 15_000
    })
  })
})
