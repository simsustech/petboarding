import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

// import { format } from 'date-fns'
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

let page: Page

const time = new Date().getTime()
const announcement = {
  title: `Title ${time}`,
  message: `Message ${time}`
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

test.describe('Announcements', async () => {
  test('Create announcement', async () => {
    await page.goto('/admin/announcements')
    await page.waitForLoadState('networkidle')

    await page.getByTestId('create').click()
    await page.getByLabel('Title*').fill(announcement.title)
    await page.getByLabel('Message').fill(announcement.message)
    // await page.getByLabel('Expiration date').fill('2040/01/01')
    const [YYYY, MM, DD] = '2040-01-01'.split('-')
    await page.getByPlaceholder('DD').first().fill(DD)
    await page.getByPlaceholder('MM').first().fill(MM)
    await page.getByPlaceholder('YYYY').first().fill(YYYY)

    await page.locator('text=Submit').click()

    await expect(page.locator(`text=${announcement.message}`)).toBeVisible()
  })
  test('Update announcement', async () => {
    await page.getByRole('listitem').last().getByRole('button').click()
    await page.getByTestId('edit-button').last().click()
    const dialog = page.locator('.q-dialog').last()
    await dialog.isVisible()
    await dialog.getByLabel('Title*').fill('UpdatedTitle')
    await dialog.locator('text=Submit').click()
    await delay(100)
    await expect(page.getByText('UpdatedTitle').first()).toBeVisible()
  })

  test('Delete announcement', async () => {
    await page.getByRole('listitem').last().getByRole('button').click()
    await page.getByTestId('delete-button').last().click()
    const dialog = page.locator('.q-dialog').last()
    await dialog.isVisible()
    await dialog.locator('text=Ok').click()

    await expect(page.getByText('UpdatedTitle')).toHaveCount(0)
  })
})
