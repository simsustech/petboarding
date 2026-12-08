# Petboarding — Agent Memory

Pet boarding/daycare management SaaS (Fastify + Modular API backend, Vue 3 + Quasar frontend, pnpm monorepo).

## Quick Reference

```bash
# Build / lint / test
pnpm run build        # tools → app (SPA) → api (SSR)
pnpm run lint         # oxlint across all packages
pnpm run format:check # oxfmt (run `format:write` to fix)

# Dev environment
docker compose -f docker-compose.dev.yaml up -d                          # Start PG + Caddy
cd packages/api && pnpm run migrate:latest && pnpm run seed:demo && pnpm run dev  # API
cd packages/app && pnpm run dev                                          # App (separate terminal)

# Full quality check (mandatory after every change batch)
pnpm run lint || pnpm run lint:fix
pnpm run format:check || pnpm run format:write
pnpm run build
export SIMSUSTECH_NPM_TOKEN=$(cat ./env/SIMSUSTECH_NPM_TOKEN)
cd packages/api && pnpm run test:e2e   # mandatory — never skip; global-setup owns the stack
# packages/api/tests/e2e/global-setup.ts resets the volumes, builds the image and
# brings the stack up. PLAYWRIGHT_SLIMFACT=true or PLAYWRIGHT_ALLOW_SCREENSHOTS
# skips that guard when the run brings its own stack.
```

## Playwright E2E tests

- Always run from `packages/api` with `pnpm`. Do NOT invoke `node_modules/.bin/playwright` directly.
  - Full suite: `cd packages/api && pnpm run test:e2e`
  - Single file: `cd packages/api && pnpm exec playwright test tests/e2e/<file>.spec.ts`
  - Filtered: `cd packages/api && pnpm exec playwright test --grep="<pattern>"`
- Config-only changes go in `packages/api/playwright.config.ts`. Avoid adding new CLI scripts in package.json.

d05|

bfe|## SlimFact Integration Tests

Requires `slimfact-api:latest` image + password from its seed (currently `Sif5uEG5hcTH`).

```bash
export SIMSUSTECH_NPM_TOKEN=$(cat ./env/SIMSUSTECH_NPM_TOKEN)
docker compose -f docker-compose.test.yaml -f docker-compose.test.slimfact.yaml down --volumes
docker compose -f docker-compose.test.yaml -f docker-compose.test.slimfact.yaml build --no-cache
docker compose -f docker-compose.test.yaml -f docker-compose.test.slimfact.yaml up --force-recreate -d
# Wait for healthy, then:
cd packages/api
SLIMFACT_ADMIN_PASSWORD='Sif5uEG5hcTH' PLAYWRIGHT_SLIMFACT=true npx playwright test tests/e2e/slimfact.spec.ts
```

**Ignore logic** (`playwright.config.ts`): `PLAYWRIGHT_SLIMFACT=true` includes slimfact tests; `PLAYWRIGHT_ALLOW_SCREENSHOTS` includes screenshots; neither → only normal e2e.

**Tests**: OIDC connect + approve booking #6 (verifies SlimFact invoice at `/employee/bookings/6`) + reject booking #8.

Non-slimfact approve/reject tests at `tests/e2e/administrator/bookings.spec.ts` (no invoice, email via MailHog).

## Debugging Failed E2E Tests

- Screenshots/videos: `./packages/api/test-results/` (captured on failure/retry)
- JSON report: `./packages/api/test-results.json` (which tests failed and why)
- HTML report: `cd packages/api && pnpm playwright show-report`
- Each failure has `error-context.md` with page snapshot YAML — grep for "Page snapshot"
- Console errors + failed XHR/fetch are printed during test execution
- Playwright traces (`on-first-retry`) viewable in HTML report or `pnpm playwright show-trace`

**Common patterns**:

- `#fabAdd` timeouts → Quasar FAB not rendered yet; add `waitForLoadState('networkidle')` first
- `locator('text=...')` not found → route may have changed (check `/admin/configuration/...` vs `/admin/...`)
- Dialogs empty → Vue component missing import or runtime error (check docker logs)
- Server error alerts → read `error-context.md` for page state, then docker logs for SQL/API error
- Docker issues: `docker logs petboarding-[service]` (app, database, etc.)

## Change Tracking

**Mandatory**: save recap to `.pi/changes/<date>-<description>.md` after every file modification task, commit with changes. Format:

