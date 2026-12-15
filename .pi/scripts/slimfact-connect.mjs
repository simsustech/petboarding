// Connect Petboarding to a locally-run SlimFact (see .pi/notes/slimfact-live.md).
//
// `oidcClientPlugin` authenticates Petboarding to SlimFact by completing one OIDC round-trip as a
// SlimFact administrator; it then stores the token set in Petboarding's own database. A database
// reset drops that token set, so the round-trip is a *step of the reset*, not a one-off: without it
// every SlimFact call answers UNAUTHORIZED and the invoice control renders for no booking.
//
//   node .pi/scripts/slimfact-connect.mjs [--email admin@slimfact.app] [--password …]
import { createRequire } from 'node:module'
const require = createRequire('/home/stefan/Projects/simsustech-pi/agent/review/bex/')
const { chromium } = require('@playwright/test')

const ORIGIN = process.env.PETBOARDING_E2E_BASE_URL ?? 'https://localhost:3100'
const args = process.argv.slice(2)
const pick = (flag, fallback) => {
	const i = args.indexOf(flag)
	return i >= 0 ? args[i + 1] : fallback
}
const email = pick('--email', 'admin@slimfact.app')
const password = pick('--password', process.env.SLIMFACT_ADMIN_PASSWORD ?? 'Sif5uEG5hcTH')

const browser = await chromium.launch({ args: ['--no-sandbox', '--no-zygote', '--in-process-gpu', '--disable-gpu'] })
const context = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block' })
const page = await context.newPage()
try {
	// The federated client's entry point is a POST with an empty body; it answers 303 to SlimFact's
	// authorize URL, which is where a person logs in.
	const response = await page.request.post(`${ORIGIN}/federated/slimfact`, { form: {}, maxRedirects: 0, failOnStatusCode: false })
	const location = response.headers().location
	if (!location) throw new Error(`no authorize redirect (status ${response.status()})`)

	await page.goto(location, { waitUntil: 'networkidle', timeout: 60_000 })
	await page.getByLabel('Email', { exact: true }).first().fill(email)
	await page.getByLabel('Password', { exact: true }).first().fill(password)
	await page.getByRole('button', { name: 'Login', exact: true }).click()
	await page.waitForTimeout(2000)
	const allow = page.getByRole('button', { name: /allow/i }).first()
	if (await allow.count()) {
		await allow.click()
		await page.waitForTimeout(2500)
	}
	console.log(`slimfact-connect: landed on ${page.url()}`)
	if (!/redirect\/slimfact/.test(page.url())) throw new Error(`consent did not complete: ${page.url()}`)

	// The healthcheck is the proof that the token set is in place: it asks SlimFact for the company.
	const health = await page.request.get(`${ORIGIN}/health`)
	const body = await health.json()
	console.log(`slimfact-connect: health ${body?.checks?.slimfact?.status ?? 'unknown'}`)
} finally {
	await browser.close()
}
