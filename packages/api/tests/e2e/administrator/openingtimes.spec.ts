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

    await page.getByTestId('create').click()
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

  test('An opening time keeps the holiday it excludes', async () => {
    // The rule that closes the shop on a holiday is stored per opening time, so the person who
    // ticked it has to find it ticked when the record is opened again. The store is a rule string
    // (`01-01`), which is exactly what a form that forgot to map its options back would drop.
    await page.goto('/admin/configuration/openingtimes')
    await page.waitForLoadState('networkidle')

    const name = `Holiday opening time ${time}`

    await page.getByTestId('create').click()
    const create = page.locator('.q-dialog').last()
    await expect(create).toBeVisible()
    await create.getByLabel('Name').fill(name)
    await create.getByLabel('Start time').fill(openingTime.startTime)
    await create.getByLabel('End time').fill(openingTime.endTime)

    // The holidays are the configured country's, so the test names the one it picked by reading
    // the option — a hardcoded holiday name breaks the day the country changes.
    await create.getByLabel('Unavailable holidays').click()
    const option = page.locator('.q-menu:visible').getByRole('option').first()
    const holiday = (await option.innerText()).trim()
    expect(holiday, 'the holiday list is empty').not.toBe('')
    await option.click()
    await page.keyboard.press('Escape')

    await create.locator('text=Submit').click()
    await expect(page.getByText(name)).toBeVisible({ timeout: 15000 })

    await page
      .getByRole('button', { name: `More options — ${name}`, exact: true })
      .click()
    await page.locator('.q-menu').last().getByTestId('edit-button').click()
    const reopen = page.locator('.q-dialog').last()
    await expect(reopen).toBeVisible()

    // The saved opening time states the same holiday it was submitted with.
    await expect(
      reopen.getByText(holiday, { exact: false }).first()
    ).toBeVisible({ timeout: 15000 })

    await reopen.locator('text=Submit').click()
    await expect(reopen).not.toBeVisible({ timeout: 15000 })

    // Clean up the record this test owns.
    await page
      .getByRole('button', { name: `More options — ${name}`, exact: true })
      .click()
    await page.locator('.q-menu').last().getByTestId('delete-button').click()
    const confirm = page.locator('.q-dialog').last()
    await expect(confirm).toBeVisible()
    await confirm.getByRole('button', { name: 'OK', exact: true }).click()
    await expect(page.getByText(name)).toHaveCount(0, { timeout: 15000 })
  })
})
