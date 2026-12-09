---
"@petboarding/api": patch
---

fix: one chip per pet on the kennel board

A date named twice in one `createDaycareDates` payload passed the snapshot check
both times and inserted two rows under different subscriptions, and the board
mapped every row to a chip. The payload now collapses repeated dates inside the
transaction that also reads the existing rows, and the board merges the booking
and daycare lists to one entry per pet.
