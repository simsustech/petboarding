# Changes: keep the dev server out of the e2e run's writes (2026-12-10)

## Problem

Running the Playwright suite against `vitrify dev` (`E2E_OWN_STACK=0`) failed for
reasons that had nothing to do with the tests: the dev server watches the api
package, and a run writes its HTML report, `test-results.json`, screenshots and
the captured auth-state files inside it. Each write re-registered the SSR server,
and the API answered nothing for a second or two — measured in
`.pi/evidence/dev-e2e-server.log` as four `Server listening at …` lines within
three minutes, each preceded by a write. A run captured the admin login, the
server bounced, and the next two role captures died with
`page.goto: net::ERR_CONNECTION_REFUSED`, leaving stale state files that sent the
tests signed-out (401 `UNAUTHORIZED` from `user.getPets`).

## Modified files (all hunks accepted)

| File | Lines | Description |
|------|-------|-------------|
| `packages/api/vitrify.config.ts` | 55-70 | development `server.watch.ignored` for `tests/`, `test-results/` and `playwright-report/`, so a run's own artefacts never bounce the server it is talking to |

## Not part of this commit

The auth state files still live under `packages/api/tests/e2e/.auth`; moving them
out of the watched tree is a separate change to `auth-state.ts`.
