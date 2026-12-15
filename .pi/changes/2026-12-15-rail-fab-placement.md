# Changes: one FAB per placement, on quasar-components 0.14.1 (2026-12-15)

`@simsustech/quasar-components` 0.13.1 mounted a borrowed `q-drawer__backdrop` scrim, so
`mobile-shell.spec.ts:61` (`.q-drawer__backdrop` hidden) failed on a strict-mode violation; 0.14.0
carried the fix (`bd58a5d`) and made `NavigationRailFabs` render both placements every time
(`f176e36`). `Md3Layout` renders its `fabs` slot twice — the mini rail (`show-sticky: false`) and the
page (`show-sticky: true`) — so the page ended up with two `#fabAdd` buttons: duplicate ids, and the
same strict-mode failure in the nine "create X" specs that click one.

0.14.1 honours the prop again (`false` → rail only, `true` → sticky only, absent → both), so the app
has to pass it: every `*Fabs.vue` in `packages/app/src/pages` (14 files) now takes
`defineProps<{ showSticky?: boolean }>()` and binds `:show-sticky="showSticky"`.

## New files

| File | Description |
|------|-------------|
| `.changeset/sharp-rails-collapse.md` | patch release for api + app |
| `.pi/changes/2026-12-15-rail-fab-placement.md` | this recap |

## Modified files

| File | Change |
|------|--------|
| `packages/api/package.json` | `@simsustech/quasar-components` 0.14.0 → 0.14.1 |
| `packages/app/package.json` | same |
| `pnpm-workspace.yaml` | `minimumReleaseAgeExclude`: `… \|\| 0.14.0` → `… \|\| 0.14.0 \|\| 0.14.1` |
| `pnpm-lock.yaml` | kit re-resolved at 0.14.1 |
| `packages/app/src/pages/**/*Fabs.vue` | 14 files: `:show-sticky="showSticky"` + `defineProps` |

Verified: `pnpm run lint`, `pnpm run format:check`, `pnpm run build`, `pnpm run test` (19 files /
155 tests) exit 0; with the same change built as a linked kit context, `mobile-shell`,
`announcements`, `account` and `dialogs` ran 16 passed / 0 failed. Full-suite result against the
published 0.14.1 is recorded in `.pi/runs/petboarding-staging-e2e.md`.
