import { describe, expect, it } from 'vitest'
import { invoicePaymentState, isDownPaymentCovered } from './paymentState.js'

/**
 * The booking flow approves on money, so the money has to be read honestly:
 * `amountPaid >= requiredDownPaymentAmount` was `undefined >= 25000` before the invoice query
 * asked SlimFact for the amounts, and a falsy check approved nothing while a missing balance
 * approved everything. Each case below is one of those.
 */
const invoice = (amounts: {
  amountPaid?: number
  amountDue?: number
  requiredDownPaymentAmount?: number
  totalIncludingTax?: number
}) => ({ totalIncludingTax: 36000, ...amounts }) as never

describe('invoicePaymentState', () => {
  it('is paid when nothing is due', () => {
    expect(
      invoicePaymentState(invoice({ amountPaid: 36000, amountDue: 0 }))
    ).toBe('paid')
  })

  it('is deposit-covered when the required down payment has arrived', () => {
    expect(
      invoicePaymentState(
        invoice({
          amountPaid: 25000,
          amountDue: 11000,
          requiredDownPaymentAmount: 25000
        })
      )
    ).toBe('deposit-covered')
  })

  it('is outstanding when the down payment is short', () => {
    expect(
      invoicePaymentState(
        invoice({
          amountPaid: 0,
          amountDue: 36000,
          requiredDownPaymentAmount: 25000
        })
      )
    ).toBe('outstanding')
  })

  it('is unknown — never paid — when the invoice carries no balance', () => {
    expect(invoicePaymentState(invoice({}))).toBe('unknown')
    expect(isDownPaymentCovered(invoice({}))).toBe(false)
    expect(isDownPaymentCovered(null)).toBe(false)
  })

  it('treats a settled amount due as paid even without a named payment', () => {
    expect(invoicePaymentState(invoice({ amountDue: 0 }))).toBe('paid')
    expect(isDownPaymentCovered(invoice({ amountDue: 0 }))).toBe(true)
  })
})
