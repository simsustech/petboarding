# Changes: a built api finds the app package it deploys (2026-12-15)

`d3637d2` gave the app's SSR plugin an explicit `appDir: new URL('../../app/', import.meta.url)` so a
dev server would read `packages/app`'s `vitrify.config.ts` instead of the injected copy in
`node_modules` (which holds only `dist/`). In a built api the same URL resolves against
`/app/dist/server/…` and lands on `/app/app` — a directory the image never ships. Every request
answered `ENOENT: /app/app/dist/ssr/client/index.html`, and `docker compose up -d --wait` failed on
the app's healthcheck, which is the staging e2e gate's first step.

Measured in the built image: `/app/node_modules/.pnpm/@petboarding+app@file++++build+packages+app/
node_modules/@petboarding/app/` holds `dist/ssr/client/index.html` and `.vite/ssr-manifest.json`,
i.e. everything the plugin needs.

`setup.ts` now asks whether the workspace sibling holds `vitrify.config.ts`; if it does, that is the
app dir (dev). Otherwise it resolves `@petboarding/app/fastify-ssr-plugin` and walks three levels up
to the package root (built api).

## New files

| File | Description |
|------|-------------|
| `.changeset/slow-apps-find-themselves.md` | patch release for api |
| `.pi/changes/2026-12-15-built-api-app-dir.md` | this recap |

## Modified files

| File | Change |
|------|--------|
| `packages/api/src/setup.ts` | `appDir` chosen from `existsSync(workspaceAppDir/vitrify.config.ts)`, else the resolved package root |

Verified: `pnpm run lint`, `pnpm run format:check`, `pnpm run build`, `pnpm run test` (19 files /
155 tests) all exit 0; the rebuilt image's stack reaches `[global-setup] Stack ready.` (it did not
before), and the e2e suite over it reports **126 passed, 3 skipped, 1 failed** (17.5 min) — the one
failure is `mobile-shell.spec.ts:61`, which needs an unreleased fix in `@simsustech/quasar-components`
(the published 0.13.1 still mounts the borrowed `q-drawer__backdrop` scrim, so the selector resolves
to two elements).
