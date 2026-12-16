---
'@petboarding/app': patch
---

Paint the kennel picker's rating fills again.

`unocss-preset-quasar` replaced the engine's stepped colour ladders for every name Quasar also
owns, so the picker's `bg-red-600` … `bg-emerald-600` chips resolved to no CSS and nine of the ten
ratings rendered blank (only `emerald` survived, because Quasar has no such palette). 0.9.2 merges
both ladders, so the ten steps carry their DESIGN.md values again.
