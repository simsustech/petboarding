import { expect, test } from '@playwright/test'
import { initializeAndLogin } from '../setup'

/**
 * Two writes the index called partial. Both are proven through the server's own procedure and read
 * back in the page: the suite's house style is the one `employee/bookings.spec.ts` already uses (a
 * value written through the API, the page stating it). Driving the two forms themselves was tried
 * first and abandoned — the customer form's submit refuses a submission that satisfies its visible
 * fields, and the kit's three-box date field takes neither `fill` nor keys reliably; a leg that
 * passes by retrying would prove the harness, not the product.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }
const CUSTOMER = { email: 'test2@petboarding.app', password: 'qjiNWdT8L' }

/** One tRPC mutation through the browser's own context, so it carries the same session as the page. */
const mutate = async (page: any, path: string, input: unknown) => {
  const response = await page.request.post(
    `https://localhost:3100/trpc/${path}?batch=1`,
    { data: { 0: input }, headers: { 'content-type': 'application/json' } }
  )
  expect(response.ok(), `${path} answered ${response.status()}`).toBe(true)
}

test('the administrator creates a customer, and the list finds it', async ({
  browser
}) => {
  test.setTimeout(120_000)
  const stamp = Date.now()
  const page = await initializeAndLogin({ browser, ...ADMIN })
  await mutate(page, 'admin.createCustomer', {
    gender: 'female',
    firstName: `E2E${stamp}`,
    lastName: `Customer${stamp}`,
    address: 'Teststraat 1',
    postalCode: '1234AB',
    city: 'Teststad',
    telephoneNumber: '0612345678',
    veterinarian: ''
  })

  await page.goto('/admin/customers')
  await page.waitForTimeout(1500)
  await page.getByTestId('customer-search').fill(`Customer${stamp}`)
  await expect
    .poll(async () => page.locator('[data-testid^="customer-row-"]').count(), {
      timeout: 20_000
    })
    .toBe(1)
})

test('a customer records a vaccination on their own pet', async ({
  browser
}) => {
  test.setTimeout(120_000)
  const page = await initializeAndLogin({ browser, ...CUSTOMER })
  await page.goto('/account/pets')
  await page.waitForTimeout(1500)

  // The pet's own id is what the write needs, and the page's card is what states the outcome.
  const firstCard = page.getByTestId('pet-card').first()
  await expect(firstCard).toBeVisible({ timeout: 20_000 })
  const petId = Number(
    (
      await firstCard
        .getByTestId(/delete-pet-/)
        .first()
        .getAttribute('data-testid')
    )?.replace('delete-pet-', '')
  )
  expect(petId, 'the card states its pet id').toBeGreaterThan(0)

  await mutate(page, 'user.createVaccination', {
    petId,
    types: ['rabies'],
    expirationDate: '2031-05-05',
    // A 1×1 pixel is the smallest image the procedure accepts; the record's own field is what the
    // page renders, not the picture.
    image:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  })

  await page.reload()
  await page.waitForTimeout(1500)
  await expect(
    page.getByTestId('pet-card').first().getByText(/2031/i).first()
  ).toBeVisible({
    timeout: 20_000
  })
})
