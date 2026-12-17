---
'@petboarding/app': patch
---

Keep every item label readable at a phone width.

The item anatomy ellipsizes `.q-item__label` to one line, so a row that carried more — a booking's
date range, a service description, a daycare window, a customer's booking period — lost its tail to
`…`, and the history row lost everything after the dates. `unocss-preset-quasar` 0.9.3 ships
`q-item__label--wrap` (and lets Quasar's own `lines` prop wrap), so the labels that carry prose ask
for it instead of the local utility overrides the app used before.

The phone bottom bar now spans the footer (`items-stretch`, not `items-center`): centring on a
column sized the tab bar to its content, 317px of 390, and `Account`/`Employee` lost a sixth of
their width to nothing.
