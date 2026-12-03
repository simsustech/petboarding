import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

// import { format } from 'date-fns'
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

let page: Page

const time = new Date().getTime()

const openingTime = {
  name: `Opening time ${time}`,
  startTime: '20:00',
  endTime: '21:00'
}
test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, email, password })
  // Signed out, the rail renders Home only; a signed-in role renders its own set.
  await expect
    .poll(() => page.locator('.q-drawer .q-item').count(), {
      message: 'the navigation rail renders the active role destinations'
    })
    .toBeGreaterThan(1)
})

test.describe('Opening times', async () => {
  test('Create opening time', async () => {
    await page.goto('/admin/configuration/openingtimes')
    await page.waitForLoadState('networkidle')

    await page.locator('#fabAdd').click()
    await page.getByLabel('Name').fill(openingTime.name)
    await page.getByLabel('Start time').fill(openingTime.startTime)
    await page.getByLabel('End time').fill(openingTime.endTime)

    await page.locator('text=Submit').click()

    await expect(page.locator(`text=${openingTime.name}`)).toBeVisible()
  })
  test('Update opening time', async () => {
    await page.getByRole('listitem').last().getByRole('button').click()
    await page.getByTestId('edit-button').last().click()
    const dialog = page.locator('.q-dialog').last()
    await dialog.isVisible()
    await dialog.getByLabel('Name').fill('UpdatedName')
    await dialog.locator('text=Submit').click()
    await delay(100)
    await expect(page.getByText('UpdatedName').first()).toBeVisible()
  })

  test('Delete opening time', async () => {
    await page.getByRole('listitem').last().getByRole('button').click()
    await page.getByTestId('delete-button').last().click()
    const dialog = page.locator('.q-dialog').last()
    await dialog.isVisible()
    await dialog.locator('text=Ok').click()

    await expect(page.getByText('UpdatedName')).toHaveCount(0)
  })
})
