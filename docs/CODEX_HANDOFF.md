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

## Pricing rules (owner's decisions, 7 Dec 2026)

- Our fee is paid in advance with the request; no work starts before payment (payment gate in `api/src/staff.ts`, `payGate`). Government fees are paid by the customer directly to the authority via the link the team sends; the customer uploads the receipt.
- **Our fee where the transaction has no fixed price:** 30% of the outside (government) fees; if the outside fees are under AED 500, our fee is AED 150. Implemented as `FEE_RATE=0.3`, `FEE_MIN_AED=150` in `mobile/src/servicePrices.ts`.
- **Fixed prices** from the owner's file `TRUTHFUL1_Pricing_and_Commissions_Clear-2026.xlsx` are in `SERVICE_PRICES` (same file). They win over the 30% rule and are invoiced automatically on submit.
- **Ejari: AED 5,000 fixed, all in** (lump sum, depends on location; team confirms). `ejari` entry with `lump:true` in `mobile/src/govFees.ts`; no fee is added on top.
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
4. When the owner submits the interactive price list (artifact DB `prices/submission`), load it into `SERVICE_PRICES`, run the export, test, deploy to staging.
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
