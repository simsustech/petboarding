---
"@petboarding/api": patch
---

fix: sort a customer's pets with the deceased last

The customer's pet list came back in heap order, so a deceased pet could lead the
list and shift as rows were rewritten. The query now orders by `deceased`, then
`name`, and the test seed carries one of each to pin it.
