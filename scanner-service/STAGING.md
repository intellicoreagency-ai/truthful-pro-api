# Truthful Pro scanner on staging

Run this service on a persistent Linux host controlled by Truthful Pro. The bridge listens on host loopback port 4318, overridable with SCANNER_LOCAL_PORT. ClamAV is reachable only from the Compose network. Forward only the bridge through an HTTPS reverse proxy or named Cloudflare Tunnel on the same host.

1. Supply a random SCANNER_TOKEN of 24 or more characters through the host's secret configuration. Use the same value as the staging Worker secret. Keep it out of version control and browser builds.
2. Run docker compose up -d --build from this directory. Wait for ClamAV to load the official virus database. The bridge's GET /health checks the process, so also verify POST /scan on a synthetic clean file and confirm that the signatures are current.
3. Check that POST /scan and POST /inspect reject requests without the token. Verify English and Arabic images, an image-only PDF, and a text PDF with synthetic samples.
4. Set SCANNER_URL to the HTTPS /scan URL and SCANNER_TOKEN in the staging Worker. Set SCANNER_MODE=clamav-http and INSPECT_MODE=ocr-http. The API derives /inspect on the same host.
5. Apply the intake migration and run staging transaction checks before enabling REQUIRE_VERIFIED_DOCUMENTS=1. Keep the marketing website's Apps Script intake separate until it uses the authenticated staging request flow.

The loopback test on Codex Cloud used a synthetic ClamAV signature. The official signature endpoint returned HTTP 403 from that environment. That test verifies real daemon-to-bridge connectivity and explicit clean/infected responses. Verify the official signature database on the persistent host before accepting customer documents.

## Cloudflare Workers Paid

Use api/wrangler.scanner-staging.toml and Dockerfile.cloudflare. The separate truthful-scanner-staging Worker has public URLs disabled. One named Durable Object starts a standard-1 container on an authorized request and lets it sleep after 60 seconds of inactivity. The bridge probes ClamAV readiness before forwarding uploads. Rebuild regularly to refresh the bundled official signatures; the daemon fails closed if they are older than seven days.

Deploy using the repository's Wrangler from an authenticated Docker-capable runner. Set SCANNER_TOKEN as a secret on the scanner Worker and on the API staging Worker. Add the SCANNER_SERVICE service binding in the API staging configuration, targeting truthful-scanner-staging. Once verified, set SCANNER_MODE=clamav-http and INSPECT_MODE=ocr-http. Keep the intake gate disabled until synthetic uploads, manual review and cold starts pass on staging.
