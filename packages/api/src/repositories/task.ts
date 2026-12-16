import { db } from '../kysely/index.js'
import type { Tasks } from '../kysely/types.js'

import type { Insertable, Selectable, Updateable } from 'kysely'

type Task = Selectable<Tasks>
type NewTask = Insertable<Tasks>
type TaskUpdate = Updateable<Tasks>

const defaultSelect = [
  'id',
  'date',
  'title',
  'note',
  'assignedAccountId',
  'status',
  'createdAt'
] as (keyof Task)[]

function find({
  criteria,
  select
}: {
  criteria: Partial<Task>
  select?: (keyof Task)[]
}) {
  if (select) select = [...defaultSelect, ...select]
  else select = [...defaultSelect]

  let query = db.selectFrom('tasks')

  if (criteria.id) {
    query = query.where('id', '=', criteria.id)
  }

  if (criteria.date) {
    query = query.where('date', '=', criteria.date)
  }

  if (criteria.assignedAccountId) {
    query = query.where('assignedAccountId', '=', criteria.assignedAccountId)
  }

  if (criteria.status) {
    query = query.where('status', '=', criteria.status)
  }

  return query.select(select)
}

export async function findTasks({
  criteria,
  select
}: {
  criteria: Partial<Task>
  select?: (keyof Task)[]
}) {
  // A day's plan reads in the order the tasks were added: `createdAt` is the only column that
  // carries it, and without an order Postgres is free to return any of the day's rows first.
  return find({ criteria, select }).orderBy('createdAt', 'asc').execute()
}

export async function createTask(task: NewTask) {
  return db
    .insertInto('tasks')
    .values(task)
    .returningAll()
    .executeTakeFirstOrThrow()
}

export async function updateTask(
  criteria: Partial<Task>,
  updateWith: TaskUpdate
) {
  let query = db.updateTable('tasks').set(updateWith)

  if (criteria.id) {
    query = query.where('id', '=', criteria.id)
  }

  return query.executeTakeFirstOrThrow()
}

export async function deleteTask(criteria: Partial<Task>) {
  let query = db.deleteFrom('tasks')

  if (criteria.id) {
    query = query.where('id', '=', criteria.id)
  }

  return query.executeTakeFirst()
}
