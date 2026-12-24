#!/bin/sh
set -eu
# The bridge (node) serves both /scan and /inspect; only /scan needs clamd.
# clamd must never take the bridge down with it: it exits on its own when the
# bundled signatures are older than FailIfCvdOlderThan (clamd.cloudflare.conf)
# or the database is missing, and the old script then killed the bridge too,
# so /health never answered and every document check waited out the full
# ready timeout and fell back to manual review. Keep the bridge up (document
# reading keeps working), restart clamd with a pause, and let /scan stay
# fail-closed (pending, never clean) until clamd is back. Fresh signatures
# arrive with a rebuilt image: the staging deploy workflow redeploys this
# container on every staging deploy and weekly (deploy-scanner-staging.yml).
APP_DIR="${APP_DIR:-/app}"
CLAMD_BIN="${CLAMD_BIN:-clamd}"
CLAMD_CONF="${CLAMD_CONF:-$APP_DIR/clamd.cloudflare.conf}"
(
  while true; do
    "$CLAMD_BIN" --config-file="$CLAMD_CONF" ||
      echo "clamd exited ($?); /scan stays fail-closed, /inspect unaffected; retrying in 15s" >&2
    sleep 15
  done
) &
clamd_pid=$!
node "$APP_DIR/server.mjs" &
bridge_pid=$!
trap 'kill "$clamd_pid" "$bridge_pid" 2>/dev/null || true; exit 0' TERM INT
# Exit with the bridge: if the bridge dies the container must restart, not linger.
wait "$bridge_pid"
