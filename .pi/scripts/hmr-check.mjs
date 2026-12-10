// Prove the dev server hot-swaps: open the app, mark the live window object, save a component, and
// read the HMR frames the socket actually delivered. A full reload would drop the marker and add a
// second `load` event; a hot update keeps both and carries `type: "update"` for the edited module.
//
// Install as .pi/scripts/hmr-check.mjs. Exit 0 only when an update frame arrived AND the page was
// not reloaded. Playwright is resolved from packages/api (the suite's own copy), never installed here.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const root = process.env.RV_ROOT ?? join(import.meta.dirname, '..', '..')
const base = process.env.PETBOARDING_E2E_BASE_URL ?? 'https://localhost:3100'
const target = process.argv[2] ?? join(root, 'packages/app/src/App.vue')
const budgetMs = Number(process.env.HMR_BUDGET_MS ?? 30_000)

const requireFromApi = createRequire(join(root, 'packages/api/package.json'))
const pw = await import(requireFromApi.resolve('@playwright/test'))
const { chromium } = pw.default ?? pw

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
const ctx = await browser.newContext({ ignoreHTTPSErrors: true })
const page = await ctx.newPage()
await page.addInitScript(() => {
  window.__frames = []
  const Native = window.WebSocket
  window.WebSocket = function (url, protocols) {
    const ws = protocols === undefined ? new Native(url) : new Native(url, protocols)
    ws.addEventListener('message', (e) => window.__frames.push(String(e.data).slice(0, 400)))
    return ws
  }
  window.WebSocket.prototype = Native.prototype
})
let loads = 0
page.on('load', () => { loads += 1 })

await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90_000 })
await page.waitForTimeout(4_000)
await page.evaluate(() => { window.__hmrMarker = 'survives' })

const original = readFileSync(target, 'utf8')
const stamp = 'HMR-PROBE-' + Date.now()
writeFileSync(target, original.replace('<template>', `<template>\n<!-- ${stamp} -->`))

const until = Date.now() + budgetMs
let updated = false
while (Date.now() < until) {
  const frames = await page.evaluate(() => window.__frames.slice())
  if (frames.some((f) => f.includes('"type":"update"')) && frames.some((f) => f.includes(target.split('/').pop()))) {
    updated = true
    break
  }
  await page.waitForTimeout(250)
}
const marker = await page.evaluate(() => window.__hmrMarker).catch(() => undefined)
const inDom = await page.evaluate((s) => document.documentElement.outerHTML.includes(s), stamp).catch(() => false)
writeFileSync(target, original)
await browser.close()

const hot = updated && marker === 'survives' && loads === 1
console.log(JSON.stringify({ hot, updated, marker, loads, inDom }))
process.exit(hot ? 0 : 1)
