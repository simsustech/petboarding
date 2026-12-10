# Changes: resolve the frontend kits from the registry (2026-12-10)

`packages/api/node_modules` and `packages/app/node_modules` held hand-installed symlinks into local
checkouts (`~/Projects/vitrify/packages/vitrify`, `~/Projects/quasar-components/packages/components`,
`…/packages/preset`). The manifests already named versions, but the tree was built from those
checkouts, so a build here did not prove the published packages work.

Five links removed (the four vendored kits plus `@simsustech/quasar-components-preset` in the app),
the three package manifests moved to the current releases, and `minimumReleaseAgeExclude` extended:
all three releases were published 2026-12-10T08:51Z, twelve minutes before the install, so the
1440-minute release-age policy would have refused them.

## New files
| File | Description |
|------|-------------|
| `.changeset/quiet-kits-from-registry.md` | patch release for api + app |
| `.pi/changes/2026-12-10-registry-kits.md` | this recap |

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/api/package.json` | 70 | `@simsustech/quasar-components` 0.13.0 → 0.13.1 |
| `packages/api/package.json` | 109, 111 | `unocss-preset-quasar` ^0.9.0 → ^0.9.1, `vitrify` ^0.32.0 → ^0.34.0 |
| `packages/app/package.json` | 47 | `@simsustech/quasar-components` 0.13.0 → 0.13.1 |
| `packages/app/package.json` | 61, 93, 97 | preset 0.13.0 → 0.13.1, `unocss-preset-quasar` 0.9.0 → 0.9.1, `vitrify` 0.32.0 → 0.34.0 |
| `pnpm-workspace.yaml` | 30–31, 44, 46 | `minimumReleaseAgeExclude`: appended `@simsustech/quasar-components@… \|\| 0.13.1`, `unocss-preset-quasar@… \|\| 0.9.1`, `vitrify@… \|\| 0.34.0`; new entry `@simsustech/quasar-components-preset@0.13.1` |
| `pnpm-lock.yaml` | whole file | kits re-resolved; the rest of the diff is peer-key churn from vitrify 0.34.0's own `sass 1.108.2` / `rolldown 1.4.0` |

Verified: `pnpm run lint`, `pnpm run format:check`, `pnpm run build` and `cd packages/api && pnpm run
test` (19 files / 155 tests) all exit 0; `find packages -maxdepth 5 -type l -lname '*Projects*'` is
empty.
