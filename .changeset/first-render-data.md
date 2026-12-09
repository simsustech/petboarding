---
"@petboarding/app": patch
---

fix: load the page's data before the first render

The first render fired before its configuration and queries had resolved, so a
hard load of a deep link painted an empty shell and then re-rendered. Bootstrap
now settles the initial navigation before the app mounts.
