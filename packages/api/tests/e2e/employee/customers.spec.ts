import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { faker } from '@faker-js/faker'
import { initializeAndLogin } from '../setup'

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

/** The front-desk record a person edits: whatever the seed's customer 2 field was, the edit is
 *  proven by a value that did not exist before the dialog was opened. */
const editedComments = `desk note ${faker.string.alphanumeric(10)}`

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

test.describe('Employee customer record', () => {
  test('the search hands the record it names to the page', async () => {
    // CustomersPage.vue:11-25 puts the customer picker on the head band and `setParam` (same file,
    // `router.push({ params: { id } })`) makes the id the record's route. The fact is the record
    // the search picked: its title is the customer the search named, and it is the page's only h1.
    await page.goto('/employee/customers')
    await page.waitForLoadState('networkidle')

    // The picker's accessible name is its own `lang.customer.customer` (CustomerSelect.vue:4),
    // not the `lang.search` the page passes as a fall-through attr.
    const picker = page.getByLabel('Customer')
    await picker.click()
    await picker.fill('lastName2')
    const menu = page.locator('.q-menu:visible')
    // The filter is debounced (500ms) and FilteredModelSelect defers its `update()` into the
    // `done` callback, so the popup is not always open on the keystroke that filled the field.
    // A click on the field re-opens it; the menu is the gate either way.
    await page.waitForTimeout(800)
    if (!(await menu.isVisible().catch(() => false))) {
      await picker.click()
    }
    await expect(menu).toBeVisible({ timeout: 15000 })
    await menu.getByRole('option', { name: /lastName2/ }).click()

    await page.waitForURL(/\/employee\/customers\/2$/)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toContainText('firstName2 lastName2')
  })

  test('the record takes an edit and keeps it across a reload', async () => {
    // CustomersPage.vue:47-57 (band action) → :216-232 (dialog) → employee.updateCustomer
    // (employee/customers.ts:71). A band that renders the new value but forgets it on the next
    // read is the defect here, so the assertion is the value after the page is fetched again.
    await page.goto('/employee/customers/2')
    await page.waitForLoadState('networkidle')

    await expect(page.getByTestId('edit-customer')).toBeVisible({
      timeout: 15000
    })
    await page.getByTestId('edit-customer').click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Comments').fill(editedComments)
    await dialog.locator('text=Submit').click()
    await expect(dialog).toHaveCount(0, { timeout: 15000 })

    // CustomerCard.vue:14-20 states the saved comment under the record.
    await expect(page.getByText(editedComments)).toBeVisible({
      timeout: 15000
    })

    // A fresh server read.
    await page.goto('/employee/customers/2')
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(editedComments)).toBeVisible({
      timeout: 15000
    })
  })
})
