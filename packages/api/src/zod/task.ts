import * as z from 'zod'

// A task is only ever open or done: the day plan's two bands are these names, so they live here
// once rather than as a `string` every caller narrows by hand.
export const TASK_STATUS = ['open', 'done'] as const
export type TaskStatus = (typeof TASK_STATUS)[number]

export const taskInput = z.object({
  date: z.string(),
  title: z.string(),
  note: z.string().nullable().optional(),
  assignedAccountId: z.number().nullable().optional(),
  status: z.enum(TASK_STATUS).optional()
})

export const task = z.object({
  id: z.number(),
  date: z.string(),
  title: z.string(),
  note: z.string().nullable(),
  assignedAccountId: z.number().nullable(),
  status: z.enum(TASK_STATUS),
  createdAt: z.string()
})

export type Task = z.infer<typeof task>
export type TaskInput = z.infer<typeof taskInput>
