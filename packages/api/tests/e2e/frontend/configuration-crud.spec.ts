import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * Every configuration screen is one frame. Buildings was the only converted page when this spec was
 * written; the rest were hand-copied approximations — a padding `q-page`, a toolbar with a disabled
 * search button, no heading, a `@create` on an element that emits nothing. The guards below are the
 * frame's guards, checked on every route rather than on one, because the copies drifted one at a
 * time and a page that is left behind is invisible until someone opens it.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

/** Names this run owns: the list pages paginate five at a time, and a shared name would
 * resolve to another row's menu. */
const RUN = Date.now()

/** The row menu is per-row and named by the row, so an edit can never address someone else's
 * entity (the categories spec once renamed the seeded `Small`). */
const openRowMenu = async (page: Page, name: string) => {
  await page
    .getByRole('button', { name: `More options — ${name}`, exact: true })
    .click()
  await page.locator('.q-menu').last().waitFor({ state: 'visible' })
}

/** Every CRUD screen that renders through `ResourceScreen`, with the `h1` it must state. */
const ROUTES: [route: string, title: string][] = [
  ['/admin/configuration/categories', 'Categories'],
  ['/admin/configuration/services', 'Services'],
  ['/admin/configuration/openingtimes', 'Opening times'],
  ['/admin/configuration/daycaresubscriptions', 'Daycare subscriptions'],
  ['/admin/configuration/buildings', 'Buildings'],
  ['/admin/configuration/kennels', 'Kennels'],
  ['/admin/configuration/vacations', 'Vacations'],
  ['/admin/periods', 'Periods'],
  ['/admin/announcements', 'Announcements']
]

test('every configuration screen owns one visible h1 and no page padding', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })

  for (const [route, title] of ROUTES) {
    await page.goto(route)
    await page.waitForLoadState('networkidle')

    // The head band owns the page's identity, and the shell does not name it a second time.
    await expect(page.locator('.page-header h1'), route).toHaveText(title)
    await expect(page.locator('h1'), `${route} renders one h1`).toHaveCount(1)

    // The frame's own rule: the page owns no gutter class, the band does.
    const frame = await page.evaluate(() => {
      const el = document.querySelector('.q-page')
      if (!el) return null
      return {
        flush: el.classList.contains('q-page--flush'),
        padding:
          getComputedStyle(el).paddingLeft !== '0px' ||
          getComputedStyle(el).paddingRight !== '0px',
        band: Boolean(el.querySelector('.page-header'))
      }
    })
    expect(frame, `${route} renders a q-page`).not.toBeNull()
    expect(frame!.flush, `${route} q-page carries q-page--flush`).toBe(true)
    expect(frame!.padding, `${route} q-page owns no gutter`).toBe(false)
    expect(frame!.band, `${route} opens with the head band`).toBe(true)

    // A page that still carries the old vocabulary has not been converted. Counted from source,
    // not from the DOM: a kit's own components emit `text-body2`/`text-caption` for their internals
    // (the daycare screen's info banner is one), and that debt belongs to the kit.
  }
})

test('the head band creates through the entity dialog', async ({ browser }) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })

  for (const route of [
    '/admin/configuration/categories',
    '/admin/configuration/kennels'
  ]) {
    await page.goto(route)
    await page.waitForLoadState('networkidle')
    // The band's create action and the FAB now carry the same name (the FAB is labelled
    // `lang.add` for assistive technology), so the head-band control is the first of them.
    await page.getByRole('button', { name: 'Add', exact: true }).first().click()
    await expect(page.locator('.q-dialog'), route).toBeVisible()
    await page.keyboard.press('Escape')
  }
})

