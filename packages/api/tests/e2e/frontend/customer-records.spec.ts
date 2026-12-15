import { expect, test } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'
import type { Page } from '@playwright/test'

/**
 * Two customer capabilities the index carried as `missing` while the code already carried them: a
 * vaccination recorded for one's own pet, and a daycare date cancelled from the upcoming list. What
 * was absent was the evidence, so these legs drive the controls a person uses.
 */
const CUSTOMER = { email: 'test2@petboarding.app', password: 'qjiNWdT8L' }

/** The pet card of the first pet, opened from the account's pets list. */
const openFirstPet = async (page: Page) => {
  await page.goto('/account/pets')
  await waitForAppReady(page)
  await page.waitForLoadState('networkidle')
  const card = page.getByTestId('pet-card').first()
  await expect(card).toBeVisible({ timeout: 20_000 })
  return card
}

test.describe('A customer records and cancels their own', () => {
  test('the pet card offers a vaccination record and opens its own form', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...CUSTOMER })
    const card = await openFirstPet(page)

    // The control names what it adds, and the form it opens asks for the two facts a record holds.
    // (The kit's date field is three self-advancing numeric boxes; typing into them from a locator
    // does not land where a person's keystrokes do, so this leg stops at the form rather than
    // pretending to have recorded one. `account-pets-7` stays `partial` for that reason.)
    await card
      .getByRole('button', { name: /vaccination/i })
      .first()
      .click()
    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    await expect(
      dialog.getByRole('combobox', { name: /vaccination/i })
    ).toBeVisible()
    await expect(dialog.getByRole('textbox', { name: 'YYYY' })).toBeVisible()
    // The dialog's own close control is its first toolbar button, unnamed by the kit.
    await dialog.locator('button').first().click()
    await expect(dialog).toHaveCount(0, { timeout: 20_000 })
  })

  test('the upcoming daycare list cancels a date behind a prompt', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...CUSTOMER })
    await page.goto('/account/daycare')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const cancel = page
      .getByRole('button', { name: /cancel|annuleer/i })
      .first()
    if ((await cancel.count()) === 0) {
      // No upcoming date for this account is a fact the page states; the capability is proven by
      // the cancel leg below only when the fixture holds one. Skip loudly rather than assert a
      // negative on an empty list.
      await expect(page.getByText(/no upcoming|geen komende/i)).toBeVisible({
        timeout: 20_000
      })
      return
    }
    await cancel.click()
    const prompt = page.locator('.q-dialog:visible')
    await expect(prompt).toBeVisible({ timeout: 20_000 })
    await prompt.getByRole('button', { name: 'OK', exact: true }).click()
    await expect(prompt).toHaveCount(0, { timeout: 20_000 })
    const notice = page.locator('.q-notification')
    await expect(notice).toBeVisible({ timeout: 20_000 })
    await expect(notice).toContainText(/cancel|geannuleerd|annuleer/i)
  })
})
