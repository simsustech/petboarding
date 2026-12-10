# Changes: e2e register helper waits for the app and drags the slider to the end (2026-12-10)

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| `packages/api/tests/e2e/setup.ts` | `dragAndDrop`, `waitForAppReady`, `login`, `registerAndLogin` | Waits for Vue's mount marker before clicking Login (a pre-hydration click is a silent no-op), waits for the register route before prefilling, and drags the verification slider to the track's right edge instead of a fixed 300 px (39 of 100 on the redesigned 768 px track, so Submit stayed disabled) |
