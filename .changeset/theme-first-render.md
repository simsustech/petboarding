---
"@petboarding/app": patch
---

fix: apply the configured theme on the first render

The configuration is loaded before the app mounts, so the watcher that writes the
theme's custom properties never fired — the product stayed on the preset's
build-time colours and the status tones never applied. The watcher now runs
immediately and only in the browser, because `setThemeColors` writes a stylesheet.
