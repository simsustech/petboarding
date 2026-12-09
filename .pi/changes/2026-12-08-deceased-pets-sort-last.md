# Changes: deceased pets sort last on the employee customer page (2026-12-08)

## New files
| File | Description |
|------|-------------|
| `packages/api/tests/e2e/employee/customerPetsOrder.spec.ts` | Pins the pet card's order for customer 1: living pets first, alphabetical, the deceased one last. |
| `.pi/changes/2026-12-08-deceased-pets-sort-last.md` | This recap. |

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/api/src/repositories/pet.ts` | +6/-3 | `find()` orders by `deceased asc, name asc`. There was no `ORDER BY` at all, so the row order followed the heap: an edited (or recently inserted) pet moved to the end just as easily as a deceased one moved to the top. |
| `packages/api/src/kysely/seeds/test.ts` | +48/-0 | Customer 1 gets two more pets: `Aiko` (deceased) and `Alfa` (living), inserted in an order that contradicts the pinned order, so the spec fails on the unordered query. |

## Evidence
- Red first, against the image built before this change: the new spec read
  `["name1","Aiko","Alfa"]` — deceased pet in the middle, expected `["Alfa","name1","Aiko"]`.
- Green: full e2e suite in `packages/api` on the fixed image — 125 passed, 1 flaky
  (`frontend/documents-print.spec.ts`, passed on its own re-run), 3 skipped; the new spec passed.
- `pnpm run lint`, `pnpm run format:check`, `pnpm run build` exit 0; `packages/api` unit suite
  18 files / 150 tests pass.
