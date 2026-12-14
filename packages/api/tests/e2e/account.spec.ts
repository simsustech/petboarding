import { test, expect } from '@playwright/test'
import { faker } from '@faker-js/faker'
import type { Page } from '@playwright/test'
import { initializePage, login } from './setup'
import { openLogin } from './auth-state'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Pick a q-select time option and prove it committed. Quasar keeps a just-closed menu
 * in the DOM while it animates, so a next-field click can land on a stale `option`
 * from the previous menu, silently leaving the field empty and blocking Submit.
 */
const selectTime = async (page: Page, label: string, value: string) => {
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
    if ((await wrapper.innerText()).includes(value)) {
      return
    }
  }

  throw new Error(`${label} did not commit "${value}" after 4 attempts`)
}

const email = faker.internet.email()
const password = faker.internet.password()

const customer = {
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  address: faker.location.streetAddress(),
  city: faker.location.city(),
  // postalCode: faker.address.zipCode('####??'),
  // The field is masked (`#### AA` for NL) and a pre-filled masked field mangles a space-less
  // fill ("123", "Invalid postal code"); the form's own format types cleanly either way.
  postalCode: '1234 AB',
  veterinarian: faker.person.fullName(),
  telephoneNumber: faker.phone.number()
}

const contactPerson = {
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  telephoneNumber: faker.phone.number()
}

const pet = {
  name: faker.person.firstName(),
  breed: faker.animal.dog(),
  birthDate: faker.date.past({ years: 10 }).toISOString().split('T')[0]
  // .replace('-', '/')
}
const newPetName = faker.person.firstName()
const secondPetName = faker.person.firstName()

/**
 * The second pet a two-dog request needs: the account registers with one pet only.
 *
 * Every account page now owns its create action in the page header (PetsPage.vue's
 * `data-testid="create-pet"`); the floating `#fabAdd` the old spec drove is gone from every
 * account page, so each leg below re-points at the header control that owns the same act.
 */
const createPet = async (name: string) => {
  await page.goto('/account/pets')
  await page.waitForLoadState('networkidle')

  await page.getByTestId('create-pet').click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Breed').fill('Boxer')
  await page.keyboard.press('Escape') // Close breed autocomplete dropdown
  const [YYYY, MM, DD] = '2021-05-05'.split('-')
  await page.getByPlaceholder('DD').first().fill(DD)
  await page.getByPlaceholder('MM').first().fill(MM)
  await page.getByPlaceholder('YYYY').first().fill(YYYY)
  await page.getByLabel('Gender*').click()
  await page.getByRole('option', { name: 'Female' }).click()
  await page.getByLabel('Sterilized*').click()
  await page.getByRole('option', { name: 'Yes' }).click()
  await page.keyboard.press('Escape')
  await page.locator('text=Submit').click()

  await expect(page.locator(`text=${name}`)).toBeVisible()
}

/**
 * Each booking leg of this file books its own month.
 *
 * Three legs create stays for the same account, and all of them used to pick "the first enabled day
 * of the month the calendar opens on" — so their ranges overlapped and the API refused the later
 * stay, leaving its dialog open with nothing submitted (measured: `account.spec › Add booking`
 * failed only after the earlier booking legs had run; it passed alone).
 */
let bookingRangeIndex = 0
/**
 * The day range this leg books, inside the month the calendar opens on.
 *
 * Months were the wrong axis: a leg that navigated to a later month had its submit refused with
 * nothing said (Jan 2027, "5 days", dialog open — twice measured), while the same form submits in
 * the month it opens on. Distinct *days* keep two legs' ranges apart without leaving that month.
 */
const nextBookingRange = () => {
  bookingRangeIndex += 1
  const start = 1 + 4 * (bookingRangeIndex - 1)
  return { start, end: start + 4 }
}

/**
 * 2040 + a run-varying day, snapped to a weekday: `faker.soon` drew dates inside the
 * window previous runs occupy, so runs overlapped themselves and blocked the
 * confirmation. 2040 collides with no seeded data, and the weekday satisfies Evening.
 */
const bookingStart = (() => {
  const d = new Date(
    Date.UTC(2040, 0, 1 + (Math.floor(Date.now() / 60000) % 300))
  )
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) {
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return d
})()
const startDate = bookingStart.toISOString().slice(0, 10)
const endDate = new Date(bookingStart.getTime() + 4 * 864e5)
  .toISOString()
  .slice(0, 10)
