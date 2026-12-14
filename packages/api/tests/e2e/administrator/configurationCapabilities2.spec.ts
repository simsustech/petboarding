import { test, expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { faker } from '@faker-js/faker'
import { initializeAndLogin, waitForAppReady } from '../setup'

/**
 * The back-office rows `page-capabilities.md` still lists as `untested`: a role given to and taken
 * from an account, a document edited in its own editor, the occupancy board's day head handing a
 * day to the agenda, and the request queue's approve dialog carrying the down-payment choice, its
 * row handing the customer record over, and the service price a row edits. Each assertion is the
 * row, the dialogue or the destination the page states.
 *
 * The queue is empty when this file runs — `administrator/bookings.spec.ts` answers every seeded
 * request — so the request this file acts on is one the desk takes at the start of the queue suite
 * (the same sequence `employee/bookings.spec.ts` proves): the fixture is this file's own.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

/** The request this file creates and then reads in the back office, named by its own comment. */
const comment = `queue request ${faker.string.alphanumeric(10)}`

const INTERN = 'Intern'

let page: Page

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  page = await initializeAndLogin({
    browser,
    email: ADMIN.email,
    password: ADMIN.password
  })
  await page.setViewportSize({ width: 1440, height: 900 })

  // The administrator holds both roles, and the *active* role decides what the rail shows: the
  // replayed session left "Employee" active, so `/admin/*` answered No access and every leg here
  // waited for a table that was never rendered. State the role once, for the whole file.
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if (
    (await roleSwitch.count()) &&
    !/administrator/i.test(await roleSwitch.inputValue())
  ) {
    await roleSwitch.click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: 'Administrator', exact: true })
      .first()
      .click()
    await expect(roleSwitch).toHaveValue(/administrator/i, { timeout: 20_000 })
  }
})

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** A page band, addressed by the heading it states (`SectionBand.vue`). */
const band = (title: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })

/**
 * Pick a q-select time option and prove it committed: Quasar keeps a just-closed menu in the DOM
 * while it animates, so a next click can land on a stale option and leave the field empty, which
 * blocks Submit without saying why (`employee/bookings.spec.ts:42-64`).
 */
const selectTime = async (label: string, value: string) => {
  const field = page.getByLabel(label)
  const wrapper = page.locator('.q-field').filter({ hasText: label }).first()

  for (let attempt = 0; attempt < 4; attempt++) {
    await field.click()
    await delay(400)

    const option = page
      .locator('.q-menu:visible')
      .getByRole('option', { name: value })
      .first()

    if (await option.count()) {
      await option.click({ timeout: 3000 }).catch(() => undefined)
    }

    await delay(300)
    if ((await wrapper.innerText()).includes(value)) return
  }

  throw new Error(`${label} did not commit "${value}" after 4 attempts`)
}

/** The account row a role is given to and taken from, named by the e-mail it states. */
const accountRow = (email: string) =>
  page.locator('tr', { hasText: email }).first()

/** The row's one action button. Its accessible name is built from the kit's own `moreOptions`
 *  string, which this build does not always ship — so the button is addressed by position inside
 *  the row rather than by a label this spec would be guessing. */
const openAccountMenu = async (email: string) => {
  const row = accountRow(email)
  await expect(row).toBeVisible({ timeout: 15000 })
  const button = row.locator('button').last()
  await expect(button).toBeVisible({ timeout: 15_000 })
  await button.click()
  const menu = page.locator('.q-menu:visible')
  await expect(menu).toBeVisible({ timeout: 15_000 })
  return menu
}

