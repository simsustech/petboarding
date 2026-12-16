import { describe, expect, it } from 'vitest'
import { task, taskInput } from './task.js'

// A full task row as the repository returns it, minus the field under test.
const fixture = {
  id: 1,
  date: '2026-07-21',
  title: 'Walk Rex',
  note: null,
  assignedAccountId: null,
  status: 'open',
  createdAt: '2026-07-21 08:00:00'
}

/**
 * The day plan's two bands key on `open` and `done`, and the create input is what the admin and
 * employee pages send: the shape is pinned here rather than against a database, which the other
 * repository tests in this package need the seeded stack for.
 */
describe('task schemas', () => {
  it('reads a task row with an open status', () => {
    const parsed = task.parse(fixture)

    expect(parsed.status).toBe('open')
    expect(parsed.note).toBeNull()
    expect(parsed.assignedAccountId).toBeNull()
  })

  it('rejects a status the plan has no band for', () => {
    expect(task.safeParse({ ...fixture, status: 'in-progress' }).success).toBe(
      false
    )
  })

  it('accepts a create input with the nullable columns omitted', () => {
    const parsed = taskInput.parse({ date: '2026-07-21', title: 'Walk Rex' })

    expect(parsed.note).toBeUndefined()
    expect(parsed.assignedAccountId).toBeUndefined()
    expect(parsed.status).toBeUndefined()
  })

  it('requires a date and a title', () => {
    expect(taskInput.safeParse({ date: '2026-07-21' }).success).toBe(false)
    expect(taskInput.safeParse({ title: 'Walk Rex' }).success).toBe(false)
  })
})
