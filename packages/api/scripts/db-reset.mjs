// Reset the e2e database to the state the suite expects, before a run starts.
//
// The suite writes as it runs (bookings, cancellations, renamed pets), so a second run inherits the
// first run's data — a passing test can fail because another test moved its row, and `seed:test`
// will not help: it skips whenever any account exists. A clean start is therefore a schema drop,
// then migrations, then the seed.
//
// Order matters with a dev server: drop the schema BEFORE the dev server starts, not while a run is
// in flight. Its connection pool survives the drop (it reconnects), but requests that touch the
// database answer 500 until it does.
//
//   POSTGRES_HOST=… POSTGRES_PASSWORD=… POSTGRES_DB=… node scripts/db-reset.mjs [--dry]
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { Client } = require('pg')

const dry = process.argv.includes('--dry')
const config = {
  host: process.env.POSTGRES_HOST || 'localhost',
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB
}

if (!config.password || !config.database) {
  console.error('db-reset: POSTGRES_PASSWORD and POSTGRES_DB are required')
  process.exit(2)
}

const client = new Client(config)

const count = async (connection, table) => {
  const result = await connection.query(
    `SELECT count(*)::int AS count FROM ${table}`
  )
  return result.rows[0]?.count ?? 0
}

await client.connect()
try {
  const accounts = await count(client, 'accounts')
  const bookings = await count(client, 'bookings')
  console.log(`db-reset: before — accounts ${accounts}, bookings ${bookings}`)
  if (dry) {
    console.log('db-reset: --dry, nothing dropped')
    process.exit(0)
  }
  await client.query('DROP SCHEMA public CASCADE')
  await client.query('CREATE SCHEMA public')
  console.log('db-reset: schema recreated')
} finally {
  await client.end()
}

const run = (script) => {
  console.log(`db-reset: ${script}`)
  execFileSync('node', [script], {
    cwd: new URL('..', import.meta.url).pathname,
    stdio: 'inherit',
    env: process.env
  })
}

run('./dist/kysely/migrate.js')
run('./dist/kysely/seeds/test.js')

const after = new Client(config)
await after.connect()
try {
  console.log(
    `db-reset: after — accounts ${await count(
      after,
      'accounts'
    )}, bookings ${await count(after, 'bookings')}`
  )
} finally {
  await after.end()
}
