# @petboarding/tools

## 0.8.1

### Patch Changes

- f48bb61: Take every dependency to its current release, and let the server render what the client hydrates.
  
  The refresh (vite 8.4.4, vue-router 5.7.1, Playwright 1.66, oxlint 1.98 / oxfmt 0.83, `@trpc/*`
  11.36.15, fastify 5.12.9, pg-boss 12.42.1, `@pinia/colada` 2.0.3, `@types/node` 26.6.12, `@types/oidc-provider`
  9.16.1, `unocss-preset-quasar` 0.9.2) changes no behaviour here: the suite and every unit test run as
  before.
  
  The hydration fix is the app's own: twelve queries declared `placeholderData`, and Pinia Colada hands that
  placeholder to a *disabled* query — which is every query on the server (`enabled: !import.meta.env.SSR`) —
  while a client query that has not started yet gets `null`. Every `v-if` over that data rendered an element
  server-side and a comment at hydration, so each authenticated page logged "Hydration completed but contains
  mismatches". The placeholder is now client-only.
- 93542b3: Bring every dependency to its current release: `@fastify/static` 11, `@pinia/colada` 2,
  `@trpc/client`/`@trpc/server` 11.35.1, `date-holidays` 4, `oidc-provider` 9.16, `vue-router` 5.6,
  `oxlint` 1.96 and `oxfmt` 0.81. Lint, format and the production build pass; the repository tests that
  read seeded rows still expect the test seed and are unaffected by the bump.
- 75db197: Bring every dependency to its current release: `vite` 8.4.2, `vue` 3.5.47, `vue-router` 5.6.1,
  `vue-tsc` 3.4.1, `unocss` 66.14.0 with `unocss-preset-quasar` 0.9.0, `@trpc/client`/`@trpc/server`
  11.36.8, `@pinia/colada` 2.0.1, `pg-boss` 12.41.0, `oidc-provider` 9.16.1, `@modular-api/*` 0.6.43 /
  0.12.1 / 0.9.32 / 0.3.46, `@playwright/test` 1.65.2, `oxlint` 1.97.0, `oxfmt` 0.82.0 and `vitepress`
  2.0.0-alpha.21, across the four workspace packages. `typescript` stays at 6.0.3: vue-tsc 3.4.1 crashes on
  7.0.2 (`ERR_PACKAGE_PATH_NOT_EXPORTED` for `./lib/tsc`) and TS 7 removed `baseUrl`, which both tsconfigs
  use. Lint, format:check, the production build, the debug build and the 155 unit tests pass.

## 0.8.0

### Minor Changes

- 77d2e82: Status and pet-alert colours become per-scheme token pairs (ADR 005).
  
  A status fill was one fixed light hex paired with an ink token that flips with the scheme, so
  a dark theme put a light fill under near-white text: measured **1.04–2.45:1** across the
  eleven fills this app shipped (`bg-green-2` 1.04, `bg-red-2` 1.09, `bg-yellow-2` 1.21,
  `bg-grey-3` 1.30, the approve/reject/standby menu fills 1.35/2.14/1.19).
  
  - Each of the five statuses and each of the four pet-alert conditions is now a light/dark
    pair — `status-*` and `alert-*` — with the ink on it as `on-status-*` / `on-alert-*`. The
    ink resolves to the scheme's own `on-surface`, so a deployment's source colour keeps driving
    it rather than a frozen black/white pair. **A light theme does not change**: every light
    half is the palette value that was already rendered (`bg-green` was `#4ade80`, `bg-red`
    `#f87171`, `bg-yellow` `#facc15`, `bg-grey` `#9e9e9e`, `bg-deep-orange` `#ff5722`).
  - The values arrive as `--q-*` custom properties written per scheme by `setThemeColors`
    (light under `:root`, dark under `body.body--dark`), merged over the deployment's colours
    because a status is a product constant. The utilities come from UnoCSS theme entries; the
    preset needed no change.
  - The utility names Quasar composes at runtime (`color="status-approved"` → `bg-status-approved`)
    are safelisted, since the content scan cannot see them — without it they would paint nothing,
    the failure mode that left `color="error"` on `--q-primary` until the preset safelisted its
    md3 roles.
  - The alert tile is solid again, carrying `text-on-alert-*` ink instead of the 40% tint that
    stood in while no fill had a dark value; the tint was the workaround, not the design.
  - Calendar date cells and alert chips now carry their own ink (`text-on-status-*`,
    `text-on-alert-*`) rather than inheriting the text colour — the missing half.
  - `needs-rest` is amber (`#f59e0b`/`#78350f`) where it shipped yellow: that yellow was
    byte-identical to `status-standby`, and `DESIGN.md` reserves yellow for "reserve", so one
    card could show the reserve colour for a rest instruction.
  - `PET_ALERTS[].color` is **removed** from `@petboarding/tools`: an alert's colour is a token
    pair now, and a UnoCSS palette name did not belong in the shared package. Consumers read
    `PET_ALERT_COLORS` / `PET_ALERT_INK_COLORS` from the app instead.
  
  Guarded by `packages/app/src/theme-tokens.test.ts` (every payload key kebabizes back to a token
  name, every token has a dark half of its own, the light halves are the values already shipped,
  and the safelist covers what Quasar composes) plus the existing browser gate.
  
  The three families ADR 005 had left out are in as well, because each shared the same defect:
  category hues (`badge-food` … `badge-double-booked` — fills that carry an icon), booking-status
  glyphs (`icon-*`, the opposite case: a colour *on* the surface, so each is dark-in-light and
  bright-in-dark), and the *disabled* / *deceased* greys, which stopped being palette steps and
  became `bg-surface-container-high` with `text-on-surface-variant` — a surface step plus reduced
  emphasis, rather than inventing a sixth status. Every pair clears 4.5:1 in both schemes, and the
  unit test asserts it rather than trusting the derivation.

### Patch Changes

- 1b42ca7: feat: add DAYCARE_CUTOFF_PERIOD_HOURS
