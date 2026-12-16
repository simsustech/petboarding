# Changes: the e2e auth state is captured where the build puts the tokens (2026-12-15)

Every full run of the suite spent ~3 min in `captureAuthStates` and then reported
`auth states captured: none`: three roles, two attempts each, `page.waitForFunction` timing out at
30 s. Each test then paid a full OIDC round-trip in `login()`.

The probe (a scratch Playwright script against the running stack, logging in as admin through the UI
and dumping both storages) found the tokens in **localStorage**:

```
localStorage: <origin>/oidc-petboarding-openid_profile_email_api-{accessToken,accessTokenExpires,
              idToken,userInfo,metaData}   (base64 keys)
sessionStorage: vue-router:scroll
```

`saveAuthState` waited for that key in `sessionStorage` (true for `vitrify dev`, false for the image
the suite runs), and `authStateIsFresh` read only `state.sessionStorage` — so a state captured from
the image would also have been judged stale and skipped. Both now search and replay both places;
`storageState` already carries localStorage, so nothing else changes.

## Files

| File | Change |
|------|--------|
| `.changeset/quiet-tokens-replayed.md` | patch release for api |
| `packages/api/tests/e2e/auth-state.ts` | token wait + freshness scan cover `localStorage` as well |

## Measured

| Run | Before | After |
|-----|--------|-------|
| capture (3 roles) | 3 min, all fail | ~10 s, all captured |
| full suite, same machine, image built each time | 20.8 min | **14.4 min** (126 passed, 3 skipped) |
| suite only, stack already up | — | **6.7 min** (122 passed on a stack whose data a previous run had mutated) |

The 20.8 → 14.4 min delta is the 3 min of capture plus the per-test logins it used to force. The
remaining ~7.5 min of a full run is the `docker compose build` of the image, which is the next
optimisation target (`.pi/notes/testing-cost.md`).
