import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * Probe: does a `Notify.create` snackbar actually mount?
 *
 * Every page in this app raises `TypeError: Cannot read properties of
 * undefined (reading 'config')` at Quasar's `createChildApp`, the function
 * that mounts a global notify/dialog child app. The suite had no test that
 * asserts a snackbar is *there* — the existing ones only assert one is
 * absent — so this answers the question directly: an existing flow that calls
 * `Notify.create` (KennelLayout's dialog-to-kennel assignment,
 * `closePickerAndNotify`) must leave a `.q-notification` carrying the message.
 *
 * The probe restores the fixture it moves, so it can run repeatedly against a
 * database other specs have already mutated: assign the waitlist pet to kennel
 * 1, assert the snackbar, then move it back to the waiting list.
 */
const email = 'admin@petboarding.app'
const password = 'qjiNWdT8L'

// The picker's root level lists the waiting list first, then the buildings, so
// opening it is one step and choosing the destination is the caller's.
const openPickerFor = async (page: Page, chip: ReturnType<Page['locator']>) => {
  await chip.click()
  await expect(page.locator('#pickerDialog')).toBeVisible({ timeout: 5000 })
}

test('a kennel assignment leaves its snackbar on screen', async ({
  browser
}) => {
  test.setTimeout(120000)
  const page = await initializeAndLogin({ browser, email, password })

  // Boot raises the TypeError once per page, before any notify exists, so only
  // a *new* one after the assignment would implicate the notify path.
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(String(error)))

  // 2024-02-02 seeds pet2 on the waitlist; no waitlist chip means the fixture
  // changed rather than that notifications are broken, so skip loudly.
  await page.goto('/employee/kennellayout/2024-02-02')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('#waitlist')).toBeVisible({ timeout: 15000 })
  await page.waitForTimeout(1200)

  const waitlistChip = page.locator('#waitlist .q-chip').first()
  test.skip(
    (await waitlistChip.count()) === 0,
    'no waitlist chip on 2024-02-02 — the seed fixture changed, this probe needs a date with one'
  )

  const bootErrorCount = pageErrors.length
  const chipText = (await waitlistChip.textContent())?.trim() ?? ''
  const petId = await waitlistChip.getAttribute('id')
  expect(chipText.length, 'the chip names the pet').toBeGreaterThan(0)
  expect(petId, 'the chip carries the pet id').toBeTruthy()

  try {
    await openPickerFor(page, waitlistChip)
    await page.locator('#pickerBuilding1').click()
    await page.locator('#pickerKennel1').click()
    await expect(page.locator('#pickerDialog')).toHaveCount(0, {
      timeout: 5000
    })

    // The assertion: `{pet} placed in {kennel}.`, naming the pet it moved
    // (KennelLayout's comment: "no silent success"). A never-mounted notify
    // would time out here instead.
    const snackbar = page.locator('.q-notification')
    await expect(snackbar.last()).toBeVisible({ timeout: 10000 })
    await expect(snackbar.last()).toContainText('placed in', {
      timeout: 10000
    })
    await expect(snackbar.last()).toContainText(chipText.split(' ')[0])

    // A notify that mounted is what the assertions above proved; a notify that
    // did not raises exactly this TypeError. Nothing new may appear.
    const notifyErrors = pageErrors
      .slice(bootErrorCount)
      .filter((error) => error.includes("reading 'config'"))
    expect(
      notifyErrors.length,
      `notify-path pageerrors: ${notifyErrors.join(' | ')}`
    ).toBe(0)
  } finally {
    // Put the pet back where the probe found it, so a second run sees the same
    // fixture and a red assertion does not leave the database moved.
    const placedChip = page.locator(`[id^="kennel"] .q-chip#${petId}`)
    if ((await placedChip.count()) > 0) {
      await openPickerFor(page, placedChip.first())
      await page.locator('#pickerWaitlist').click()
      await expect(page.locator(`#waitlist .q-chip#${petId}`)).toBeVisible({
        timeout: 10000
      })
    }
  }
})
