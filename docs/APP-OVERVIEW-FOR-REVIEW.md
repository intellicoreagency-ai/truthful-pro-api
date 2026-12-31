# TRUTHFUL PRO — App overview for an independent type-safety / defect review

Purpose: one file describing the whole system so a reviewer (TypeSafe AI) can point out defects and needed changes.
Status: staging build; no production deploy. Owner: TRUTHFUL PRO (Dubai document-clearance). Languages: ar (RTL), en, ru, zh, fr, es.

## 1. Parts
| Part | Folder | Stack |
|---|---|---|
| Customer app (iOS + Android) | `mobile/` | Expo SDK 58, React Native 0.88, TypeScript, reanimated, expo-blur, expo-secure-store, expo-local-authentication, react-native-svg |
| API | `api/` | Cloudflare Worker + Hono + D1 (SQLite) + R2; vitest |
| Staff dashboard (back office) | `dashboard/` | React 19 + Vite, installable web, strict CSP |
| Malware scanner bridge | `scanner-service/` | ClamAV |

## 2. Customer app screens / flows
- Auth (FROZEN design, do not restyle): Login (email + password, WhatsApp-verified phone, biometric unlock, Google/Apple buttons hidden behind `SOCIAL_AUTH_ENABLED=false`), Registration (name, email, password, phone confirmed through a WhatsApp message).
- Home → Services (individuals / companies / newcomers) → category → service page (transactions listed first; tapping one starts the request) → Request wizard (5 steps: details, documents, review, payment, confirmation) → My Requests → Request details (files, finance, missing documents, share) → Account (profile, language, privacy, delete account, export data).
- Name and phone must come from the account (never retyped). Phone is required at registration.
- Fonts: Arabic = Cairo on both platforms; Latin = platform system font (SF Pro on iOS, Roboto on Android). Do not change.
- Motion: spring press scale 0.97 + light haptic (ScalePressable), staggered entrances, reduce-motion respected. Do not change.

## 3. API surface (customer)
auth: `POST /v1/auth/login`, `/otp/request`, `/otp/verify`, `/refresh`, `/logout`, `/wa/start`, `/wa/poll`; social (branch `review/staging-social-auth`, NOT deployed): `/v1/auth/social`, `/v1/auth/social/link`.
me: `GET/PATCH/DELETE /v1/me`, `GET /v1/me/export`, `POST /v1/me/password`, `POST /v1/consents`.
requests: `GET/POST /v1/requests`, `GET/PATCH/DELETE /v1/requests/:id`, `PUT /v1/requests/:id/files`, files `GET/DELETE /v1/files/:id`, payments, quotes accept/decline, acknowledgments, problems, documents `GET /v1/documents/:id`.
staff: `/staff/v1/*` (TOTP, passkeys, WhatsApp codes; roles owner/manager/agent/accountant).

## 3a. Staging
App → `https://truthful-pro-api-v2-staging.mrkmallah.workers.dev` (Hono). Another code line exists (`truthful_backend_v1_3.zip` in a different repo: plain JS worker, email login). It is NOT what the app calls; a security-control comparison is pending.

## 4. Data handling (owner decisions)
- All customer data and files are confidential; documents, phone and email are AES-GCM encrypted before storage.
- Owner requirement: files a customer uploads (ID, licence, etc.) must stay in the company archive in the back office even if the customer later removes them from the app. Customer-side removal must therefore be a hide/soft-delete; the privacy policy must state this clearly. Full account deletion is a legal question (see section 6).
- Current code (conflicts with the requirement): `DELETE /v1/files/:id`, `DELETE /v1/requests/:id` and `DELETE /v1/me` overwrite `r2_key` with `'deleted'` and set `data='{}'` — the archive copy is lost.
- Current Privacy text (mobile/src/legal.ts §8) says documents are deleted immediately on account deletion except what the law requires — conflicts with the requirement and must be rewritten once the policy is decided.

