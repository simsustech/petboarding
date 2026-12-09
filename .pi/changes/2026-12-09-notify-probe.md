# Changes: a positive snackbar assertion, so "notify is dead" cannot hide (2026-12-09)

The suite had three `.q-notification` assertions and all of them asserted **absence**; nothing proved a
snackbar appears. Every page also raises `TypeError: Cannot read properties of undefined (reading
'config')` at Quasar's `createChildApp` — the function that mounts the global notify child app — so a
dead notify surface could pass the suite unnoticed.

`notify-mount.spec.ts` drives a flow that calls `Notify.create` (`KennelLayout`'s dialog-to-kennel
assignment) and asserts the snackbar is there, contains `placed in`, and names the pet it moved. It
restores the fixture in a `finally` (pet back to the waiting list), so it can run repeatedly on a
database other specs have mutated.

Measured: snackbar text `"name2 lastName2 placed in 1.Undo"` — the message, the pet's full name and the
Undo action all render, so **notify mounts; the boot-time TypeError is harmless to it**. The probe is
sensitive: with `placed in` swapped for `NOT-A-SNACKBAR` it fails on `toContainText`, and the real spec
passes again afterwards (9.9 s), so the fixture survives a red run too.

## New files
| File | Description |
|------|-------------|
| `packages/api/tests/e2e/frontend/notify-mount.spec.ts` | positive `.q-notification` probe on the kennel-assign flow; self-restoring |
| `.pi/changes/2026-12-09-notify-probe.md` | this recap |

## Modified files (all hunks accepted)
| File | Lines | Description |
|------|-------|-------------|
| — | — | none |
