---
"@petboarding/api": patch
"@petboarding/app": patch
---

refactor: name the vaccination status field for what it holds

The computed field that reported whether an animal had its required vaccinations
now reads as a question (`hasRequiredVaccinations`), and the configuration keys
carrying the species' list read as the list (`requiredVaccinations`,
`REQUIRED_VACCINATIONS_DOG` / `_CAT`). No behaviour change.
