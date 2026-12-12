import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'
import { faker } from '@faker-js/faker'

/**
 * The desk creates records.
 *
 * Two journeys, one person each: the pet the desk registers for a customer already on file, and the
 * neighbour who collects the dog. Everything is driven through the page's own controls — a head-band
 * create control (`page-header` #actions) or a band action (`section-band` #actions) — and every
 * assertion is the record the desk sees afterwards, read back from the server on a fresh
 * navigation.
 *
 * Creating a *customer* is not one of them: the address block is administrator-only, so the act
 * lives on `/admin/customers` (ADR 007). The procedures here are `employee.createPet` and
 * `employee.createContactPerson`, each taking the customer it belongs to as an explicit input.
 */

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

// A seeded customer the desk search always answers: the picker's full-text vector does not match
// a faker surname ("PhoneLIACUP" returned "No results available"), and the capability under test
// is the creation under a *selected* customer, not the search's own recall.
const DESK_CUSTOMER = { id: 5, lastName: 'lastName5' }

const pet = {
  name: `Desk${faker.person.firstName()}`,
  breed: 'Boxer',
  birthDate: '2021-05-05'
}

const contactPerson = {
  firstName: 'Neighbour',
  lastName: `Desk${faker.string.alphanumeric(6)}`,
  telephoneNumber: '0612345679'
}

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({ browser, email, password })
  // The restored shell: the rail rests expanded and the frame's second column exists.
  await expect
    .poll(() => page.locator('.raster-rail__dest').count(), {
      message: 'the expanded rail renders the active role destinations'
    })
    .toBeGreaterThan(1)
  await expect(page.locator('.q-drawer--right')).toHaveCount(1)
})

test.describe('Desk-side creation', () => {
  test('the desk creates a pet under the customer it selected', async () => {
    // PetsPage.vue head band #actions → `create-pet` → the customer picker in the dialog (the desk
    // holds the customer, so the id is the form's first field) → employee.createPet
    // (employee/pets.ts), scoped by that `customerId` and never by the session's own customer.
    await page.goto('/employee/pets')
    await page.waitForLoadState('networkidle')

    await expect(page.getByTestId('create-pet')).toBeVisible({
      timeout: 15000
    })
    await page.getByTestId('create-pet').click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })

    // The picker's accessible name is CustomerSelect's own `lang.customer.customer`, required by
    // the dialog, so it renders as "Customer*". The filter is debounced (500ms) and
    // FilteredModelSelect defers its `update()` into the `done` callback — hence the wait.
    // The picker's text field is the dialog's first input (it is the form's first field); the
    // `getByLabel('Customer')` route resolved a field wrapper rather than a fillable control.
    const customerPicker = dialog.locator('input').first()
    await customerPicker.click()
    await customerPicker.fill(DESK_CUSTOMER.lastName)
    const menu = page.locator('.q-menu:visible')
    await expect(menu).toBeVisible({ timeout: 15000 })
    // The option exists only after the debounced filter round-trip; a fixed wait measured the timer,
    // not the answer. Poll for the option the search built.
    const option = menu
      .getByRole('option')
      .filter({ hasText: DESK_CUSTOMER.lastName })
      .first()
    await expect(
      option,
      'the picker lists the customer the search found'
    ).toBeVisible({
      timeout: 20_000
    })
    await option.click()

    await dialog.getByLabel('Name').fill(pet.name)
    await dialog.getByLabel('Breed').fill(pet.breed)
    await page.keyboard.press('Escape') // close the breed autocomplete
    const [YYYY, MM, DD] = pet.birthDate.split('-')
    await dialog.getByPlaceholder('DD').first().fill(DD)
    await dialog.getByPlaceholder('MM').first().fill(MM)
    await dialog.getByPlaceholder('YYYY').first().fill(YYYY)
    await dialog.getByLabel('Gender*').click()
    await page.getByRole('option', { name: 'Female' }).click()
    await dialog.getByLabel('Sterilized*').click()
    await page.getByRole('option', { name: 'Yes' }).click()
    await page.keyboard.press('Escape')
    await dialog.locator('text=Submit').click()

    await expect(dialog).toHaveCount(0, { timeout: 15000 })
    await page.waitForURL(/\/employee\/pets\/\d+$/, { timeout: 15000 })
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(pet.name).first()).toBeVisible({
      timeout: 15000
    })

    // Under *that* customer, read from the customer's own record — the journey's second half.
    await page.goto(`/employee/customers/${DESK_CUSTOMER.id}`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(pet.name).first()).toBeVisible({
      timeout: 15000
    })
  })

  test('the desk creates a contact person on the customer record', async () => {
    // CustomersPage.vue, the contact-people band's action → `create-contact-person` →
    // employee.createContactPerson (employee/contactpeople.ts), again by the customer the record is.
    await page.goto(`/employee/customers/${DESK_CUSTOMER.id}`)
    await page.waitForLoadState('networkidle')

    await expect(page.getByTestId('create-contact-person')).toBeVisible({
      timeout: 15000
    })
    await page.getByTestId('create-contact-person').click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })

    await dialog.getByLabel('First name').fill(contactPerson.firstName)
    await dialog.getByLabel('Last name').fill(contactPerson.lastName)
    await dialog
      .getByLabel('Telephone number')
      .fill(contactPerson.telephoneNumber)
    await dialog.locator('text=Submit').click()

    await expect(dialog).toHaveCount(0, { timeout: 15000 })
    await expect(
      page.getByText(`${contactPerson.firstName} ${contactPerson.lastName}`, {
        exact: true
      })
    ).toBeVisible({ timeout: 15000 })

    // A fresh server read: a band that renders the new row and forgets it on refetch is the defect.
    await page.reload()
    await page.waitForLoadState('networkidle')
    await expect(
      page.getByText(`${contactPerson.firstName} ${contactPerson.lastName}`, {
        exact: true
      })
    ).toBeVisible({ timeout: 15000 })
  })
})
