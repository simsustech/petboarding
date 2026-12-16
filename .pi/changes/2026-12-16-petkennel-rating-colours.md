# PetKennel rating colours

The picker's ten rating fills lost nine of their ten colours. Cause: `unocss-preset-quasar` 0.9.x
spread its bare palette names (`red: '#f44336'`) over the engine's theme, replacing `preset-wind4`'s
record of steps for every name Quasar also owns, so `bg-red-500`-style utilities resolved to
nothing. `emerald` survived only because Quasar has no such palette.

- Preset fix: `7f55306` in `unocss-preset-quasar` — a name held as a record now keeps one merged
  record (consumer steps + Quasar `1`–`14` + `DEFAULT`), released as 0.9.2.
- App: `7ac7c09` pins 0.9.2 and drops the bridge the run used while the release was pending.
- Spec: `kennelPicker.spec.ts` now asserts each chip's computed background colour, not only class
  membership; the spec lives under `features/`, which only runs with `PLAYWRIGHT_TEST_FEATURES`.
- Gates: preset 519 tests, api 156, app 21, lint, format:check, full suite 127/3 skipped/0 failed.
- Evidence: `.pi/notes/petkennel-rating-colours.md`, `.pi/runs/petkennel-rating-colours.md`.
