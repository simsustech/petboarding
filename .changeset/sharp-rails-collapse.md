---
'@petboarding/api': patch
'@petboarding/app': patch
---

Name each rail FAB's placement, on `@simsustech/quasar-components` 0.14.1

0.14.1 fixed the backdrop spec and made `NavigationRailFabs` render both placements; the layout's
`fabs` slot renders twice, so a page carried two `#fabAdd` buttons until the component was told which
copy it was. Every `*Fabs.vue` in `packages/app/src/pages` now forwards the slot's `show-sticky`, and
both manifests move to 0.14.1 (`minimumReleaseAgeExclude` gains it, published minutes before the
install).
