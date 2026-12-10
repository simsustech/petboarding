---
'@petboarding/api': patch
'@petboarding/app': patch
---

Resolve the frontend kits from the registry at their current releases

`@simsustech/quasar-components` 0.13.1, `vitrify` 0.34.0 and `unocss-preset-quasar` 0.9.1 in both
`packages/api` and `packages/app` (the app also moves `@simsustech/quasar-components-preset` to
0.13.1). The linked local checkouts are gone: every entry now resolves to a registry tarball under
`node_modules/.pnpm`. Lint, format, the production build and the api unit suite pass.
