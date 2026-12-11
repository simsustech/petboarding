import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { initializeAndLogin } from '../setup'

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
      message: 'the expanded rail renders the active role destinations',
      timeout: 15000
    })
    .toBeGreaterThan(1)
  await expect(page.locator('.raster-rail__group').first()).toBeVisible()
  await expect(page.locator('.q-drawer--right')).toHaveCount(1)
})

const openLayout = async (date: string) => {
  await page.goto(`/employee/kennellayout/${date}`)
  await page.waitForLoadState('networkidle')
  await expect(page.locator('#waitlist')).toBeVisible({ timeout: 10000 })
  await page.waitForTimeout(1200)
}

/**
 * The fills are the design's container roles, not Tailwind steps: `PET_DAY_TYPE_COLORS`
 * (`configuration.ts:310-315`) names `secondary-container` for a stay and `tertiary-container`
 * for a daycare day, and the page applies them as `bg-<role>` classes (`KennelLayout.vue`
 * `getPetChipClasses`). The legend reads the same two tokens, so a chip that drifts from them
 * contradicts the key printed beside it.
 */
const BOOKING_FILL = 'bg-secondary-container'
const DAYCARE_FILL = 'bg-tertiary-container'

const chipClasses = async () =>
  page.locator('.q-chip').evaluateAll((els) =>
    els.map((e) => ({
      id: (e as HTMLElement).id,
      cls: (e as HTMLElement).className
    }))
  )

test.describe('KennelLayout chip colours', () => {
  test('booking chips carry the stay fill and are not recoloured by alerts', async () => {
    // 2024-01-02: pet2 is the only approved booking, placed in kennel 1.
    await openLayout('2024-01-02')
    let chips = await chipClasses()
    if (chips.length === 0) {
      test.skip(true, 'No booking pet chips for this date')
      return
    }
    for (const c of chips) {
      expect(
        c.cls,
        `chip ${c.id} must carry the stay fill ${BOOKING_FILL}`
      ).toContain(BOOKING_FILL)
      expect(
        c.cls,
        `chip ${c.id} must not be filled as a daycare day`
      ).not.toContain(DAYCARE_FILL)
    }

    // 2024-01-05: pet2 is still booked and its `aggressive` alert is active. The alert is a badge
    // inside the chip (PetChip.vue:126-145); it must not repaint the chip itself.
    await openLayout('2024-01-05')
    await expect(
      page.locator('.q-chip [data-testid="pet-alert-badge"]').first()
    ).toBeVisible({ timeout: 10000 })
    chips = await chipClasses()
    for (const c of chips) {
      expect(
        c.cls,
        `chip ${c.id} must keep the stay fill despite the active alert`
      ).toContain(BOOKING_FILL)
      expect(c.cls).not.toContain(DAYCARE_FILL)
    }
  })

  test('daycare chips carry the daycare fill', async () => {
    // 2024-02-02: daycare date 2 is approved for pet 2 (no booking overlap).
    await openLayout('2024-02-02')
    const chips = await chipClasses()
    if (chips.length === 0) {
      test.skip(true, 'No daycare pet chips for this date')
      return
    }
    for (const c of chips) {
      expect(
        c.cls,
        `chip ${c.id} must carry the daycare fill ${DAYCARE_FILL}`
      ).toContain(DAYCARE_FILL)
      expect(c.cls, `chip ${c.id} must not be filled as a stay`).not.toContain(
        BOOKING_FILL
      )
    }
  })
})
