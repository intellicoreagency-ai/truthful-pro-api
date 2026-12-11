# HANDOFF for Codex — 11 Dec 2026

Repo: `truthful-pro-api`. Work branch: `feat/backoffice-phase2` (HEAD `bcf4bef`). Staging deploys by pushing `deploy/staging`.
Before each push: `git fetch origin +refs/heads/deploy/staging:refs/remotes/origin/deploy/staging && git merge origin/deploy/staging` (CI adds a "Staging URLs" commit).

## Owner rules (do not break)
- Never touch production (`main`, Worker `truthful-pro-api`). No secrets in the repo. No migrations on production without approval.
- No APK build unless the owner writes «ابنِ». Never build the customer APK without permission.
- Never send IDs, passports or extracted text to any external service without the owner's approval. Use synthetic samples in tests.
- Frozen screens: `mobile/src/auth/*` (login and sign-up). Allowed: social wiring behind `SOCIAL_AUTH_ENABLED`, bug fixes, with owner approval.
- Identity colours: navy, gold, silver. No beige, cream or brown.
- `mobile/`: StyleSheet only, `Pressable` from `mobile/src/Touch.tsx`, no HTML, no NativeWind.
- Reply to the owner in Arabic, concise.

## Done (on staging, commit 9a18604)
- Fees: `feeForCase` in `mobile/src/servicePrices.ts` is the single rule: 30% of each government fee per case, minimum AED 150; Ejari 5,000 all-in; legal translation Arabic→English 70 + 20/page, other→Arabic 170 + 30/page. `export-slots.mts` regenerates `api/src/prices.generated.json`, `slots.generated.json` and `dashboard/src/pricing.generated.json`.
- Staged government payments: migration `0021_gov_payment_stages.sql`, customer receipt upload, staff add/verify/reject/cancel, company pay link, bank details from `COMPANY_IBAN`, `COMPANY_BANK_NAME`, `COMPANY_ACCOUNT_NAME`. `payGate` waits for all stages.
- `docMatch`: identity slots refuse with 422 `wrong_document` when the file shows no sign of the document.
- Tests: 143 API tests, mobile tsc and `npm test`, dashboard 18/18, e2e (customer-cycle, finance, shot-amer, shot-id, dashboard) all pass.

## TODO for Codex (in this order)

### 1. Enable OCR on staging (blocked on hosting)
- Code is ready: `scanner-service/` (Dockerfile with tesseract ara+eng, poppler, ClamAV; `server.mjs`).
- Owner said "yes, enable". The owner must still provide the host (recommended Fly.io: account + `FLY_API_TOKEN`) or run `docker compose up` in `scanner-service/`.
- Then set Worker secrets on **staging only**: `SCANNER_URL`, `SCANNER_TOKEN`, `INSPECT_MODE=ocr-http` (see `docs/DOC_SLOT_CHECK_STATUS.md`, `docs/STAGING.md`, `docs/DEPLOY.md`).
- Test with a synthetic passport and a deliberately wrong image: expect 422 `wrong_document`. Keep the host in a region and operator the owner approves; document data must not go to any third-party OCR service.

### 2. Google and Apple sign-in (blocked on accounts)
- Today: buttons show "soon"; no backend verification exists. See `docs/BACKEND-REQUEST-SOCIAL-AUTH-AR.md`.
- Needs from the owner: Google Cloud OAuth Client IDs (Web, Android + SHA-1, iOS); Apple Developer account with Sign in with Apple for `com.truthfulclearance.app`.
- Build: Worker endpoints that verify Google and Apple ID tokens (JWKS signature, `iss`, `aud`, `exp`, nonce), link to the customer account, rate-limit; wire `mobile/src/auth/social.ts`; set `SOCIAL_AUTH_ENABLED`. Apple App Store rule 4.8: ship Apple together with Google.
- Only the social wiring may change in the frozen auth screens.

### 3. DED (Dubai Economy and Tourism) prices
- No official table found. Secondary sources agree: trade name reservation AED 620, initial approval AED 120, knowledge fee 10, innovation fee 10. Licence fee varies by activity.
- Do not add to `govFees.ts` until the owner confirms from the DET portal or approves these numbers.

### 4. Settings the owner must supply
- `COMPANY_IBAN`, `COMPANY_BANK_NAME`, `COMPANY_ACCOUNT_NAME` (so the customer sees bank details).
- `GOV_PAY_HOSTS` if a payment link is not on `*.gov.ae` (e.g. a payment gateway domain).

### 5. Security scan still open
- `security-audit` focused review of the new `gov-payments` routes: no must-fix found. Project skills (apple-design, marketing-team, security-audit): manual review only, `APPROVE`.
- NVIDIA SkillSpector (`skillspector` CLI) is not installed in this environment: run it on `.claude/skills`, plugins and the app, with `--no-llm`.
- Note: the company pay link accepts any https URL (finance role only).

### 6. Next product work
- MOHRE app after the above. New app work is designed first in Figma Pro in Apple style and shown to the owner before building. No new pages from scratch; improve existing pages.

## How to run checks
- API: `cd api && npx tsc --noEmit && npx vitest run`
- Mobile: `cd mobile && npx tsc --noEmit && npm test`
- Dashboard: `cd dashboard && npm run typecheck && npx vitest run && npm run build`
- e2e: `pkill -f http.server; CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome NODE_PATH=$(npm root -g) bash scripts/e2e-run.sh e2e-customer-cycle.cjs e2e-finance.cjs` (script names without `scripts/`).
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01TnTxrdJdmyZfDra8J3heth`.