test('the kennels screen creates, edits and deletes a kennel', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })

  const name = `E2E kennel ${RUN}`
  const renamed = `E2E kennel renamed ${RUN}`

  await page.goto('/admin/configuration/kennels')
  await page.waitForLoadState('networkidle')

  // Create: a kennel belongs to a building, and the list states the building it was put in.
  await page.getByRole('button', { name: 'Add', exact: true }).first().click()
  const createDialog = page.locator('.q-dialog').last()
  await expect(createDialog).toBeVisible()
  await createDialog.getByLabel('Building').click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: /Main building/ })
    .first()
    .click()
  await createDialog.getByLabel('Name').fill(name)
  await createDialog.getByLabel('Description').fill('e2e kennel')
  await createDialog.getByLabel('Capacity').fill('2')
  await createDialog.getByLabel('Order').fill('20')
  await createDialog.locator('text=Submit').click()

  const row = page.locator('[data-kennel-name]', { hasText: name })
  await expect(row).toHaveCount(1, { timeout: 15000 })
  await expect(row).toHaveText(name)

  // Edit: the rename has to reach the row the list reads back from the API.
  await openRowMenu(page, name)
  await page.locator('.q-menu').last().getByTestId('edit-button').click()
  const updateDialog = page.locator('.q-dialog').last()
  await expect(updateDialog).toBeVisible()
  await updateDialog.getByLabel('Name').fill(renamed)
  await updateDialog.locator('text=Submit').click()

  const renamedRow = page.locator('[data-kennel-name]', { hasText: renamed })
  await expect(renamedRow).toHaveCount(1, { timeout: 15000 })
  await expect(
    page.locator('[data-kennel-name]', { hasText: name })
  ).toHaveCount(0)

  // Delete: the row leaves the list.
  await openRowMenu(page, renamed)
  await page.locator('.q-menu').last().getByTestId('delete-button').click()
  const confirm = page.locator('.q-dialog').last()
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: 'OK', exact: true }).click()

  await expect(
    page.locator('[data-kennel-name]', { hasText: renamed })
  ).toHaveCount(0, { timeout: 15000 })
})

test('the daycare subscription screen creates, edits and deletes a pack', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })

  const description = `E2E pack ${RUN}`
  const renamed = `E2E pack renamed ${RUN}`

  await page.goto('/admin/configuration/daycaresubscriptions')
  await page.waitForLoadState('networkidle')

  await page.getByRole('button', { name: 'Add', exact: true }).first().click()
  const createDialog = page.locator('.q-dialog').last()
  await expect(createDialog).toBeVisible()
  await createDialog.getByLabel('Description').fill(description)
  await createDialog.getByLabel('Number of days').fill('7')
  // The validity period is three nested number fields, named by the unit they count.
  await createDialog.getByPlaceholder('months').fill('1')
  await createDialog.getByPlaceholder('days').fill('0')
  await createDialog.getByLabel('Price').fill('175')
  await createDialog.locator('text=Submit').click()

  // The row states what the pack is worth: its description and the number of days it grants.
  const row = page.locator('.q-item', { hasText: description }).first()
  await expect(row).toBeVisible({ timeout: 15000 })
  await expect(row).toContainText('7 days')

  await openRowMenu(page, description)
  await page.locator('.q-menu').last().getByTestId('edit-button').click()
  const updateDialog = page.locator('.q-dialog').last()
  await expect(updateDialog).toBeVisible()
  await updateDialog.getByLabel('Description').fill(renamed)
  await updateDialog.locator('text=Submit').click()

  await expect(page.getByText(renamed).first()).toBeVisible({ timeout: 15000 })

  await openRowMenu(page, renamed)
  await page.locator('.q-menu').last().getByTestId('delete-button').click()
  const confirm = page.locator('.q-dialog').last()
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: 'OK', exact: true }).click()

  await expect(page.getByText(renamed)).toHaveCount(0, { timeout: 15000 })
})

test('a failed request renders the error state with a retry', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.route('**/trpc/**', (route) => route.abort())
  await page.goto('/admin/configuration/categories')
  await page.waitForLoadState('networkidle')

  // Not an empty list: the page says what happened and offers the way out.
  await expect(
    page.getByText(/could not load|Failed to fetch/i).first()
  ).toBeVisible()
  await expect(page.getByRole('button', { name: /retry/i })).toBeVisible()
})
