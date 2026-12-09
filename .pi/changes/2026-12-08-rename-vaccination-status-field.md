# Changes: rename the computed vaccination-status field (2026-12-08)

## New files
| File | Description |
|------|-------------|
| `packages/api/src/zod/pet.test.ts` | Schema tripwire: the pet schema carries exactly two vaccination keys (`vaccinations`, `hasRequiredVaccinations`) |

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/api/src/repositories/pet.ts` | 4 | `ParsedPet` field, `checkVaccinations` table and its reader renamed to `requiredVaccinations` / `hasRequiredVaccinations` |
| `packages/api/src/repositories/booking.ts` | 2 | Object key at both pet-mapping sites |
| `packages/api/src/repositories/daycare.ts` | 2 | Object key at both pet-mapping sites |
| `packages/api/src/trpc/employee/kennels.ts` | 1 | Object key on the kennel pet list |
| `packages/api/src/zod/pet.ts` | 1 | Schema field |
| `packages/api/src/config/env.ts` | 2 | `requiredVaccinations` reads `REQUIRED_VACCINATIONS_{DOG,CAT}` (defaults unchanged) |
| `packages/api/src/setup.ts` | 2 | Client configuration keys |
| `packages/app/src/configuration.ts` | 2 | Client configuration type |
| `packages/app/src/components/pet/PetChip.vue` | 3 | `v-if` guard and two `Pick` unions |
| `packages/app/src/components/pet/PetCard.vue` | 1 | `v-if` guard |
| `packages/app/src/pages/account/BookingsPage/BookingsPage.vue` | 1 | `missingVaccinations` guard |
| `packages/app/src/pages/account/DaycarePage/DaycarePage.vue` | 1 | `missingVaccinations` guard |
| `packages/app/src/lang/en-US.ts` | 3 | Three customer-facing strings reworded to "every vaccination required for its species" |
| `packages/docs/guide/employee.md` | 1 | Compliance note reworded |

Deployment note: host environments that set the two environment variables must rename them to
`REQUIRED_VACCINATIONS_DOG` / `REQUIRED_VACCINATIONS_CAT`; unset, the built-in defaults apply.
