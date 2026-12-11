import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'
import { faker } from '@faker-js/faker'

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

const newPetName = faker.person.firstName()

/**
 * A pet nothing else in the suite names: the administrator's own cat (`Milo`,
 * `kysely/seeds/test.ts`). Pet 2 is what every kennel/agenda spec counts and pet 5 what the
 * tint windows place, so a delete has to pick a record no other test reads.
 */
const deletedPetName = 'Milo'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, email, password })
  // The restored shell: the rail rests expanded — its destinations are the rows of a grouped list
  // (MainLayout.vue:69-101), not the icons of a mini rail — and the frame's second column exists
  // (MainLayout.vue:113-130) at this desktop width.
  await expect
    .poll(() => page.locator('.raster-rail__dest').count(), {
      message: 'the expanded rail renders the active role destinations'
    })
    .toBeGreaterThan(1)
  await expect(page.locator('.raster-rail__group').first()).toBeVisible()
  await expect(page.locator('.q-drawer--right')).toHaveCount(1)
})

/** Pick a pet through the page's own search (PetsPage.vue:10-21 → `setParam`). */
const openPetRecord = async (name: string) => {
  await page.goto('/employee/pets')
  await page.waitForLoadState('networkidle')

  const picker = page.locator('.page-header input').first()
  await expect(picker).toBeVisible({ timeout: 15000 })
  await picker.click()
  await picker.fill(name)

  const menu = page.locator('.q-menu:visible')
  await expect(menu).toBeVisible({ timeout: 15000 })
  await menu.getByRole('option', { name: new RegExp(`^${name} `) }).click()
  await page.waitForURL(/\/(employee\/pets\/\d+)$/)
  await page.waitForLoadState('networkidle')
}

test.describe('Employee Pets', async () => {
  test('Update pet name', async () => {
    await page.goto('/employee/pets/2')
    await page.waitForLoadState('networkidle')

    await expect(page.getByText('name2').first()).toBeVisible()

    await page.getByTestId('edit-button').first().click()

    const dialog = page.locator('.q-dialog:visible')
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

    const dialog = page.locator('.q-dialog:visible')
    await dialog.isVisible()

    await dialog.getByLabel('Name*').fill('name2')
    await dialog.getByLabel('Category*').click()
    await page.getByRole('listbox').getByRole('option').first().click()
    await dialog.locator('text=Submit').click()

    await dialog.waitFor({ state: 'hidden' })
    await expect(page.getByText('name2').first()).toBeVisible()
  })

  test('the search opens the record of the pet it names', async () => {
    // PetsPage.vue:10-21 is the search and `setParam` the route; the fact is the record the search
    // picked — the pet's own card, titled by the pet (PetCard.vue), not the index list.
    await openPetRecord(deletedPetName)

    await expect(page.getByTestId('pets-cards')).toBeVisible({
      timeout: 15000
    })
    await expect(
      page.getByTestId('pets-cards').getByText(deletedPetName, { exact: true })
    ).toBeVisible()
  })

  test('deleting a pet removes its row on the next read', async () => {
    // PetCard.vue:34-41 (card delete) → PetsPage.vue:476-500 (typed-name confirmation before
    // `employee.deletePet`, employee/pets.ts:219).
    //
    // The page returns to its index (`setParam` at PetsPage.vue:498) but never refetches
    // `listQuery` (:263), and the index renders that cached list (:264-266), so the row the desk
    // just deleted is still on the page it returns to — reported as a finding. What this test
    // proves is the delete the API performed: a fresh load lists one pet fewer and no longer
    // names the pet, which no cached list can fake.
    //
    // The session is the administrator+employee account because the page still hides the control
    // behind `administrator` (PetsPage.vue:101) even though the procedure it calls is the
    // employee's own — reported as a finding, not worked around here.
    await page.goto('/employee/pets')
    await page.waitForLoadState('networkidle')
    const list = page.getByTestId('pets-list')
    await expect(list).toBeVisible({ timeout: 15000 })
    const rowsBefore = await list.locator('.q-item').count()
    expect(rowsBefore, 'the index lists the pets it fetched').toBeGreaterThan(0)

    await openPetRecord(deletedPetName)

    // One card (the search selected one pet), so the cards container's Delete is that pet's.
    const cards = page.getByTestId('pets-cards')
    await expect(cards).toBeVisible({ timeout: 15000 })
    await cards.getByRole('button', { name: 'Delete', exact: true }).click()

    // The confirmation asks for the pet's name — the delete is not a stray tap.
    const confirm = page.locator('.q-dialog:visible')
    await expect(confirm).toBeVisible()
    await expect(confirm).toContainText('Type the name of the pet')
    await confirm.getByRole('textbox').fill(deletedPetName)
    await confirm.getByRole('button', { name: 'OK' }).click()
    await expect(confirm).toHaveCount(0, { timeout: 15000 })

    // The page drops the ids it just deleted and returns to its index.
    await page.waitForURL(/\/employee\/pets$/)

    // A fresh server read: the row is gone, not merely hidden — one fewer row, and not this pet.
    await page.goto('/employee/pets')
    await page.waitForLoadState('networkidle')
    await expect(list).toBeVisible({ timeout: 15000 })
    await expect
      .poll(() => list.locator('.q-item').count(), {
        timeout: 15000,
        message: 'the index lists one pet fewer after the delete'
      })
      .toBe(rowsBefore - 1)
    await expect(list.getByText(deletedPetName, { exact: true })).toHaveCount(0)
  })
})
