import { expect, test } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * `/user` is the credentials page, not the boarding one: who is signed in, how to change the address
 * or the password, how to sign out, and a way back to the boarding record. Two index rows were
 * untested — seeing the account's own identity, and changing the email address — and the second one
 * is a door into the OIDC interaction, so what a leg can honestly assert is that the door says where
 * it goes rather than that the address was rewritten here.
 */
const CUSTOMER = { email: 'test2@petboarding.app', password: 'qjiNWdT8L' }

test('the credentials page states who is signed in, and offers the two changes', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: CUSTOMER.email, password: CUSTOMER.password })

  await page.goto('/user')
  await page.waitForLoadState('networkidle')

  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  // The signed-in identity, in the two field pairs the page states (`FieldList` renders a `dl`:
  // the label is a `dt`, its value the `dd` beside it) — a credentials page that does not name the
  // account is a menu of buttons.
  await expect(page.locator('dd').first()).toHaveText(CUSTOMER.email, {
    timeout: 20_000
  })

  // Both rows are links into the OIDC interaction pages; the door's destination is the capability.
  const changeEmail = page.locator('a[href*="/interaction/email/change"]')
  await expect(changeEmail).toBeVisible({ timeout: 20_000 })
  await expect(
    page.locator('a[href*="/interaction/password/change"]')
  ).toBeVisible({ timeout: 20_000 })

  // Sign-out is the page's own control, and the boarding record keeps its door beside it.
  await expect(page.getByTestId('sign-out')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('open-boarding')).toBeVisible({
    timeout: 20_000
  })
})

test('the change-email row opens the interaction page it names', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: CUSTOMER.email, password: CUSTOMER.password })

  await page.goto('/user')
  await page.waitForLoadState('networkidle')
  const changeEmail = page.locator('a[href*="/interaction/email/change"]')
  await expect(changeEmail).toBeVisible({ timeout: 20_000 })
  await changeEmail.click()

  await expect(page).toHaveURL(/\/interaction\/email\/change/, {
    timeout: 20_000
  })
  // The page's own body arrives from the interaction app (a form with the address), not from the
  // shell: an interaction that renders nothing is the failure that route was fixed for.
  await expect(page.locator('form, .q-page, main').first()).toBeVisible({
    timeout: 20_000
  })
})
