import { TRPCError } from '@trpc/server'
import type { t } from '../index.js'
import * as z from 'zod'
import type { FastifyInstance } from 'fastify'
import { taskInput } from '../../zod/task.js'
import {
  createTask,
  deleteTask,
  findTasks,
  updateTask
} from '../../repositories/task.js'

export const adminTaskRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getTasks: procedure
    .input(z.object({ date: z.string().optional() }))
    .query(async ({ input }) => {
      // No date asks for every task ever planned; the day view always sends one.
      return findTasks({ criteria: { date: input.date } })
    }),
  createTask: procedure.input(taskInput).mutation(async ({ input }) => {
    // The nullable columns and the status default are written here rather than in the schema so
    // a caller that omits `note` stores a null instead of an absent column.
    return createTask({
      date: input.date,
      title: input.title,
      note: input.note ?? null,
      assignedAccountId: input.assignedAccountId ?? null,
      status: input.status ?? 'open'
    })
  }),
  updateTask: procedure
    .input(taskInput.partial().extend({ id: z.number() }))
    .mutation(async ({ input }) => {
      const { id, ...patch } = input
      return updateTask({ id }, patch)
    }),
  deleteTask: procedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const result = await deleteTask({ id: input.id })
      if (result?.numDeletedRows) return true
      throw new TRPCError({ code: 'NOT_FOUND' })
    })
})
