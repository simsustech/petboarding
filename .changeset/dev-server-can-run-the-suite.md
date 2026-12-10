---
'@petboarding/app': patch
'@petboarding/api': patch
---

Make the app bootable and the e2e suite usable on a dev server.

`loadConfiguration` ran before `app.use(Quasar)` installed the plugin, so its loading overlay was
built with no parent app and `createChildApp(undefined).config` threw on every boot and every route.
The overlay is gone: the server-rendered shell is already on screen while the configuration arrives.

`auth-state.ts` now saves and replays `sessionStorage` alongside cookies and `localStorage`, because a
dev build keeps the OIDC tokens there and Playwright's `storageState` never serialises it — every
saved login used to replay a cookie and no token, leaving the suite signed out.

`EndDateOpeningTimeSelect` accepts a null `date` (the booking form starts without an end date) instead
of warning on every render and pushing `null` into a query ref that wants a string.
