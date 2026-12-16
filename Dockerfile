FROM node:lts AS tools-build

RUN --mount=type=secret,id=SIMSUSTECH_NPM_TOKEN printf "@modular-api:registry=https://npm.simsus.tech\n//npm.simsus.tech/:_authToken=%s\n" "$(cat /run/secrets/SIMSUSTECH_NPM_TOKEN)" >> ~/.npmrc

WORKDIR /build
RUN npm install -g pnpm
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/tools ./packages/tools
RUN pnpm install --frozen-lockfile --filter @petboarding/tools
RUN pnpm --filter @petboarding/tools run build

FROM node:lts AS install-stage

RUN --mount=type=secret,id=SIMSUSTECH_NPM_TOKEN printf "@modular-api:registry=https://npm.simsus.tech\n//npm.simsus.tech/:_authToken=%s\n" "$(cat /run/secrets/SIMSUSTECH_NPM_TOKEN)" >> ~/.npmrc

WORKDIR /build
RUN npm install -g pnpm

# Manifests only, so the install layer survives any source edit: a `COPY . .` here would make
# every commit re-download the whole workspace graph (~1271 entries). The workspace packages'
# own `node_modules` never enter the context (`.dockerignore`), and the sources arrive after.
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/app/package.json ./packages/app/
COPY packages/api/package.json ./packages/api/
COPY packages/tools/package.json ./packages/tools/
COPY scripts/inject-link-overrides.mjs ./scripts/
COPY --from=tools-build /build/packages/tools/dist ./packages/tools/dist

# Copy local packages inside the packages/* workspace glob so the workspace
# install resolves their dependencies (unocss, fastify, etc.) and the app
# build can import them.
COPY --from=linked-quasar-components ./ /build/packages/quasar-components/
COPY --from=linked-vitrify ./ /build/packages/vitrify/
COPY --from=linked-unocss-preset-quasar ./ /build/packages/unocss-preset-quasar/
COPY --from=linked-modular-api-api ./ /build/packages/modular-api-api/
COPY --from=linked-modular-api-fastify-oidc ./ /build/packages/modular-api-fastify-oidc/
COPY --from=linked-modular-api-oidc-interactions ./ /build/packages/modular-api-oidc-interactions/
COPY --from=linked-modular-api-fastify-checkout ./ /build/packages/modular-api-fastify-checkout/
COPY --from=linked-modular-api-quasar-components ./ /build/packages/modular-api-quasar-components/

# Inject link: overrides into pnpm-workspace.yaml for every local package that
# has a package.json, then install. The overrides are merged into the existing
# block (scripts/inject-link-overrides.mjs) so the pins this repo relies on,
# such as the `typescript` one, survive the image build.
# --no-frozen-lockfile is only used when linked packages are present, so the
# lockfile records the link: entries (and the linked package's own deps) and
# pnpm deploy can resolve them.
#
# The two manifests the install rewrote are kept aside: the source copy below would otherwise
# restore the committed ones and leave `pnpm deploy` resolving against a lockfile the install
# already replaced (only a linked build rewrites them, but both cases stay correct).
RUN rm -f /tmp/has-linked \
  && node scripts/inject-link-overrides.mjs pnpm-workspace.yaml /build/packages \
  && if [ -f /tmp/has-linked ]; then pnpm install --no-frozen-lockfile; else pnpm install --frozen-lockfile; fi \
  && mkdir -p /tmp/install-manifests \
  && cp pnpm-workspace.yaml pnpm-lock.yaml /tmp/install-manifests/

# Sources last: this layer changes on every commit, the install above does not.
COPY . .
RUN cp /tmp/install-manifests/pnpm-workspace.yaml /tmp/install-manifests/pnpm-lock.yaml ./

FROM install-stage AS build-stage

ARG VITE_API_HOST
ARG VITE_OIDC_ISSUER
ARG VITE_OIDC_ISSUER_NAME
ARG VITE_OIDC_CLIENT_ID
ARG VITE_OIDC_REDIRECT_URI
ARG VITE_OIDC_EMAIL_CHANGE_URI
ARG VITE_OIDC_PASSWORD_CHANGE_URl
ARG VITE_TITLE
ARG VITE_ALLOWED_SPECIES
ARG SASS_VARIABLE_PRIMARY
ARG DEBUG=false
ENV CI=true

# Build any local packages so their dist/ exists for the app build and deploy
RUN for pkg in /build/packages/modular-api-* /build/packages/quasar-components /build/packages/vitrify /build/packages/unocss-preset-quasar; do \
      if [ -f "$pkg/package.json" ]; then \
        echo "[local] building $(basename "$pkg")..." && \
        (cd "$pkg" && pnpm run build); \
      fi; \
    done || true

RUN if [ "$DEBUG" = "true" ]; then pnpm run build:debug; else pnpm run build; fi

FROM build-stage AS api-deploy
# Remove circular dependency
# RUN pnpm -C packages/app remove @petboarding/api
# RUN pnpm prune --prod
RUN --mount=type=secret,id=SIMSUSTECH_NPM_TOKEN printf "@modular-api:registry=https://npm.simsus.tech\n//npm.simsus.tech/:_authToken=%s\n" "$(cat /run/secrets/SIMSUSTECH_NPM_TOKEN)" >> ~/.npmrc
RUN pnpm --filter @petboarding/api deploy api --prod
RUN pnpm --filter @petboarding/app deploy app --prod --no-optional
RUN rm ~/.npmrc

WORKDIR "/build/app/dist/ssr/client"
RUN find . ! -name 'logo.svg' -type f -exec gzip {} +

FROM node:lts-slim AS api
LABEL "io.petboarding.vendor"="simsustech"
RUN apt-get update && apt-get install -y curl
WORKDIR /app
COPY --from=api-deploy /build/api /app
# COPY --from=api-deploy /build/app /packages/app
ENV HOST=0.0.0.0
ENV PORT=80
EXPOSE 80
CMD ["npm", "start"]