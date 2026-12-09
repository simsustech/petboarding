// Merge `link:` overrides for locally copied packages into pnpm-workspace.yaml.
//
// The image build copies local checkouts into /build/packages/* and then installs,
// so every package found there has to resolve to that directory rather than to the
// registry. The entry goes *into* the existing `overrides:` block instead of
// replacing it: a block replaced wholesale drops the pins this repo depends on
// (the `typescript` override is what keeps vue-tsc on the JS compiler API).
//
// Usage: node scripts/inject-link-overrides.mjs <pnpm-workspace.yaml> <packagesDir>
// Writes the marker file /tmp/has-linked when at least one override was added.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [workspaceFile, packagesDir] = process.argv.slice(2)
if (!workspaceFile || !packagesDir) {
  console.error('usage: inject-link-overrides.mjs <pnpm-workspace.yaml> <packagesDir>')
  process.exit(2)
}

const links = new Map()
for (const dir of readdirSync(packagesDir)) {
  const manifest = join(packagesDir, dir, 'package.json')
  if (!existsSync(manifest)) continue
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
  if (typeof pkg.name === 'string') links.set(pkg.name, `link:./packages/${dir}`)
}

if (links.size === 0) process.exit(0)

const quote = (value) => `"${value.replaceAll('"', '\\"')}"`
const entries = [...links].map(([name, target]) => `  ${quote(name)}: ${quote(target)}`)

const source = readFileSync(workspaceFile, 'utf8')
const blockMatch = /^overrides:[^\n]*\n((?:[ \t][^\n]*\n?)*)/m

let next
if (blockMatch.test(source)) {
  // Keep what is already there, append the link entries at the end of the block.
  const existing = blockMatch.exec(source)[1]
  const body = existing.endsWith('\n') ? existing : `${existing}\n`
  next = source.replace(blockMatch, `overrides:\n${body}${entries.join('\n')}\n`)
} else {
  next = `overrides:\n${entries.join('\n')}\n${source}`
}

writeFileSync(workspaceFile, next)
writeFileSync('/tmp/has-linked', '')
console.log(`[link-overrides] ${links.size} local package(s) linked`)
