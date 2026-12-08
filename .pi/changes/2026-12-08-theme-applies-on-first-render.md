# Changes: the configured theme applies on the first render (2026-12-08)

## New files
| File | Description |
|------|-------------|
| `.pi/changes/2026-12-08-theme-applies-on-first-render.md` | This recap. |

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/app/src/App.vue` | +14/-12 | `watch(configuration, …)` gains `immediate: true` and moves behind `if (!import.meta.env.SSR)`. |

## Why
`bootstrap.ts` loads the deployment configuration inside the initial navigation guard, so
`configuration` is already populated when `App.vue` sets up. A watcher without `immediate` never
fires on an already-present value, so `setThemeColors` never ran: `--q-primary` stayed on the
preset's build-time `#005faf` instead of the deployment's `#00696d`, and the status/alert tones
(ADR 005) never landed.

`immediate` alone then broke the server render — `setThemeColors` writes a stylesheet, and the
preset's own `typeof document === 'undefined'` guard sits *after* its `setCssVar` loop, so the SSR
render threw `document is not defined` and the container never became healthy. The watcher is now
registered only in the browser.

## Evidence
- Before: `palette.spec.ts` "the configured source color reaches the semantic --q-* tokens"
  expected `#00696d`, got `#005faf`; "success icons use the themed positive role" expected
  `rgb(0, 108, 69)`; `layout-audit` "status badges keep their colour in dark mode" saw fewer than
  five distinct badge colours.
- After: `pnpm exec playwright test tests/e2e/frontend/palette.spec.ts
  tests/e2e/frontend/layout-audit.spec.ts` → 20 passed; app container healthy, no
  `document is not defined` in its log.
- Upstream finding, not fixed here: `setThemeColors` should test `typeof document` before its
  `setCssVar` loop (`unocss-preset-quasar` `theme/quasar-theme.ts:1742`).