## 5. Known gaps / pending
1. Retention: soft-delete + back-office archive (section 4).
2. `GET /v1/me` does not return the phone → on a new device the wizard cannot prefill it.
3. Social sign-in: server code reviewed (OK for staging); nonce for Google optional (`GOOGLE_REQUIRE_NONCE`); not deployed; Google/Apple client IDs missing; app flag off.
4. Rate-limit window cleanup in `allow()` may delete live counters of windows with other durations (found by comparison with v1.3).
5. Extra-document attach is not atomic (file may stay as a normal attachment if linking fails).
6. Staff audit write failures do not block responses.
7. Back-office (dashboard) not yet reviewed for the new sign-in (biometric/social) or the archive view.
8. Store release items: APK/AAB, store listings, website store badges, "APK installs twice" issue, Apple account-deletion rule.

## 6. Questions for the reviewer
- Type-safety gaps between `mobile/src/api.ts` and the API responses (especially `/me`, `/requests`, files).
- Is the soft-delete/archive design compatible with UAE PDPL, Apple and Google account-deletion rules if disclosed in the policy?
- Any race conditions in uploads, quotes/payments, or the social-link batch.
- Any place where personal data may leak into logs, audit rows or error messages.

## 7. UI update for review — 6 Dec 2026 (branch `fix/ui-regressions`, PR #1, not merged)
Screenshots (web preview, 390 pt wide): `docs/review/2026-12-06/`. Figma source: file `MiMNeVFIdS1enOQBDrvH92`, Page 1 (boards "Master button — premium options", "Glass buttons — proposal").

**Approved look (owner):**
- Page background: pearl `#F3F5FA` with soft radial colour fields (royal blue top-left, gold right, navy bottom-left) — `GlassBackdrop` in `mobile/src/ui/Glass.tsx`, on every `GlassScreen` and Home.
- Glass surfaces (`GlassFill` + `g.glass`): white 62%→32% vertical gradient, background blur on iOS/web (not Android), silver edge (bright top, cool bottom), soft navy shadow. Used by secondary buttons, icon buttons, document tiles, segmented controls.
- Master (primary) button: metallic gold gradient (`#F6E7BE → #E2C47F → #C99B4A → #A8782F`, top to bottom) with royal blue label `#14307F` — `master` in `mobile/src/theme.ts`.
- Frozen auth screens are untouched (they do not use these components).

**Flow changes:**
- Third audience "Newcomer services / خدمات الوافدين" on Home and as a third segment in Services. Shows: residency & visas (incl. residency fines), Emirates ID, notary, legal translation, attestation, company formation (`VISITOR_SERVICES` in `mobile/App.tsx`).
- Request wizard, step 1: individuals choose "resident" or "newcomer/visitor" (`fields['applicant-status']`, saved on the request; defaults to newcomer when opened from Newcomer services).
- Document sets (`CORE` in `mobile/src/request/RequestWizard.tsx`): resident = Emirates ID, passport, residence, Ejari, powers of attorney, bank statement, other; newcomer = passport, photo, visa only (optional service documents hidden); company = owner/signatory ID, passport, photo, residence, trade licence, MOA + addendum, notarized POA, other. Transaction-specific documents are added on top, de-duplicated by alias.
- Document tiles: two per row; an odd count makes the last tile full width; short labels (drop "copy", "recent", "Emirati" and conditions such as "if needed"); document-type icon left, upload arrow right; uploaded state = brand border, check badge, file name, preview/remove.
- Fixed crash: "Issue/Renew residency" referenced removed document `support` ("Unknown document"); all 319 action→document references now resolve.

**Questions for the reviewer (visual + type safety):**
- Overall look: consistency of glass, gold master button and backdrop across screens; contrast of royal blue on gold and of muted text on glass (WCAG AA).
- Any screen still using the old flat white / beige style or the previous blue master.
- `fields` is `Record<string,string>`: should `applicant-status` become a typed union on `ClientRequest`, and does the API accept/store it?
- `withCoreDocs` alias de-duplication: any service where a required document is hidden for newcomers.
- Android has no blur (gradient only): acceptable, or use `experimentalBlurMethod`?

