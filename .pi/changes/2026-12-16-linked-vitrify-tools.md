# Changes: a linked context for `@vitrify/tools` (2026-12-16)

`@vitrify/tools` decides how every `read()` in the api finds its value, and the released `0.5.7`
turned out to break the api outright (see below). The image build already has one linked context per
local checkout; the tools package is part of vitrify's monorepo and had none, so a local fix could not
be exercised at all.

| File | Change |
|------|--------|
| `Dockerfile` | `COPY --from=linked-vitrify-tools ./ /build/packages/vitrify-tools/` beside the other linked copies, before the install |
| `docker-compose.test.yaml`, `docker-compose.dev.yaml` | `linked-vitrify-tools: ${LINKED_VITRIFY_TOOLS_PATH:-.docker/empty}` |
| `docker-compose.test.demo.yaml` | `linked-vitrify-tools: .docker/empty` (same as its other linked contexts) |

`scripts/inject-link-overrides.mjs` picks the copy up like any other local package, so the workspace
resolves `@vitrify/tools` to `/build/packages/vitrify-tools` and `pnpm install --no-frozen-lockfile`
records the `link:` entry. The context must be **built** first (`pnpm run build` in
`~/Projects/vitrify/packages/tools`), because the copy ships `dist/` and nothing rebuilds it.

```
LINKED_VITRIFY_TOOLS_PATH=~/Projects/vitrify/packages/tools \
  docker compose -f docker-compose.test.yaml -f /tmp/pb-e2e-ports.yaml build app
```

## Why it was needed: 0.5.7 cannot start the api

The released package drops the empty-record default I removed when simplifying:

```js
// dist/env/index.js, 0.5.7
export const readEnv = (envVar, runtime, baked) => runtime[envVar] || runtime[`${envVar}_FILE`] || baked[envVar];
…readEnv(envVar, process?.env ?? {}, import.meta.env)
```

A built api carries no injected `import.meta.env`, so `baked` is `undefined` and the last term throws
for every key the process does not set. Measured in the image on `VITE_LANG`… no: on the first optional
key read at module init:

```
app-1  | TypeError: Cannot read properties of undefined (reading 'POSTGRES_USER')
app-1  | ERROR: "serve" exited 1.
```

Fixed in vitrify `cd2b3e7a` (`baked = {}` / `runtime = {}` defaults plus a test for a missing source).
Verified through this linked context: the api boots, `/configuration` answers `LANG=nl-NL`, the page
renders `Informatie` with `<html lang="nl-NL">`, and the en-US stack passes the same 14 specs (47.5 s).
The image installs `@vitrify/tools` 0.5.7 with `baked = {}`, i.e. the local build, as intended.

## 0.5.8 shipped and is pinned

`@vitrify/tools` 0.5.8 (registry, 2026-12-16T13:00Z) carries the fix — its dist has
`readEnv(envVar, runtime = {}, baked = {})`. `packages/api/package.json` → `^0.5.8`, and
`pnpm-workspace.yaml` `minimumReleaseAgeExclude` → `'@vitrify/tools@0.5.5 || 0.5.8'`; installed
0.5.8, lockfile updated. Verified on a clean-context image built with the registry version (no
linked context, no `.env`):

| `VITE_LANG` | `/configuration` | page | `<html>` | state |
|---|---|---|---|---|
| `nl-NL` | `nl-NL` | `Informatie` | `lang="nl-NL"` | healthy |
| `en-US` | `en-US` | `Information` | `lang="en-US"` | healthy |
| `nl` | — | — | — | exits 1: `VITE_LANG="nl" is not a supported locale. Set VITE_LANG to one of: nl-NL, en-US` |

## The two flaky full runs were host memory pressure

Three full runs of the same suite on the same image, in order:

| run | wall clock | result |
|---|---|---|
| 1 | 14.2 min | 126 passed, 1 failed — `layout-audit.spec.ts:470`, `page.goto: Test ended` at 120 s; passes alone in **11.2 s** |
| 2 | 16.0 min | 126 passed, 1 failed — `notify-mount.spec.ts:30`, `#pickerDialog` still visible after 5 s; passes alone in **12.7 s** |
| 3 (after `docker builder prune -af`, 89.9 GB of cache reclaimed) | **8.4 min** | **127 passed, 3 skipped, 0 failed** |

No container was OOM-killed (`OOMKilled=false`, 0 restarts) and the 13 running containers of all
projects on this host hold ~0.5 GB: the pressure is the host itself (23.9 GB total, ~6.4 GB available
before the prune, other stacks and build cache included), and it shows up as slow page loads timing
out, not as a killed process. Nothing in the change caused either failure.