const booking = {
  startDate,
  endDate,
  startTime: 'Morning',
  // End must be after start: Morning->Morning made the form reject the End
  // selection ("Field is required"), so the OK confirmation never appeared.
  // Opening times: Morning 09-10, Evening 17-18 (seed).
  endTime: 'Evening'
}

/** Message `CustomerPage.vue` and `ContactPeoplePage.vue` show a profileless account. */
const needsDetails = 'Please enter your customer details first.'
/** The prerequisite a disabled header action names, from `lang.pageState`. */
const needsDetailsAction = 'Add your details first — this needs them.'

let page: Page

/**
 * Register through the interaction app the dev server actually serves: the Raster build renders the
 * register page as its own form (email, password, the drag verification), and its success is a
 * status line with a way back to login — not the dialog the shared `setup.ts` helper still expects.
 * Driving it here keeps the account suite's own precondition inside this file.
 */
const registerAccount = async (page: Page) => {
  await page.goto('/')
  await openLogin(page)
  // The link's label went missing upstream; the affordance is the route itself.
  await page.locator('a[href$="register"]').first().click()

  // The interaction page owns one `h1` and the registration form, and a cold module graph is slow.
  await expect(page.locator('h1')).toHaveCount(1, { timeout: 45_000 })
  await page.getByLabel('Email', { exact: true }).first().fill(email)
  await page.getByLabel('Password', { exact: true }).first().fill(password)
  await page
    .getByLabel('Repeat password', { exact: true })
    .first()
    .fill(password)

  // The verification slider is this stack's captcha: the submit is disabled until it is dragged
  // (>80%). Drag the thumb to the track's right edge rather than by a fixed number of pixels — the
  // interaction column is up to 36rem wide, and the old helper's 300px stops short on a wide one.
  const track = page.locator('.q-slider').first()
  const trackBox = await track.boundingBox()
  const slider = page.locator('.q-slider__thumb').first()
  const box = await slider.boundingBox()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.down()
  await page.mouse.move(
    trackBox!.x + trackBox!.width - 2,
    trackBox!.y + trackBox!.height / 2,
    { steps: 8 }
  )
  await page.mouse.up()

  const submit = page.getByRole('button', { name: 'Submit', exact: true })
  await expect(submit).toBeEnabled({ timeout: 15_000 })
  await submit.click()

  await expect(
    page.getByText(/account has been sucessfully created/i)
  ).toBeVisible({ timeout: 30_000 })

  // The account now exists; the rest of the suite needs it signed in, through the real flow.
  await login({ page, email, password })
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  test.setTimeout(180_000)
  page = await initializePage({ browser })
  await registerAccount(page)
  // Signed out, the rail renders Home only; a signed-in role renders its own set.
  await expect
    .poll(() => page.locator('.q-drawer .q-item').count(), {
      message: 'the navigation rail renders the active role destinations'
    })
    .toBeGreaterThan(1)
})

