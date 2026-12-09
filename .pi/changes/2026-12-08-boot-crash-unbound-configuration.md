# Changes: bind the configuration the layouts read (2026-12-08)

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/app/src/layouts/MainLayout.vue` | +4 | `const configuration = useConfiguration()` restored; the toolbar (`SUPPORT_EMAIL`), the footer (`HIDE_BRANDING`) and the title computed read it |
| `packages/app/src/layouts/PrintLayout.vue` | +5/-1 | `languageImports` re-added to the `configuration.js` import; the locale watcher calls it |
