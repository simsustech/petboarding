---
'@petboarding/app': patch
---

Give `nostics` and `vue-router` one SSR chunk. Split apart, the `vendor` chunk and `vueRouter.mjs`
import each other, and nostics' non-hoisted `var createRegistryIs` was read before it was assigned,
which killed every debug build (`pnpm run build:debug`) at boot with
`TypeError: createRegistryIs is not a function`.
