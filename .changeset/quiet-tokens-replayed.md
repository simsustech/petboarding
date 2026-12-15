---
'@petboarding/api': patch
---

Capture the e2e auth state where the build actually puts the tokens

`auth-state.ts` waited for an `accessToken` key in `sessionStorage` and checked freshness there. A dev
build keeps the OIDC tokens in `sessionStorage`, the built image keeps them in `localStorage`
(measured: `localStorage` holds `<origin>/oidc-…-accessToken`, `sessionStorage` holds only
`vue-router:scroll`), so every capture against the image timed out three times (3 × 30 s, twice over)
and every test paid a full OIDC round-trip. Both places are now searched and replayed: the suite
captures all three roles in seconds and replays their logins.
