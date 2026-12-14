import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

import { initializeAndLogin } from './setup'

const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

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

test.describe('Employee', async () => {
  test('Ovrview', async () => {
    await page.goto('/employee/overview/2024-01-02')
    await page.waitForLoadState('networkidle')

    await expect(page.getByText('name2').first()).toBeVisible()

    const [YYYY, MM, DD] = '2024-01-12'.split('-')
    await page.getByPlaceholder('DD').first().fill(DD)
    await page.getByPlaceholder('MM').first().fill(MM)
    await page.getByPlaceholder('YYYY').first().fill(YYYY)

    // Wait for SPA navigation triggered by date change
    await page.waitForURL(/.*overview\/2024-01-12/)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText('name2').first()).toBeVisible()
  })

  test("the day's figure names the rows it counts", async () => {
    // OverviewPage.vue:63-86 puts the day's three numbers in the head band's filter slot as a
    // sentence; the arrivals band (OverviewPage.vue:106-203) is the rows those numbers count. A
    // figure that drifts from its band is the defect this pins, so the expected number is read
    // from the band and never from the seed.
    await page.goto('/employee/overview/2024-01-02')
    await page.waitForLoadState('networkidle')

    // The page owns one h1 and it is the day (PageHeader.vue:31-36): not the toolbar's title.
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toContainText('2 January')

    const arrivalsBand = page
      .locator('section')
      .filter({ has: page.locator('h2', { hasText: 'Arrivals' }) })
      .first()
    await expect(arrivalsBand).toBeVisible({ timeout: 15000 })

    const arrivalRows = arrivalsBand.locator('.q-item')
    const arrivalCount = await arrivalRows.count()
    // innerText collapses the template's line breaks, so the sentence reads as one line.
    const figures = (await page.locator('.page-header').innerText()).replace(
      /\s+/g,
      ' '
    )
    expect(
      figures,
      `the head band must count its ${arrivalCount} rows`
    ).toContain(`${arrivalCount} arrivals`)
    // A zero departure is still a stated number, not a silent band.
    expect(figures).toContain('0 departures')
  })

  test("the day's print menu links the real print paths", async () => {
    // OverviewPage.vue:28-59: the printer dropdown offers the overview sheet, the arrivals'
    // booking labels and the arrivals' pet labels. Its second and third rows are `q-item :to`,
    // so the href is the route the desk actually prints (`routes.ts` /print/bookings/:ids*,
    // /print/pets/:ids*), and following one proves the path resolves.
    await page.goto('/employee/overview/2024-01-02')
    await page.waitForLoadState('networkidle')

    const printer = page.getByRole('button', { name: 'Print' }).first()
    await expect(printer).toBeVisible({ timeout: 15000 })
    await printer.click()

    const menu = page.locator('.q-menu:visible')
    await expect(menu).toBeVisible()
    await expect(menu.locator('.q-item')).toHaveCount(3)

    const bookingLink = menu.locator('.q-item').filter({ hasText: 'Booking' })
    await expect(bookingLink).toHaveAttribute(
      'href',
      /^\/print\/bookings\/\d+(?:\/\d+)*$/
    )
    const petLink = menu.locator('.q-item').filter({ hasText: 'Pet' })
    await expect(petLink).toHaveAttribute(
      'href',
      /^\/print\/pets\/\d+(?:\/\d+)*$/
    )

    // The link is not decoration: the sheet it names renders labels.
    const petHref = await petLink.getAttribute('href')
    await expect(petHref).toBeTruthy()
    await petLink.click()
    await page.waitForURL(
      new RegExp(petHref!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    )
    await expect(page.locator('.label').first()).toBeVisible({
      timeout: 15000
    })
  })

  test('Agenda', async () => {
    await page.goto('/employee/agenda/2024-01-01')
    await page.waitForLoadState('networkidle')

    await page.getByText('name2').first().waitFor()
    await expect(page.getByText('name2')).toHaveCount(6)

    const [YYYY, MM, DD] = '2024-01-12'.split('-')
    await page.getByPlaceholder('DD').first().fill(DD)
    await page.getByPlaceholder('MM').first().fill(MM)
    await page.getByPlaceholder('YYYY').first().fill(YYYY)

    // Wait for SPA navigation and data to load for the new date
    await page.waitForURL(/.*agenda\/2024-01-12/)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText('name2').first()).toBeVisible({
      timeout: 10000
    })
    await expect(page.getByText('name2')).toHaveCount(5)
  })

  test('the labels hub opens a sheet and prints the pets it picked', async () => {
    // LabelsPage.vue:13-40 is the hub the two sheets had no page for; PetLabelsPage.vue:22-29
    // pushes `/print/pets/<ids joined by />` (routes.ts `:ids*`). Two pets, so the joined ids and
    // the sheet's label count are both facts and neither can be one pet by accident.
    await page.goto('/employee/labels')
    await page.waitForLoadState('networkidle')

    await page.getByText('Choose a pet to print its labels.').click()
    await page.waitForURL(/\/employee\/labels\/pets/)
    await page.waitForLoadState('networkidle')

    // The sheet is empty until a pet is picked, and says so.
    await expect(
      page.getByText('Choose a pet to print its labels.')
    ).toBeVisible()

    const picker = page.locator('.page-header input').first()
    await expect(picker).toBeVisible({ timeout: 15000 })
    const menu = page.locator('.q-menu:visible')

    // PetSelect.vue:77-95 rebuilds its options inside the filter callback and empties them for an
    // empty phrase, which Quasar sends right after a selection (the field's own `watch`), so one
    // pick per typed name is what a person does: the second pet is a second visit to the field,
    // not a second click on a menu that has just lost its options.
    await picker.click()
    await picker.fill('name')
    const firstPet = menu.getByRole('option', { name: /^name2 / })
    await expect(firstPet).toBeVisible({ timeout: 15000 })
    await firstPet.click()
    await expect(page.locator('.label')).toHaveCount(1, { timeout: 15000 })
    // The picker's state *is* the route: the page pushes `/labels/pets/<ids>`, and picking again
    // before that push lands computed the next model from a stale route, so the second pick
    // replaced the first (one label instead of two).
    await page.waitForURL(/\/employee\/labels\/pets\/\d+$/, { timeout: 15000 })

    await picker.fill('name3')
    // The picker debounces its filter (`input-debounce="500"`) and answers after the search
    // request, so between the fill and the answer the menu still shows the *previous* list —
    // `name3` is in it, and clicking that stale row is what the picker ignores. One option on
    // screen means the filter for `name3` has answered.
    await expect(menu.getByRole('option')).toHaveCount(1, { timeout: 15000 })
    const secondPet = menu.getByRole('option', { name: /^name3 / })
    await expect(secondPet).toBeVisible({ timeout: 15000 })
    await secondPet.click()
    // The popup would otherwise sit over the sheet while the Print control is reached.
    await page.keyboard.press('Escape')

    // A picked pet is a rendered label, not just a chip in the field.
    await expect(page.locator('.label')).toHaveCount(2, { timeout: 15000 })

    await page.getByRole('button', { name: 'Print', exact: true }).click()
    await page.waitForURL(/\/print\/pets\/\d+\/\d+/)
    await expect(page.locator('.label')).toHaveCount(2, { timeout: 15000 })
  })
})
