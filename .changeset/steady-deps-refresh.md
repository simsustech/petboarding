---
'@petboarding/api': patch
'@petboarding/app': patch
'@petboarding/docs': patch
'@petboarding/tools': patch
---

Bring every dependency to its current release: `vite` 8.4.2, `vue` 3.5.47, `vue-router` 5.6.1,
`vue-tsc` 3.4.1, `unocss` 66.14.0 with `unocss-preset-quasar` 0.9.0, `@trpc/client`/`@trpc/server`
11.36.8, `@pinia/colada` 2.0.1, `pg-boss` 12.41.0, `oidc-provider` 9.16.1, `@modular-api/*` 0.6.43 /
0.12.1 / 0.9.32 / 0.3.46, `@playwright/test` 1.65.2, `oxlint` 1.97.0, `oxfmt` 0.82.0 and `vitepress`
2.0.0-alpha.21, across the four workspace packages. `typescript` stays at 6.0.3: vue-tsc 3.4.1 crashes on
7.0.2 (`ERR_PACKAGE_PATH_NOT_EXPORTED` for `./lib/tsc`) and TS 7 removed `baseUrl`, which both tsconfigs
use. Lint, format:check, the production build, the debug build and the 155 unit tests pass.
