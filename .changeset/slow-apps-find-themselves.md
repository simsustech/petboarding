---
'@petboarding/api': patch
---

Resolve the app directory of a built api

`setup.ts` named `new URL('../../app/', import.meta.url)` as the SSR plugin's `appDir`, which a dev
server resolves to `packages/app` but a built api resolves to `/app/app` — a directory the image does
not ship, so the server answered `ENOENT /app/app/dist/ssr/client/index.html` on every page and the
stack's healthcheck failed (`docker compose up -d --wait` never returned). A built api now takes the
app directory from the injected package's own entry; the workspace sibling is still used whenever it
holds `vitrify.config.ts`, which is what the dev server needs.
