import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  // `test2` holds no daycare subscription while the shop does sell a pack
  // (`seeds/test.ts`), which is the state the page's empty band and its purchase action exist for.
  page = await initializeAndLogin({
    browser,
    email: 'test2@petboarding.app',
    password: 'qjiNWdT8L'
  })
  await page.goto('/account/daycare')
  await page.waitForLoadState('networkidle')
})

const band = (title: string) =>
  page
    .locator('section')
    .filter({ has: page.locator('h2', { hasText: title }) })

test.describe('Daycare without a subscription', () => {
  test('the band states what is missing instead of rendering an empty box', async () => {
    // account/DaycarePage.vue: the subscriptions band renders whenever the shop sells a pack. With
    // none bought it states `customerDaycareSubscription.messages.noActiveSubscriptions` — a
    // frame with a count and no row is what a customer reads as "the page did not load".
    const subscriptions = band('Daycare subscriptions')
    await expect(subscriptions).toHaveCount(1, { timeout: 15000 })

    await expect(
      subscriptions,
      'the band says what the customer does not have, and where to get it'
    ).toContainText(
      'No daycare subscription yet. Buy one above, then pick the days in the calendar.'
    )

    // Not an empty box: the frame's body carries that sentence, so a customer has something to
    // read below the title instead of a count and a bare rule.
    const emptyState = subscriptions
      .locator('div')
      .filter({ hasText: 'No daycare subscription yet.' })
      .last()
    await expect(emptyState).toBeVisible()
    const measured = await emptyState.boundingBox()
    expect(
      measured?.height ?? 0,
      'the empty state occupies the band'
    ).toBeGreaterThan(0)
    const bandBox = await subscriptions.boundingBox()
    expect(bandBox?.height ?? 0).toBeGreaterThan(measured?.height ?? 0)
  })

  test('the header carries the purchase action a customer needs', async () => {
    // DaycarePage.vue's `purchase-subscription`: `allowPurchase` and no subscription of the
    // customer's own is exactly why the header offers it.
    await expect(page.getByTestId('purchase-subscription')).toBeVisible({
      timeout: 15000
    })
    await expect(page.getByTestId('create-daycare')).toBeVisible()
  })

  test('the calendar band explains how a date is added, in a bordered row', async () => {
    // DaycarePage.vue's calendar band: one instruction row, always rendered, and it is a bordered
    // notice rather than bare text on the padding — the row is how the page asks for the plus.
    const calendar = band('Calendar')
    await expect(calendar).toHaveCount(1)

    const instruction = calendar
      .locator('span')
      .filter({ hasText: 'Select the plus button to add dates.' })
      .first()
    await expect(instruction).toBeVisible({ timeout: 15000 })

    const border = await instruction.evaluate((element) => {
      const row = element.parentElement
      const style = row ? getComputedStyle(row) : null
      return {
        width: style?.borderTopWidth ?? '',
        style: style?.borderTopStyle ?? ''
      }
    })
    expect(border.width, 'the instruction row draws a border').toBe('1px')
    expect(border.style).toBe('solid')
  })
})
