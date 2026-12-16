import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { existsSync } from 'node:fs'
import rateLimit from '@fastify/rate-limit'
import modularapiPlugin from '@modular-api/api'
import { createAccountMethods } from '@modular-api/fastify-oidc/kysely'
import { createRouter, createContext } from './trpc/index.js'
import { config } from './env.js'
import { fastifySsrPlugin as appSsrPlugin } from '@petboarding/app/fastify-ssr-plugin'
import { hooks } from '@petboarding/app/hooks'
import { db as kysely } from '../src/kysely/index.js'
import { oidcClientPlugin } from '@modular-api/api'
import { createSlimfactTrpcClient } from './slimfact/index.js'
import { initialize } from './pgboss.js'
import {
  findCustomerDaycareSubscription,
  setCustomerDaycareSubscriptionStatus
} from './repositories/customerDaycareSubscription.js'
import { type Invoice } from '@modular-api/fastify-checkout'
import { InvoiceStatus } from '@modular-api/fastify-checkout/types'

import {
  BOOKING_STATUS,
  CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS
} from '@petboarding/tools/constants'
import { createBookingStatus, findBooking } from './repositories/booking.js'
import { isDownPaymentCovered } from './slimfact/paymentState.js'
import { registerHealthRoutes } from './routes/health.js'
import { generateTheme } from 'unocss-preset-quasar/theme'

const theme = generateTheme(config.sourceColor)

function isBase32(input: string) {
  // Base32 regex: A-Z, 2-7, and padding character =
  // Valid Base32 can be any length that's a multiple of 8 (including 0)
  // or any non-zero length when unpadded
  if (!input || input.length === 0) return false
  const regex = /^[A-Z2-7]+=*$/
  return regex.test(input) && (input.length % 8 === 0 || !input.includes('='))
}

/**
 * Only used in SSR/SSG
 */
