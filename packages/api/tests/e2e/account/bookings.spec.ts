import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({
    browser,
    email: 'test2@petboarding.app',
    password: 'qjiNWdT8L'
  })
  await page.goto('/account/bookings')
  await page.waitForLoadState('networkidle')
})

/**
 * `BookingItemContent.vue`'s `stayDates` — "Feb 1, 2026 until Feb 11, 2026", the language's
 * `booking.until` between the two short dates. The rows are the seeded stays of the customer the
 * fixture signs in as, read from the page rather than from a literal the seed would have to keep.
 */
const STAY_DATES =
  /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4}) until ([A-Z][a-z]{2}) (\d{1,2}), (\d{4})/

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
]

/** The short form's date as the UTC midnight it stands for. */
const asUtc = (month: string, day: string, year: string) =>
  Date.UTC(Number(year), MONTHS.indexOf(month), Number(day))

/** The long form `BookingExpansionItem.vue` writes into the row's own body. */
const longDate = (value: number) =>
  new Intl.DateTimeFormat('en-US', {
    dateStyle: 'full',
    timeZone: 'UTC'
  }).format(new Date(value))

/** Every rendered booking row, each stating its stay's dates in its own header. */
const bookingRows = () =>
  page.locator('.q-expansion-item').filter({ hasText: ' until ' })

const rowDates = (row: ReturnType<typeof bookingRows>) =>
  row.locator('span[class*="font-mono"]').filter({ hasText: ' until ' }).first()

test.describe('A customer reads their own booking rows', () => {
  test('every row states the stay it is for, not the service it was booked as', async () => {
    // account/BookingsPage.vue passes `show-stay-dates` to BookingExpansionItem, so a person
    // paying reads "Feb 1, 2026 until Feb 11, 2026" instead of the desk's "Morning, 10.5 days".
    const rows = bookingRows()
    await expect(rows.first()).toBeVisible({ timeout: 15000 })

    const count = await rows.count()
    expect(count, 'the fixture customer has at least one stay').toBeGreaterThan(
      0
    )

    for (let index = 0; index < count; index++) {
      const text = (await rowDates(rows.nth(index)).innerText())
        .replace(/\s+/g, ' ')
        .trim()
      expect(text, `row ${index + 1} states a stay's dates`).toMatch(STAY_DATES)
      expect(
        text,
        'the dates are whole, not cut with an ellipsis'
      ).not.toContain('…')
    }
  })

  test('the row keeps the desk note on its own line, whole', async () => {
    // BookingItemContent's `stack-notes`: the note is `basis-full`, so it takes a line of its own
    // instead of competing with the price for the row's tail, and it is `w-full` — it wraps rather
    // than truncating what the desk wrote.
    const row = bookingRows()
      .filter({ has: page.locator('span[class*="basis-full"]') })
      .first()
    await expect(row).toBeVisible({ timeout: 15000 })

    const dates = await rowDates(row).boundingBox()
    const note = row.locator('span[class*="basis-full"]').first()
    await expect(note).toBeVisible()

    const measured = await note.evaluate((element) => {
      const style = getComputedStyle(element)
      const box = element.getBoundingClientRect()
      return {
        text: element.textContent?.replace(/\s+/g, ' ').trim() ?? '',
        textOverflow: style.textOverflow,
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        top: box.top
      }
    })

    expect(measured.text, 'the note carries the desk note').not.toBe('')
    expect(
      measured.top,
      'the note sits below the row, on its own line'
    ).toBeGreaterThanOrEqual(dates!.y + dates!.height - 1)
    expect(measured.textOverflow, 'the note is not ellipsized').not.toBe(
      'ellipsis'
    )
    expect(
      measured.scrollWidth,
      'the note wraps inside its own box rather than overflowing it'
    ).toBeLessThanOrEqual(measured.clientWidth + 1)
  })

  test('expanding a row reveals its detail body', async () => {
    // The header is the summary; BookingExpansionItem's body states the same stay in full (the
    // long dates, the opening-time names, the length) — that is where a customer edits or cancels.
    const row = bookingRows().first()
    await expect(row).toBeVisible({ timeout: 15000 })
    const dates = (await rowDates(row).innerText()).replace(/\s+/g, ' ').trim()
    const match = dates.match(STAY_DATES)
    expect(match).not.toBeNull()

    const bodyDates = row.locator('a').first()
    await expect(
      bodyDates,
      'a collapsed row keeps its body closed'
    ).toBeHidden()

    await rowDates(row).click()
    await expect(bodyDates).toBeVisible({ timeout: 15000 })
    await expect(bodyDates).toContainText(
      longDate(asUtc(match![1], match![2], match![3]))
    )
  })
})
