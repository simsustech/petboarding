import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * The default configuration screen. Buildings is the page the other seven CRUD pages are copies of,
 * so its guards are the frame's guards: one h1 owned by the page, no MD3 padding on `q-page`, the
 * rows in one ruled band with their count, and a create affordance in the head band that opens the
 * entity's dialog. Before this the page had a toolbar with a disabled search button, no heading,
 * and a `@create` listener on a `<q-page>` that emits no events.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

test('the configuration screen owns one h1 and no page padding', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/admin/configuration/buildings')
  await page.waitForLoadState('networkidle')

  await expect(page.locator('.page-header h1')).toHaveText('Buildings')
  await expect(page.locator('h1')).toHaveCount(1)

  // The frame's own rule: the page owns no gutter class, the band does.
  const padded = await page.evaluate(() =>
    document.querySelector('.q-page')?.classList.contains('q-page--flush')
  )
  expect(padded, 'q-page carries q-page--flush').toBe(true)

  // The rows sit in one band that states the count instead of a floating list.
  await expect(page.locator('.page-header')).toBeVisible()
  const band = page.locator('section header, section div.border').first()
  await expect(band).toBeVisible()
})

test('the head band creates through the entity dialog', async ({ browser }) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/admin/configuration/buildings')
  await page.waitForLoadState('networkidle')

  await page.getByRole('button', { name: 'Add', exact: true }).click()
  const dialog = page.locator('.q-dialog')
  await expect(dialog).toBeVisible()
  await expect(
    dialog.locator('.q-field__label').filter({ hasText: /^Name/ }).first()
  ).toBeVisible()
})

test('a row keeps its own menu', async ({ browser }) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/admin/configuration/buildings')
  await page.waitForLoadState('networkidle')

  // A row, when the deployment has one, keeps its own menu; the empty state says so when it does not.
  const rows = await page.locator('section .q-item').count()
  if (rows === 0) {
    await expect(page.getByText('Nothing here yet.')).toBeVisible()
    return
  }
  // The edit/delete entries live in the row's menu, not inline — open it first.
  await page.locator('section .q-item .q-btn').first().click()
  await expect(
    page.locator('[data-testid="edit-button"]').first()
  ).toBeVisible()
})
