---
'@petboarding/app': minor
'@petboarding/api': patch
---

Every route on Raster's page frame. Each page now opens with a head band that owns its single
visible `h1` (`meta.pageHeader`), renders the four states through `PageState` (loading, an error
region with a retry, and the two empty kinds in words), and puts its records in one ruled band
instead of a card grid. The configuration CRUD screens collapse onto one `ResourceScreen`, the two
role hubs state how today looks before listing where to go, the print sheets carry a screen-only
title and way back, and the customer's pages say what a failed save means instead of logging it.

The shared components lose Quasar's legacy type props and its palette classes for statuses; the
kennel name and the agenda's range label gained data attributes because the specs that selected them
by class had to move with the change. A state change is announced: `StatusRegion` is mounted once in
the shell and fed by `announce()`; seventeen entity forms guard a close with changed values.

The API's dev server names the workspace `appDir` (the injected copy has no `vitrify.config.ts`) and
gains `scripts/db-reset.mjs`, because the suite's seed skips whenever any account exists.
