#!/usr/bin/env bash
# Runs the e2e suite in bounded sequential shards instead of one whole-suite run.
#
# One Playwright process over the whole suite aborts mid-run on a loaded machine (memory pressure
# kills a leg with `Test ended` and no summary line is ever printed). A shard is small enough to
# finish, and a failing shard does not stop the ones after it, so one run still yields a complete
# table. Between shards the database is reset to the seed (`db-reset`, when POSTGRES_* is reachable):
# the suite writes as it runs, and a shard that starts on the previous shard's bookings fails legs that
# pass alone — measured twice, `account.spec › Add booking` and `administrator/bookings › reply`.
#
# Each shard uses `--workers=${WORKERS:-1}`: concurrency is the thing that kills this host
# (two workers shared one cold interaction app and failed 70 legs; `--workers=3` was worse still),
# and one worker ran `agenda.spec.ts` 11/11 in 52 s where two workers could not finish a leg.
#
# Usage:
#   scripts/e2e-shards.sh                   run the five shards and print one summed table
#   WORKERS=2 scripts/e2e-shards.sh         two workers per shard (the host must afford it)
#   scripts/e2e-shards.sh --dry             print the five commands, run none
#
# Exit: 0 when every shard exited 0, 1 otherwise.

set -uo pipefail

API_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$API_DIR" || {
  echo "e2e-shards: cannot cd to $API_DIR" >&2
  exit 1
}

export PLAYWRIGHT_BROWSERS_PATH="$HOME/.cache/ms-playwright"
export NODE_TLS_REJECT_UNAUTHORIZED=0
export PETBOARDING_E2E_BASE_URL=https://localhost:3100
export POSTGRES_HOST="${POSTGRES_HOST:-${VITE_POSTGRES_HOST:-127.0.0.1}}"
export E2E_OWN_STACK=0
export REVIEW_URL=https://localhost:3100

# The reset between shards reads the same database the app does. `packages/api/.env` is the local
# source of it; a stack that sets POSTGRES_* already keeps its own values.
reset=0
if [ -z "${POSTGRES_PASSWORD:-}" ] && [ -f "$API_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$API_DIR/.env"
  set +a
fi
[ -n "${POSTGRES_PASSWORD:-}" ] && [ -n "${POSTGRES_DB:-}" ] && reset=1
E2E_SHARD_STATE_DB="${POSTGRES_DB:-}"

DRY=0
for arg in "$@"; do
  case "$arg" in
    --dry) DRY=1 ;;
    -h | --help)
      sed -n '2,19p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "e2e-shards: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

SHARDS="account frontend employee administrator root"
PLAYWRIGHT_ARGS=(--project=chromium --reporter=line --workers="${WORKERS:-1}")

# Shard paths. The named shards pass their directory *with* a trailing slash: Playwright matches a
# filter by path prefix, so a bare `tests/e2e/account` also selects `tests/e2e/account.spec.ts`, and
# that spec would then run in two shards. `root` is the top-level spec files only; the config's
# testIgnore drops the opt-in screenshot/showcase/slimfact specs from it exactly as it does for a
# full run.
shard_paths() {
  case "$1" in
    account) echo "tests/e2e/account/" ;;
    frontend) echo "tests/e2e/frontend/" ;;
    employee) echo "tests/e2e/employee/" ;;
    administrator) echo "tests/e2e/administrator/" ;;
    root)
      find tests/e2e -maxdepth 1 -name '*.spec.ts' -type f | sort
      # `components/` is not a shard of its own, and a full run collects it: naming it here keeps the
      # table complete instead of reporting it as uncovered on every run.
      find tests/e2e/components -name '*.spec.ts' -type f 2>/dev/null | sort
      ;;
    *)
      echo "e2e-shards: unknown shard: $1" >&2
      return 1
      ;;
  esac
}

