#!/usr/bin/env bash
# Builds the two STAGING previews from this checkout. It does NOT deploy anything; it prints the deploy commands to run on purpose.
#   bash scripts/build-staging-previews.sh https://truthful-pro-api-v2-staging.<account-subdomain>.workers.dev
#   1. staff dashboard  -> dashboard/dist      (served by the staging Worker itself at the same URL)
#   2. customer app web -> mobile/dist-web     (static site; deploy to Cloudflare Pages project "truthful-pro-app-staging")
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
API="${1:-}"
[[ "$API" =~ ^https://[a-z0-9.-]+$ ]] || { echo "usage: $0 https://<staging-worker-host>  (https, no trailing slash)"; exit 2; }
case "$API" in *truthful-pro-api-v2-staging*) ;; *) echo "refusing: $API is not the staging Worker (expected truthful-pro-api-v2-staging…)"; exit 2;; esac
echo "== brand logo assets (decode .b64 chunks over the old binaries)"
node "$ROOT/mobile/scripts/decode-brand-assets.cjs"
echo "== dashboard (same origin as the API)"; ( cd "$ROOT/dashboard" && npm run build )
echo "== customer app web preview -> $API"; rm -rf "$ROOT/mobile/dist-web"
( cd "$ROOT/mobile" && EXPO_PUBLIC_API_URL="$API" EXPO_PUBLIC_ENVIRONMENT=staging npx expo export -p web --output-dir dist-web )
# Expo exports assets that live in node_modules (the @expo-google-fonts .ttf files) under
# dist-web/assets/node_modules/… and the bundle references them by that path. Wrangler Pages
# deploy drops every node_modules path from the upload, so on staging those URLs fell through
# to the SPA fallback (200 text/html) and no bundled font ever loaded. Rename the directory
# and rewrite the references, then prove every referenced .ttf is really in the export.
DIST="$ROOT/mobile/dist-web"
node "$ROOT/scripts/build-web-session.cjs" "$API" "$DIST"
# Security headers for the Pages app (Expo may not copy dotfiles from public/).
cp "$ROOT/mobile/public/_headers" "$DIST/_headers"
if [ -d "$DIST/assets/node_modules" ]; then
  rm -rf "$DIST/assets/vendor"
  mv "$DIST/assets/node_modules" "$DIST/assets/vendor"
  grep -rlI '/assets/node_modules/' "$DIST" | while read -r f; do
    sed -i 's#/assets/node_modules/#/assets/vendor/#g' "$f"
  done
fi
if grep -rqI '/assets/node_modules/' "$DIST"; then echo "error: export still references /assets/node_modules/" >&2; exit 1; fi
missing=0
for font in $(grep -rhoE '/assets/[^"]+\.ttf' "$DIST"/_expo/static/js/web/*.js | sort -u); do
  [ -f "$DIST$font" ] || { echo "error: referenced font missing from export: $font" >&2; missing=1; }
done
[ "$missing" = 0 ] || exit 1
echo "== fonts in export: $(find "$DIST/assets" -name '*.ttf' | wc -l) .ttf files, all bundle references resolve"
# Email assets are stored as base64 text parts (binary upload unavailable via API);
# decode them into the export so /email/<asset> serves the real image.
if ls "$ROOT/mobile/public/email/"*.b64.00 >/dev/null 2>&1; then
  mkdir -p "$DIST/email"
  for first in "$ROOT/mobile/public/email/"*.b64.00; do
    asset="$(basename "$first" .b64.00)"
    cat "$ROOT/mobile/public/email/$asset".b64.* | base64 -d > "$DIST/email/$asset"
    echo "== email asset decoded: $asset ($(wc -c < "$DIST/email/$asset") bytes)"
  done
  rm -f "$DIST/email/"*.b64.*
fi
cat <<NEXT

Built. Nothing was deployed. When you decide to publish staging:
  cd api && npx wrangler deploy --env staging                      # API + dashboard  -> $API
  npx wrangler pages deploy ../mobile/dist-web --project-name truthful-pro-app-staging --branch staging
Then add the Pages URL to ALLOWED_ORIGINS of the staging Worker (docs/STAGING.md, step 4).
NEXT
