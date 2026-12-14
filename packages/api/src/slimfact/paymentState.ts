import type { Invoice } from '@modular-api/fastify-checkout'

/**
 * What an invoice says about the money, in the three states the booking flow acts on.
 *
 * `amountPaid`/`amountDue` come from SlimFact's own invoice query, which enriches every answer
 * (the admin proxy always asks for payments, the paid amount and the amount due). Before the
 * financial view asked for them the fields never arrived through the proxy, so a paid deposit and
 * an open one looked identical — `amountPaid >= requiredDownPaymentAmount` was `undefined >=
 * 25000`, i.e. false, and the cron's approve-after-deposit branch could not fire.
 *
 * A missing balance is *unknown*, never paid: a falsy check treats both the same, which is how a
 * refused or unreachable SlimFact read silently approved a booking.
 */
export const invoicePaymentState = (
  invoice: Pick<
    Invoice,
    'amountPaid' | 'amountDue' | 'requiredDownPaymentAmount'
  > | null
): 'paid' | 'deposit-covered' | 'outstanding' | 'unknown' => {
  if (!invoice) return 'unknown'
  const { amountPaid, amountDue, requiredDownPaymentAmount } = invoice

  const paidInFull =
    (typeof amountDue === 'number' && amountDue <= 0) ||
    (typeof amountPaid === 'number' &&
      typeof invoice.totalIncludingTax === 'number' &&
      amountPaid >= invoice.totalIncludingTax)
  if (paidInFull) return 'paid'

  const depositRequired =
    typeof requiredDownPaymentAmount === 'number' &&
    requiredDownPaymentAmount > 0
  if (depositRequired && typeof amountPaid === 'number')
    return amountPaid >= requiredDownPaymentAmount
      ? 'deposit-covered'
      : 'outstanding'

  return typeof amountPaid === 'number' || typeof amountDue === 'number'
    ? 'outstanding'
    : 'unknown'
}

/** True when the money the booking asked for before arrival has arrived. */
export const isDownPaymentCovered = (
  invoice: Pick<
    Invoice,
    'amountPaid' | 'amountDue' | 'requiredDownPaymentAmount'
  > | null
) => {
  const state = invoicePaymentState(invoice)
  return state === 'paid' || state === 'deposit-covered'
}
