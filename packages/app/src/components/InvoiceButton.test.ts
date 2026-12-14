import { describe, expect, it } from 'vitest'
import { createApp, h, type App } from 'vue'
import * as QuasarClient from 'quasar/dist/quasar.client.js'
import { type Invoice } from '@modular-api/fastify-checkout/types'
import InvoiceButton from './InvoiceButton.vue'
import { loadLang } from '../lang/index.js'

/**
 * The invoice control's state is the money, and the admin proxy now hands the amount over:
 * SlimFact's `admin.getInvoice` enriches every answer with `amountPaid`/`amountDue`, so a paid
 * invoice can say so and an open one names the balance instead of looking unknown.
 *
 * The four states below are the whole contract — with a fixture invoice per state, because the
 * live SlimFact service is not part of the e2e stack (`PLAYWRIGHT_SLIMFACT` gates those legs).
 */
const Quasar = (QuasarClient as Record<string, unknown>).Quasar as {
  install: (app: App) => void
}

const mount = (invoice: Partial<Invoice>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(InvoiceButton, { modelValue: invoice as Invoice })
  })
  app.use({ install: Quasar.install })
  app.mount(host)
  return host
}

const base: Partial<Invoice> = {
  uuid: '7c1f0a52-0000-4000-8000-000000000000',
  totalIncludingTax: 36000,
  currency: 'EUR'
}

describe('InvoiceButton', () => {
  it('is green and says paid in full when nothing is due', async () => {
    await loadLang('en-US')
    const host = mount({ ...base, amountPaid: 36000, amountDue: 0 })
    expect(
      host.querySelector('[data-testid="invoice-button"]')?.className
    ).toContain('text-green')
    expect(host.textContent).toContain('Paid in full')
    expect(
      host
        .querySelector('[data-testid="invoice-button"]')
        ?.getAttribute('aria-label')
    ).toContain('Paid in full')
  })

  it('is orange and names the balance that is still due', async () => {
    await loadLang('en-US')
    const host = mount({ ...base, amountPaid: 12000, amountDue: 24000 })
    expect(
      host.querySelector('[data-testid="invoice-button"]')?.className
    ).toContain('text-orange')
    expect(host.textContent).toContain('€240.00 still due')
  })

  it('marks a refund as the exception, with the amount stated positively', async () => {
    await loadLang('en-US')
    const host = mount({ ...base, amountPaid: 48000, amountDue: -12000 })
    expect(
      host.querySelector('[data-testid="invoice-button"]')?.className
    ).toContain('text-icon-rejected')
    expect(host.textContent).toContain('€120.00 to refund')
  })

  it('falls back to the invoice total when the balance is unknown, not to a fake zero', async () => {
    await loadLang('en-US')
    const host = mount({ ...base })
    expect(
      host.querySelector('[data-testid="invoice-button"]')?.className
    ).toContain('text-gray')
    expect(host.textContent).toContain('€360.00')
  })
})
