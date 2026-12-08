---
"@petboarding/app": patch
---

fix: bind the configuration the layouts read

The layouts imported the configuration object before bootstrap had filled it, so
they read the module default while the rest of the app read the loaded value.
They now take it from the same reactive source.
