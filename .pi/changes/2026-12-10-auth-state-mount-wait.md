# Changes: wait for the app to mount before capturing auth state (2026-12-10)

## Modified files (all hunks accepted)

| File | Lines | Description |
|------|-------|-------------|
| `packages/api/tests/e2e/auth-state.ts` | 81-90 | `saveAuthState` waits for `#app.__vue_app__` after `page.goto` before clicking `Login`; the first document is server-rendered, so the click preceded hydration and the capture timed out on a page that never navigated |

## Not part of this commit

The OIDC login blocker itself is a `vitrify` defect (`fastify-ssr-plugin.ts:99` mounts a nested
app's Vite chain at `/`). It is documented, with the measured chain and the fix, in
`.pi/notes/oidc-login-flow.md` (gitignored) and is out of this repository's scope.
