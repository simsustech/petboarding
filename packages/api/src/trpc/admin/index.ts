import { adminAccountRoutes } from './accounts.js'
import { adminCustomerRoutes } from './customers.js'
import { adminBookingRoutes } from './bookings.js'
import { adminDaycareRoutes } from './daycare.js'
import { adminOccupancyRoutes } from './occupancy.js'
import { adminPetRoutes } from './pet.js'
import { t } from '../../trpc/index.js'
import type { FastifyInstance } from 'fastify'
import { adminSlimFactRoutes } from './slimfact.js'
import { adminDocumentRoutes } from './documents.js'
import { adminTaskRoutes } from './tasks.js'

export const adminRoutes = ({
  fastify,
  procedure
}: {
  fastify: FastifyInstance
  procedure: typeof t.procedure
}) => ({
  ...adminAccountRoutes({ fastify, procedure }),
  ...adminCustomerRoutes({ fastify, procedure }),
  ...adminBookingRoutes({ fastify, procedure }),
  ...adminDaycareRoutes({ fastify, procedure }),
  ...adminOccupancyRoutes({ fastify, procedure }),
  ...adminPetRoutes({ fastify, procedure }),
  ...adminSlimFactRoutes({ fastify, procedure }),
  ...adminDocumentRoutes({ fastify, procedure }),
  ...adminTaskRoutes({ fastify, procedure })
})
