# Changes: the install layer survives a commit (2026-12-15)

`.dockerignore` listed `node_modules` and `dist`, which Docker matches against the context root
only — `packages/api/node_modules` and `packages/app/dist` still entered the build context, and the
install stage copied all of it *before* `pnpm install` (`Dockerfile:19`), so any source edit
invalidated the layer that downloads the whole workspace graph.

Two changes, no product code touched:

| File | Change |
|------|--------|
| `.dockerignore` | `**/node_modules` and `**/dist` added beside the root patterns |
| `Dockerfile` | install stage copies the manifests (workspace file, lockfile, the three package manifests, `scripts/inject-link-overrides.mjs`, the prebuilt tools `dist`), runs the link injection + `pnpm install`, then copies the sources |

The two manifests the install rewrites are copied aside and restored after the source copy: a linked
build rewrites `pnpm-workspace.yaml` and `pnpm-lock.yaml` with `link:` overrides, and a later
`COPY . .` would put the committed ones back, leaving `pnpm deploy` to resolve against a lockfile the
install had already replaced. In the plain (CI) path nothing is rewritten, so the restore is a no-op.

## Measured on this machine

| Build | Tree | Total | Install step |
|-------|------|-------|--------------|
| before the change | after a lockfile edit | ~7.5 min | re-ran, whole graph |
| build 1, restructured | this tree | 174 s | `#42 DONE 25.1s` |
| build 2, restructured | one app source file edited | 144 s | **`#42 CACHED`**, the source copy took 4.4 s |
| build 3, restructured | edit reverted (sources identical) | **10 s** | cached, build stages cached too |

Verification on the image build 3 produced: `docker compose up -d --wait` healthy, and
`announcements` + `account` + `mobile-shell` + `dialogs` → **16 passed in 56.7 s** (the same four
specs took 4.5 min before the auth-state fix).

Pre-existing, untouched: the committed `pnpm-lock.yaml` still carries an importer for
`packages/docs` (line 381), a workspace package that no longer exists. Every in-image `pnpm run`
prints `Cannot install with "frozen-lockfile" because pnpm-lock.yaml has no importers["packages/docs"]`
from pnpm's verify-before-run, then continues. A `pnpm install` would drop the dead importer.
