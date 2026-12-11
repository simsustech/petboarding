#!/usr/bin/env bash
# Restart this worktree's dev server on its own port, without ever matching a pattern that can
# include the caller's own command line.
#
# `pkill -f "vitrify dev"` is what broke a session: the pattern matched the shell that ran it, so
# the shell killed itself (exit 143/137) instead of the server. Ownership comes from the port, which
# is the fact — not from a process name that any new command may contain.
#
# A worker must never run this: one server per port, and 3100 belongs to the supervisor's loop.
set -euo pipefail

PORT="${PORT:-3100}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
LOG="${LOG:-/tmp/dev-loop-$PORT.log}"

export LINKED_MODULAR_API_OIDC_INTERACTIONS_PATH="${LINKED_MODULAR_API_OIDC_INTERACTIONS_PATH:-$HOME/Projects/modular-api/packages/oidc-interactions}"
export LINKED_UNOCSS_PRESET_QUASAR_PATH="${LINKED_UNOCSS_PRESET_QUASAR_PATH:-$HOME/Projects/unocss-preset-quasar/.worktrees/raster-v2/packages/preset}"

pids_on_port() {
	# ss lists the pid only when run as the owner of the socket; that is us.
	ss -ltnp "sport = :$PORT" 2>/dev/null | sed -nE 's/.*pid=([0-9]+).*/\1/p' | sort -u
}

for pid in $(pids_on_port); do
	kill -TERM "$pid" 2>/dev/null || true
done
for _ in $(seq 1 20); do
	[ -z "$(pids_on_port)" ] && break
	sleep 0.5
done
for pid in $(pids_on_port); do
	kill -KILL "$pid" 2>/dev/null || true
done

if [ -n "$(pids_on_port)" ]; then
	echo "port $PORT is still held by: $(pids_on_port | tr '\n' ' ')" >&2
	exit 1
fi

cd "$ROOT"
setsid bash -c "cd '$ROOT' && exec bash .pi/scripts/dev-loop.sh" >"$LOG" 2>&1 </dev/null &

for _ in $(seq 1 60); do
	if curl -sk -m 3 "https://localhost:$PORT/review/health" | grep -q '"ok":true'; then
		echo "dev loop ready on :$PORT (log $LOG)"
		exit 0
	fi
	sleep 2
done

echo "dev loop did not answer on :$PORT inside 120s — see $LOG" >&2
tail -20 "$LOG" >&2
exit 1
