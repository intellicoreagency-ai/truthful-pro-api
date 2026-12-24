# Staging scanner redeploy workflow (action needed in GitHub UI)

## Problem (verified on staging, 2026-12-24)
`deploy-staging.yml` deploys only the API Worker + Pages. Nothing redeploys the
`truthful-scanner-staging` container, whose image bakes in ClamAV signatures.
`clamd` exits when signatures pass `FailIfCvdOlderThan=7`
(`scanner-service/clamd.cloudflare.conf`) and the container has no internet
(`enableInternet=false` in `api/src/scannerContainer.ts`), so signatures can only
be refreshed by rebuilding the image. Result: every document check took ~26s and
returned `review` (inspector unavailable), uploads took ~52s, a wrong document and
an EICAR test file were accepted as `review`/pending instead of 422.

The Muse GitHub App cannot write `.github/workflows/*` (403 Resource not
accessible by integration), so this file must be created once in the GitHub UI.

## Exact GitHub UI steps (owner, ~2 minutes)
1. Open https://github.com/intellicoreagency-ai/truthful-pro-api and select branch `deploy/staging`.
2. Add file -> Create new file -> name it `.github/workflows/deploy-scanner-staging.yml`.
3. Paste the YAML below, commit directly to `deploy/staging`.
4. Actions tab -> "Deploy scanner (staging)" -> Run workflow -> branch `deploy/staging` -> Run.
   This rebuilds the image with fresh signatures immediately.
5. Settings -> General -> Default branch: set to `main` (scheduled runs only fire
   from the default branch; it is currently not `main`, so the weekly cron will
   not run until this is changed). The workflow checks out `deploy/staging` itself.
6. Re-run the dummy-document checks: passport match, wrong document 422,
   unreadable review, EICAR 422 infected.

```yaml
# Rebuilds + redeploys the STAGING scanner container (truthful-scanner-staging) only.
# Why: the image bakes in ClamAV signatures and clamd refuses to start when they are
# older than FailIfCvdOlderThan=7 (scanner-service/clamd.cloudflare.conf), and the
# container has no internet (enableInternet=false) so freshclam cannot run at runtime.
# Without a weekly rebuild every /scan stays pending and every /inspect falls back to
# manual review. deploy-staging.yml deploys only the API Worker + Pages, never this.
# Never touches production.
name: Deploy scanner (staging)

on:
  workflow_dispatch:
  schedule:
    - cron: "17 3 * * 1" # weekly, Mondays 03:17 UTC: fresh signatures before the 7-day limit
  push:
    branches: [deploy/staging]
    paths:
      - "scanner-service/**"
      - "api/src/scannerContainer.ts"
      - "api/src/scannerReadiness.ts"
      - "api/src/serialQueue.ts"
      - "api/wrangler.scanner-staging.toml"
      - ".github/workflows/deploy-scanner-staging.yml"

concurrency: deploy-scanner-staging

permissions:
  contents: read

env:
  CLOUDFLARE_ACCOUNT_ID: 2d08f2305b954bb3d557ea1cb1099eed
  SCANNER_WORKER: truthful-scanner-staging

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      # Schedule/dispatch must build the staging branch, not the default branch.
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event_name == 'push' && github.sha || 'deploy/staging' }}
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Check scanner Worker secret exists
        shell: bash
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
        run: |
          test -n "$CLOUDFLARE_API_TOKEN" || { echo "::error::CLOUDFLARE_API_TOKEN secret is missing"; exit 1; }
          secret_names=$(curl -fsS --max-time 20 -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
            "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts/$SCANNER_WORKER/secrets" \
            | jq -r 'if .success == true and (.result | type) == "array" then .result[].name else error("Unexpected Cloudflare secrets response") end')
          grep -Fxq "SCANNER_TOKEN" <<< "$secret_names" || { echo "::error::SCANNER_TOKEN secret is missing on $SCANNER_WORKER"; exit 1; }
      - name: Install
        run: |
          npm install --global npm@11.19.1
          (cd api && npm ci)
      - name: Deploy the staging scanner container (rebuilds image, fresh signatures)
        working-directory: api
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
        run: npx wrangler deploy --config wrangler.scanner-staging.toml
      - name: Smoke check (staging API health)
        run: curl -fsS https://truthful-pro-api-v2-staging.mrkmallah.workers.dev/health; echo
```
