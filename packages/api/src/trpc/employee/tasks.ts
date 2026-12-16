import { TRPCError } from '@trpc/server'
import type { t } from '../index.js'
import * as z from 'zod'
import type { FastifyInstance } from 'fastify'
import { TASK_STATUS, taskInput } from '../../zod/task.js'
import { createTask, findTasks, updateTask } from '../../repositories/task.js'

export const employeeTaskRoutes = ({
  // fastify,
  procedure
}: {
  fastify?: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  getTasksByDate: procedure
    .input(z.object({ date: z.string() }))
    .query(async ({ input, ctx }) => {
      // Assigned and unassigned alike: the day is what the plan shows, and whose row it is
      // is a badge on it, not a filter. The caller's own id travels with the answer because the
      // three bands are "mine / nobody's / someone else's", and the server is the only side that
      // knows which account is asking — a client-side comparison against the session's user object
      // is a second identity that can disagree.
      return {
        tasks: await findTasks({ criteria: { date: input.date } }),
        callerAccountId: ctx.account?.id ? Number(ctx.account.id) : null
      }
    }),
  setTaskStatus: procedure
    .input(z.object({ id: z.number(), status: z.enum(TASK_STATUS) }))
    .mutation(async ({ input }) => {
      const [task] = await findTasks({ criteria: { id: input.id } })
      // An id that is not a task on this plan is a stale row in the browser, not a write.
      if (!task) {
        throw new TRPCError({ code: 'NOT_FOUND' })
      }
      return updateTask({ id: input.id }, { status: input.status })
    }),
  // Anyone on shift can put a task on the day: the plan is the team's board, and the person adding
  // one is usually the person who will do it (`assignToMe` is that statement, not a second route).
  createTask: procedure
    .input(
      taskInput.pick({ date: true, title: true, note: true }).extend({
        assignToMe: z.boolean().optional()
      })
    )
    .mutation(async ({ input, ctx }) => {
      return createTask({
        date: input.date,
        title: input.title,
        note: input.note ?? null,
        assignedAccountId: input.assignToMe ? Number(ctx.account?.id) : null
      })
    }),
  claimTask: procedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const [task] = await findTasks({ criteria: { id: input.id } })
      if (!task) {
        throw new TRPCError({ code: 'NOT_FOUND' })
      }
      if (task.assignedAccountId) {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: `Task ${task.id} is held by account ${task.assignedAccountId}`
        })
      }
      return updateTask(
        { id: input.id },
        { assignedAccountId: Number(ctx.account?.id) }
      )
    }),
  releaseTask: procedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const [task] = await findTasks({ criteria: { id: input.id } })
      if (!task) {
        throw new TRPCError({ code: 'NOT_FOUND' })
      }
      return updateTask({ id: input.id }, { assignedAccountId: null })
    })
})
