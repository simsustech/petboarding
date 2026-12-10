---
'@petboarding/app': patch
'@petboarding/api': patch
---

`auth-state.ts` saves and replays `sessionStorage`, so a saved login carries the OIDC tokens a dev
build keeps there (Playwright's `storageState` serialises cookies and `localStorage` only, and
`login()` returns early whenever a state file exists, which left the suite signed out).

`EndDateOpeningTimeSelect` accepts a null `date` and only pushes a real string into the query ref,
removing the per-render `Invalid prop: type check failed for prop "date"` warning.