# Spec files a full run collects that no shard selects. Only the five named shards exist, so a spec
# outside them must be reported rather than silently dropped: surviving with a shorter table is the
# failure this script is meant to prevent. Files behind an opt-in testIgnore flag are expected absent.
is_optin() {
  case "$1" in
    tests/e2e/features/*) [ -n "${PLAYWRIGHT_TEST_FEATURES:-}" ] && return 1; return 0 ;;
    tests/e2e/screenshots*.spec.ts | tests/e2e/showcase-*.spec.ts) [ -n "${PLAYWRIGHT_ALLOW_SCREENSHOTS:-}" ] && return 1; return 0 ;;
    tests/e2e/slimfact.spec.ts) [ -n "${PLAYWRIGHT_SLIMFACT:-}" ] && return 1; return 0 ;;
  esac
  return 1
}

uncovered_files() {
  local d all covered
  covered="$(
    {
      for d in account frontend employee administrator; do
        find "tests/e2e/$d" -name '*.spec.ts' -type f
      done
      find tests/e2e -maxdepth 1 -name '*.spec.ts' -type f
      find tests/e2e/components -name '*.spec.ts' -type f 2>/dev/null
    } | sort
  )"
  all="$(find tests/e2e -name '*.spec.ts' -type f | sort)"
  while IFS= read -r f; do
    [ -z "$f" ] && continue
    if ! printf '%s\n' "$covered" | grep -qxF "$f" && ! is_optin "$f"; then
      printf '%s\n' "$f"
    fi
  done <<<"$all"
}

# The terminal reporter ends with a block of lines like ` 3 failed`, ` 5 skipped`, ` 12 passed (2m)`
# (packages/playwright/src/reporters/base.ts, generateSummaryMessage). Take the last value seen for
# each token in the log's tail; no token at all means the run was cut short and the counts are unknown.
summarise_log() {
  tail -n 40 "$1" 2>/dev/null | awk '
    {
      line = $0
      gsub(/\033\[[0-9;]*[A-Za-z]/, "", line)
      if (line ~ /^[ \t]+[0-9]+ (passed|failed|interrupted|flaky|skipped|did not run)([ \t]|$)/) {
        num = line; sub(/^[ \t]+/, "", num); sub(/[ \t].*$/, "", num)
        kind = line; sub(/^[ \t]+[0-9]+ /, "", kind); sub(/[ \t]*\(.*$/, "", kind); sub(/[ \t]+$/, "", kind)
        counts[kind] = num
        seen = 1
      }
    }
    END {
      if (!seen) { print "?|?|?"; exit }
      p = ("passed" in counts) ? counts["passed"] : 0
      f = ("failed" in counts) ? counts["failed"] : 0
      s = ("skipped" in counts) ? counts["skipped"] : 0
      print p "|" f "|" s
    }
  '
}

failures=0
unknown=""
table="shard|passed|failed|skipped"
tot_p=0
tot_f=0
tot_s=0

for shard in $SHARDS; do
  mapfile -t paths < <(shard_paths "$shard")
  if [ "${#paths[@]}" -eq 0 ]; then
    echo "e2e-shards: no spec files for shard $shard" >&2
    failures=$((failures + 1))
    unknown="$unknown $shard"
    table="$table"$'\n'"$shard|?|?|?"
    continue
  fi

  if [ "$DRY" -eq 1 ]; then
    printf 'cd %q && pnpm exec playwright test' "$API_DIR"
    printf ' %q' "${paths[@]}"
    printf ' %q' "${PLAYWRIGHT_ARGS[@]}"
    printf '\n'
    continue
  fi

  # Reset before every shard except the first: the seed is the fixture contract, and one shard's
  # writes must not decide the next shard's result. `db-reset` needs the database env; without it the
  # reset is skipped with a line, never a silent no-op.
  if [ "$reset" -eq 1 ] && [ -n "$E2E_SHARD_STATE_DB" ]; then
    printf '\n--- shard %s: resetting the database to the seed\n' "$shard"
    node ./scripts/db-reset.mjs >/tmp/e2e-shard-$shard-reset.log 2>&1 || {
      printf 'e2e-shards: reset before shard %s failed - see /tmp/e2e-shard-%s-reset.log\n' "$shard" "$shard" >&2
      failures=$((failures + 1))
    }
  fi

  log="/tmp/e2e-shard-$shard.log"
  printf '\n=== shard %s (%d file(s)) -> %s\n' "$shard" "${#paths[@]}" "$log"
  pnpm exec playwright test "${paths[@]}" "${PLAYWRIGHT_ARGS[@]}" >"$log" 2>&1
  rc=$?

  summary="$(summarise_log "$log")"
  if [ -z "$summary" ]; then summary="?|?|?"; fi
  IFS='|' read -r passed failed skipped <<<"$summary"

  if [ "$passed" = "?" ]; then
    printf 'e2e-shards: shard %s ended without a summary line (rc=%d) - see %s\n' "$shard" "$rc" "$log" >&2
    unknown="$unknown $shard"
    table="$table"$'\n'"$shard|?|?|?"
  else
    table="$table"$'\n'"$shard|$passed|$failed|$skipped"
    tot_p=$((tot_p + passed))
    tot_f=$((tot_f + failed))
    tot_s=$((tot_s + skipped))
  fi
  if [ "$rc" -ne 0 ]; then failures=$((failures + 1)); fi
  printf 'shard %s: passed %s, failed %s, skipped %s (rc=%d)\n' "$shard" "$passed" "$failed" "$skipped" "$rc"
done

[ "$DRY" -eq 1 ] && exit 0

upncov="$(uncovered_files)"
if [ -n "$upncov" ]; then
  printf 'e2e-shards: a full run also collects these spec files, which no shard covers:\n' >&2
  printf '  %s\n' "$upncov" >&2
fi

# Pad in awk rather than with `column`, which is absent on a minimal image; a missing formatter used
# to swallow the table the script exists to print.
if [ -n "$unknown" ]; then
  table="$table"$'\n'"total|?|?|?"
else
  table="$table"$'\n'"total|$tot_p|$tot_f|$tot_s"
fi
printf '\n'
printf '%s\n' "$table" | awk -F'|' '
  { printf "%-13s %9s %9s %9s\n", $1, $2, $3, $4 }
'
if [ -n "$unknown" ]; then
  printf '\nno summary line from shard(s):%s - those runs were cut short; their logs are /tmp/e2e-shard-<name>.log\n' "$unknown"
fi

if [ "$failures" -ne 0 ]; then
  exit 1
fi
exit 0
