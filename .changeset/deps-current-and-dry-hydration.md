---
'@petboarding/api': patch
'@petboarding/app': patch
'@petboarding/docs': patch
'@petboarding/tools': patch
---

Take every dependency to its current release, and let the server render what the client hydrates.

The refresh (vite 8.4.4, vue-router 5.7.1, Playwright 1.66, oxlint 1.98 / oxfmt 0.83, `@trpc/*`
11.36.15, fastify 5.12.9, pg-boss 12.42.1, `@pinia/colada` 2.0.3, `@types/node` 26.6.12, `@types/oidc-provider`
9.16.1, `unocss-preset-quasar` 0.9.2) changes no behaviour here: the suite and every unit test run as
before.

The hydration fix is the app's own: twelve queries declared `placeholderData`, and Pinia Colada hands that
placeholder to a *disabled* query — which is every query on the server (`enabled: !import.meta.env.SSR`) —
while a client query that has not started yet gets `null`. Every `v-if` over that data rendered an element
server-side and a comment at hydration, so each authenticated page logged "Hydration completed but contains
mismatches". The placeholder is now client-only.