## 8. Back office phase 1 — owner sign-in (7 Dec 2026, branch `feat/backoffice-phase2`)
- Daily sign-in is biometric only (passkey: fingerprint / Face ID / device unlock). Authenticator app, WhatsApp and first sign-in moved to a separate "can't use biometrics · first sign-in" screen (`dashboard/src/Login.tsx`).
- Login screen uses the approved identity (pearl backdrop, frosted glass card, gold master button, self-hosted Cairo under `font-src 'self'`). Screenshots: `docs/review/2026-12-07/`.
- First owner can only be created with `OWNER_SETUP_KEY` when that key is set (`api/src/staff.ts`), with a test.
- Last-resort recovery: `docs/OWNER_RECOVERY.md`, covered by an API test.
- Browser tests: `e2e-biometric` (now asserts no code tabs on the daily screen and recovery by authenticator), `e2e-dashboard`, `e2e-dashboard-rich`, `e2e-workflow` pass.
- Pre-existing, not caused here: `e2e-finance` and `e2e-customer-cycle` stop at the customer-app registration step (the helper looks for an old WhatsApp checkbox). `e2e-wa-code` needs a mock Meta setup and is outside the default run.

## 9. Back office phase 3 — owner home and operations (7 Dec 2026, branch `feat/backoffice-phase2`)
Design approved by the owner in writing ("ابدا 3") from Figma frame "Back office — Overview" (file MiMNeVFIdS1enOQBDrvH92, node 12:2).
- **Home** (`dashboard/src/Overview.tsx`): three sections. Operations: open stages counted per status (the list comes from `STATUSES`, which must equal the server's `REQUEST_STATUSES` — API test "dashboard contract"), new and completed today, follow-ups, **documents to review** (files the content check could not confirm) with *Accept* and *Ask for a copy*. Finance (owner/manager only): collected today and this month, issued quotes awaiting approval, unpaid invoices with outstanding amount and age, 30-day collection chart; integer fils shown as AED, days in `Asia/Dubai`. Sales (owner/manager only): new customers this month, requests by applicant (resident / visitor / not stated), top services.
- **Server** (`GET /staff/v1/overview`): adds `docReview`, `finance`, `sales` (the last two `null` for agents). `applicant-status` in request data must be `resident`, `visitor` or absent — anything else is `400 invalid_applicant_status` on create and update. `GET /staff/v1/requests?applicant=resident|visitor|unset`; each item carries `applicant`.
- **Request details**: every source file shows its check result (matches / needs review + reason / accepted by team / not checked) with an *Accept* button when it needs review; form answers show readable names from `dashboard/src/fieldLabels.generated.json` (exported from the app catalogue by `mobile/scripts/export-slots.mts`, checked in `npm test`); payment and delivery states are translated.
- **Look**: the approved identity (pearl backdrop, frosted glass with silver edge, Cairo) on every signed-in page.
- **Not in this phase**: period switch (day/week/month) and the "issue quote" button from the design (quotes are phase 4); upcoming renewals (no expiry data yet).
- Tests: API 139/139; browser `scripts/e2e-overview.cjs` (new), `e2e-dashboard`, `e2e-dashboard-rich`, `e2e-biometric` pass.

## 10. Back office phase 4 — quotes, invoices, VAT (7 Dec 2026, branch `feat/backoffice-phase2`)
- **State machine unchanged**: `draft → issued → accepted / superseded`; a decline is recorded as `superseded` + `declined_at` + `decline_reason` (migration 0016). An issued quote is frozen (triggers); a change is a new version.
- **VAT setting** (migration `0020_tax.sql`, `tax_settings` single row): `GET/PUT /staff/v1/settings/tax`. Only the owner may change it; TRN must be 15 digits (or empty = not registered); rate 0–25 % (default 5 %). Each change is audited with `before` and `after`. Dashboard page «الضريبة».
- **When it applies**: VAT is computed when a quote is *sent* (`vat_fils`, `vat_rate_bp`, `vat_trn` on the quote; `total_fils` then includes VAT), only on the company's own fees, never on government fees; half-fils rounded up. The customer approves that exact total; the invoice copies it.
- **Documents**: registered → «فاتورة ضريبية», subtotal, VAT line and the company TRN. Not registered → «فاتورة» and the sentence «الشركة غير مسجلة ضريبياً، ولم تُحتسب أي ضريبة» — never "0%". The app shows the same (VAT row + TRN, or the not-registered sentence).
- **Wrong invoice** (e.g. wrong TRN): cancel (void + credit note, existing) then `POST /staff/v1/invoices/:id/reissue` — a new invoice with a new number from the accepted quote and today's TRN. The amount cannot change there: if today's setting gives a different VAT, the answer is `409 amount_changed` and a new quote is needed.
- **Idempotent invoice**: accepting the same quote again returns the same invoice (`replay`), covered by a test.
- **e2e harness fixed** (customer registration, document tiles, stale preview server) — this exposed and fixed an app bug: every request was saved with `applicant-status` "draft"/"submitted".
- Tests: API 140/140 (new: VAT/TRN/reissue/replay); browser: `e2e-tax.cjs` (new), `e2e-finance`, `e2e-customer-cycle` pass again.

## 11. Fee paid in advance, fixed prices, MOHRE documents and fees (7 Dec 2026, branch `feat/backoffice-phase2`)
- **Owner's rule:** the Company fee is paid in advance; no work starts before it is verified. Moving a request from *submitted* to *review* now passes the payment gate (`payGate(…,'start')`); only the owner or a manager can override, with a reason (audited). The government fee stays separate and is checked at the authority step as before.
- **Fixed prices** (`mobile/src/servicePrices.ts` → exported to `api/src/prices.generated.json`, checked in `npm test`): 25 transactions that match items marked approved in the owner's file "TRUTHFUL1 Pricing and Commissions" exactly. Submitting such a request issues the quote and its invoice at once (with VAT if a TRN is set); the wizard's payment step shows the amount in AED with the US-dollar equivalent (fixed peg 3.6725, information only). Every other transaction is priced by the team after submission, and still no work before payment.
- **MOHRE (Ministry of Labour) services** (`labor-employment`, `work-permits`, `mohre-company-registration`): required documents now follow the MOHRE services directory (photo on white, passport valid 6+ months, MOHRE job offer signed by both parties, academic certificate for skill levels 1–5, professional licence, home-country ID for four nationalities, MOHRE contract, cancellation form, ICP establishment card, partners addendum, tenancy contract). The payment step shows MOHRE's published fees for the transaction (`mobile/src/govFees.ts`, information only, paid to the Ministry): work permit application 50; two-year permit 250 / 1,200 / 3,450 by establishment category; Ta'qeem 406; service-centre commission up to 72. MOHRE does not publish renewal amounts on the contract page, so none are shown there.
- Tests: API 141/141; app tests pass; browser suites pass (customer cycle, finance, workflow, overview).

## 12. Amer centre services, outside fees and document icons (7 Dec 2026, branch `feat/backoffice-phase2`)
- Sources: ameralthaki.ae/services, Amer visa price sheets, Al Adheed notary and court price sheets (read 7 Dec 2026).
- 28 new transactions (establishment card, PRO card, visit visa, golden visa, newborn residency, out-pass, ban removal, medical fitness, and more) with the documents Amer lists, translated into the six app languages.
- `mobile/src/govFees.ts`: outside fees per transaction, information only, paid to the authority or centre. The customer sees outside fees + our fee as one estimate; staff see the same on each request (`dashboard/src/pricing.generated.json`) and can add any amount as a quote line.
- `FEE_RATE` in `mobile/src/servicePrices.ts`: our estimated fee as a share of outside fees where no fixed fee exists. `null` until the owner sets it.
- Required documents are listed with small per-type icons (`mobile/src/ui/DocIcons.tsx`), replacing one repeated file icon.
- Browser tests updated for the payment gate: moving an unpaid request needs an owner reason (dashboard) or stays in "New" (board).

## 13. Phase A — owner-approved pricing and upload changes (7 Dec 2026)

- **Work permit amendments:** both catalogue entry points show AED 50 in federal fees and list the centre commission separately (up to AED 72 if the centre is used). The existing AED 150 minimum applies where there is no fixed company fee. [MOHRE service fees](https://mohre.gov.ae/en/services/modification-of-work-permits-employment-contracts-2022)
- **Ejari (owner correction):** AED 5,000 all in applies to company and commercial registration and renewal. Residential registration and renewal follow the normal 30% service fee with an AED 150 minimum below AED 500 in outside fees. The team quotes the residential transactions while the outside fee is unverified. Legal translation is AED 84 per page.
- **Request uploads:** each transaction keeps its own document requirements. «مستندات أخرى (اختياري)» is the single general optional tile where eligible. Older drafts keep their existing attachments visible, and the server still accepts the existing slot IDs.
- **Document review:** work-permit amendments request the signed MOHRE contract and offer academic and professional evidence where applicable. Emirates ID replacement requests the passport and allows an ID copy if available, including loss cases where that copy cannot be provided. Previous upload slots remain valid for existing drafts. [MOHRE requirements](https://mohre.gov.ae/en/services/modification-of-work-permits-employment-contracts-2022) · [Amer catalogue](https://ameralthaki.ae/services)
- **Source limits:** 87 catalogue transactions lack a recorded outside fee and stay with team pricing. The reference sheets are in [price sources](price-sources/README.md). Where the approved price sheets and service pages do not establish an exact document requirement, the team confirms the existing reference checklist before submission.

## 14. Phase B — customer account, request updates and mobile controls (7 Dec 2026)

- **Applicant status:** the existing `applicant-status` field is saved with the customer request and displayed in staff request details and the newcomer filter.
- **My Account:** Saved Documents lists attachments from the signed-in account's requests and published deliveries. The list handles loading, empty and retry states. Opening a file uses the existing authenticated download route.
- **Notifications:** the Home bell opens the in-app feed. Request status, pending quotes and missing documents link to the matching request. Updates refresh on resume and while Home, My Account or My Requests is open. The action badge counts items that need customer action.
- **Owner-approved surfaces:** the entry step's notice and applicant cards use the approved glass material. The circular tab-bar action uses its original design. The wide Start Request button on Service Details uses option 1 from the owner-approved Master Button reference: a royal blue body, white label and a gold circle containing a forward chevron. [Figma glass reference](https://www.figma.com/design/MiMNeVFIdS1enOQBDrvH92?node-id=11-2)
- **Verification boundary:** automated browser scenarios use phone-sized layouts and synthetic data. Physical Android back gestures, iPhone material and haptics still need a device pass.

### عرض أسعار المعاملات قبل الإرسال

تعرض تفاصيل الخدمة واختيار المعاملة رسوم الجهة وأتعاب التخليص كلًا على حدة من الجداول الحالية. تُعرض الحالات المتعددة كنطاق، ويظهر «يُسعّرها الفريق» عند غياب المبلغ. يبقى إيجاري الشامل مبلغًا واحدًا من دون تقسيم تقديري، وتبقى الترجمة القانونية 84 درهمًا للصفحة دون أتعاب إضافية.

## تجهيز إطلاق Android — 14 ديسمبر 2026

الكاميرا متاحة لمسار رفع المستند وإيصال الرسوم الحكومية. راجع [نتيجة فحص Google Play](GOOGLE-PLAY-RELEASE-CHECK-2026-12-14.md). [نصوص الخصوصية والشروط المقترحة](LEGAL-CAMERA-PAYMENT-DRAFT-2026-12-14.md) تحتاج اعتماد المالك ومراجعة محامٍ إماراتي قبل تفعيلها.

## حجوزات الموقع → إيميلات 24/25/29/28 (29 ديسمبر 2026)
- `scripts/booking-emails.gs` يقرأ تأكيدات Brevo في Gmail المالك ويرسلها إلى `POST /webhooks/booking` (سر `BOOKING_HOOK_SECRET`).
- يُرسل فقط لعميل له حساب ببريد مؤكد ونفس عنوان الحجز. غير منشور بعد؛ صيغة إيميل مكالمة الفيديو وإلغاء الموعد لم تُختبر.

## 1,000-user readiness (29 Dec 2026)
See [READINESS-1000-2026-12-29.md](READINESS-1000-2026-12-29.md) for the hardening changes, verified infrastructure, tests, and pending staging/backup gates. This is not a production load-test certification.

## Google Business prices in the app and website (1 Jan 2027, owner's decision)
- Fixed fee in every case, replacing the 33% rule (`mobile/src/servicePrices.ts`): residence renewal, residence cancellation, family residence, change of status and WPS registration AED 1,000; golden visa AED 2,500; visit visa and medical fitness AED 500. Attestation stays AED 1,350 inside the UAE and AED 2,350 outside.
- `/services` and `/ar/services` show a fee table built from the same export the server invoices from (`scripts/website-pricing.py`). Green, freelance, job seeker, multiple-entry and Schengen visas are priced on the website only; the app has no such transactions.
