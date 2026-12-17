import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A hydration mismatch is the server's markup disagreeing with the client's *first* render, and the
 * query layer is where this app kept producing one: every query is disabled on the server
 * (`enabled: !import.meta.env.SSR`), so the server has no data, while Pinia Colada hands
 * `placeholderData` to a disabled query. The server then rendered `v-if="data"` markup from a
 * placeholder (`[]`) that the client's hydration render never had, and every authenticated page
 * logged "rendered on server: node / expected on client: Symbol(v-cmt)".
 *
 * Two invariants keep that from coming back, both enforced over the sources rather than one file:
 * the server must never fetch, and a placeholder must only exist where the client will have it.
 */
const here = import.meta.dirname

const sources = (): { path: string; text: string }[] => {
  const out: { path: string; text: string }[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(path)
      } else if (
        entry.name.endsWith('.ts') &&
        !entry.name.endsWith('.test.ts')
      ) {
        out.push({ path, text: readFileSync(path, 'utf8') })
      }
    }
  }
  walk(here)
  return out
}

const count = (text: string, needle: string) => text.split(needle).length - 1

describe('queries render the same state on the server as at hydration', () => {
  it('disables every query on the server', () => {
    const offenders = sources()
      .map(({ path, text }) => ({
        path,
        queries: count(text, 'useQuery('),
        enabled: count(text, 'enabled: !import.meta.env.SSR')
      }))
      .filter((file) => file.queries > file.enabled)
    expect(
      offenders.map((file) => `${file.path} (${file.queries} query/queries)`),
      'every useQuery() must carry `enabled: !import.meta.env.SSR`'
    ).toEqual([])
  })

  it('gives the server no placeholder', () => {
    const offenders: string[] = []
    for (const { path, text } of sources()) {
      const lines = text.split('\n')
      lines.forEach((line, index) => {
        if (!line.includes('placeholderData:')) return
        // A placeholder is only equal on both sides when the server has none: the disabled query
        // would otherwise render it while the client's first render has `null`.
        if (!line.includes('import.meta.env.SSR ? undefined :')) {
          offenders.push(`${path}:${index + 1} ${line.trim()}`)
        }
      })
    }
    expect(
      offenders,
      'placeholderData must be `import.meta.env.SSR ? undefined : …`'
    ).toEqual([])
  })
})
