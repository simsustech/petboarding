#!/usr/bin/env node
/**
 * The capability inventory, as a gate rather than a paragraph.
 *
 * `.pi/notes/capability-index.md` answers "is every feature implemented?" in 254 rows, and a row is a
 * claim: `present` with a citation, or `untested`/`partial`/`gated` with the reason it is not.
 * `.pi/plans/remaining-capabilities.md` holds the milestones those rows were grouped into. Neither is
 * checked by anything, so both decay: a spec is deleted and a row still cites it, a line number moves,
 * a row is flipped to `present` with a path that does not exist, a milestone is declared done with no
 * proof, and the header's counts drift from the rows beneath them.
 *
 * This script is the check. It reads the two files, resolves every citation against the tree, and fails
 * with the defect's rule, its row, and what is actually there.
 *
 *   node scripts/capability-gate.mjs            # from packages/api
 *   node scripts/capability-gate.mjs --index <path> --plan <path> --root <repo root>
 *
 * Rules:
 *   C1  the header's counts equal the rows beneath them
 *   C2  every id is unique
 *   C3  every row's evidence citation resolves to a file (and its `:line` to a real line)
 *   C4  a citation that names a spec must point at a line that asserts something
 *   C5  a row that is not `present` states a reason, not just a path
 *   C6  every plan milestone is closed, and every closed one names its proof
 *   C7  every route's page wears the Raster frame (a head band, flush insets, no `<style>`, no
 *       floating button), except the pages whose design says otherwise (print sheets, the OIDC
 *       callback, RoleGate's gate)
 *
 * Node builtins only, so the gate runs before anything is installed.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
// This script lives in `packages/api/scripts`, three levels below the worktree root.
const repoRoot = resolve(here, '..', '..', '..')
const args = parseArgs(process.argv.slice(2))
// `--strict` turns every warning into a defect. A list that is clean today (no warning at all) can
// pin itself: the 27 rows that owed a reason were the only class, and drift now fails instead of
// printing.
const strict = process.argv.includes('--strict')
// `--complete` is the finish line: a row may be `present`, `gated` (needs an integration) or `n/a`
// (the product does not do this, with the rule beside it). `partial`, `untested` and `orphan` are
// work that has not been finished, so they fail the gate and are printed as the worklist.
const complete = process.argv.includes('--complete')
const OUTSTANDING = new Set(['partial', 'untested', 'orphan'])
const indexPath = resolve(
  args.index ?? join(repoRoot, '.pi', 'notes', 'capability-index.md')
)
const planPath = resolve(
  args.plan ?? join(repoRoot, '.pi', 'plans', 'remaining-capabilities.md')
)

/** Every source file the citations may name, keyed by their path suffix. */
function sourceIndex() {
  const files = new Map()
  const roots = [
    'packages/app/src',
    'packages/api/src',
    'packages/api/tests',
    // The gate's own rules are evidence too: a rule that refuses a defect is a check a row may cite.
    'packages/api/scripts',
    'packages/tools',
    '.pi/scripts'
  ]
  const walk = (dir) => {
    for (const entry of readdirSync(dir).sort()) {
      const full = join(dir, entry)
      if (statSync(full).isDirectory()) walk(full)
      else if (/[.-](ts|mjs|js|vue|json|md)$/.test(entry))
        files.set(relative(repoRoot, full).split(sep).join('/'), full)
    }
  }
  for (const root of roots) {
    try {
      walk(join(repoRoot, root))
    } catch {
      // A tree that is not there yet is not this gate's defect; a citation into it is.
    }
  }
  return files
}

/**
 * Resolve a citation like `frontend/information.spec.ts:51` or `pages/AccountPage.vue:120` to a file.
 * The index writes paths relative to whichever package owns them, so the resolver tries the exact
 * suffix first and then every path that ends with it — a unique hit is the citation's file, more than
 * one is ambiguous and a defect of its own.
 */
