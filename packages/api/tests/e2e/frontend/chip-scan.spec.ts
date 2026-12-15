import { expect, test } from '@playwright/test'
import { initializeAndLogin, waitForAppReady } from '../setup'

/**
 * Scanning a chip number at the desk. The pet search's full-text vector carries `chip_number`
 * (`repositories/search.ts:150`), so a chip typed into the desk's search finds the pet it belongs to
 * — the capability the index called `missing` while the code carried it. The leg creates the pet it
 * scans, because the seed holds no chip.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }
const DESK_CUSTOMER = { id: 5, lastName: 'lastName5' }

test('a chip number typed at the desk finds the pet that holds it', async ({
  browser
}) => {
  // A create dialog, a record page and a search round-trip: the default 60 s is the wrong budget.
  test.setTimeout(180_000)
  const page = await initializeAndLogin({ browser, ...ADMIN })
  const chip = `CHIP${Date.now()}`
  const name = `Chip${Date.now()}`

  // Register the pet with its chip: the desk's own create dialog, the same form deskCreation drives.
  await page.goto('/employee/pets')
  await page.waitForLoadState('networkidle')
  await page.getByTestId('create-pet').click()
  const dialog = page.locator('.q-dialog:visible')
  await expect(dialog).toBeVisible({ timeout: 15_000 })

  const customerPicker = dialog.locator('input').first()
  await customerPicker.click()
  await customerPicker.fill(DESK_CUSTOMER.lastName)
  const menu = page.locator('.q-menu:visible')
  const option = menu
    .getByRole('option')
    .filter({ hasText: DESK_CUSTOMER.lastName })
    .first()
  await expect(option).toBeVisible({ timeout: 20_000 })
  await option.click()

  await dialog.getByLabel('Name').fill(name)
  await dialog.getByLabel('Breed').fill('Boxer')
  await page.keyboard.press('Escape')
  await dialog.getByPlaceholder('DD').first().fill('05')
  await dialog.getByPlaceholder('MM').first().fill('05')
  await dialog.getByPlaceholder('YYYY').first().fill('2021')
  await dialog.getByLabel('Gender*').click()
  await page.getByRole('option', { name: 'Female' }).click()
  await dialog.getByLabel('Sterilized*').click()
  await page.getByRole('option', { name: 'Yes' }).click()
  await page.keyboard.press('Escape')
  // The chip is the pet's own identifier; the form labels it in the pet's own vocabulary.
  await dialog.getByLabel(/chip/i).fill(chip)
  await dialog
    .getByRole('button', { name: /submit|opslaan/i })
    .first()
    .click()
  await expect(dialog).toHaveCount(0, { timeout: 20_000 })

  // Now scan it: type the chip into the desk's search and follow the answer to the pet's record.
  await page.goto('/employee/pets')
  await waitForAppReady(page)
  await page.waitForLoadState('networkidle')
  // The pet picker is the combobox named "Search"; `first()` resolved the shell's role switch, which
  // is also a combobox and sits earlier in the DOM.
  const search = page.getByRole('combobox', { name: /search/i }).first()
  await search.click()
  await search.fill(chip)
  const petOption = page
    .locator('.q-menu:visible')
    .getByRole('option')
    .filter({ hasText: name })
    .first()
  await expect(petOption, 'the chip alone finds the pet').toBeVisible({
    timeout: 20_000
  })
  await petOption.click()
  await expect(page).toHaveURL(/\/employee\/pets\/\d+/, { timeout: 20_000 })
})
