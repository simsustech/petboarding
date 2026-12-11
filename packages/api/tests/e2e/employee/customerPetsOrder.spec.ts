import { test, expect } from '@playwright/test'
import { initializeAndLogin } from '../setup'

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

test.describe('Customer page pet order', () => {
  // The e2e seed gives customer 1 three pets: `name1` (living), `Aiko`
  // (deceased, inserted before `Alfa`) and `Alfa` (living). The repository
  // orders pets by `deceased` then `name` (packages/api/src/repositories/pet.ts),
  // so the card must read Alfa, name1, Aiko — the raw row order would put the
  // deceased pet between the living two.
  test('living pets first, alphabetical, deceased last', async ({
    browser
  }) => {
    const page = await initializeAndLogin({ browser, ...ADMIN })
    await page.goto('/employee/customers/1')
    await page.waitForLoadState('networkidle')

    await expect(page.getByText('Aiko').first()).toBeVisible({
      timeout: 15000
    })

    const names = await page.evaluate(() => {
      // The record's pet band is rows, not cards: the page became bands of rows
      // (CustomersPage.vue:99) and each pet is a `pet-item` (PetItem.vue:24), so the
      // band is the `<section>` whose `h2` names it (SectionBand.vue:31).
      const band = Array.from(
        document.querySelectorAll('.q-page section')
      ).find(
        (section) => section.querySelector('h2')?.textContent?.trim() === 'Pets'
      )
      if (!band) return null
      return [...band.querySelectorAll('.q-item__label')]
        .map((label) => label.textContent?.trim() ?? '')
        .filter((text) => ['Alfa', 'name1', 'Aiko'].includes(text))
    })

    expect(names, 'pet band not found').not.toBeNull()
    expect(names).toEqual(['Alfa', 'name1', 'Aiko'])
  })
})
