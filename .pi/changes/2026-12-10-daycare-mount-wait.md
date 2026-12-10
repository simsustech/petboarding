# Changes: daycare specs wait for the app to mount before clicking (2026-12-10)

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/api/tests/e2e/daycareMonthNavigation.spec.ts` | 1, 9-11, 62-66 | `waitForAppReady` after each `page.goto` in the file: the week label and the FAB are server-rendered, so a click before Vue mounts reaches no handler and the period never moves |
