#!/usr/bin/env bash
# The dev server the raster-v2 review loop runs on.
#
# One origin answers everything the loop needs: the app itself, GET /state, GET /review/health,
# GET /e2e + GET/POST /e2e/targets, POST /annotate and GET/POST /review/browser. That is the
# ReviewPlugin mounted in packages/app/vitrify.config.ts, riding the SSR renderer's server.
#
# Dev env: this worktree has no packages/api/.env (it is gitignored). The values below are the ones
# docker-compose.dev.yaml already commits for the dev stack; nothing new is introduced here.
#
# Install as .pi/scripts/dev-loop.sh and run it from anywhere inside the worktree.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
cd "$root"

# A guest cannot see the host's loopback; the compose `database` service is forwarded by the
# sandbox gateway under this name (vitest.config.ts makes the same substitution).
if grep -q host.microsandbox.internal /etc/hosts 2>/dev/null; then
  pg_host=host.microsandbox.internal
else
  pg_host=127.0.0.1
fi
pw=$(grep -m1 'POSTGRES_PASSWORD' docker-compose.dev.yaml | sed 's/.*: *//')
oidc=$(grep -m1 'OIDC_COOKIES_KEYS' docker-compose.dev.yaml | sed 's/.*: *//')
otp=$(grep -m1 'OTP_SECRET' docker-compose.dev.yaml | sed 's/.*: *//')

export NODE_TLS_REJECT_UNAUTHORIZED=0
export POSTGRES_HOST="$pg_host" POSTGRES_PORT=5432 POSTGRES_DB=petboarding
export POSTGRES_USER=postgres POSTGRES_PASSWORD="$pw"
export API_HOST=localhost:3100 VITE_API_HOST=localhost:3100 VITE_TITLE='Petboarding dev'
export OIDC_COOKIES_KEYS="$oidc" OTP_SECRET="$otp" OTP_VALIDITY_SECONDS=3600
export EMAIL_FOOTER='Petboarding dev'
export MAIL_HOST=localhost MAIL_PORT=1025 MAIL_FROM=dev@petboarding.local MAIL_SECURE=false
export VITE_LANG=en-US
# SlimFact, run from source behind a local caddy (see .pi/notes/slimfact-live.md):
# `SLIMFACT_HOST` is what the app turns into `https://<host>`, and `SLIMFACT_COMPANY_ID` is the
# company the seeded invoices belong to.
# Off by default. `setup.ts` registers an OIDC client for SlimFact at boot, and its discovery call
# throws when the local SlimFact (API on 3001 + caddy on 24443) is not running — that is a dev server
# that never answers, not a SlimFact failure. Export `SLIMFACT_HOST=slimfact.localhost:24443` to
# enable the integration for a session that has the stack up (`.pi/notes/slimfact-live.md`).
export SLIMFACT_HOST="${SLIMFACT_HOST:-}"
if [ -n "$SLIMFACT_HOST" ]; then
  export SLIMFACT_COMPANY_ID="${SLIMFACT_COMPANY_ID:-1}"
  export VITE_SLIMFACT_HOST="$SLIMFACT_HOST"
fi

cd packages/api
exec pnpm exec vitrify dev -m fastify --port 3100
