#!/bin/sh
set -eu
clamd --config-file=/app/clamd.cloudflare.conf &
scanner_pid=$!
trap 'kill "$scanner_pid" "${bridge_pid:-}" 2>/dev/null || true' EXIT
trap 'exit 0' TERM INT
node /app/server.mjs &
bridge_pid=$!
while kill -0 "$scanner_pid" 2>/dev/null && kill -0 "$bridge_pid" 2>/dev/null; do
  sleep 1
done
exit 1
