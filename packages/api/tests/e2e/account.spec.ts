import { test, expect } from '@playwright/test'
import { faker } from '@faker-js/faker'
import type { Locator, Page } from '@playwright/test'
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
  postalCode: '1234AB',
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

/** The second pet a two-dog request needs: the account registers with one pet only. */
const createPet = async (name: string) => {
  await page.goto('/account/pets')

  await page.locator('#fabAdd').click()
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
  // test('Login', async ({}) => {
  //   await page.goto('/')

  //   await page.click('text=Login')

  //   await page.locator('text="Email"').fill(email)
  //   await page.locator('text="Password"').fill(password)

  //   await page.locator('button >> text=Submit').click()

  //   await expect(page).toHaveURL(/.*redirect/)
  // })

  test('a profileless account is told what each page needs first', async () => {
    // The design's first-use rule: an action is never hidden behind a prerequisite, it is disabled
    // and its label names the missing thing — and the page itself says where to get it.
    await page.goto('/account/customer')
    await page.waitForLoadState('networkidle')
    await expect(
      page.getByText('Please enter your customer details first.')
    ).toBeVisible({ timeout: 10_000 })

    await page.goto('/account/contactpeople')
    await page.waitForLoadState('networkidle')
    await expect(
      page.getByText('Please enter your customer details first.')
    ).toBeVisible({ timeout: 10_000 })
    const add = page.locator('#fabAdd')
    await expect(add).toBeVisible({ timeout: 10_000 })
    await expect(add).toBeDisabled()
    await expect(add).toHaveAttribute(
      'aria-label',
      'Add your details first — this needs them.'
    )
  })

  test('a first pet needs no contact person', async () => {
    // `PetsPage` hangs a pet off the customer, not off a contact person, so the create action is
    // live on an account with neither — the one first-use path that used to have no button.
    await page.goto('/account/pets')
    await page.waitForLoadState('networkidle')
    const add = page.locator('#fabAdd')
    await expect(add).toBeVisible({ timeout: 15_000 })
    await expect(add).toBeEnabled()
    await expect(add).toHaveAttribute('aria-label', 'Add')

    await add.click()
    const dialog = page.locator('.q-dialog').last()
    await expect(dialog).toBeVisible()
    await expect(
      dialog.getByLabel('Name', { exact: false }).first()
    ).toBeVisible()
    await page.keyboard.press('Escape')
  })

  test('a booking request without a pet leads to the pets page', async () => {
    // The booking form is made of a pet; without one, the click is the way to create it rather than
    // a dialog whose pet picker would be empty.
    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')
    const add = page.locator('#fabAdd')
    await expect(add).toBeVisible({ timeout: 15_000 })
    await expect(add).toHaveAttribute(
      'aria-label',
      'Add a pet first — this needs one.'
    )
    await add.click()
    await expect(page).toHaveURL(/account\/pets/)
  })

  test('Add customer details', async ({ browser }) => {
    // The registration flow already carries the details a customer types here, so this page's
    // create path needs the account the seed keeps empty for exactly this: `admin-profileless`.
    // The serial `page` would open the form on a record that already exists and the FAB's
    // prerequisite rule would leave it closed (measured: the dialog never opened, `#fabAdd`
    // gated, and the test hung on the first field).
    const profileless = await initializePage({ browser })
    await login({
      page: profileless,
      email: 'admin-profileless@petboarding.app',
      password: 'qjiNWdT8L'
    })
    await profileless.goto('/account/customer')
    await profileless.waitForLoadState('networkidle')

    await profileless.locator('#fabAdd').click()
    const page2 = profileless

    await page2.getByLabel('Gender').click()
    await page2.getByRole('option', { name: 'Male', exact: true }).click()
    await page2.getByLabel('First name').fill(customer.firstName)
    await page2.getByLabel('Last name').fill(customer.lastName)
    await page2.getByLabel('Address').fill(customer.address)
    await page2.getByLabel('City').fill(customer.city)
    await page2.getByLabel('Postal code').fill(customer.postalCode)
    await page2.getByLabel('Telephone number').fill(customer.telephoneNumber)
    await page2.getByLabel('Veterinarian').fill(customer.veterinarian)

    await page2.locator('text=Submit').click()

    // `text=${name}` is a case-insensitive substring match: with a first name
    // like "Al" it also hits "Male" (the gender row and the still-mounted
    // select) and "Postal code", so strict mode rejected the locator before the
    // dialog had unmounted (2026-10-06, after the 0.6.5 bump shifted the timing).
    // The details list states the name on its own, so match it exactly.
    await expect(
      page2.getByText(customer.firstName, { exact: true })
    ).toBeVisible()

    await page2.locator('#fabEdit').click()
    const dialog = page2.locator('.q-dialog').last()
    await dialog.isVisible()
    await dialog.getByLabel('First name*').fill('NewFirstName')
    await dialog.locator('text=Submit').click()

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

    await page.locator('#fabAdd').click()
    await page.getByLabel('First name').fill(contactPerson.firstName)
    await page.getByLabel('Last name').fill(contactPerson.lastName)
    await page
      .getByLabel('Telephone number')
      .fill(contactPerson.telephoneNumber)

    await page.locator('text=Submit').click()

    await expect(page.locator(`text=${contactPerson.firstName}`)).toBeVisible()

    await page.getByTestId('edit-button').click()
    const dialog = page.locator('.q-dialog').last()
    await dialog.isVisible()
    await dialog.getByLabel('First name*').fill('NewContactPersonFirstName')
    await dialog.locator('text=Submit').click()

    await expect(page.locator(`text=NewContactPersonFirstName`)).toBeVisible()

    await page.goto('/account/contactpeople')
    await page.waitForLoadState('networkidle')
    await expect(
      page.getByText('NewContactPersonFirstName', { exact: true })
    ).toBeVisible({ timeout: 10_000 })
  })

  test('Add pet', async () => {
    await page.goto('/account/pets')

    await page.locator('#fabAdd').click()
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

  test('Add booking', async () => {
    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')

    await page.locator('#fabAdd').waitFor()
    await page.locator('#fabAdd').click()

    // Pick a range as: click a day, advance a month, click the end. Gate on the day cell
    // (not the month label, which re-renders first) so the second click lands in the new
    // month — otherwise from===to, the range resets, and the time selects stay disabled.
    const dayCell = page.locator('.q-date__calendar-item--in').first()
    const dayCellLabel = dayCell.locator('button')
    await dayCell.click()
    const startCellLabel = await dayCellLabel.getAttribute('aria-label')
    await page
      .locator('.q-date__navigation > div:nth-child(3) > .q-btn')
      .click()
    // await page.locator('div:nth-child(3) > .q-btn').first().click()
    // Gate on the cell we are about to click: it must belong to the new month.
    await expect(dayCellLabel).not.toHaveAttribute(
      'aria-label',
      startCellLabel!
    )

    await dayCell.click()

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

    await page.locator('text=Submit').click()

    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('booking-item-icon-pending')).toBeVisible()

    // await page.locator('button >> text=edit').click()
    // await page.getByText('Edit', { exact: true }).click()
    // await page
    //   .getByRole('main')
    //   .getByLabel('Expand')
    //   .getByRole('button')
    //   .click()

    await page.getByRole('button', { name: 'Expand' }).first().click()
    await page.getByTestId('booking-dates-edit-button').first().click()

    await page.getByText('Edit', { exact: true }).click()
    await page.getByText('Start time*Morning').first().click()
    await page.getByRole('option', { name: 'Evening' }).click()
    await page
      .getByRole('checkbox', { name: 'I agree to the terms and conditions.' })
      .click()

    await page.locator('text=Submit').click()

    await expect(page.getByText('Evening').first()).toBeVisible()
  })

  test('Add a booking for two pets', async () => {
    test.setTimeout(180000)
    // A request for two dogs is one booking with two pets: the form holds a list, and the API fans
    // it out into one `bookingPet` row per pet. Booking one pet (the test above) cannot see that.
    await createPet(secondPetName)

    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')

    await page.locator('#fabAdd').waitFor()
    await page.locator('#fabAdd').click()

    const dayCell = page.locator('.q-date__calendar-item--in').first()
    const dayCellLabel = dayCell.locator('button')
    await dayCell.click()
    const startCellLabel = await dayCellLabel.getAttribute('aria-label')
    await page
      .locator('.q-date__navigation > div:nth-child(3) > .q-btn')
      .click()
    await expect(dayCellLabel).not.toHaveAttribute(
      'aria-label',
      startCellLabel!
    )
    await dayCell.click()

    // Two pets in one field: the picker keeps the menu open between picks.
    await page.getByRole('combobox', { name: 'Pets', exact: true }).click()
    await page.getByRole('option', { name: newPetName, exact: true }).click()
    await page.getByRole('option', { name: secondPetName, exact: true }).click()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)

    await selectTime(page, 'Start time*', booking.startTime)
    await selectTime(page, 'End time*', booking.endTime)

    await page
      .getByRole('checkbox', { name: 'I agree to the terms and conditions.' })
      .click()

    await page.locator('text=Submit').click()
    await page.getByRole('button', { name: 'OK' }).click()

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
    // The row's own start-time cell carries the value the API now holds.
    await expect(reloaded.locator('span.font-mono').first()).toHaveText(
      booking.endTime,
      { timeout: 15000 }
    )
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
    await expect(
      cancelled.getByTestId('booking-item-status-canceled')
    ).toBeVisible({ timeout: 15000 })
  })
})
