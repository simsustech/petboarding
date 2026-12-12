import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * ADR 007: the address block is administrator-only. The assertion is on the *payload*, not the card
 * — a UI-only test passes while the API still sends the address to anyone who opens the network
 * tab, which is exactly the leak the rule is about.
 */

const SENSITIVE = ['address', 'postalCode', 'city'] as const

/** The address block of every customer-shaped object in a payload, flattened. */
const customerPayloads = (
  value: unknown,
  found: Record<string, unknown>[] = []
) => {
  if (Array.isArray(value)) {
    for (const entry of value) customerPayloads(entry, found)
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if ('firstName' in record && 'lastName' in record) found.push(record)
    for (const key of Object.keys(record)) customerPayloads(record[key], found)
  }
  return found
}

let employeePage: Page
let adminPage: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  // `manager` holds a staff role but not the administrator role: the employee set without the
  // address block (the desk's own role).
  employeePage = await initializeAndLogin({
    browser,
    email: 'manager@petboarding.app',
    password: 'qjiNWdT8L'
  })
  adminPage = await initializeAndLogin({
    browser,
    email: 'admin@petboarding.app',
    password: 'qjiNWdT8L'
  })
})

test.describe('The employee is not sent the address block', () => {
  test('employee.getCustomer carries no address, postal code or city', async () => {
    const payloads: Record<string, unknown>[] = []
    const onResponse = async (response: {
      url: () => string
      body: () => Promise<Buffer>
    }) => {
      if (!response.url().includes('employee.getCustomer')) return
      try {
        customerPayloads(
          JSON.parse((await response.body()).toString()),
          payloads
        )
      } catch {
        // A batched response that failed is a different assertion; this spec reads what it sent.
      }
    }
    employeePage.on('response', onResponse as never)

    await employeePage.goto('/employee/customers/2')
    await employeePage.waitForLoadState('networkidle')
    await expect(employeePage.locator('h1')).toBeVisible({ timeout: 15000 })
    await expect
      .poll(() => payloads.length, {
        message: 'the record request was answered, so the payload could be read'
      })
      .toBeGreaterThan(0)

    employeePage.off('response', onResponse as never)

    const customer = payloads.find((entry) => entry.id === 2) ?? payloads[0]
    for (const field of SENSITIVE)
      expect(
        customer,
        `the employee payload must not carry "${field}" (ADR 007)`
      ).not.toHaveProperty(field)
    // The fields the desk does need are there.
    expect(customer).toHaveProperty('firstName')
    expect(customer).toHaveProperty('telephoneNumber')
  })

  test('the desk record shows the contact fields and no address band', async () => {
    await employeePage.goto('/employee/customers/2')
    await employeePage.waitForLoadState('networkidle')

    const band = employeePage.locator('section').first()
    await expect(band).toBeVisible({ timeout: 15000 })
    await expect(band).toContainText('firstName2')
    await expect(band).toContainText('telephoneNumber2')
    await expect(band, 'no address block on the desk record').not.toContainText(
      'ADDRESS'
    )
    await expect(band).not.toContainText('Postal code')
    await expect(band).not.toContainText('City')
  })

  test('the desk edit form has no address block', async () => {
    // A field a person may not read must not be one they can overwrite: `CustomerForm`'s
    // `hide-address-block` is what the employee page passes (ADR 007).
    await employeePage.goto('/employee/customers/2')
    await employeePage.waitForLoadState('networkidle')

    // The desk record is edited through the page header's own action (`CustomerCard` has no edit
    // button of its own — the page owns the dialog).
    await employeePage.getByTestId('edit-customer').click()
    const dialog = employeePage.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })
    await expect(dialog.getByLabel('Address')).toHaveCount(0)
    await expect(dialog.getByLabel('City')).toHaveCount(0)
    await expect(dialog.getByLabel('Postal code')).toHaveCount(0)
  })

  test('the desk cannot create a customer', async () => {
    // Creating needs the address, so the act belongs to the role that may hold it (ADR 007).
    await employeePage.goto('/employee/customers')
    await employeePage.waitForLoadState('networkidle')
    await expect(
      employeePage.locator('[data-testid="create-customer"]')
    ).toHaveCount(0)
  })
})

test.describe('The administrator holds the complete record', () => {
  test('the admin customer list opens a full record', async () => {
    await adminPage.goto('/admin/customers')
    await adminPage.waitForLoadState('networkidle')

    await expect(adminPage.locator('h1')).toHaveText('Customers')
    await adminPage.goto('/admin/customers/2')
    await adminPage.waitForLoadState('networkidle')

    const band = adminPage.locator('section').first()
    await expect(band).toBeVisible({ timeout: 15000 })
    await expect(band).toContainText('Address')
    await expect(band).toContainText('Postal code')
    await expect(band).toContainText('City')
  })

  test('the admin edit form carries the address block', async () => {
    await adminPage.goto('/admin/customers/2')
    await adminPage.waitForLoadState('networkidle')

    await adminPage.getByTestId('edit-customer').click()
    const dialog = adminPage.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })
    await expect(dialog.getByLabel('Address')).toHaveCount(1)
    await expect(dialog.getByLabel('City')).toHaveCount(1)
    await expect(dialog.getByLabel('Postal code')).toHaveCount(1)
  })

  test('the administrator creates a customer from its own list', async () => {
    await adminPage.goto('/admin/customers')
    await adminPage.waitForLoadState('networkidle')

    await expect(adminPage.getByTestId('create-customer')).toBeVisible({
      timeout: 15000
    })
  })
})
