import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

const email = 'test2@petboarding.app'
const password = 'qjiNWdT8L'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, email, password })
  await page.goto('/user')
  await page.waitForLoadState('networkidle')
})

const band = (title: string) =>
  page
    .locator('section')
    .filter({ has: page.locator('h2', { hasText: title }) })

test.describe('The sign-in band is where the account is managed', () => {
  test('the band states the email this sign-in belongs to', async () => {
    // pages/UserPage.vue: the Sign-in band lists the account's own email and name, because those
    // belong to the sign-in, not to the boarding the customer pays for.
    const signIn = band('Sign-in')
    await expect(signIn).toHaveCount(1, { timeout: 15000 })
    await expect(
      signIn,
      'the band names the email the session was established with'
    ).toContainText(email)
  })

  test('changing the email address and the password are links to the interaction app', async () => {
    // UserPage.vue's `emailChangeUri` / `passwordChangeUri`: a sign-in change happens in the
    // interaction app, so these are `href`s rather than in-page forms. Asserting the href keeps the
    // test inside this app and does not mutate the fixture's sign-in.
    const signIn = band('Sign-in')
    const changeEmail = signIn.locator('a', { hasText: 'Change email address' })
    const changePassword = signIn.locator('a', { hasText: 'Change password' })

    await expect(changeEmail).toHaveCount(1)
    await expect(changeEmail).toHaveAttribute(
      'href',
      /\/interaction\/email\/change$/
    )
    await expect(changePassword).toHaveCount(1)
    await expect(changePassword).toHaveAttribute(
      'href',
      /\/interaction\/password\/change$/
    )
  })

  test('the sign-out row and the way into the boarding both exist', async () => {
    // `data-testid="sign-out"` ends the session; `open-boarding` is the only route from the account
    // page to the customer's own records, and it goes to the dashboard at `/account`.
    const signIn = band('Sign-in')
    await expect(signIn.getByTestId('sign-out')).toBeVisible()
    await expect(signIn.getByTestId('sign-out')).toContainText('Sign out')
    await expect(
      band('Your boarding').getByTestId('open-boarding')
    ).toBeVisible()
  })

  test('open-boarding lands on the customer dashboard', async () => {
    await page.getByTestId('open-boarding').click()
    await page.waitForURL(/\/account$/, { timeout: 15000 })

    // `/account` is the dashboard now, so arriving there is the five bands rather than the links
    // the Rail would carry; `Your details` is the first band AccountPage.vue renders.
    await expect(
      page.locator('section h2', { hasText: 'Your details' })
    ).toBeVisible({ timeout: 15000 })
    await expect(page.getByTestId('open-boarding')).toHaveCount(0)
  })
})
