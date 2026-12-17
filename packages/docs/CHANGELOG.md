# @petboarding/docs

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
- b3c8d58: docs: name the compliance check by what it checks
  
  The employee guide described the vaccination check by the field's old name,
  which no longer matched the UI.
- 75db197: Bring every dependency to its current release: `vite` 8.4.2, `vue` 3.5.47, `vue-router` 5.6.1,
  `vue-tsc` 3.4.1, `unocss` 66.14.0 with `unocss-preset-quasar` 0.9.0, `@trpc/client`/`@trpc/server`
  11.36.8, `@pinia/colada` 2.0.1, `pg-boss` 12.41.0, `oidc-provider` 9.16.1, `@modular-api/*` 0.6.43 /
  0.12.1 / 0.9.32 / 0.3.46, `@playwright/test` 1.65.2, `oxlint` 1.97.0, `oxfmt` 0.82.0 and `vitepress`
  2.0.0-alpha.21, across the four workspace packages. `typescript` stays at 6.0.3: vue-tsc 3.4.1 crashes on
  7.0.2 (`ERR_PACKAGE_PATH_NOT_EXPORTED` for `./lib/tsc`) and TS 7 removed `baseUrl`, which both tsconfigs
  use. Lint, format:check, the production build, the debug build and the 155 unit tests pass.

## 0.8.0

### Patch Changes

- a2e1ef6: Add pricing page with Cloud and Self-Hosted plan comparison.
