import { expect, test } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'
import type { Page } from '@playwright/test'

/**
 * Record actions the inventory called `missing` and which now exist:
 *
 * - the agenda prints (its own sheet, `/print/agenda/<date>`, with a control on the screen),
 * - the desk creates and edits a contact person (it could only add one),
 * - a customer deletes their own pet, behind a prompt that names it,
 * - a customer deletes a contact person they added, and their own details — with the refusal
 *   stated as a sentence while pets still point at them.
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
    // The control is a link with the day's sheet as its destination; the click is followed from the
    // href rather than trusted, because the agenda's own date navigation rewrites the URL it lands
    // on (measured: clicking it left the screen on `/employee/agenda/<date>`).
    const href = await print.getAttribute('href')
    expect(href, 'the control points at the day sheet').toMatch(
      /\/print\/agenda\/\d{4}-\d{2}-\d{2}/
    )
    await page.goto(href!)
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

    // A pet of this leg's own. Deleting a seeded pet leaves every later leg that hardcodes its id
    // (the labels sheet reads pet 2) looking at an empty record — measured: `labels.spec` failed in
    // the run where this leg had removed one.
    const name = `Deletable ${Date.now()}`
    await page.getByTestId('create-pet').click()
    const form = page.locator('.q-dialog:visible')
    await expect(form).toBeVisible({ timeout: 20_000 })
    // The pet form's five required fields, in the order `account.spec.ts › createPet` drives them.
    await form.getByLabel('Name').fill(name)
    await form.getByLabel('Breed').fill('Boxer')
    await page.keyboard.press('Escape')
    await form.getByPlaceholder('DD').first().fill('05')
    await form.getByPlaceholder('MM').first().fill('05')
    await form.getByPlaceholder('YYYY').first().fill('2021')
    await form.getByLabel('Gender*').click()
    await page.getByRole('option', { name: 'Female' }).click()
    await form.getByLabel('Sterilized*').click()
    await page.getByRole('option', { name: 'Yes' }).click()
    await page.keyboard.press('Escape')
    await form.locator('text=Submit').click()
    await expect(form).toHaveCount(0, { timeout: 20_000 })

    // The card is the element that carries the delete control; the page has no list id of its own.
    const card = page
      .locator('.q-card')
      .filter({ has: page.locator('[data-testid^="delete-pet-"]') })
      .first()
    await expect(card).toBeVisible({ timeout: 20_000 })
    const petName = name

    await page
      .locator('.q-card')
      .filter({ hasText: name })
      .locator('[data-testid^="delete-pet-"]')
      .first()
      .click()
    const prompt = page.locator('.q-dialog:visible')
    await expect(prompt).toContainText('Delete pet', { timeout: 15_000 })
    await expect(prompt).toContainText(petName)
    await prompt.getByRole('button', { name: 'OK', exact: true }).click()

    // The card this leg created is gone; the customer's other pets are not what it asserts about.
    await expect(page.locator('.q-card').filter({ hasText: name })).toHaveCount(
      0,
      {
        timeout: 20_000
      }
    )
    // Two notices can be on screen (the pet that was just created is still saying "Pet saved."), so
    // the assertion names the one this leg caused.
    await expect(
      page.locator('.q-notification').filter({ hasText: /Pet deleted/i })
    ).toBeVisible({ timeout: 15_000 })
  })
})

test.describe('A customer removes what they added', () => {
  test('a contact person they added goes behind a prompt that names them', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...CUSTOMER })
    await page.goto('/account/contactpeople')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    // The leg creates the person it removes, so a seeded fixture cannot be the thing that vanished.
    const name = `Removable ${Date.now()}`
    await page.getByTestId('create-contact-person').click()
    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    const fields = dialog.locator('.q-field')
    await fields.nth(0).locator('input').fill('Removable')
    await fields.nth(1).locator('input').fill(name.split(' ')[1])
    await fields.nth(2).locator('input').fill('0612345678')
    // The kit's responsive dialog submits from its own toolbar, whose button is named "Submit".
    await dialog
      .getByRole('button', { name: /submit|opslaan/i })
      .first()
      .click()
    await expect(dialog).toHaveCount(0, { timeout: 20_000 })
    await expect(page.getByText(name, { exact: false }).first()).toBeVisible({
      timeout: 20_000
    })

    const card = page
      .getByTestId('contact-person-card')
      .filter({ hasText: name })
      .first()
    await card.getByTestId('delete-button').click()
    const prompt = page.locator('.q-dialog:visible')
    await expect(prompt).toBeVisible({ timeout: 20_000 })
    await expect(prompt).toContainText('Delete contact person')
    await expect(prompt).toContainText(name)
    await prompt.getByRole('button', { name: 'OK', exact: true }).click()
    await expect(prompt).toHaveCount(0, { timeout: 20_000 })
    await expect(page.getByText(name, { exact: false })).toHaveCount(0, {
      timeout: 20_000
    })
  })

  test('their own details refuse while pets point at them, and say what to remove', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...CUSTOMER })
    await page.goto('/account/customer')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const remove = page.getByTestId('delete-customer-details')
    await expect(remove).toBeVisible({ timeout: 20_000 })
    await remove.click()
    const prompt = page.locator('.q-dialog:visible')
    await expect(prompt).toBeVisible({ timeout: 20_000 })
    await prompt.getByRole('button', { name: 'OK', exact: true }).click()
    await expect(prompt).toHaveCount(0, { timeout: 20_000 })

    // A refusal is a sentence, not a 500: the notification names what still points at the record.
    const notice = page.locator('.q-notification')
    await expect(notice).toBeVisible({ timeout: 20_000 })
    await expect(notice).toContainText(/pet/i)
    await expect(notice).toContainText(/book/i)
    // The record itself is still there, which is what the refusal means.
    await expect(page.getByTestId('delete-customer-details')).toBeVisible()
  })
})