```markdown
# Changes: <description> (<date>)

## New files
| File | Description |
|------|-------------|

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
```

Use `git add -p` for mixed-concern files: accept feature hunks, reject unrelated. For adjacent unsplittable hunks: `cp file.ts file.ts.bak`, edit to feature only, stage, restore.

## Post-Task Notification

After every task, send recap: `./scripts/ntfy.sh "<title>" "<recap>"`

## Handoffs

Handoff documents live with the other run artefacts: `.pi/handoffs/<YYYY-MM-DD>-<slug>.md`
(gitignored). Do not create a `handoff/` directory at the repo root.

## Unit Tests (vitrify test)

Tests live in `src/**/*.test.ts` and run via `pnpm vitrify test` (vitest with happy-dom).

### Test environment setup

`pnpm test` works out of the box: `vitest.config.ts` calls Vite's `loadEnv` and injects `packages/api/.env` into `process.env` (real env vars take precedence). No manual exports needed.

Why this matters: some test files (e.g. `src/trpc/admin/bookings.test.ts`) import modules that transitively load `env.js`, which calls `required()` for `API_HOST`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `OIDC_COOKIES_KEYS`, `OTP_SECRET`, `OTP_VALIDITY_SECONDS`, `MAIL_FROM`, `MAIL_HOST`, `EMAIL_FOOTER` at module init — even when the test itself never touches the DB. Without the `.env` load, collection fails with `Missing required environment variable: ...`.

Notes:

- `packages/api/.env` is **gitignored** — on a fresh clone, recreate it (required vars, incl. `API_HOST=localhost:3000`, which is NOT in `.env.development` since that file is not loaded in test mode).
- The mocking pattern below still works — `vi.mock` wins over the loaded env.
- If you add new `required()` vars to `env.ts`, add a default to `packages/api/.env` too or the unit tests break at collection.

### Running the database tests inside a pi-safe sandbox

The compose `database` service is published on the host's loopback, which a sandbox guest cannot see as `localhost`. The guest gateway forwards every host loopback listener, so the same database answers as `host.microsandbox.internal:5432`; `vitest.config.ts` substitutes that name when `/etc/hosts` carries it and `POSTGRES_HOST` is unset or `localhost`. Never hardcode the gateway IP — it is assigned per sandbox (172.16.0.21 today). The rule that permits this is `allow@host`, so `PI_SAFE_SEARCH=0` removes the database together with SearXNG.

A worker cannot start this stack at all: the `pi-worker` profile has no `/run/docker.sock`. Start compose on the host and let the worker's tests connect to the published port.

### Mocking env for tests

API modules often import `../../env.js` which requires `POSTGRES_PASSWORD` at module init. To test functions that transitively depend on env, mock it early:

```ts
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../env.js', () => ({
  config: {
    slimfactHost: 'slimfact.localhost',
    lang: 'en-US',
    downPaymentPaymentTermDays: 5
  }
}))

// Mock other side-effect-heavy deps as needed
vi.mock('handlebars', () => ({
  default: { compile: () => (ctx: Record<string, string>) => `${ctx.startDate}` }
}))

import { myFunction } from './module.js'
```

### date-fns locale resolution pattern

date-fns v4.4.0 does not export all locale variants (e.g. `en` doesn't exist — only `en-US`, `nl` exists but `nl-NL` does not). Use `Promise.any` to try candidates in order and take the first that resolves:

```ts
const locale = await Promise.any(
  [localeCode, (localeCode || envValue || 'en-US').slice(0, 2), 'en-US']
    .filter(Boolean)
    .map(async (code) => (await import(`date-fns/locale/${code}`)).default)
)
```

This tries: full code → short 2-letter code → hardcoded `en-US` fallback.

### Pet alert conditions: use `PET_ALERT_CONDITIONS`, not `string`

Pet alert conditions are a closed set (`inHeat`, `needsRest`, `aggressive`, `diabetic`), defined as the `PET_ALERT_CONDITIONS` enum in `packages/tools/src/constants/index.ts` (values drive `PET_ALERTS`, colors, icons and the i18n keys). Whenever you type or validate an alert condition — interfaces, zod schemas (`z.nativeEnum(PET_ALERT_CONDITIONS)`), mutations, seeds, form defaults — use the enum instead of `string` so new/renamed conditions are caught at compile time.