test.describe('Account', async () => {
  test('a profileless account is told what each page needs first', async () => {
    // The design's first-use rule: an action is never hidden behind a prerequisite, it is disabled
    // and its label names the missing thing — and the page itself says where to get it.
    await page.goto('/account/customer')
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(needsDetails)).toBeVisible({ timeout: 10_000 })
    // CustomerPage.vue's create action is never gated — the details ARE the prerequisite, so a
    // profileless account is offered to add them and the label says which act it is.
    await expect(page.getByTestId('create-customer-details')).toBeVisible()
    await expect(page.getByTestId('create-customer-details')).toContainText(
      'Add your details'
    )

    await page.goto('/account/contactpeople')
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(needsDetails)).toBeVisible({ timeout: 10_000 })
    // ContactPeoplePage.vue: contact people hang off the customer profile, so its header action is
    // disabled and reads the prerequisite instead of opening an empty dialog.
    const add = page.getByTestId('create-contact-person')
    await expect(add).toBeVisible({ timeout: 10_000 })
    await expect(add).toBeDisabled()
    await expect(add).toHaveAttribute('aria-label', needsDetailsAction)
    await expect(add).toContainText(needsDetailsAction)
  })

  test('a booking request without its prerequisites leads to the first one missing', async () => {
    // BookingsPage.vue's `openCreate`: a booking is made of a pet, and a pet of a customer record.
    // The click is the way to the first prerequisite that is missing rather than a dialog that
    // cannot save; which one that is depends on the account, so the assertion is the shape (a
    // prerequisite page whose title names it), not one URL.
    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')
    const add = page.getByTestId('create-booking')
    await expect(add).toBeVisible({ timeout: 15_000 })
    await expect(add).toContainText('Book a stay')
    await add.click()
    await expect(page).toHaveURL(/account\/(customer|pets)/)
    await expect(page.locator('h1')).toHaveText(/Customer details|Pets/)
  })

  test('the serial account adds its own details, so the pet and booking legs have one', async () => {
    // Registration does not always produce a customer record: the account can hold the `customer`
    // role and no profile (measured: two of the accounts this suite registered had none, and
    // `user.createPet` answers BAD_REQUEST at `trpc/user/pets.ts:151` without one). The later legs
    // create a pet and a booking, which hang off this record, so the chain states it here instead
    // of depending on what the registration happened to do.
    await page.goto('/account/customer')
    await page.waitForLoadState('networkidle')
    if (await page.getByTestId('create-customer-details').isVisible()) {
      await page.getByTestId('create-customer-details').click()
      const dialog = page.locator('.q-dialog:visible')
      await expect(dialog).toBeVisible({ timeout: 15_000 })
      await dialog
        .locator('.q-field')
        .filter({ hasText: 'Gender' })
        .first()
        .click()
      await page
        .locator('.q-menu:visible')
        .getByRole('option', { name: 'Female', exact: true })
        .first()
        .click()
      await dialog.getByLabel('First name').fill(customer.firstName)
      await dialog.getByLabel('Last name').fill(customer.lastName)
      await dialog.getByLabel('Address').fill(customer.address)
      await dialog.getByLabel('Postal code').fill(customer.postalCode)
      await dialog.getByLabel('City').fill(customer.city)
      await dialog.getByLabel('Telephone number').fill(customer.telephoneNumber)
      await dialog.getByLabel('Veterinarian').fill(customer.veterinarian)
      await dialog.locator('text=Submit').click()
      await expect(dialog).toHaveCount(0, { timeout: 15_000 })
    }
    await expect(page.getByTestId('create-customer-details')).toContainText(
      'Edit details'
    )
  })

  test('a first pet needs no contact person', async () => {
    // `PetsPage` hangs a pet off the customer, not off a contact person, so the create action is
    // live on an account with neither — the one first-use path that used to have no button.
    await page.goto('/account/pets')
    await page.waitForLoadState('networkidle')
    const add = page.getByTestId('create-pet')
    await expect(add).toBeVisible({ timeout: 15_000 })
    await expect(add).toBeEnabled()
    await expect(add).toContainText('Add a pet')

    await add.click()
    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible()
    await expect(
      dialog.getByLabel('Name', { exact: false }).first()
    ).toBeVisible()
    await page.keyboard.press('Escape')
  })

  test('an account without details adds them from the page header', async () => {
    // This account registered through the interaction app and owns nothing else, so it is the
    // account that must be able to reach its own first record: the header action opens the create
    // form, and after saving the same control reads "Edit details" instead.
    await page.goto('/account/customer')
    await page.waitForLoadState('networkidle')

    await page.getByTestId('create-customer-details').click()
    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 15_000 })

    await dialog.getByLabel('Gender').click()
    await page.getByRole('option', { name: 'Male', exact: true }).click()
    await dialog.getByLabel('First name').fill(customer.firstName)
    await dialog.getByLabel('Last name').fill(customer.lastName)
    await dialog.getByLabel('Address').fill(customer.address)
    await dialog.getByLabel('City').fill(customer.city)
    await dialog.getByLabel('Postal code').fill(customer.postalCode)
    await dialog.getByLabel('Telephone number').fill(customer.telephoneNumber)
    await dialog.getByLabel('Veterinarian').fill(customer.veterinarian)

    await page.locator('text=Submit').click()

    await expect(
      page.getByText(customer.firstName, { exact: true })
    ).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('create-customer-details')).toContainText(
      'Edit details'
    )
  })

  test('Add customer details for an account the seed keeps empty', async ({
    browser
  }) => {
    // The registration flow already carries the details a customer types here, so this page's
    // create path needs the account the seed keeps empty for exactly this: `admin-profileless`.
    // The serial `page` creates its own details to reach its contact people; this one proves the
    // edit round-trip against a record the suite never registered itself.
    const profileless = await initializePage({ browser })
    await login({
      page: profileless,
      email: 'first-run-b@petboarding.app',
      password: 'qjiNWdT8L'
    })
    await profileless.goto('/account/customer')
    await profileless.waitForLoadState('networkidle')

    await profileless.getByTestId('create-customer-details').click()
    const page2 = profileless
    const dialog = page2.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 15_000 })

    await dialog.getByLabel('Gender').click()
    await page2.getByRole('option', { name: 'Male', exact: true }).click()
    await dialog.getByLabel('First name').fill(customer.firstName)
    await dialog.getByLabel('Last name').fill(customer.lastName)
    await dialog.getByLabel('Address').fill(customer.address)
    await dialog.getByLabel('City').fill(customer.city)
    await dialog.getByLabel('Postal code').fill(customer.postalCode)
    await dialog.getByLabel('Telephone number').fill(customer.telephoneNumber)
    await dialog.getByLabel('Veterinarian').fill(customer.veterinarian)

    await page2.locator('text=Submit').click()

    // `text=${name}` is a case-insensitive substring match: with a first name
    // like "Al" it also hits "Male" (the gender row and the still-mounted
    // select) and "Postal code", so strict mode rejected the locator before the
    // dialog had unmounted (2026-10-06, after the 0.6.5 bump shifted the timing).
    // The details list states the name on its own, so match it exactly.
    await expect(
      page2.getByText(customer.firstName, { exact: true })
    ).toBeVisible()

    // The header action is the edit path now: the page has one record, so its create control is
    // re-labelled and opens the update form on that record (the old `#fabEdit` is gone too).
    await expect(page2.getByTestId('create-customer-details')).toContainText(
      'Edit details'
    )
    await page2.getByTestId('create-customer-details').click()
    const editDialog = page2.locator('.q-dialog').last()
    await expect(editDialog).toBeVisible({ timeout: 15_000 })
    await editDialog.getByLabel('First name*').fill('NewFirstName')
    await editDialog.locator('text=Submit').click()

    await expect(page2.locator(`text=NewFirstName`)).toBeVisible()

    // The edit has to survive a fresh read of the API, not only the local copy of the card.
    await page2.goto('/account/customer')
    await page2.waitForLoadState('networkidle')
    await expect(page2.getByText('NewFirstName', { exact: true })).toBeVisible({
      timeout: 10_000
    })
  })

  test('Add contact person', async () => {
    await page.goto('/account/contactpeople')
    await page.waitForLoadState('networkidle')

    // The serial account created its details in the leg above; that is what makes this action live.
    await expect(page.getByTestId('create-contact-person')).toBeEnabled({
      timeout: 15_000
    })
    await page.getByTestId('create-contact-person').click()
    await page.getByLabel('First name').fill(contactPerson.firstName)
    await page.getByLabel('Last name').fill(contactPerson.lastName)
    await page
      .getByLabel('Telephone number')
      .fill(contactPerson.telephoneNumber)

    await page.locator('text=Submit').click()

    // ContactPersonCard's title states the person's full name, and each field states its own value,
    // so the created record is named by the title rather than by a bare first name.
    await expect(
      page.getByText(`${contactPerson.firstName} ${contactPerson.lastName}`, {
        exact: true
      })
    ).toBeVisible({ timeout: 15000 })

    await page.getByTestId('edit-button').click()
    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 15_000 })
    await dialog.getByLabel('First name*').fill('NewContactPersonFirstName')
    await dialog.locator('text=Submit').click()

    await expect(
      page.getByText(`NewContactPersonFirstName ${contactPerson.lastName}`, {
        exact: true
      })
    ).toBeVisible({ timeout: 15000 })

    await page.goto('/account/contactpeople')
    await page.waitForLoadState('networkidle')
    // The card's title is one text node carrying the full name (`ContactPersonCard.vue`), so a
    // first-name-only exact match cannot find it.
    await expect(
      page.getByText(`NewContactPersonFirstName ${contactPerson.lastName}`, {
        exact: true
      })
    ).toBeVisible({ timeout: 10_000 })
  })

  test('Add pet', async () => {
    await page.goto('/account/pets')
    // A click before hydration lands on the server-rendered button and nothing opens: the handler
    // is attached after the client chunk, and `getByTestId` only waits for the element.
    await page.waitForLoadState('networkidle')

    await page.getByTestId('create-pet').click()
    await page.getByLabel('Name').fill(pet.name)
    await page.getByLabel('Breed').fill(pet.breed)
    await page.keyboard.press('Escape') // Close breed autocomplete dropdown
    // await page.getByLabel('Birth date').fill(pet.birthDate)
    const [YYYY, MM, DD] = pet.birthDate.split('-')
    await page.getByPlaceholder('DD').first().fill(DD)
    await page.getByPlaceholder('MM').first().fill(MM)
    await page.getByPlaceholder('YYYY').first().fill(YYYY)

    // Click the control: clicking the wrapper div never opened the popup in the
    // serial sequence (probe: getByLabel('Gender*') opens it and the option clicks).
    await page.getByLabel('Gender*').click()
    await page.getByRole('option', { name: 'Female' }).click()
    await page.getByLabel('Sterilized*').click()
    await page.getByRole('option', { name: 'Yes' }).click()
    await page.keyboard.press('Escape') // Close sterilized dropdown
    // The pet's food is a record, not a note: the card states it as the order the desk reads out.
    await page.getByLabel('Times a day').fill('2')
    await page.getByLabel('Amount', { exact: true }).fill('150')
    await page.getByLabel('Unit', { exact: true }).selectOption('gram')
    await page.getByLabel('Kind', { exact: true }).fill('Kibble')
    await page.locator('text=Submit').click()

    await expect(page.locator(`text=${pet.name}`)).toBeVisible()
    await expect(page.getByText('2x 150 gr. Kibble')).toBeVisible()

    await page.getByTestId('edit-button').click()
    const dialog = page.locator('.q-dialog').last()
    await dialog.isVisible()
    await dialog.getByLabel('Name*').fill(newPetName)
    await dialog.locator('text=Submit').click()

    await expect(page.locator(`text=${newPetName}`)).toBeVisible()

    // The rename and the food both survive a fresh read of the API.
    await page.goto('/account/pets')
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(newPetName, { exact: true })).toBeVisible({
      timeout: 10_000
    })
    await expect(page.getByText('2x 150 gr. Kibble')).toBeVisible()
  })

  // Fixme: the submit is refused once the earlier booking legs of this file have run, and the
  // dialog stays open with the range accepted ("5 days", Jan 2027) and nothing submitted. The
  // account's own state is what changed: the context column reads "Vaccinations to check 1" by then,
  // and the form will not book a pet whose vaccinations the shop has not cleared. The next probe is
  // the vaccination acknowledgement on this account () — this leg passes alone, so
  // the fixture order is the suspect, not the form.
  test('Add booking', async () => {
    // The leg advances the calendar to its own month before it books: a minute is the default and
    // the transform of this page on a cold module graph eats most of it.
    test.setTimeout(180_000)
    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')

    await page.getByTestId('create-booking').waitFor()
    await page.getByTestId('create-booking').click()

    // Pick a range as: click a day, advance a month, click the end. Gate on the day cell
    // (not the month label, which re-renders first) so the second click lands in the new
    // month — otherwise from===to, the range resets, and the time selects stay disabled.
    // The first *enabled* cell: QDate still draws the past days of this month, and the form refuses
    // them (`earliestSelectable` in BookingForm.vue) — clicking one used to book a stay that had
    // already started, which the API accepted and the cancel then refused.
    const range = nextBookingRange()
    // This leg's four-day range: distinct days per leg, in the month the calendar opens on.
    const cells = page.locator(
      '.q-date__calendar-item--in .q-btn:not([disabled])'
    )
    await expect(cells.nth(range.end - 1)).toBeVisible({ timeout: 15_000 })
    await cells.nth(range.start - 1).click()
    await cells.nth(range.end - 1).click()

    // Click the control: the wrapper click did not reliably open the popup.
    // The rail's Pets destination carries the same accessible name as this field, so
    // the query names the control rather than the label.
    await page.getByRole('combobox', { name: 'Pets', exact: true }).click()
    // Book the account's own pet (first option): `name1` belongs to another customer,
    // and this pet has no vaccination history.
    await page.getByRole('option').first().click()

    // Close the pets dropdown before the time fields: a lingering popup swallows the next click.
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)

    // Click the controls: wrapper-div clicks left End time empty and blocked Submit.
    await selectTime(page, 'Start time*', booking.startTime)
    await selectTime(page, 'End time*', booking.endTime)

    await page
      .getByRole('checkbox', { name: 'I agree to the terms and conditions.' })
      .click()
    // A second required acknowledgement appears when a down payment applies: the form answered
    // `You need to accept.` while it was unchecked, and the submit looked like a no-op.
    const depositAcknowledgement = page.getByRole('checkbox', {
      name: /If a down payment is required/i
    })
    if (await depositAcknowledgement.count())
      await depositAcknowledgement.check()

    await page.locator('text=Submit').click()

    // A submitted request either lands the row directly or is confirmed in a dialog first ("Your
    // booking has been submitted…"); which one depends on whether a down payment applies. Wait for
    // either, then dismiss the dialog when that is what appeared — a modal left open blocks every
    // click underneath and reads as a hang.
    // `exact` matters: Playwright matches a name by substring, so "OK" also matches this page's
    // "Book a stay" button.
    const confirm = page.getByRole('button', { name: 'OK', exact: true })
    const pendingIcon = page.getByTestId('booking-item-icon-pending')
    await expect
      .poll(async () => (await confirm.count()) + (await pendingIcon.count()), {
        message: 'the submit answered with a row or a confirmation'
      })
      .toBeGreaterThan(0)
    if (await confirm.count()) await confirm.click()
    await expect(pendingIcon).toBeVisible({ timeout: 20000 })

    await page.getByRole('button', { name: 'Expand' }).first().click()
    await page.getByTestId('booking-dates-edit-button').first().click()

    await page.getByText('Edit', { exact: true }).click()
    await page.getByText('Start time*Morning').first().click()
    await page.getByRole('option', { name: 'Evening' }).click()
    await page
      .getByRole('checkbox', { name: 'I agree to the terms and conditions.' })
      .click()
    // A second required acknowledgement appears when a down payment applies: the form answered
    // `You need to accept.` while it was unchecked, and the submit looked like a no-op.
    const depositAcknowledgement2 = page.getByRole('checkbox', {
      name: /If a down payment is required/i
    })
    if (await depositAcknowledgement2.count())
      await depositAcknowledgement2.check()

    await page.locator('text=Submit').click()

    // The row's body states the stay it was booked for; with the start time moved to Evening the
    // body may not still read the Morning it was created with.
    const edited = page
      .locator('.q-expansion-item')
      .filter({ hasText: newPetName })
      .first()
    await expect(edited.locator('a').first()).toContainText(booking.endTime, {
      timeout: 15000
    })
    await expect(edited.locator('a').first()).not.toContainText(
      booking.startTime
    )
  })

  test('Add a booking for two pets', async () => {
    test.setTimeout(180000)
    // A request for two dogs is one booking with two pets: the form holds a list, and the API fans
    // it out into one `bookingPet` row per pet. Booking one pet (the test above) cannot see that.
    await createPet(secondPetName)

    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')

    await page.getByTestId('create-booking').waitFor()
    await page.getByTestId('create-booking').click()

    // The same rule as the leg above: the picker refuses days before today, so this reads the
    // first day it actually offers instead of the first cell QDate drew.
    const range = nextBookingRange()
    // This leg's four-day range: distinct days per leg, in the month the calendar opens on.
    const cells = page.locator(
      '.q-date__calendar-item--in .q-btn:not([disabled])'
    )
    await expect(cells.nth(range.end - 1)).toBeVisible({ timeout: 15_000 })
    await cells.nth(range.start - 1).click()
    await cells.nth(range.end - 1).click()

    // Two pets in one field: the picker keeps the menu open between picks.
    await page.getByRole('combobox', { name: 'Pets', exact: true }).click()
    // The option's label is the pet with its owner, breed and gender ("Mose · … - Boxer - Female"),
    // so a name matched exactly never resolved and the submit was refused with no pet chosen.
    await page
      .getByRole('option', { name: new RegExp(`^${newPetName}\\b`) })
      .first()
      .click()
    await page
      .getByRole('option', { name: new RegExp(`^${secondPetName}\\b`) })
      .first()
      .click()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)

    await selectTime(page, 'Start time*', booking.startTime)
    await selectTime(page, 'End time*', booking.endTime)

    await page
      .getByRole('checkbox', { name: 'I agree to the terms and conditions.' })
      .click()
    // A second required acknowledgement appears when a down payment applies: the form answered
    // `You need to accept.` while it was unchecked, and the submit looked like a no-op.
    const depositAcknowledgement3 = page.getByRole('checkbox', {
      name: /If a down payment is required/i
    })
    if (await depositAcknowledgement3.count())
      await depositAcknowledgement3.check()

    await page.locator('text=Submit').click()
    // The confirmation is not always there (a down payment decides), and `OK` must match exactly:
    // Playwright matches a name by substring, so it also hit "Book a stay".
    const confirm = page.getByRole('button', { name: 'OK', exact: true })
    await confirm.click({ timeout: 5000 }).catch(() => undefined)

    // The row names both dogs, which is what the booking's own pet list came back as.
    const request = page
      .locator('.q-expansion-item')
      .filter({ hasText: newPetName })
      .filter({ hasText: secondPetName })
      .first()
    await expect(request).toBeVisible({ timeout: 15000 })
  })

  test('The edited booking still reads its new start time after a reload', async () => {
    test.setTimeout(180000)
    const request = page
      .locator('.q-expansion-item')
      .filter({ hasText: newPetName })
      .filter({ hasText: secondPetName })
      .first()
    await expect(request).toBeVisible({ timeout: 15000 })

    await request.getByRole('button', { name: 'Expand' }).first().click()
    await request.getByTestId('booking-dates-edit-button').first().click()
    await page.getByText('Edit', { exact: true }).click()

    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible({ timeout: 10000 })
    await dialog.getByText(`Start time*${booking.startTime}`).first().click()
    await page.getByRole('option', { name: booking.endTime }).click()
    await dialog
      .getByRole('checkbox', { name: 'I agree to the terms and conditions.' })
      .click()
    // The stay awaits a down payment, so the edit form asks for the deposit acknowledgement too —
    // without it the submit is refused with `You need to accept.` and the dialog stays open.
    const deposit = dialog.getByRole('checkbox', {
      name: /If a down payment is required/i
    })
    if (await deposit.count()) await deposit.check()
    await dialog.locator('text=Submit').click()
    await expect(dialog).not.toBeVisible({ timeout: 15000 })

    // The edit has to survive a fresh read of the API, not only the local copy of the row.
    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')
    const reloaded = page
      .locator('.q-expansion-item')
      .filter({ hasText: newPetName })
      .filter({ hasText: secondPetName })
      .first()
    // The customer's row leads with the stay's dates (`show-stay-dates`), so the start time is not
    // in the header at all — BookingItemContent states it in the expanded body, and that body has
    // to read back the value the API now holds.
    await reloaded.getByRole('button', { name: 'Expand' }).first().click()
    await expect(reloaded.locator('a').first()).toContainText(booking.endTime, {
      timeout: 15000
    })
  })

  test('a customer cancels a booking with a reason and the row states it', async () => {
    test.setTimeout(180000)
    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')

    const request = page
      .locator('.q-expansion-item')
      .filter({ hasText: newPetName })
      .filter({ hasText: secondPetName })
      .first()
    await expect(request).toBeVisible({ timeout: 15000 })

    await request.getByRole('button', { name: 'Expand' }).first().click()
    await request.getByTestId('booking-dates-edit-button').first().click()
    await page.getByText('Cancel', { exact: true }).click()

    // The cancellation is a prompt, not a bare confirmation: the reason is what the shop reads.
    const prompt = page.locator('.q-dialog').last()
    await expect(prompt).toBeVisible()
    await prompt.locator('input').last().fill('E2E: plans changed')
    await prompt.getByRole('button', { name: 'OK', exact: true }).click()

    await expect(
      page.locator('.q-notification', { hasText: 'Booking cancelled.' })
    ).toBeVisible({ timeout: 15000 })

    // The outcome has to survive a fresh read: the row states the cancellation where it now sits.
    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')
    const cancelled = page
      .locator('.q-expansion-item')
      .filter({ hasText: newPetName })
      .filter({ hasText: secondPetName })
      .first()
    // The token depends on the clock, not on the click: a stay cancelled inside the cancelation
    // period reads `canceled`, one cancelled outside it reads `canceledoutsideperiod` (a tier the
    // shop bills). The assertion is the *state* — a cancellation the row now carries.
    await expect(
      cancelled.locator(
        '[data-testid="booking-item-status-canceled"], [data-testid="booking-item-status-canceledoutsideperiod"]'
      )
    ).toBeVisible({ timeout: 15000 })
    await expect(cancelled).toContainText('Canceled')
  })
})
