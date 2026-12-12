import { initTRPC, TRPCError } from '@trpc/server'
import type { CreateFastifyContextOptions } from '@trpc/server/adapters/fastify'
import type { FastifyInstance } from 'fastify'
import { userRoutes } from './user/index.js'
import { configurationRoutes } from './configuration/index.js'
import { publicRoutes } from './public/index.js'
import { PETBOARDING_ACCOUNT_ROLES } from '@petboarding/tools/constants'
import { adminRoutes } from './admin/index.js'
import { employeeRoutes } from './employee/index.js'
import { stripCustomerAddressBlock } from './redact.js'
export const t = initTRPC.context<Context>().create()

const isLoggedIn = t.middleware(({ next, ctx }) => {
  if (!ctx.account) {
    throw new TRPCError({ code: 'UNAUTHORIZED' })
  }
  return next({
    ctx
  })
})
const isAdministrator = t.middleware(({ next, ctx }) => {
  if (!ctx.account?.roles?.includes(PETBOARDING_ACCOUNT_ROLES.ADMINISTRATOR)) {
    throw new TRPCError({ code: 'UNAUTHORIZED' })
  }
  return next({
    ctx
  })
})
// `manager` and `intern` read the employee set in the rail (`navigation/destinations.ts`), so the
// employee procedures answer them instead of refusing a destination the shell renders.
const EMPLOYEE_ROLES: string[] = [
  PETBOARDING_ACCOUNT_ROLES.EMPLOYEE,
  PETBOARDING_ACCOUNT_ROLES.MANAGER,
  PETBOARDING_ACCOUNT_ROLES.INTERN
]
const isEmployee = t.middleware(({ next, ctx }) => {
  const roles = ctx.account?.roles ?? []
  if (!roles.some((role) => EMPLOYEE_ROLES.includes(role))) {
    throw new TRPCError({ code: 'UNAUTHORIZED' })
  }
  return next({
    ctx
  })
})
export const userProcedure = t.procedure.use(isLoggedIn)
export const adminProcedure = t.procedure.use(isAdministrator)

/**
 * Every employee answer is stripped of the customer address block before it leaves the server
 * (ADR 007). Narrowing the projection per procedure was the alternative and it is a promise to
 * remember on the next one: the booking list, the pet relation and the customer search each embed
 * a customer through a different query.
 */
const stripCustomerAddressBlockMiddleware = t.middleware(async ({ next }) => {
  const result = await next()
  if (result.ok) stripCustomerAddressBlock(result.data)
  return result
})
export const employeeProcedure = t.procedure
  .use(isEmployee)
  .use(stripCustomerAddressBlockMiddleware)

const userRouter = (fastify: FastifyInstance) =>
  t.router({
    ...userRoutes({ fastify, procedure: userProcedure })
  })

const configurationRouter = (fastify: FastifyInstance) =>
  t.router({
    ...configurationRoutes({ fastify, procedure: adminProcedure })
  })

const publicRouter = (fastify: FastifyInstance) =>
  t.router({
    ...publicRoutes({ fastify, procedure: t.procedure })
  })

const adminRouter = (fastify: FastifyInstance) =>
  t.router({
    ...adminRoutes({ fastify, procedure: adminProcedure })
  })

const employeeRouter = (fastify: FastifyInstance) =>
  t.router({
    ...employeeRoutes({ fastify, procedure: employeeProcedure })
  })

export const createRouter = (fastify: FastifyInstance) => {
  const router = t.router({
    user: userRouter(fastify),
    configuration: configurationRouter(fastify),
    public: publicRouter(fastify),
    employee: employeeRouter(fastify),
    admin: adminRouter(fastify)
  })

  return router
}
/* eslint-disable @typescript-eslint/no-unused-vars */
export const createContext = (fastify?: FastifyInstance) =>
  function ({ req, res }: CreateFastifyContextOptions) {
    return {}
  }
/* eslint-enable @typescript-eslint/no-unused-vars */

export type Context = Awaited<
  ReturnType<Awaited<ReturnType<typeof createContext>>>
> & { account: { id: string; roles?: string[] } | null }
export type AppRouter = ReturnType<typeof createRouter>
