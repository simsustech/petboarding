# Changes: duplicate pet chip on the employee kennel board (2026-12-09)

## New files

| File | Description |
|------|-------------|
| `packages/api/src/trpc/employee/kennels.test.ts` | Unit tests for `mergePetKennels` (54 lines) |

## Modified files (all hunks accepted)

| File | Lines | Description |
|------|-------|-------------|
| `packages/api/src/repositories/daycare.ts` | +60 | `createOrUpdateDaycareDates` merges repeated payload dates by pet-id union and reads/inserts under one transaction with the per-customer lock; `find`/`findDaycareDates` accept an optional `trx`; `createDaycareDate` delegates to a transaction-taking helper |
| `packages/api/src/repositories/daycare.test.ts` | +36 | Regression test: one date named twice yields one `daycare_dates` row with the merged pet links |
| `packages/api/src/trpc/employee/kennels.ts` | +20 | Exported pure `mergePetKennels` (kennel-bearing entry first, booking over daycare) used by `getPetKennels` |

## Evidence (supervisor, after the worker)

- Worker's red first: `expected [ { id: 43 }, { id: 44 } ] to have a length of 1 but got 2`
  (`daycare.test.ts:199`) and the three merge cases red before the function existed.
- `pnpm run test` in `packages/api`: 19 files / 155 tests pass (was 18/150).
- Production-shape run (throwaway test, copy kept in `.pi/evidence/dup-daycare-date-board/`), against
  the restored dump (`hvbnicky`): board for `2026-12-08` returns 38 raw rows with 2 duplicated pets
  and 36 merged rows, pet 11 = 2 rows → 1 chip, and no pet twice after the merge.
  `{"date":"2026-12-08","rawRows":38,"mergedRows":36,"pet11Raw":2,"pet11Merged":1,"duplicatedPetsBeforeMerge":2}`
- `pnpm run lint`, `pnpm run format:check`, `pnpm run build`: exit 0.
- `tests/e2e/kennelLayout.spec.ts` + `tests/e2e/features/kennelLayoutChipColors.spec.ts` against the
  rebuilt image: 7 passed.
- `tsc --noEmit` cannot run in this package: `date-holidays-parser@4.0.0`'s `Data.d.ts(95,26)` is
  invalid TypeScript (`export default namespace Data {`). Pre-existing, not caused here — the repo
  has no working type gate for `packages/api`.