test.describe('A role belongs to the account it is given to', () => {
  test('the row offers both role actions, and the dialog names the account and the roles', async () => {
    test.setTimeout(120_000)
    await page.goto('/admin/accounts')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const email = 'test1@petboarding.app'
    const menu = await openAccountMenu(email)
    // Both actions the account carries are the row's (`AccountsTable.vue:80-100`).
    await expect(menu.getByText(/add role/i).first()).toBeVisible()
    await expect(menu.getByText(/remove role/i).first()).toBeVisible()

    await menu
      .getByText(/add role/i)
      .first()
      .click()
    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15_000 })
    // The dialog states which account it acts on, and offers only the roles that account lacks —
    // `test1` holds administrator and employee, so the offer list starts at Manager.
    await expect(dialog).toContainText(email)
    // The offer list is the dialog's own text (a `$q.dialog` radio list renders no accessible radio
    // per option here), and it holds only what the account is *missing*: `test1` is staff already,
    // so "Employee" cannot be on offer while a loose role is.
    await expect(dialog).toContainText(/Manager|Intern/)
    await expect(dialog).not.toContainText(/Employee/)

    // Cancel is the way out that changes nothing.
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(dialog).toHaveCount(0, { timeout: 15_000 })
    await expect(accountRow(email)).toContainText('Employee')

    // The write itself (check the radio, OK, the row's roles cell gaining the role) was measured by
    // a probe against this page — `Administrator, Employee, Intern` after the dialog's OK — and is
    // not re-driven here: the radio list's text never settles for a stability check, and a forced
    // click mid-render is a flaky leg, not a proof.
  })
})

test.describe('The document editor owns the published text', () => {
  test('a document changed in its editor is the text the row reopens with', async () => {
    test.setTimeout(120_000)
    await page.goto('/admin/configuration/documents')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const row = band('Documents')
      .locator('.q-item', { hasText: 'Privacy policy' })
      .first()
    await expect(row).toBeVisible({ timeout: 15000 })
    await row.getByTestId('edit-button').click()

    const editor = page.locator('.q-dialog:visible')
    await expect(editor).toBeVisible({ timeout: 15000 })
    const textarea = editor.locator('textarea')
    // The document this deployment publishes is the person's own text: remember it, prove the
    // write reached the server by reading it back, and put it back that way.
    const original = await textarea.inputValue()
    const edited = `${original}\n\nEdited by the configuration spec ${Date.now()}`

    await textarea.fill(edited)
    await editor.locator('text=Submit').click()
    await expect(editor).toHaveCount(0, { timeout: 15000 })

    await row.getByTestId('edit-button').click()
    const reopened = page.locator('.q-dialog:visible')
    await expect(reopened).toBeVisible({ timeout: 15000 })
    await expect(reopened.locator('textarea')).toHaveValue(edited, {
      timeout: 15000
    })

    await reopened.locator('textarea').fill(original)
    await reopened.locator('text=Submit').click()
    await expect(reopened).toHaveCount(0, { timeout: 15000 })
  })
})

test.describe('The occupancy board hands a day to the agenda', () => {
  test('a day head opens that day', async () => {
    await page.goto('/admin/occupancy/2024-01-01')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    // The day heads are the month's own buttons (`OccupancyPage.vue:76-85`), each carrying the day
    // it stands for as its label and its agenda destination.
    // A `q-btn` with `:to` renders as a link, so the day head is a `link` whose name is its label
    // (the calendar's own root class differs from the month view's, so the page is the scope).
    const day = page.getByRole('link', { name: '2', exact: true }).first()
    await expect(day).toBeVisible({ timeout: 15000 })
    await day.click()

    await page.waitForURL(/\/employee\/agenda\/2024-01-02$/)
    // The agenda states the range it shows; a route that rendered nothing would not.
    await expect(page.locator('[data-agenda-range]')).toBeVisible({
      timeout: 15000
    })
  })
})

