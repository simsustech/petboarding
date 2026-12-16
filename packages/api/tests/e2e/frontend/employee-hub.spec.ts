import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * The front desk's hub. Two index rows were untested and they are the two halves of one sentence:
 * the page states how today looks before it lists anything (the figures in the head band, an em dash
 * where a count was never fetched), and every destination it lists goes somewhere.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

test('the hub states how today looks before it offers the destinations', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/employee')
  await page.waitForLoadState('networkidle')

  await expect(page.locator('h1')).toBeVisible({ timeout: 20_000 })
  // An unfetched figure is an em dash, never a zero — the page's own rule. Whatever the seed holds,
  // the band states a number or a dash per figure, and never an empty row.
  const figures = page.locator('.page-header b')
  await expect
    .poll(async () => figures.count(), { timeout: 20_000 })
    .toBeGreaterThanOrEqual(3)
  const texts = await figures.allInnerTexts()
  expect(
    texts.every((value) => /[\d—]/u.test(value)),
    `every figure states a number or a dash: ${texts.join(' | ')}`
  ).toBe(true)

  // The primary control is the day the desk is standing in.
  const primary = page.getByTestId('hub-primary')
  await expect(primary).toBeVisible({ timeout: 20_000 })
  await expect(primary).toHaveAttribute(
    'href',
    /\/employee\/agenda\/\d{4}-\d{2}-\d{2}/
  )
})

test('every destination the hub lists goes somewhere', async ({ browser }) => {
  // Seven destinations, one page load each: the default budget is what a two-page leg needs.
  test.setTimeout(180_000)
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/employee')
  await page.waitForLoadState('networkidle')

  // `[href]`: Quasar renders `q-item :to` as an anchor, and a row that is not one is a row that goes
  // nowhere — that is what this leg would have to report rather than skip.
  const links = page.locator('.q-list a.q-item[href]')
  const count = await links.count()
  expect(count, 'the hub lists destinations').toBeGreaterThan(2)

  // The hrefs are read *before* anything navigates: the first `goto` replaces the page, and a loop
  // that re-resolved `links` afterwards would be asking the destination for the hub's rows (which
  // is what made this leg report "no href" at row 1 with a selector that only matches anchors).
  const hrefs = await links.evaluateAll((els) =>
    els.map((el) => el.getAttribute('href') ?? '')
  )

  const failures: string[] = []
  for (const href of hrefs) {
    if (!href) {
      failures.push('a destination row carries no href')
      continue
    }
    await page.goto(href, { waitUntil: 'commit' })
    const arrived = await page
      .waitForSelector('h1', { timeout: 10_000 })
      .then(() => true)
      .catch(() => false)
    if (!arrived) failures.push(`${href}: no h1`)
  }
  expect(failures, failures.join('\n')).toEqual([])
})
