import { type Kysely, sql } from 'kysely'

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('tasks')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('date', 'date', (col) => col.notNull())
    .addColumn('title', 'varchar', (col) => col.notNull())
    .addColumn('note', 'text')
    // A task outlives the account that held it: `set null` puts it back in the unassigned list
    // instead of deleting work nobody marked done.
    .addColumn('assigned_account_id', 'integer', (col) =>
      col.references('accounts.id').onDelete('set null')
    )
    .addColumn('status', 'varchar', (col) => col.notNull().defaultTo('open'))
    .addColumn('created_at', 'text', (col) =>
      col.defaultTo(sql`CURRENT_TIMESTAMP`).notNull()
    )
    .execute()
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('tasks').execute()
}
