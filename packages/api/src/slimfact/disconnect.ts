import { sql } from 'kysely'
import { db } from '../kysely/index.js'

/**
 * Sever the stored SlimFact link.
 *
 * The token lives in the OIDC client plugin's own table (`modularapi.oidc_clients`, one row named
 * after the client) rather than in this app's schema, so the delete is a raw statement against that
 * schema: the plugin creates the table at the first successful round-trip and owns its shape.
 * `severed` is false when there was no link to remove — a disconnect on an already-severed
 * deployment is an answer, not a failure.
 */
export async function disconnectSlimfact(): Promise<{ severed: boolean }> {
  const result = await sql<{ num_deleted: number }>`
    DELETE FROM modularapi.oidc_clients WHERE name = 'slimfact' RETURNING 1
  `.execute(db)
  return { severed: result.rows.length > 0 }
}
