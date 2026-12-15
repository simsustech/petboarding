import { expect, test } from '@playwright/test'
import { initializeAndLogin, initializePage, login } from '../setup'
import type { Page } from '@playwright/test'

/**
 * The desk can start an account and give one a new credential — the two halves of the inventory's
 * "credential reset" absence. The proof is the only one that matters: the person signs in with what
 * the desk set, in a browser that never carried the administrator's session.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const asAdministrator = async (page: Page) => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
  if (/administrator/i.test(await roleSwitch.inputValue())) return
  await roleSwitch.click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: 'Administrator', exact: true })
    .first()
    .click()
  await expect(roleSwitch).toHaveValue(/administrator/i, { timeout: 20_000 })
}

/**
 * Sign in as the new account and report whether the app accepted the credential. The signed-in
 * shell's own "Account" destination is the fact: a refused credential leaves the interaction form,
 * which has no rail. (A page text check was wrong once: an UNAUTHORIZED toast says "wrong" too.)
 */
const signIn = async (
  page: Page,
  email: string,
  password: string
): Promise<boolean> => {
  await login({ page, email, password })
  await page.waitForLoadState('networkidle')
  return (await page.locator('a[href="/account"]').count()) > 0
}

/**
 * The same form, submitted with a credential the shop replaced. The suite's `login` waits for the
 * app to land somewhere and a refused credential never does, so this leg drives the form itself and
 * reads the answer: the interaction form is still on screen.
 */
const signInRefused = async (
  page: Page,
  email: string,
  password: string
): Promise<boolean> => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const loginButton = page.locator('button >> text=Login').first()
  if (await loginButton.count()) {
    await loginButton.click().catch(() => {})
  }
  const emailField = page.locator('text="Email"').first()
  await emailField.waitFor({ state: 'visible', timeout: 45_000 })
  await page
    .locator('input[type="email"], input[name="email"]')
    .first()
    .fill(email)
  await page.locator('input[type="password"]').first().fill(password)
  await page.locator('button >> text=Login').first().click()
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1000)
  return (await page.locator('text="Email"').count()) > 0
}
test.describe('An account’s life at the desk', () => {
  // Two dialogs and up to three fresh sign-ins per leg: each cold login is the full OIDC
  // interaction form, so the default 30 s and a tight 180 s both cut the round-trip.
  test.describe.configure({ timeout: 420_000 })

  test('the desk creates an account and the person signs in with it', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin/accounts')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)

    const stamp = Date.now()
    const email = `new-desk-${stamp}@petboarding.app`
    const password = `Desk-${stamp}`

    await page.getByTestId('create-account').click()
    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    await dialog.getByRole('textbox', { name: 'Email address' }).fill(email)
    await dialog.getByRole('textbox', { name: 'Name' }).fill(`Desk ${stamp}`)
    await dialog.getByRole('textbox', { name: 'Password' }).fill(password)
    await dialog
      .getByRole('button', { name: /submit|opslaan/i })
      .first()
      .click()
    await expect(dialog).toHaveCount(0, { timeout: 20_000 })
    await expect(page.getByText(email, { exact: false }).first()).toBeVisible({
      timeout: 20_000
    })

    // A second browser carries no session of its own: only the credential can get it in.
    const other = await initializePage({ browser })
    expect(
      await signIn(other, email, password),
      'the account the desk created signs in with the password the desk set'
    ).toBe(true)
    await other.context().close()
  })

  test('a reset password replaces the old one', async ({ browser }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/admin/accounts')
    await page.waitForLoadState('networkidle')
    await asAdministrator(page)

    // The account this leg resets is the one it created, so no seeded fixture is disturbed.
    const stamp = Date.now()
    const email = `reset-desk-${stamp}@petboarding.app`
    const first = `First-${stamp}`
    const second = `Second-${stamp}`

    await page.getByTestId('create-account').click()
    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    await dialog.getByRole('textbox', { name: 'Email address' }).fill(email)
    await dialog.getByRole('textbox', { name: 'Name' }).fill(`Reset ${stamp}`)
    await dialog.getByRole('textbox', { name: 'Password' }).fill(first)
    await dialog
      .getByRole('button', { name: /submit|opslaan/i })
      .first()
      .click()
    await expect(dialog).toHaveCount(0, { timeout: 20_000 })
    await page.waitForLoadState('networkidle')

    await page.getByTestId('reset-password').click()
    const resetDialog = page.locator('.q-dialog:visible')
    await expect(resetDialog).toBeVisible({ timeout: 20_000 })
    // The account is named by its address: a reset is not limited to the rows the table happens to
    // show, which is what made an account three pages down unselectable.
    await resetDialog
      .getByRole('textbox', { name: 'Email address' })
      .fill(email)
    await resetDialog.getByRole('textbox', { name: 'Password' }).fill(second)
    await resetDialog
      .getByRole('button', { name: /submit|opslaan/i })
      .first()
      .click()
    await expect(resetDialog).toHaveCount(0, { timeout: 20_000 })

    const other = await initializePage({ browser })
    expect(await signIn(other, email, second), 'the new password gets in').toBe(
      true
    )
    await other.context().close()

    const stale = await initializePage({ browser })
    expect(
      await signInRefused(stale, email, first),
      'the replaced password no longer gets in'
    ).toBe(true)
    await stale.context().close()
  })
})