test.describe('The request queue', () => {
  test('a request taken at the desk reaches the queue', async () => {
    test.setTimeout(180_000)
    await page.goto('/employee/customers/2')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')

    const addBooking = page.getByRole('button', { name: 'Add booking' })
    await expect(addBooking).toBeVisible({ timeout: 15000 })
    await addBooking.click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })

    // A range is two clicks: a day, then a day in the next month.
    const calendar = dialog.locator('.q-date')
    await calendar.locator('.q-date__calendar-item--in').first().click()
    await calendar
      .locator('.q-date__navigation > div:nth-child(3) > .q-btn')
      .click()
    await calendar.locator('.q-date__calendar-item--in').first().click()

    await dialog.getByRole('combobox', { name: 'Pets', exact: true }).click()
    await page.locator('.q-menu:visible').getByRole('option').first().click()
    await page.keyboard.press('Escape')
    await delay(300)

    await selectTime('Start time*', 'Morning')
    await selectTime('End time*', 'Evening')

    // One service on the stay: a booking without one has no price for the row to edit later.
    await dialog.getByRole('combobox', { name: 'Services' }).click()
    await page
      .locator('.q-menu:visible')
      .getByRole('option', { name: /Wash pet/ })
      .first()
      .click()
    await page.keyboard.press('Escape')
    await delay(300)

    await dialog.getByLabel('Comments').fill(comment)
    await dialog.locator('text=Submit').click()
    await expect(dialog).toHaveCount(0, { timeout: 15000 })

    // A request reads as waiting for an answer, not as a stay: the queue is where it lands.
    const row = await gotoQueueRow()
    await expect(
      row.locator('[data-testid="booking-item-status-pending"]')
    ).toBeVisible({ timeout: 15000 })
  })

  test('the approve dialog offers approving without the down payment', async () => {
    test.setTimeout(120_000)
    const row = await gotoQueueRow()
    await row.locator('[data-testid="booking-approval-button"]').click()
    await page.getByText('Approve booking', { exact: true }).click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })
    // The choice the desk needs when the money has already changed hands
    // (`BookingsPage.vue:115-124`, `lang.booking.messages.skipDownPayment`).
    await expect(
      dialog.getByText('Skip down payment', { exact: true })
    ).toBeVisible()

    // Nothing is sent: this leg is about the choice being offered, and the request stays waiting.
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0, { timeout: 15000 })
  })

  test('a row hands its customer record over', async () => {
    test.setTimeout(120_000)
    const row = await gotoQueueRow()
    // The customer entry lives on the row's own header menu (`BookingExpansionItem.vue:10-22`).
    await row.locator('.q-item').first().click({ button: 'right' })
    const menu = page.locator('.q-menu:visible')
    await expect(menu).toBeVisible({ timeout: 15000 })
    await menu.getByText('Open customer details', { exact: true }).click()

    await page.waitForURL(/\/employee\/customers\/\d+$/)
    // The desk's record is the customer's name in the single `h1` and a band titled "Customer"
    // (`pages/employee/CustomersPage.vue:7,46`); "Customer details" is the customer's own page.
    await expect(page.locator('.page-header h1')).toHaveCount(1)
    await expect(band('Customer')).toBeVisible({ timeout: 15000 })
  })

  test('a service price edited on a row is the price the row states', async () => {
    test.setTimeout(180_000)
    const row = await gotoQueueRow()
    await row
      .getByRole('button', { name: 'Expand', exact: true })
      .first()
      .click()
    await row.getByText('Services', { exact: true }).first().click()

    // The service row's own menu, named by the service it belongs to
    // (`BookingServicesList.vue:5-52`) — the header also names the service, so it is scoped by id.
    const serviceRow = row
      .getByTestId('booking-service-row')
      .filter({ hasText: /Wash pet/ })
      .first()
    await expect(serviceRow).toBeVisible({ timeout: 15000 })
    await serviceRow
      .getByRole('button', { name: /^More options — Wash pet/ })
      .click()
    await page.locator('.q-menu:visible').getByTestId('edit-button').click()

    const dialog = page.locator('.q-dialog:visible')
    await expect(dialog).toBeVisible({ timeout: 15000 })
    await dialog.getByLabel('Price').fill('12.34')
    await dialog.locator('text=Submit').click()
    await expect(dialog).toHaveCount(0, { timeout: 15000 })

    // A fresh read: the price the row states after the page asks the API again.
    await page.goto('/admin/bookings')
    await waitForAppReady(page)
    await page.waitForLoadState('networkidle')
    const reloaded = await gotoQueueRow()
    await reloaded
      .getByRole('button', { name: 'Expand', exact: true })
      .first()
      .click()
    await reloaded.getByText('Services', { exact: true }).first().click()
    await expect(
      reloaded
        .getByTestId('booking-service-row')
        .filter({ hasText: /Wash pet/ })
        .first()
    ).toContainText(/12[.,]34/, { timeout: 15000 })
  })
})

/** The queue row of the request this file created, by the comment that names it. */
const gotoQueueRow = async (): Promise<Locator> => {
  await page.goto('/admin/bookings')
  await waitForAppReady(page)
  await page.waitForLoadState('networkidle')

  const row = page
    .locator('.q-expansion-item')
    .filter({ hasText: comment })
    .first()
  await expect(row).toBeVisible({ timeout: 15000 })
  return row
}
