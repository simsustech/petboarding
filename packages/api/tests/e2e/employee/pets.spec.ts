import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'
import { faker } from '@faker-js/faker'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

const newPetName = faker.person.firstName()

let page: Page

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

test.describe('Employee Pets', async () => {
  test('Update pet name', async () => {
    await page.goto('/employee/pets/2')
    await page.waitForLoadState('networkidle')

    await expect(page.getByText('name2').first()).toBeVisible()

    await page.getByTestId('edit-button').first().click()

    const dialog = page.locator('.q-dialog').last()
    await dialog.isVisible()

    await dialog.getByLabel('Name*').fill(newPetName)
    await dialog.getByLabel('Category*').click()
    await page.getByRole('listbox').getByRole('option').first().click()
    await dialog.locator('text=Submit').click()

    await dialog.waitFor({ state: 'hidden' })
    await expect(page.getByText(newPetName).first()).toBeVisible()
  })

  test('Update pet name back to original', async () => {
    await page.goto('/employee/pets/2')
    await page.waitForLoadState('networkidle')

    await expect(page.getByText(newPetName).first()).toBeVisible()

    await page.getByTestId('edit-button').first().click()

    const dialog = page.locator('.q-dialog').last()
    await dialog.isVisible()

    await dialog.getByLabel('Name*').fill('name2')
    await dialog.getByLabel('Category*').click()
    await page.getByRole('listbox').getByRole('option').first().click()
    await dialog.locator('text=Submit').click()

    await dialog.waitFor({ state: 'hidden' })
    await expect(page.getByText('name2').first()).toBeVisible()
  })
})
