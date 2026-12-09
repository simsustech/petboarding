---
'@petboarding/app': patch
---

Keep a print page light in a dark session. The generated theme states its tokens on `body.body--dark *`,
whose specificity outranks PrintLayout's bare `.print-root` pin, so the print surface stayed
`rgb(25, 28, 28)` with near-black text on it; the pin now matches the same body class so it wins.
