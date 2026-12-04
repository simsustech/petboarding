import type { VitrifyConfig } from 'vitrify'
import { ReviewPlugin } from 'vitrify/plugins'
import { getCertificate } from '@vitejs/plugin-basic-ssl'
import { loadEnv } from 'vite'

export default async function ({ mode, command }): Promise<VitrifyConfig> {
  const env = loadEnv(mode, process.cwd(), '')

  const config: VitrifyConfig = {
    vitrify: {
      plugins: [
        // The review loop's server is this dev server, on this origin. It lives here because THIS is
        // the process a reviewer's browser talks to — `vitrify dev -m fastify` serves the app and the
        // API together, which is the one-origin shape the app's OIDC identity requires.
        {
          plugin: ReviewPlugin,
          options: {
            // Absolute: `dir` is resolved against vite's root, and this process's root differs from
            // the app package's, so a relative path made GET and POST read different files.
            dir: new URL('../../.pi/review/raster-v2', import.meta.url)
              .pathname,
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
      }
    }
    // When using NetBird tunnel, set the public origin so Vite generates correct URLs
    if (env.VITE_API_HOST?.includes('netbird')) {
      config.server.origin = `https://${env.VITE_API_HOST}`
    }
  }
  return config
}
