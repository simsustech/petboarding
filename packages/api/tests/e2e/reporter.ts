// The review loop's progress stream: the plugin's Playwright reporter, so a run lands in `/e2e`
// beside the reviewer's notes instead of only in a report nobody has open. Resolved from this file.
export { ReviewReporter as default } from 'vitrify/plugins'
