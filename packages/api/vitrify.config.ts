import type { VitrifyConfig } from 'vitrify'
import { ReviewPlugin } from 'vitrify/plugins'
import { getCertificate } from '@vitejs/plugin-basic-ssl'
import { loadEnv } from 'vite'

export default async function ({ mode, command }): Promise<VitrifyConfig> {
  const env = loadEnv(mode, process.cwd(), '')

  const config: VitrifyConfig = {
    vitrify: {
      // The review plugin mounts HERE, and only here. `vitrify dev -m fastify` serves this config's
      // Vite instance on the fastify server, so this is the chain whose routes are reachable; the
      // app package's config also names it, and two instances over one journal was a real bug (the
      // one that received the POSTs was not the one answering the GETs).
      plugins: [
        {
          plugin: ReviewPlugin,
          options: {
            // Absolute: `dir` resolves against vite's root, and in this shape the process's root and
            // the app package's differ, so a relative path made GET and POST read different files.
            dir: new URL('../../.review/raster-v2', import.meta.url).pathname,
            title: 'Petboarding — Raster v2'
          }
        }
      ],
      lang: env.VITE_LANG,
      hooks: {
        onSetup: [new URL('src/setup.ts', import.meta.url)]
      },
      ssr: {
        fastify: {
          bodyLimit: 10e6,
          routerOptions: {
            maxParamLength: 5000
          }
        },
        serverModules: [
          '@petboarding/app',
          '@fastify/middie',
          '@fastify/formbody',
          '@fastify/cookie',
          '@fastify/static',
          '@fastify/cors',
          '@modular-api/api',
          '@vitrify/plugin-env',
          '@modular-api/fastify-oidc',
          '@modular-api/oidc-interactions',
          '@modular-api/fastify-checkout',
          'bcryptjs',
          'kysely',
          'jose',
          'oidc-provider',
          'handlebars',
          'otplib',
          'date-holidays',
          'pg',
          'sharp',
          'compress-tag'
        ]
      },
      manualChunks: ['api.config', 'zod', 'date-fns', 'types']
    }
  }
  if (mode === 'development') {
    const certificate = await getCertificate(
      'node_modules/.vite/basic-ssl',
      '',
      ['vitrify.test']
    )
    config.server = {
      https: {
        cert: certificate,
        key: certificate
      },
      // A Playwright run writes its reports, screenshots and captured auth states inside this
      // package, and every such write bounced the SSR server: the API answered nothing while it
      // re-registered, so a run that captured a login after its own first write got
      // `ERR_CONNECTION_REFUSED` for the roles after it.
      watch: {
        ignored: [
          '**/tests/**',
          '**/test-results/**',
          '**/playwright-report/**'
        ]
      }
    }
    // When using NetBird tunnel, set the public origin so Vite generates correct URLs
    if (env.VITE_API_HOST?.includes('netbird')) {
      config.server.origin = `https://${env.VITE_API_HOST}`
    }
  }
  return config
}
