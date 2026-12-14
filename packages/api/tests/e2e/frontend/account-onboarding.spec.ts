import { expect, test } from '@playwright/test'
import { initializePage } from '../setup'
import { openLogin } from '../auth-state'

/**
 * The two doors a person without an account needs, measured signed out.
 *
 * Both live in the interaction app the dev server serves (`/interaction/*`), and both were
 * *believed* missing in an earlier session: the route table keeps `passwordReset` commented out and
 * `PasswordReset.vue` does not exist. The flow exists under another name — `/interaction/password/change`
 * is the e-mail-OTP stepper ("Set a new password"), reachable without a session, and the login page
 * links to it as "Forgot your password?".
 */
test.describe('Signed-out doors', () => {
  test('a forgotten password leads to a stepper that states an unknown address', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.goto('/')
    await openLogin(page)

    await page.getByText('Forgot your password?').click()
    await expect(page).toHaveURL(/password\/change/)
    await expect(page.locator('h1')).toHaveText('Set a new password')

    // The stepper's first step is the address; the answer for one that is not registered is a
    // sentence, not a failed form (`/interaction/otp/request` answers 404).
    await page.locator('.q-field input').first().fill('nobody@petboarding.app')
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(
      page.getByText('Email address is not registered.')
    ).toBeVisible({
      timeout: 20_000
    })
  })

  test('registering is one link away from the sign-in page', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.goto('/')
    await openLogin(page)

    await page
      .locator('a[href$="register"], a:has-text("Create account")')
      .first()
      .click()
    await expect(page).toHaveURL(/interaction\/register/)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.getByLabel('Email', { exact: true }).first()).toBeVisible(
      {
        timeout: 45_000
      }
    )
  })
})
