import { expect, test } from '@playwright/test'
import { initializePage } from '../setup'

/**
 * Two pages that used to state the wrong fact when their request failed.
 *
 * The announcement band rendered "No announcements" for a failed read, and the OAuth landing sat at
 * "redirecting" for a rejected exchange — both indistinguishable from a slow or empty answer. The
 * failure is forced here by aborting the very request each page makes, so the assertion is about the
 * *state*, not about the component that renders it.
 */
test.describe('A failed read is stated, not disguised', () => {
  test('the announcement band names the failure and offers the retry', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    // Every announcement read fails, as an unreachable API would.
    await page.route(
      /public\.getAnnouncements|public\.getUrgentAnnouncements/,
      (route) => route.abort('failed')
    )
    await page.goto('/')
    await page.waitForLoadState('networkidle').catch(() => {})

    const band = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: /announcement/i }) })
    await expect(band).toBeVisible({ timeout: 20_000 })
    // The failure state, not the empty sentence: title, body and the retry control.
    await expect(
      band.getByText('Something went wrong', { exact: false })
    ).toBeVisible({
      timeout: 20_000
    })
    await expect(band.getByRole('button', { name: /retry/i })).toBeVisible()
    await expect(band).not.toContainText('No announcements')
  })

  test('the OAuth landing states a failed exchange instead of "redirecting"', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    // `/redirect` with no `state` and no `code` is a callback the client must refuse; the page used
    // to sit at "redirecting" for it, which is indistinguishable from a slow exchange.
    await page.goto('/redirect')
    await page.waitForLoadState('networkidle').catch(() => {})

    await expect(
      page.getByText('We could not complete the sign-in.')
    ).toBeVisible({
      timeout: 20_000
    })
    await expect(page.locator('[role="status"]').first()).toContainText(
      'could not complete'
    )
    // The way back is a control, not a dead end (the page's own retry is the home route).
    await expect(page.locator('a[href="/"]').first()).toBeVisible({
      timeout: 15_000
    })
  })
})
