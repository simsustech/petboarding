# Changes: a queue error no longer exits the API (2026-12-08)

## New files
| File | Description |
|------|-------------|
| `.pi/changes/2026-12-08-pg-boss-error-handler.md` | This recap. |

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/api/src/pgboss.ts` | +11/-0 | `boss.on('error', …)` logs through `fastify.log.error`; registered before `start()`. |

## Why
`PgBoss` is an `EventEmitter` whose typed event map includes `error`. Node rethrows an `error`
emission with no listener, and the process died twice under the e2e suite:

- `getaddrinfo EAI_AGAIN database (Queue: slimfactHealthcheck, Worker: …)`
- `Connection terminated due to connection timeout` from `Manager.onCacheQueues`

Both exited `serve` with code 1, which took the API out from under a running suite (48 tests
reported `net::ERR_CONNECTION_CLOSED`). A database blip must degrade the queue, not the process.

## Evidence
- Full e2e suite on the fixed image: 125 passed, 1 flaky (`frontend/documents-print.spec.ts`
  passed on its own re-run), 3 skipped, container `petboarding-app-1` still `healthy` afterwards
  (previous runs had it `Exited (1)`).
- Related: local review extension profiles log `Uncaught exception: TypeError: Cannot read
  properties of undefined (reading 'config')` on some pages; not from these files.
