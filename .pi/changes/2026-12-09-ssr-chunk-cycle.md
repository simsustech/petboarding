# Changes: the debug build boots again — nostics and vue-router in one chunk (2026-12-09)

`pnpm run build:debug` (what `docker-compose.test.yaml` requests with `DEBUG: 'true'`, and what
`DEBUG=true` dev stacks get) produced an SSR bundle that died on import:

```
TypeError: createRegistryIs is not a function
    at defineDiagnostics (dist/ssr/server/vendor.mjs:130:58)
    at dist/ssr/server/vueRouter.mjs:128:33
```

`nostics` (vue-router's diagnostics library) declares `var createRegistryIs = …` and calls it inside
`defineDiagnostics`, which vue-router invokes at module init. vitrify's SSR chunking put `nostics` in
`vendor.mjs` and split `vueRouter.mjs` out, so the two chunks import each other; when `vueRouter.mjs`
evaluates first, the `var` is still `undefined` — an ESM cycle plus a non-hoisted binding. Production
builds hid it because `defineDiagnostics` is `/*#__PURE__*/`-annotated and minified away.

Fix: vitrify's own `chunks` option puts the pair in one `router` chunk, so there is no cycle and the
definitions precede their uses again. Rejected alternatives: `ssr.serverModules: ['nostics']`
vitrify applies that external list to the browser bundle too, which then fails with
`Failed to resolve module specifier "nostics"`; and a `nostics` version pin — both `@pinia/colada`
2.0.0 and 2.0.1 require `^1.4.0`, so 1.4.0 was already in the tree that booted.

## New files
| File | Description |
|------|-------------|
| `.pi/changes/2026-12-09-ssr-chunk-cycle.md` | this recap |

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/app/vitrify.config.ts` | 133–145 | `vitrify.chunks: { router: ['nostics', 'vue-router'] }` with the cycle spelled out above it |

Measured: `pnpm run build:debug` exits 0, `grep createRegistryIs dist/ssr/server/vendor.mjs` → 0
occurrences (they moved to `router.mjs`), and `node dist/server/server.mjs` reaches
"PostgreSQL connected" instead of the TypeError. `pnpm run build` (production) and the 155 unit tests
still pass.
