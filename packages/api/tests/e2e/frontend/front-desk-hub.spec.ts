import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'
import type { Page } from '@playwright/test'

/**
 * The front desk's hub, in the shape the back office's took: one primary action for the day the desk
 * is standing in, and a band that states what that day holds — or says nothing is booked.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const asEmployee = async (page: Page) => {
  const roleSwitch = page.getByRole('combobox', { name: 'View as' })
  if ((await roleSwitch.count()) === 0) return
  if (/employee/i.test(await roleSwitch.inputValue())) return
  await roleSwitch.click()
  await page
    .locator('.q-menu:visible')
    .getByRole('option', { name: 'Employee', exact: true })
    .first()
    .click()
  await expect(roleSwitch).toHaveValue(/employee/i, { timeout: 20_000 })
}

test('the desk hub opens the agenda, and states what the day holds', async ({
  browser
}) => {
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await page.goto('/employee')
  await page.waitForLoadState('networkidle')
  await asEmployee(page)

  const primary = page.getByTestId('hub-primary')
  await expect(primary).toBeVisible({ timeout: 20_000 })
  await expect(primary).toHaveText('Open the agenda')
  await primary.click()
  await expect(page).toHaveURL(/\/employee\/agenda\/\d{4}-\d{2}-\d{2}/, {
    timeout: 20_000
  })

  await page.goBack()
  await page.waitForLoadState('networkidle')
  const band = page.getByTestId('needs-attention')
  await expect(band).toBeVisible({ timeout: 20_000 })
  // Two honest shapes: the day's rows, or the sentence for a day with nothing in it.
  const text = (await band.innerText()).trim()
  expect(text).toMatch(
    /arrival|departure|daycare visit|Nothing is booked|aankomst|vertrek|opvangbezoek|niets geboekt/
  )
})
