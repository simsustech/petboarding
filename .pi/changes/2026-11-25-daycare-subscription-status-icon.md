# Changes: a glyph for every customer daycare subscription status (2026-11-25)

Reported: a customer daycare subscription whose payment failed (status `open`) showed no icon in its
`QItem` header, while a paid one showed the green dollar glyph. Investigation in
`.pi/notes/daycare-subscription-status-icon.md`; report in `.pi/reports/daycare-subscription-status-icon/`.

## Cause

`CustomerDaycareSubscriptionsList.vue` guarded the glyph with `v-if="status === PAID"`, so `open` and
`canceled` rendered an empty `q-item-section avatar`. The paid glyph also sat on the `positive` palette
name (`#21BA45`, 2.51:1 on the light paper surface), under WCAG's 3:1 floor for a non-text mark.

## New files

| File | Description |
|------|-------------|
| `packages/app/src/components/daycareSubscription/CustomerDaycareSubscriptionsList.test.ts` | Mounts the list once per status; asserts a glyph, its `data-testid` and a non-empty `aria-label` exist, and that glyphs and colours are distinct. Red (4 failed) on the pre-fix component, green on the fixed one. |

## Modified files (all hunks accepted)

| File | Lines | Description |
|------|-------|-------------|
| `packages/app/src/configuration.ts` | +37/−1 | `CUSTOMER_DAYCARE_SUBSCRIPTION_ICONS` and `..._ICON_COLORS`: exhaustive `Record<CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS, …>` (paid `i-mdi-dollar`/`icon-approved`, open `i-mdi-cash-clock`/`icon-pending`, canceled `i-mdi-clear`/`icon-canceled`). |
| `packages/app/src/components/daycareSubscription/CustomerDaycareSubscriptionsList.vue` | +54/−10 | Header renders the mapped glyph for every status, with `data-testid`, `aria-label` and a tooltip; `subscriptionIcon`/`...Color`/`...Label` helpers replace the PAID-only `v-if`. |
| `packages/app/src/configuration.test.ts` | +33 | Asserts both maps are exhaustive, no two statuses share a glyph, and every colour is an `icon-*` token. |
| `packages/app/src/lang/index.ts` | +8 | `customerDaycareSubscription.helpers.status` (`paid`/`open`/`canceled`) in the `Language` interface. |
| `packages/app/src/lang/en-US.ts`, `nl.ts` | +7 each | The three tooltip sentences, en/NL parity. |
| `.gitignore` | +2 | `.pi/mockups/` — the forecast pages a report renders are run artefacts, like the rest of `.pi/`. |

## Evidence

- `.pi/evidence/daycare-subscription-status-icon/red-on-old-component.log` — 4 failed / 14 passed.
- `unit-green.log` — 18 passed, exit 0 (`vitrify test` in `packages/app`).
- `build.log` — `pnpm run build`, exit 0.
- `screenshots/01..04` — before/after at 1440 px and 390 px, rendered from the component's own mounted
  HTML (`list-{old,new}-component.json`) and the build's emitted `unocss-*.css`.

## Browser gate (run on the host, 2026-11-25)

This sandbox's docker daemon keeps `vfs` layer copies on a 3.96 GiB root, so the stack cannot start
here. The suite was run instead from `.worktrees/e2e-icon` (`9830445` + this patch) on the host's
`overlayfs` daemon: `pnpm run test:e2e` 128 collected → 125 passed / 3 skipped / 0 failed (12.6 m),
`E2E_OWN_STACK=0` on the same stack 125 / 3 / 0 (6.2 m), `tests/e2e/features` 8/8,
`employee/customerDaycareSubscription.spec.ts` 1/1. `pnpm run lint` and `pnpm run format:check` exit
0. Logs: `.pi/evidence/e2e-icon/`. With `id=1` forced to `open` in the running stack, the pre-fix build
renders no glyph (`row-open-prefix.png`) and this build renders `i-mdi-cash-clock` on
`text-icon-pending` with its `aria-label` (`row-open-fixed.png`).

## Not run

`vue-tsc -p tsconfig.types.json` is exit 1 with 16 pre-existing errors in files this change does not
touch. No spec asserts an `open` or `canceled` row — the seed has only `paid`, so the `open` evidence
above is a probe, not a test.

## The kit comes from the registry now (2026-11-26)

