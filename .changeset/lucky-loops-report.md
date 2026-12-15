---
'@petboarding/api': patch
'@petboarding/app': patch
---

Take `vitrify` 0.35.0, the release that exports `ReviewReporter`

`packages/api/tests/e2e/review-reporter.ts` re-exports `ReviewReporter` from `vitrify/plugins`, and
Playwright loads it as a reporter, so a missing export fails the run before a single test is
collected: `0.34.0` answered `SyntaxError: The requested module 'vitrify/plugins' does not provide
an export named 'ReviewReporter'`. `0.35.0` also carries the `e2e` option that
`packages/app/vitrify.config.ts` already passes to `ReviewPlugin`. Both manifests move to 0.35.0,
and `minimumReleaseAgeExclude` gains the version: it was published minutes before the install, so
the 1440-minute release-age policy would have refused it.
