import { TRPCError } from '@trpc/server'
import { t } from '../index.js'
import { disconnectSlimfact } from '../../slimfact/disconnect.js'
import type { FastifyInstance } from 'fastify'

export const adminSlimFactRoutes = ({
  fastify,
  procedure
}: {
  fastify: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  /**
   * Removing the link is an administrator's decision about this deployment, not a guest's: the
   * procedure sits on the admin router, deletes the one stored token, and the next health check
   * answers UNAUTHORIZED — the page's "not linked" state, with its login control.
   */
  slimfactDisconnect: procedure.mutation(async () => {
    if (!fastify.slimfact) throw new TRPCError({ code: 'BAD_REQUEST' })
    return disconnectSlimfact()
  }),
  slimfactHealthcheck: procedure.query(async () => {
    if (!fastify.slimfact) {
      throw new TRPCError({ code: 'BAD_REQUEST' })
    }
    const result = await fastify?.slimfact.admin.healthcheck.query()
    if (!result) throw new TRPCError({ code: 'UNAUTHORIZED' })

    return result
  })
})
