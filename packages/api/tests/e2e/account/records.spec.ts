import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

let page: Page
let firstRunPage: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({
    browser,
    email: 'test2@petboarding.app',
    password: 'qjiNWdT8L'
  })
  firstRunPage = await initializeAndLogin({
    browser,
    email: 'new-customer@petboarding.app',
    password: 'qjiNWdT8L'
  })
})

test.describe('A customer reads their own records', () => {
  test('the pet card states values, not ellipses', async () => {
    // PetCard.vue:35-42 renders a FieldList with `wrap`. It used to ellipsize, so a customer read
    // "Febru…" as their pet's birth date and "2x 161 …" as its food — the tooltip that held the
    // rest is unavailable on a phone.
    await page.goto('/account/pets')
    await page.waitForLoadState('networkidle')

    // The band holds the card; reading the band's own text proves what a customer sees without
    // depending on the kit's internal class names.
    const band = page.locator('section').first()
    await expect(band).toBeVisible({ timeout: 15000 })
    await expect(band.locator('[data-testid="edit-button"]')).toHaveCount(1)
    const text = await band.innerText()
    expect(text, 'no value in the card is cut with an ellipsis').not.toContain(
      '…'
    )
  })

  test('the customer details are readable and edit round-trips', async () => {
    // CustomerCard's FieldList takes `wrap`; the page's header action opens the edit dialog, and the
    // value typed there survives a fresh server read.
    await page.goto('/account/customer')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('h1')).toHaveText('Customer details')
    const band = page.locator('section').first()
    const before = await band.innerText()
    expect(before, 'the record is not cut with an ellipsis').not.toContain('…')

    await page.getByTestId('create-customer-details').click()
    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })

    const city = `city-${Date.now() % 100000}`
    await dialog
      .locator('input')
      .filter({ hasNot: page.locator('[type="hidden"]') })
    const cityField = dialog.getByLabel('City').first()
    await cityField.fill(city)
    await dialog.getByRole('button', { name: /submit/i }).click()

    await expect(dialog).toHaveCount(0, { timeout: 15000 })
    await page.reload()
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(city, { exact: true })).toBeVisible({
      timeout: 15000
    })
  })

  test('a contact person reads as a record with a title', async () => {
    // ContactPersonCard: the person's name is the card's title and the fields are label beside
    // value. It used to be three stacked `form-item` rows with an unlabelled edit button.
    await page.goto('/account/contactpeople')
    await page.waitForLoadState('networkidle')

    const band = page.locator('section').first()
    await expect(band).toBeVisible({ timeout: 15000 })
    await expect(band).toContainText('firstName2 lastName2')
    await expect(band).toContainText('telephoneNumber2')
    await expect(band.locator('[data-testid="edit-button"]')).toHaveCount(1)
  })
})

test.describe('The first-run account is told where to go', () => {
  test('an empty pets page offers the create action in its header', async () => {
    await firstRunPage.goto('/account/pets')
    await firstRunPage.waitForLoadState('networkidle')

    await expect(firstRunPage.getByTestId('create-pet')).toBeVisible({
      timeout: 15000
    })
  })

  test('an empty customer page offers to add the details', async () => {
    await firstRunPage.goto('/account/customer')
    await firstRunPage.waitForLoadState('networkidle')

    await expect(
      firstRunPage.getByTestId('create-customer-details'),
      'a profileless customer is offered the create action, not an empty record'
    ).toBeVisible({ timeout: 15000 })
  })
})
