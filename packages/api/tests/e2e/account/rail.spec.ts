import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

const email = 'test2@petboarding.app'
const password = 'qjiNWdT8L'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, email, password })
})

test.describe('The customer rail is the customer set', () => {
  test('the rail lists the six customer destinations and no staff work', async () => {
    // destinations.ts: a customer's rows are /account and its five children, grouped under
    // `navigation.myAccount`. The account used to fall through to the employee set when it held no
    // staff role, so Agenda and Kennel layout sat in front of a person who owns neither.
    await page.goto('/account')
    await page.waitForLoadState('networkidle')

    const rail = page.locator('.raster-rail__dest')
    await expect(rail.first()).toBeVisible({ timeout: 15000 })

    const labels = (await rail.allInnerTexts()).map((text) => text.trim())
    expect(labels).toEqual(
      expect.arrayContaining([
        'Account',
        'Pets',
        'Bookings',
        'Customer details',
        'Contact people',
        'Daycare'
      ])
    )
    expect(labels).not.toContain('Day overview')
    expect(labels).not.toContain('Agenda')
    expect(labels).not.toContain('Kennel layout')

    await expect(page.locator('.raster-rail__group').first()).toContainText(
      'My account'
    )
  })

  test('the phone bar is the first three customer destinations and More', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/account')
    await page.waitForLoadState('networkidle')

    // The phone projection is the frame's own footer: the kit's RasterLayout states it
    // (`raster-layout__footer`, `hidden lt-md:block`), so the box the app used to draw is gone and
    // the frame's is what a customer reads here.
    const bar = page.locator('.raster-layout__footer')
    await expect(bar).toBeVisible({ timeout: 15000 })
    await expect(bar).toContainText('Account')
    await expect(bar).toContainText('Pets')
    await expect(bar).toContainText('Bookings')
    await expect(bar).toContainText('More')
    await expect(bar).not.toContainText('Today')
    await expect(bar).not.toContainText('Agenda')
  })
})
