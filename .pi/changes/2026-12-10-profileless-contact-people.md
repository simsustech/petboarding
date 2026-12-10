# Changes: a profileless account reads empty contact people (2026-12-10)

## Problem

`account-empty-states.spec.ts` (`/account/*` for a staff account with no customer
profile) raised a `BAD_REQUEST` toast on every page. MainLayout's account queries run
on each route, and `user.getContactPeople` was the one query still throwing for
"account exists, no customer row" — `getPets`, `getBookings`, `getDaycareDates`
and `getCustomerDaycareSubscriptions` already return an empty result for that
state (`pets.ts:38-41`, `bookings.ts:58-67`, `daycare.ts:38-48`,
`customerDaycareSubscriptions.ts:147-154`).

An account without a customer record is a valid state (an administrator who also
works the counter), so it is an empty list, not an error. `BAD_REQUEST` is reserved
for an unauthenticated caller.

## Modified files (all hunks accepted)

| File | Lines | Description |
|------|-------|-------------|
| `packages/api/src/trpc/user/contactpeople.ts` | 25-42 | `getContactPeople` returns `[]` when the account has no customer, matching the other user queries; the throw is kept for a missing account |