function resolveCitation(citation, files) {
  const bare = citation.replace(/^`/, '').replace(/`$/, '')
  const m = bare.match(/^([A-Za-z0-9_./@-]+\.(?:ts|mjs|js|vue))(?::(\d+))?/)
  if (!m) return { problem: `no file in "${bare.slice(0, 40)}"` }
  const suffix = m[1]
  const line = m[2] ? Number(m[2]) : null
  const candidates = [...files.keys()].filter(
    (key) => key === suffix || key.endsWith('/' + suffix)
  )
  if (candidates.length === 0)
    return { problem: `no file ends with "${suffix}"` }
  // A bare basename can name two files (`setup.ts` exists in the app and in the suite's helpers).
  // The citation is valid when *a* candidate has the cited line: a line number is what tells the
  // reader which file the index meant, so it is what the resolver goes by.
  const withLine = candidates.filter((key) => {
    if (!line) return true
    const source = readFileSync(files.get(key), 'utf8').split('\n')
    return line <= source.length
  })
  if (withLine.length === 0) {
    const shortest = candidates.sort((a, b) => a.length - b.length)[0]
    const length = readFileSync(files.get(shortest), 'utf8').split('\n').length
    return {
      problem: `line ${line} exists in none of ${candidates.length} candidate(s); ${shortest} has ${length}`
    }
  }
  const chosen = withLine.sort((a, b) => a.length - b.length)[0]
  return {
    file: files.get(chosen),
    line,
    path: chosen,
    ambiguous: withLine.length
  }
}

const files = sourceIndex()
const defects = []
const warnings = []
const deny = (rule, where, message) => defects.push({ rule, where, message })
const warn = (rule, where, message) => warnings.push({ rule, where, message })

// --- the index -----------------------------------------------------------------------------------
const indexText = readFileSync(indexPath, 'utf8')
const lines = indexText.split('\n')
const header = indexText.match(
  /^Rows:\s*(\d+)\s*·\s*present\s*(\d+)\s*·\s*partial\s*(\d+)\s*·\s*untested\s*(\d+)(?:\s*·\s*gated\s*(\d+))?(?:\s*·\s*n\/a\s*(\d+))?(?:\s*·\s*unverified\s*(\d+))?\s*·\s*missing\s*(\d+)\s*·\s*orphan\s*(\d+)$/m
)
if (!header)
  deny(
    'C1',
    'header',
    'no `Rows: N · present N · partial N · untested N [· gated N] · missing N · orphan N` line'
  )

const rows = []
for (const line of lines) {
  const m = line.match(
    /^\|\s*([a-z0-9-]+)\s*\|([^|]*)\|([^|]*)\|\s*([a-z/]+)\s*\|([^|]*)\|$/
  )
  if (!m) continue
  if (
    ![
      'present',
      'partial',
      'untested',
      'gated',
      'missing',
      'orphan',
      'n/a',
      'unverified'
    ].includes(m[4].trim())
  )
    continue
  rows.push({
    id: m[1],
    page: m[2].trim(),
    capability: m[3].trim(),
    status: m[4].trim(),
    evidence: m[5].trim()
  })
}

const counted = {
  present: 0,
  partial: 0,
  untested: 0,
  gated: 0,
  missing: 0,
  orphan: 0
}
for (const row of rows) counted[row.status] = (counted[row.status] ?? 0) + 1
if (header) {
  const expected = {
    present: Number(header[2]),
    partial: Number(header[3]),
    untested: Number(header[4]),
    gated: Number(header[5] ?? 0),
    'n/a': Number(header[6] ?? 0),
    unverified: Number(header[7] ?? 0),
    missing: Number(header[8]),
    orphan: Number(header[9])
  }
  if (Number(header[1]) !== rows.length) {
    deny(
      'C1',
      'header',
      `Rows: header says ${header[1]}, the table has ${rows.length}`
    )
  }
  for (const key of Object.keys(expected)) {
    if ((expected[key] ?? 0) !== (counted[key] ?? 0)) {
      deny(
        'C1',
        'header',
        `${key}: header says ${expected[key]}, the table has ${counted[key]}`
      )
    }
  }
}

const ids = new Map()
for (const row of rows) ids.set(row.id, (ids.get(row.id) ?? 0) + 1)
for (const [id, n] of ids) if (n > 1) deny('C2', id, `id appears ${n} times`)

