---
"@petboarding/api": patch
---

fix: log a queue error instead of exiting the server

`PgBoss` is an event emitter and Node rethrows an `error` emission nobody listens
to, so a transient database failure during a queue poll took the API down
mid-request. The error is logged and the queue's own retry takes it from there.
