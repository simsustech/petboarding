---
'@petboarding/app': patch
---

Stop a booking-history row from ellipsizing away facts.

The history row was one nowrap label holding the date range, the day count, the pets and the
comment, joined by dashes — at a phone width the label clipped after the dates, so the rest of the
row was invisible. Each fact now has its own label line, so only the date range and the comment can
ever need to wrap, and the day count, pets and modification date are always readable.
