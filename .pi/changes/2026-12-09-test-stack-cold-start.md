# Changes: give the test stack's database a cold-start grace (2026-12-09)

`pnpm run test:e2e` failed on a fresh volume before the first test ran:

```
Container petboarding-database-1 Error dependency database failed to start
dependency failed to start: container petboarding-database-1 is unhealthy
Error: Command failed: docker compose -f …/docker-compose.test.yaml up -d --wait --no-build
```

The database container started at 10:29:47Z and logged "database system is ready to accept
connections" at 10:30:02Z — a **15 s** init — while the healthcheck budget was
`interval: 2s` × `retries: 5` = **10 s**, so `up --wait` gave up 5 s before postgres listened and
`global-setup` aborted the run. Deterministic on a fresh volume (every `down --volumes` run), not a
flake.

## New files
| File | Description |
|------|-------------|
| `.pi/changes/2026-12-09-test-stack-cold-start.md` | this recap |

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `docker-compose.test.yaml` | 31–40 | database healthcheck gains `start_period: 30s`; failures inside that grace no longer count against `retries`, so the 10 s retry budget starts when init is done |

Verified: a second run from `down --volumes` reached `[global-setup] Stack ready.` and ran the suite
(`124 passed`, `3 skipped`, `2` environment timeouts, 14.4 min).