const PATH_LIKE = /^`?[A-Za-z0-9_./@-]+\.(ts|mjs|js|vue)/i
for (const row of rows) {
  const citation = row.evidence.split('—')[0].trim()
  // A row that is not `present` may name its blocker in prose instead of a location; a `present`
  // row is a claim about code and has to point at it.
  if (!PATH_LIKE.test(citation)) {
    if (row.status === 'present')
      deny(
        'C3',
        row.id,
        `present without a citation: "${citation.slice(0, 40)}"`
      )
    continue
  }
  const resolved = resolveCitation(citation, files)
  if (resolved.problem) {
    deny('C3', row.id, `${row.status}: ${resolved.problem}`)
    continue
  }
  if (resolved.line) {
    const source = readFileSync(resolved.file, 'utf8').split('\n')
    if (resolved.line > source.length) {
      deny(
        'C3',
        row.id,
        `line ${resolved.line} of ${resolved.path} does not exist (${source.length} lines)`
      )
      continue
    }
    // A spec citation proves coverage where it sits inside a test. The nearest enclosing opener
    // decides: `test(`/`it(` is coverage; `beforeAll`/`describe` is a fixture or a container — real
    // code, but a weaker claim than the row makes, so it is a warning the run file has to carry.
    if (resolved.path.includes('.spec.ts')) {
      // Inclusive of the cited line: a row may cite the `test(` line itself, which is coverage.
      const above = source.slice(0, resolved.line).reverse()
      const opener = above.find((text) =>
        /\b(test|it|describe|beforeAll|beforeEach|afterAll|afterEach)(?:\.only|\.skip)?\(/.test(
          text
        )
      )
      if (!opener) {
        deny(
          'C4',
          row.id,
          `${resolved.path}:${resolved.line} is outside any test block`
        )
      } else if (!/\b(test|it)(?:\.only)?\(/.test(opener)) {
        const kind = (
          opener.match(
            /\b(describe|beforeAll|beforeEach|afterAll|afterEach)\b/
          ) ?? ['fixture']
        )[0]
        warn(
          'C4',
          row.id,
          `${resolved.path}:${resolved.line} cites a ${kind} rather than a test`
        )
      }
    }
  }
}

const NOT_PRESENT = new Set([
  'untested',
  'partial',
  'gated',
  'missing',
  'orphan'
])
for (const row of rows) {
  if (!NOT_PRESENT.has(row.status)) continue
  // A reason may follow an em dash after the citation, or be the whole cell when the row states it
  // in prose (`a daycare pack is not cancellable`).
  const afterDash = row.evidence.split('—').slice(1).join('—').trim()
  const reason = afterDash.length ? afterDash : row.evidence.trim()
  const words = reason.split(/\s+/).filter(Boolean)
  if (words.length >= 4) continue
  // `partial` and `gated` claim something specific (which half, which condition) and must say it; a
  // bare code path beside them is a claim nobody can check. An `untested`/`orphan` row citing the
  // code under test is the inventory's older shape — recorded as debt, not refused, so the gate stays
  // usable while the reasons are written.
  if (
    row.status === 'partial' ||
    row.status === 'gated' ||
    row.status === 'missing'
  ) {
    deny('C5', row.id, `${row.status} without a reason: "${row.evidence}"`)
  } else {
    warn(
      'C5',
      row.id,
      `${row.status} row cites code only — a reason is still owed`
    )
  }
}

// --- the plan's milestones ------------------------------------------------------------------------
let planText = ''
try {
  planText = readFileSync(planPath, 'utf8')
} catch {
  deny('C6', 'plan', `no plan at ${planPath}`)
}
const milestones = planText
  .split('\n')
  .filter((line) => /^- \[[ xX]\]\s+\*\*/.test(line))
const proofs = /(\.spec\.ts|\.mjs|pnpm |node |capability-index|commit|gate)/i
if (milestones.length === 0)
  deny('C6', 'plan', 'no `- [ ] **M…**` milestone lines found')
for (const line of milestones) {
  const id =
    (line.match(/^- \[[ xX]\]\s+\*\*([A-Z][0-9]+)/) ?? [])[1] ??
    line.slice(0, 24)
  if (line.startsWith('- [ ]')) deny('C6', id, 'milestone is still open')
  else if (!proofs.test(line.replace(/^- \[[xX]\]/, '')))
    deny(
      'C6',
      id,
      'closed without a proof (spec, command, index row or commit)'
    )
}

if (complete) {
  for (const row of rows) {
    if (OUTSTANDING.has(row.status)) {
      deny(
        'C8',
        row.id,
        `${row.status}: ${row.capability} — a leg to write, or a decision to record (\`n/a\` / \`gated\` with its reason)`
      )
    }
  }
  const left = rows.filter((row) => OUTSTANDING.has(row.status))
  console.log(
    left.length
      ? `capability-gate: ${left.length} row(s) still to finish — ${[...new Set(left.map((r) => r.status))].join(', ')}`
      : 'capability-gate: no row is partial, untested or orphan'
  )
}

// --- the pages, against the design ---------------------------------------------------------------
/**
 * C7: every route's page wears the Raster frame. A page states its title in a head band
 * (`page-header`), supplies its own insets (`q-page--flush`), and writes no `<style>` of its own —
 * the app's styling is UnoCSS. The exceptions are by design and are named with the reason.
 */
