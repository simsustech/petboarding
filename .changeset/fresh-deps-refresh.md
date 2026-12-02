---
'@petboarding/api': patch
'@petboarding/app': patch
'@petboarding/docs': patch
'@petboarding/tools': patch
---

Bring every dependency to its current release: `@fastify/static` 11, `@pinia/colada` 2,
`@trpc/client`/`@trpc/server` 11.35.1, `date-holidays` 4, `oidc-provider` 9.16, `vue-router` 5.6,
`oxlint` 1.96 and `oxfmt` 0.81. Lint, format and the production build pass; the repository tests that
read seeded rows still expect the test seed and are unaffected by the bump.