export default async function (
  fastify: FastifyInstance,
  options?: { mode?: string; port?: number }
) {
  const host = config.apiHost
  const OTP_SECRET = config.otpSecret

  if (!isBase32(OTP_SECRET)) {
    throw new Error('OTP_SECRET is not a valid Base32 encoded string.')
  }

  // The OIDC interaction app picks its branch from process.env.MODE when it registers, and in dev
  // that is 'development', which builds it from source — impossible for this worktree's linked
  // checkout, which is mounted read-only. Serve that checkout's built dist instead; the app's own
  // SSR plugin is told 'development' explicitly below, so only the interaction app is affected.
  if (options?.mode === 'development') {
    process.env.MODE = 'production'
  }

  const corsOrigin = [`https://${host}`]

  await fastify.register(rateLimit, {
    max: config.rateLimitPerMinute ?? 1e6,
    timeWindow: '1 minute',
    keyGenerator: (request) => {
      return request.ip
    }
  })

  await registerHealthRoutes(fastify)

  if (options?.mode === 'development') {
    // A service worker installed by an earlier production build on this origin keeps serving its
    // precache, and in dev `/sw.js` is the SPA shell (200, HTML), so the worker can never be
    // replaced: F5 showed the old build while Ctrl+F5 bypassed it and showed the new one. Answer
    // with a script that unregisters itself, so dev can never be served a previous build again.
    fastify.get('/sw.js', async (_request, reply) => {
      reply
        .type('text/javascript')
        .send(
          "self.addEventListener('install',()=>self.skipWaiting());" +
            "self.addEventListener('activate',async()=>{await self.registration.unregister();" +
            "const cs=await self.clients.matchAll({type:'window'});cs.forEach(c=>c.navigate(c.url))})"
        )
    })
  }

  console.log('Running setup function....')
  const accountMethods = await createAccountMethods(
    fastify,
    kysely,
    {
      OTP_SECRET,
      OTP_VALIDITY_SECONDS: config.otpValiditySeconds,
      EMAIL_FOOTER: config.emailFooter
    },
    config.lang
  )

  const slimfactHost = config.slimfactHost

  if (slimfactHost) {
    corsOrigin.push(`https://${slimfactHost}`)
    await fastify.register(oidcClientPlugin, {
      name: 'slimfact',
      clientId: 'petboarding',
      clientHost: host,
      serverHost: slimfactHost,
      // serverHost: 'demo.slimfact.app'
      kysely
    })

    createSlimfactTrpcClient({
      host: `https://${slimfactHost}`,
      fastify
    })

    fastify.post(
      '/webhook/slimfact',
      async (
        request: FastifyRequest<{ Body: { uuid: string } }>,
        reply: FastifyReply
      ) => {
        const { uuid } = request.body
        try {
          const invoice = await fastify.slimfact.admin.getInvoice.query({
            uuid
          })
          if (invoice) {
            const customerDaycareSubscription =
              await findCustomerDaycareSubscription({
                criteria: {
                  invoiceUuid: uuid
                }
              })
            const booking = await findBooking({
              criteria: {
                invoiceUuid: uuid
              }
            })
            if (customerDaycareSubscription) {
              const getCustomerDaycareSubscriptionStatus = ({
                invoice,
                customerDaycareSubscriptionStatus
              }: {
                invoice: Invoice
                customerDaycareSubscriptionStatus: CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS
              }) => {
                if (invoice.status === InvoiceStatus.PAID)
                  return CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.PAID
                if (invoice.status === InvoiceStatus.CANCELED)
                  return CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.CANCELED
                if (
                  typeof invoice.amountDue === 'number' &&
                  invoice.amountDue <= 0
                ) {
                  return CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.PAID
                }
                return customerDaycareSubscriptionStatus
              }
              await setCustomerDaycareSubscriptionStatus({
                id: customerDaycareSubscription.id,
                status: getCustomerDaycareSubscriptionStatus({
                  invoice: invoice,
                  customerDaycareSubscriptionStatus:
                    customerDaycareSubscription.status
                })
              })
            }

            if (booking) {
              if (
                booking.status?.status === BOOKING_STATUS.AWAITING_DOWNPAYMENT
              ) {
                // A webhook states money, so the deposit is read from the invoice's own
                // `amountPaid`/`amountDue` rather than from truthiness: `amountPaid && …` skipped
                // a paid booking whose deposit was exactly 0 and could not approve an invoice
                // whose balance had been settled by a payment it did not name.
                if (isDownPaymentCovered(invoice)) {
                  await createBookingStatus({
                    booking,
                    petIds: booking.pets.map((pet) => pet.id),
                    status: BOOKING_STATUS.APPROVED
                  })
                }
              }
            }
            if (!customerDaycareSubscription && !booking) {
              fastify.log.error(
                {
                  uuid,
                  total: invoice.totalIncludingTax,
                  status: invoice.status
                },
                'slimfact webhook: paid bill matches no subscription or booking'
              )
            }
          }
        } catch (webhookError) {
          // Unknown uuids (orphan bills) and lookup failures must never
          // break the webhook reply; the orphan is surfaced via log.error.
          fastify.log.error(
            { uuid, err: webhookError },
            'slimfact webhook: failed to process invoice'
          )
        }
        return reply.send()
      }
    )
  }

  await fastify.register(modularapiPlugin, {
    kysely,
    cors: {
      origin: corsOrigin
    },
    trpc: {
      createRouter,
      createContext
    },
    oidc: {
      issuerName: config.oidcIssuerName,
      locale: config.lang,
      themeColors: theme['colors'],
      issuer: `https://${host}`,
      accountMethods,
      firstPartyClients: ['petboarding'],
      jwksURL: new URL('./jwks/jwks.json', import.meta.url),
      // federated: {
      //   microsoft: {
      //     clientId: 'someId',
      //     wellKnownUrl: 'wellKnownUrl'
      //   }
      // },
      configuration: {
        cookies: {
          // https://github.com/panva/node-oidc-provider/blob/main/docs/README.md#cookieskeys
          keys: config.oidcCookiesKeys.split(',')
        },
        routes: {
          authorization: '/authorize',
          token: '/oauth/token'
        },
        // ttl: {
        //   AccessToken: 3 * 60
        // },
        clients: [
          {
            client_id: config.oidcClientId,
            client_name: 'Petboarding webapp',
            logo_uri: 'https://www.petboarding.app/logo.png',
            grant_types: ['authorization_code', 'refresh_token'],
            scope: 'openid offline_access profile email api',
            client_secret: config.oidcClientSecret,
            redirect_uris: [`https://${host}/redirect`],
            token_endpoint_auth_method: 'none',
            'urn:custom:client:allowed-cors-origins': [`https://${host}`]
          }
        ],
        scopes: ['openid', 'offline_access', 'profile', 'email', 'api'],
        claims: {
          acr: null,
          auth_time: null,
          iss: null,
          openid: ['sub'],
          sid: null,
          profile: ['name', 'picture'],
          email: ['email', 'email_verified'],
          api: ['roles']
        }
      },
      defaultCredentials: {
        email: config.modularapiDefaultEmail,
        password: config.modularapiDefaultPassword
      }
    },
    nodemailer: {
      defaults: { from: config.mailFrom },
      transport: {
        host: config.mailHost,
        port: config.mailPort,
        secure: config.mailSecure,
        auth:
          config.mailUser && config.mailPass
            ? {
                user: config.mailUser,
                pass: config.mailPass
              }
            : {}
      }
    },
    configuration: () => ({
      API_HOST: host,
      LICENSE_KEY: config.licenseKey,
      LANG: config.lang,
      COUNTRY: config.country,
      TITLE: config.title,
      ALLOWED_SPECIES: config.allowedSpecies,
      DAYCARE_DISABLED_WEEKDAYS: config.daycareDisabledWeekdays,
      DAYCARE_CUTOFF_PERIOD_HOURS: config.daycareCutoffPeriodHours,
      REQUIRED_VACCINATIONS_DOG: config.requiredVaccinationsDog,
      REQUIRED_VACCINATIONS_CAT: config.requiredVaccinationsCat,
      TERMS_AND_CONDITIONS_URL: config.termsAndConditionsUrl,
      UNIT_OF_MASS: config.unitOfMass,
      CURRENCY: config.currency,
      INTEGRATIONS: {
        slimfact: {
          host: slimfactHost
        }
      },
      SUPPORT_EMAIL: config.supportEmail,
      THEME_COLORS: theme['colors']
    })
  })

  // No `vite` passed: this app renders from its own build, so the SSR plugin starts the Vite that
  // does it (rooted at packages/app, where the Vue app lives). That server is the page's module
  // graph, so its HMR socket has to ride the port fastify listens on — the plugin shares fastify's
  // server rather than opening a side port, which is what collided with the outer server's.
  //
  // The workspace sibling is what a dev server must read: the injected copy in node_modules holds
  // only `dist/`, so the plugin's default appDir finds no `vitrify.config.ts` there. A built api
  // resolves this URL under its own dist root instead (`/app/app` in the image, which ships only
  // the injected package), so production takes the app dir from the package's own entry.
  const workspaceAppDir = new URL('../../app/', import.meta.url)
  const appDir = existsSync(new URL('vitrify.config.ts', workspaceAppDir))
    ? workspaceAppDir
    : new URL(
        '../../../',
        import.meta.resolve('@petboarding/app/fastify-ssr-plugin')
      )

  await fastify.register(appSsrPlugin, {
    host,
    port: options?.port,
    mode: options?.mode,
    appDir,
    onAppRendered: hooks.appOnAppRendered
  })

  const boss = await initialize({ fastify })
  fastify.decorate('pg-boss', boss)

  fastify.addHook('onClose', async () => {
    await boss.stop()
  })
}