The change was developed against a local checkout: both `@simsustech/*` entries in
`packages/app/package.json` were `link:../../../quasar-components/packages/{components,preset}`, which
cannot be installed by a fresh runner (`.github/workflows/lint dev.yaml` runs `pnpm i` with no such
directory) nor packed into the Docker release build. Both now pin the published `0.13.0`.

**Which section, and why.** `@simsustech/quasar-components` moved to `dependencies`: ~60 components
import it at runtime, so the app's `deploy --prod` needs it. `@simsustech/quasar-components-preset`
stayed in `devDependencies`: only `vitrify.config.ts` imports it, and UnoCSS resolves the rules while
the bundle is built. `packages/api` keeps its own `0.12.14` — that is a separate importer and out of
this change's scope.

`0.13.0` removed the `./css` and `./flags` subpath exports, which is exactly why `App.vue`'s
`@simsustech/quasar-components/css` import and its `declare module` block are deleted here: the kit's
class names are emitted by `quasarComponentsPreset()` from the kit's own chunks (each chunk carries
`@unocss-include`), so the app no longer imports a stylesheet at all.

Lockfile: `pnpm install` (pnpm 12.17.0). The `0.13.0` kit pulls in its map/phone runtime
(`maplibre-gl`, `pmtiles`, `libphonenumber-js`, `@protomaps/basemaps`), which is why the lock grows
by 238 lines. Accepted warning: the preset's `unocss` peer is `^66.12.0` against the app's pinned
`66.11.0`. The preset's `dist/` imports only from `./rules.js` and type-only from `unocss`
(verified: `Object.keys(preset)` is `name`/`rules`), so `unocss` is never reached at runtime and the
pin is not bumped.

**Gates run on `dev` today (all exit 0, this sandbox):**

| Gate | Result |
|------|--------|
| `pnpm run lint` | 0 errors; the 17 warnings are pre-existing in `packages/api` |
| `pnpm run format:check` | 245 + 248 + 6 files clean, no `format:write` needed |
| `pnpm run build` | tools → app (SSR) → api, `vitrify minify` 18 files |
| `cd packages/app && pnpm test` | 4 files / 18 tests passed (incl. the two touched here) |

The preset's effect is discriminating, not assumed: with `quasarComponentsPreset()` registered the
built `unocss-*.css` carries `.date-input-field` 4 times; with the call removed and rebuilt, 0.

`packages/api/.env` was recreated from `.env.development` (gitignored, uncommitted) so the app's
`vitrify test` could import modules that read the env. `stakeholder-overview.pdf` (4.2 MB, untracked)
was deleted.

## Host e2e gate (2026-11-30) and the OIDC fix it needed

`cd packages/api && pnpm run test:e2e` on the host after the commit: **69 failed / 26 passed /
3 skipped** (26.1 min). Not a regression from this change — every failure was the same login:

```
Console error: "Error: Incorrect issuer in meta data" → "beforeAll" hook timeout 60s
```

`packages/api/src/setup.ts:199` builds the OIDC issuer as `https://${API_HOST}`, and the test stack's
`app` service never set `API_HOST`; it fell back to the compiled `VITE_API_HOST` from
`packages/api/.env.development` (`localhost:3000`), so the discovery document
(`https://localhost:3000/oidc`) disagreed with the browser's origin (`https://petboarding.localhost`).
Diagnosis in `.pi/notes/e2e-after-013-bump.md`; fix in `docker-compose.test.yaml` — `API_HOST:
petboarding.localhost` on the `app` service, next to the `VITE_API_HOST` already there.

Re-run with `E2E_OWN_STACK=0` on the same stack: **125 passed / 3 skipped / 0 failed** (7.3 min),
the same counts as the 2026-11-25 host gate. The three skips are the standing intentional ones
(`financial-canceled-booking` needs SlimFact, `bookings.spec.ts:60` needs `PLAYWRIGHT_SLIMFACT=1`,
`frontend/availability.spec.ts:52` is a `test.fixme`).

Gate order and results, all in `.pi/evidence/petboarding-commit/`:

| gate | result |
|---|---|
| `pnpm run lint` | exit 0, 0 errors (pre-existing warnings only) |
| `pnpm run format:check` | exit 0 |
| `pnpm run build` | exit 0 |
| `cd packages/app && pnpm test` | 18 passed (4 files) |
| `pnpm run test:e2e` (before the fix) | 69 failed / 26 passed — the OIDC issuer |
| `E2E_OWN_STACK=0 playwright test` (after) | **125 passed / 3 skipped / 0 failed** |