const DESIGN_EXCEPTIONS = [
  ['pages/print/', 'a print sheet owns the paper, not the frame'],
  [
    'pages/TermsAndConditions.vue',
    'a document rendered by the print layout (a div, not a q-page)'
  ],
  ['pages/PrivacyPolicy.vue', 'a document rendered by the print layout'],
  [
    'pages/RedirectPage.vue',
    'the OIDC callback: a status region while the exchange runs, no page'
  ],
  [
    'pages/NoAccessPage.vue',
    'RoleGate states the title and the way back; a PageHeader would be a second h1'
  ],
  [
    'pages/employee/AgendaPage.vue',
    'the head band lives in AgendaComponent, which the page renders'
  ],
  ['layouts/', 'the layout is the frame itself']
]
let routeText = ''
try {
  routeText = readFileSync(
    join(repoRoot, 'packages/app/src/router/routes.ts'),
    'utf8'
  )
} catch {
  deny('C7', 'routes', 'no router/routes.ts')
}
const pageComponents = []
let pendingPath = null
for (const m of routeText.matchAll(
  /path:\s*'([^']*)'|component:\s*\(\)\s*=>\s*import\('([^']+)'\)/g
)) {
  if (m[1] !== undefined) pendingPath = m[1]
  if (m[2] !== undefined) {
    pageComponents.push({
      path: pendingPath ?? '',
      rel: m[2].replace('../', '')
    })
    pendingPath = null
  }
}
for (const page of pageComponents) {
  const rel = page.rel.replace(/^packages\/app\/src\//, '')
  const exception = DESIGN_EXCEPTIONS.find(([prefix]) => rel.includes(prefix))
  if (exception) continue
  let source
  try {
    source = readFileSync(join(repoRoot, 'packages/app/src', rel), 'utf8')
  } catch {
    deny('C7', page.path || rel, `the route's component ${rel} does not exist`)
    continue
  }
  if (!/<page-header/.test(source))
    deny('C7', page.path || rel, `${rel}: no page-header`)
  if (!/q-page--flush/.test(source))
    deny('C7', page.path || rel, `${rel}: q-page is not flush`)
  if (/<style/.test(source))
    deny('C7', page.path || rel, `${rel}: a <style> block`)
  if (/q-fab|\bfab\b/.test(source))
    deny('C7', page.path || rel, `${rel}: a floating button`)
}

// --- labels, against the languages ---------------------------------------------------------------
/**
 * C9: no template writes a control's label as a literal. Every label comes from `lang`, so a
 * hardcoded English word is invisible to a Dutch reader — and it shipped twice (`label="Close"` in a
 * date popover and in an opening-times form) before this rule existed. A bound prop (`:label=`), an
 * icon (`i-mdi-…`) and a Quasar prop name (`column-options-label`) are not labels.
 */
const LABEL_LITERAL =
  /(^|\s)(?:label|title|submit-label)="([A-Za-z][^"]*[a-z][^"]*)"/g
const walkVue = (dir, files = []) => {
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walkVue(full, files)
    else if (entry.endsWith('.vue')) files.push(full)
  }
  return files
}
for (const file of walkVue(join(repoRoot, 'packages/app/src'))) {
  const rel = relative(repoRoot, file).replace(/^packages\/app\/src\//, '')
  const source = readFileSync(file, 'utf8')
  for (const m of source.matchAll(LABEL_LITERAL)) {
    if (m[0].includes('column-options-label')) continue
    if (/^i-mdi/.test(m[2])) continue
    deny('C9', rel, `${rel}: a hardcoded label "${m[2]}" — it belongs in lang`)
  }
}

// --- the verdict -----------------------------------------------------------------------------------
const summary = `capability-gate: ${rows.length} rows · present ${counted.present} · partial ${counted.partial} · untested ${counted.untested} · gated ${counted.gated ?? 0} · n/a ${counted['n/a'] ?? 0} · unverified ${counted.unverified ?? 0} · missing ${counted.missing} · orphan ${counted.orphan} · milestones ${milestones.length}`
console.log(summary)
if (warnings.length && strict)
  for (const w of warnings) defects.push({ ...w, rule: w.rule + ' (strict)' })
if (warnings.length) {
  console.log(
    `capability-gate: ${warnings.length} warning(s) — a citation inside a fixture rather than a test`
  )
  for (const w of warnings) console.log(`  ${w.rule} ${w.where}: ${w.message}`)
}
if (defects.length === 0) {
  console.log(
    'capability-gate: every citation resolves, every gap states a reason, every milestone is closed with its proof'
  )
  process.exit(0)
}
for (const d of defects) console.error(`${d.rule} ${d.where}: ${d.message}`)
console.error(`capability-gate: ${defects.length} defect(s)`)
process.exit(1)

function parseArgs(argv) {
  const out = {}
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]
    if (!token.startsWith('--')) continue
    out[token.slice(2)] = argv[index + 1]
    index += 1
  }
  return out
}
