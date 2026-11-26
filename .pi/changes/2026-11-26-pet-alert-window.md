# Changes: scope pet alerts to the booking's stay (2026-11-26)

Expired alerts no longer show in the `Booking(Expansion)Item` caption. `withPets`
selected `withAlerts()` with no reference date, and `withAlerts` only filtered when
a date was passed, so every alert a pet ever had travelled with the booking payload.

## New files

| File | Description |
|------|-------------|
| `packages/api/src/repositories/booking.alerts.test.ts` | The regression gate: an alert that closed before the stay is gone, one that covered the stay stays, one that starts after the stay is gone, one open-ended from before the stay stays. 2 of the 4 turned red against the pre-fix `withPets` (`expected ['aggressive','diabetic'] to deeply equal ['diabetic']`). |

## Modified files (all hunks accepted)

| File | Lines | Description |
|------|-------|-------------|
| `packages/api/src/repositories/pet.ts` | +47/−12 | `withAlerts` takes a window instead of one date: a string is one day (the kennel board, unchanged call sites), an `AlertWindow` is a range whose bounds may be a date literal or a `RawBuilder` column reference; no argument still means "every alert", which is what a pet's own record should show. Both bounds now tolerate a `null` on the alert side, so an open-ended alert is no longer dropped whenever a date *is* passed — the kennel board had that second defect (the seeded `diabetic` alert with `null/null` never appeared on it). |
| `packages/api/src/repositories/booking.ts` | +12/−2 | `withPets` passes `bookings.start_date`..`bookings.end_date`, so an alert that covered the stay still shows on it (a past stay keeps the warning it had) while one that closed before the stay does not. `BookingPets` now carries `alerts`, which the code already selected and the frontend already rendered. |

## Verification

- `vitest run src` in `packages/api`: 146 passed / 2 failed, the two failures in
  `src/api.config.test.ts` (`bookingCostsHandler — full cancellation branch`), which fail
  identically on the unmodified tree (`api-config-pristine.log`) and are unrelated to alerts.
- `pnpm run lint` exit 0, `pnpm run format:check` exit 0.
- Reproduction before/after, live seeded stack:
  `.pi/evidence/pet-alert-expired-caption/{repro,after-fix}.txt` — booking 8 (2026-02-01..11,
  pet 2) went from `[aggressive, diabetic]` to `[diabetic]`; booking 2 (2024-01-02..12, the stay
  the alert covered) kept both.
- Not run: the Playwright suite. The sandbox root disk is 3.9 GiB and Docker is pinned to vfs, so
  the e2e stack does not fit — the recipe and this run's status are in
  `handoff/2026-11-26-pet-alert-window-e2e.md`.
