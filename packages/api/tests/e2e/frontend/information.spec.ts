import { expect, test } from '@playwright/test'
import { initializePage } from '../setup'

/**
 * The information page was written and linked from nowhere: a person who wanted to know where to
 * park had no route to it. It is a row in the bar's overflow menu now — the same menu that holds the
 * language, the theme and the terms — and the page states the four things a visit needs.
 */
test('the information page is reachable from the bar, and answers the four questions', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.waitForLoadState('networkidle')

  await page
    .getByRole('button', { name: /more options|meer opties/i })
    .first()
    .click()
  const menu = page.locator('.q-menu:visible')
  await expect(menu).toBeVisible({ timeout: 20_000 })
  await expect(
    menu.getByRole('link', { name: /information|informatie/i })
  ).toBeVisible({
    timeout: 20_000
  })
  await menu
    .getByRole('link', { name: /information|informatie/i })
    .first()
    .click()

  await expect(page).toHaveURL(/\/information/, { timeout: 20_000 })
  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  // Four bordered notices, one per question, and the terms are the page's one real link out.
  const rows = page.locator('.notice__text')
  expect(
    await rows.count(),
    'the four notices are on the page'
  ).toBeGreaterThanOrEqual(4)
  const terms = page.locator('a[href*="termsandconditions"]').first()
  await expect(terms).toBeVisible({ timeout: 20_000 })

  // "Open the terms" is the link doing something, not the link existing: the notice states where a
  // person can read the agreement, so the leg follows it and reads the page it lands on.
  const [notice] = await Promise.all([
    page.waitForEvent('popup'),
    terms.click()
  ])
  await notice.waitForLoadState('networkidle')
  await expect(notice).toHaveURL(/\/print\/termsandconditions/)
  await expect(notice.locator('h1')).toBeVisible({ timeout: 20_000 })
  await notice.close()
})
