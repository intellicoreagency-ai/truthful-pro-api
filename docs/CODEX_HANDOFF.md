# Handoff to Codex (7 Dec 2026)

You are continuing work on two apps for Truthful Clearance Services: the **customer app** (`mobile/`, Expo React Native, iOS and Android, web preview) and the **manager app** (`dashboard/`, React + Vite), both backed by the Cloudflare Worker in `api/`. Read `CLAUDE.md` first: its rules bind you too. Reply to the owner in Arabic.

## Branches

| Branch | Use |
|---|---|
| `feat/backoffice-phase2` | **Work here.** All current work is on it, pushed to GitHub. |
| `deploy/staging` | Staging. A push here deploys the staging Worker and the customer web preview (GitHub Actions). Before each push: `git fetch origin deploy/staging && git merge origin/deploy/staging` (the workflow adds a "Staging URLs" commit after every run), then `git push origin HEAD:deploy/staging HEAD:feat/backoffice-phase2`. |
| `main` | Production. **Never push, merge or deploy to it.** Never touch the production Worker `truthful-pro-api`. |

Staging: customer app https://truthful-pro-app-staging.pages.dev, manager app https://truthful-pro-api-v2-staging.mrkmallah.workers.dev.

## Do not

- Do not touch production (`main`, Worker `truthful-pro-api`, production D1). Do not apply migrations to production.
- Do not edit the sign-in or registration screens (`mobile/src/auth/*`): frozen by the owner (night Dubai photo, glass, Cairo font).
- Do not use HTML/CSS or NativeWind in `mobile/`. Only React Native components and `StyleSheet.create`; `Pressable` from `mobile/src/Touch.tsx`.
- Do not use beige, cream or brown. Identity: navy blue, gold, bright silver.
- Do not build an APK unless the owner writes «ابنِ».
- Do not put secrets in the repo. Do not send IDs, passports or extracted document text to any outside service. Use synthetic samples in tests; do not log sensitive document data.
- Do not create new screens from scratch in Figma; improve the existing screens only.
- Do not change a price without a source (owner's message, his price file, or the sites he named).

## Pricing rules (owner's decisions, 7 Dec 2026; rate and fixed cases updated 24 Dec 2026)

- Our fee is paid in advance with the request; no work starts before payment (payment gate in `api/src/staff.ts`, `payGate`). Government fees are paid by the customer directly to the authority via the link the team sends; the customer uploads the receipt.
- **Our fee where the transaction has no fixed price:** 33% of the outside (government) fees, AED 150 minimum (owner, 24 Dec 2026). Implemented as `FEE_RATE=0.33`, `FEE_MIN_AED=150` in `mobile/src/servicePrices.ts`.
- **Fixed prices** from the owner's file `TRUTHFUL1_Pricing_and_Commissions_Clear-2026.xlsx` are in `SERVICE_PRICES` (same file). They win over the 33% rule and are invoiced automatically on submit. AED 1,000 fixed (24 Dec 2026): new residency issuance, entry visa issuance, work permit issue and renewal, worker transfer.
- **Debt collection is quote-only** (24 Dec 2026): from AED 10,000 upfront (the team confirms the amount) + 15% of the awarded amount only; never invoiced automatically (`QUOTE_ONLY_PRICES` in `mobile/src/servicePrices.ts`, gated again in `api/src/finance.ts`).
- **Company and commercial Ejari: AED 5,000 fixed, all in** for registration and renewal. Residential registration and renewal use the normal 33%/AED 150-minimum rule once an outside fee is verified. The team quotes residential requests until then.
- The customer sees government fees + our fee as one estimate, in AED or USD from a drop-down (`mobile/src/ui/Currency.tsx`). Invoices are issued and paid in AED only.
- Price sources: MOHRE directory (mohre.gov.ae), Amer centre (ameralthaki.ae/services and the owner's Amer PDFs), Al Adheed sheets (private notary, Dubai Courts services). Take every outside price from these sources only.

## Where things are

- `mobile/src/serviceDetails.ts`: services, transactions (actions) and required documents per transaction. New labels need translations in `mobile/src/phrases.ts` (ru, zh, fr, ur), or `npm test` fails.
- `mobile/src/govFees.ts`: outside fees per `serviceId:actionId`.
- `mobile/scripts/export-slots.mts`: run after any change to services, prices or fees. It writes `api/src/slots.generated.json`, `api/src/prices.generated.json`, `dashboard/src/pricing.generated.json`, `dashboard/src/fieldLabels.generated.json`.
- `mobile/src/request/RequestWizard.tsx`: payment step (fees box, totals, currency menu).
- `mobile/src/ui/DocIcons.tsx`: small per-document icons (`docKind`).
- `dashboard/src/Finance.tsx`: `PriceGuide` on each request (adds lines to the quote).
- `docs/APP-OVERVIEW-FOR-REVIEW.md`: keep it updated after every change (the owner reviews through it).

## Open tasks, in order

1. **Price the remaining transactions** that have no outside fee yet, from the sources above only. To list them, read `dashboard/src/pricing.generated.json` against `api/src/slots.generated.json` (about 90 left: trade licences, company formation, MOA, bank account, RTA, customs, corporate tax, Ejari individuals, attestation, WPS). If no source has a price, leave it: the team prices it by hand. Do not guess.
2. **Ask the owner** whether to remove the general optional upload tiles («الوكالات», «مستندات أخرى», etc. in `mobile/src/request/coreDocs.ts`), so the upload step shows only what the transaction needs. Do not remove them before he answers.
3. **Legal translation** (AED 84 per page): ask the owner whether the AED 150 minimum is per transaction or per page.
4. Closed by the owner on 7 Dec 2026. Phase A uses the approved references in `docs/price-sources/`, MOHRE and Amer. Leave transactions without a verified price with the team for manual pricing.
5. Later (needs the owner): card payment gateway (he must open an account); document OCR on the server (needs approval).

## Before every commit

```
cd mobile && npx tsc --noEmit -p . && node --import ./scripts/ts-resolve.mjs scripts/export-slots.mts && npm test
cd ../dashboard && npx tsc --noEmit -p . && npm run build
cd ../api && npm test            # 141 tests
cd .. && CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome NODE_PATH=$(npm root -g) \
  bash scripts/e2e-run.sh e2e-customer-cycle.cjs e2e-finance.cjs e2e-workflow.cjs e2e-dashboard.cjs e2e-dashboard-rich.cjs e2e-overview.cjs e2e-shot-amer.cjs
```

Kill any leftover `python3 -m http.server 8767` before browser tests. Take screenshots of changed screens and send them to the owner. Then commit with a clear message, push to `feat/backoffice-phase2` and `deploy/staging`, wait for the GitHub Actions run to pass, and give the owner a short Arabic summary: what changed, what needs his decision, risks.

---

# Full work plan for the next quota (after the open tasks above)

Work through the phases in order. One phase = one or more commits starting with `phase: <letter>`. At the end of each phase: run the checks in «Before every commit», take screenshots, deploy to staging, update `docs/APP-OVERVIEW-FOR-REVIEW.md`, and send the owner an Arabic summary (what changed, decisions he must take, risks). Stop and ask the owner whenever a step needs a business decision, a price, a legal text or a design change to an existing screen.

## Phase A: prices and documents complete
- A1. Outside fees for every transaction that a source covers (see open task 1). Each new price carries its source and date in a comment in `govFees.ts`.
- A2. Check the required documents of every one of the 30 services against the same sources (MOHRE, Amer, Al Adheed). Fix wrong or missing documents; mark optional ones `optional`. List every change in the summary.
- A3. Closed by the owner. Phase A pricing uses the approved sources above.
- Done when: every transaction shows either a source price + our fee, or «يُسعّرها الفريق»; `npm test` passes; the owner has the list of transactions still without a price.

## Phase B: customer app finish (`mobile/`)
Follow `.claude/skills/apple-design/SKILL.md` and the identity colours. Improve existing screens only; do not touch `mobile/src/auth/*`.
- B1. Items left from `docs/HANDOFF-2026-12-07-AR.md` «معلّق»: the two opaque white cards in «بدء معاملة» (glass, after a Figma reference and owner approval); confirm the server stores `applicant-status` and staff see it; documents in «حسابي» need an API endpoint.
- B2. Every closable screen handles the Android back button; every touch target is at least 44×44; contrast 4.5:1; screen-reader labels on icon buttons.
- B3. Empty, loading and error states on every list and form (no blank screens, no raw error codes).
- B4. Status notifications to the customer when a request changes state, a quote is sent, or a document is missing (use what the app already has; ask the owner before adding a new push provider).
- B5. The six languages: check every new label in Arabic, English, Russian, Chinese, French, Urdu; right-to-left layout in Arabic and Urdu.
- Done when: the customer can go from sign-in to a paid, completed request on staging without help, in Arabic and English, on a phone-size screen.

## Phase C: manager app finish (`dashboard/`)
- C1. Kanban drawer: when the payment gate holds a card, show the owner the override field directly (reason of at least 10 characters), not only a message.
- C2. Reports: monthly finance (fees, VAT, paid, outstanding) and sales by service, with CSV export. Owner and manager only.
- C3. Staff: add, disable, change role; every change audited.
- C4. Request detail: one clear timeline (status changes, payments, documents, messages).
- Done when: a manager can take a new request from «جديد» to «مكتمل» (quote, payment check, documents, delivery) only in the dashboard, and the owner can read the month's numbers.

## Phase D: quality and security
- D1. Run `/ponytail-audit` (or `anthropic-skills:plain-code-review`) on the whole repo; fix every «Must fix»; list the rest for the owner.
- Use the Cloudflare `security-audit` skill in `.agents/skills/security-audit` for the security review of the customer app, manager app and API Worker. Run both validators' test suites from the skill directory and record the review report in `docs/`.
- D2. Check: rate limits on sign-in and OTP; files are private (R2 signed links only); no document data in logs; staff routes reject customers; money is integer fils everywhere.
- D3. Backups: follow `docs/BACKUP_RESTORE.md`; test a restore of the staging D1.
- Done when: audit report in `docs/` and all «Must fix» items closed.

## Phase E: store and production readiness (owner approval at every step)
- E1. Close the list in `docs/APP_STORE_COMPLIANCE.md` «Must be done before submitting»: review account, final terms (lawyer), Apple account in the company's name, privacy label, production WhatsApp, virus scanner.
- E2. Store listing drafts in Arabic and English: description, keywords, screenshots from staging (iPhone 6.7", Android phone), privacy policy URL.
- E3. Production plan in `docs/DEPLOY.md`: which migrations, in what order, the rollback, and a checklist. **Do not run it.** The owner approves; then he or Claude runs it.
- E4. App builds (EAS) only after the owner writes «ابنِ».
- Done when: the owner has one checklist where every remaining item is his decision or an outside account.

## Phase F: marketing (after launch)
- Follow `docs/MARKETING_INTEGRATIONS_PLAN.md` in its order. Use the `marketing-team` skill in `.claude/skills/marketing-team/`. Nothing is published or sent to customers without the owner's approval.
