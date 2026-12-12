/**
 * The customer fields the front desk may not read (ADR 007): the address block. The vet stays
 * readable — a dog may need its own doctor — and comments and rating are the desk's own notes.
 *
 * Applied as a middleware on every employee procedure, because the alternative is remembering to
 * narrow each projection: the booking list embeds a customer (`repositories/booking.ts:360`), a
 * pet's relation embeds one, the search is raw SQL with its own select list. One place that
 * removes the keys cannot be forgotten by the next procedure somebody adds.
 */
const SENSITIVE_CUSTOMER_FIELDS = ['address', 'postalCode', 'city'] as const

export function stripCustomerAddressBlock(value: unknown): void {
  if (Array.isArray(value)) {
    for (const entry of value) stripCustomerAddressBlock(entry)
    return
  }
  if (!value || typeof value !== 'object' || value instanceof Date) return
  const record = value as Record<string, unknown>
  for (const field of SENSITIVE_CUSTOMER_FIELDS) {
    if (field in record) delete record[field]
  }
  // The relations carry their own customers: bookings, pets, daycare dates, contact people.
  for (const key of Object.keys(record)) stripCustomerAddressBlock(record[key])
}
