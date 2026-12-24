# Privacy/Terms code map — TRUTHFUL PRO (2026-12-24.3 draft)

Maps each important sentence in `mobile/src/legal.ts` (TERMS 12 sections,
PRIVACY 18 sections, both version 2026-12-24.3) to the code that must make
it true. If code and sentence diverge, fix one of them before publishing —
do not publish a sentence the code does not support.

Evidence key: **[snapshot]** = file present in this local snapshot and
checked; **[audit]** = location from the prior code audit, file not in this
snapshot (several API modules were not copied; `api/src/index.ts` here is
an empty placeholder), so re-verify in the full repo before relying on it.

## Terms

| Sentence (short form) | Code location |
|---|---|
| §1 Private centre, not a government entity; official entity URLs listed, no affiliation/endorsement implied | Text only (`mobile/src/legal.ts` TERMS §1) **[snapshot]**; verify each URL resolves to the official site before publishing (see Decisions) |
| §3 Account by email/password, or Google/Apple; fingerprint/face sign-in on device | `api/src/social.ts` — Google/Apple ID-token verification (JWKS, issuer/audience/nonce), returns sub/email/name only **[snapshot]**; `clientPasskeys.ts`, `biometric.ts` **[audit]** |
| §4 Welcome/confirmation email, then invoice email, via email provider; invoices only to confirmed address; no uploaded documents in email | `api/src/mail.ts` — Brevo send path, confirmed-address gate, built-in HTML/Brevo templates **[snapshot]** |
| §5/§6 Fee in written quotation, paid in advance by transfer; gov fees paid by client directly via official link, no markup, company does not pay gov fees; no in-app payments | `finance.ts` — fees/quotation/invoice records **[audit]**; no payment SDK in `mobile/package.json` **[snapshot]** |
| §5/§6 Cancellation/refund terms are those in the written quotation before payment; gov fees refundable only by the authority; consumer rights preserved | `finance.ts` refund handling **[audit]** — **no policy is coded/stated yet; owner decision needed (below). Quotations must actually state the terms before payment or this sentence is false.** |
| §7 Uploaded documents used only for the transaction; deletion residuals (invoices/payment/finance/audit/consent) | Upload + deletion handlers in `api/src/index.ts` **[audit]**; `retention.ts` **[audit]** |
| §12 App-store terms; company/contact block (address, email, WhatsApp, phone) | Text only **[snapshot]**; licence/TRN deliberately omitted — decision below |

## Privacy

| Sentence (short form) | Code location |
|---|---|
| §1 Controller + address + privacy contacts | Text only **[snapshot]** |
| §2 Scope: app, website/forms, email/WhatsApp/phone; newsletter form hidden, no new subscriptions | `website/contact-us.html` (Framer page), `website/form-shim.js` **[snapshot]**; confirm newsletter form hidden on every page |
| §3(a) Name/email/mobile, password as irreversible fingerprint, request details, uploaded documents incl. sensitive/family/medical, payment proofs, consents | Account/request/upload/consent handlers in `api/src/index.ts` **[audit]**; password hashing in `api/src/security.ts` area **[snapshot: security.ts present, hashing not re-verified]** |
| §3(b) Website form fields incl. location/country-or-emirate **typed by the visitor** (no device location); WhatsApp/email messages | `website/contact-us.html` form + `website/form-shim.js` → Formspree, WhatsApp fallback with prefilled text **[snapshot]** |
| §3(c) Request status/history, quotations/invoices/receipts, automated file-check results, hashed-IP security logs, first-touch utm campaign tag on device attached to request | `finance.ts` **[audit]**; `api/src/scanner.ts` + `api/src/inspect.ts` + `api/src/docMatch.ts` **[snapshot]**; `mobile/src/attribution.ts` / `attributionInit.ts` (utm_source/utm_campaign parsing, first-touch) **[snapshot]** |
| §3(d) Profile photo/drafts/favourites/fingerprint/face stay on device, never reach us; passkey = credential ID, public key, device name, counter, transports stored | `biometric.ts` (on-device local authentication) **[audit]**; `clientPasskeys.ts` + server passkey records (credential ID/public key/device name/counter/transports) **[audit]**; `@simplewebauthn/server` in `api/package.json` **[snapshot]** |
| §3 Google/Apple only when offered and chosen; name/email/provider ID only | `api/src/social.ts` `socialConfigured()` gate + `verifyIdToken()` returning sub/email/name **[snapshot]** |
| §3(e)/§11 Website analytics (GTM/GA4, Brevo Web SDK) only after explicit cookie consent; reject/no-choice = tools off; no GTM noscript; app has no ads/analytics SDK, no cross-app tracking, no ATT | `website/contact-us.html` — GTM-57BHZC3C + Brevo present in page **[snapshot]**; consent gate must be verified live on every page (flag in PRIVACY-STORE-DECLARATIONS.md); no analytics/ads dependency in `mobile/package.json` **[snapshot]** |
| §3 No device location/contacts/microphone; camera/photo library only on user choice | `mobile/app.json` permissions + image/document picker usage **[snapshot: app.json present, permissions not re-audited here]** |
| §4 Legal bases; explicit consent for sensitive/family documents, withdrawable; no sale, no third-party ads/profiles | Consent capture/records in `api/src/index.ts` **[audit]** |
| §4 Automated file check may reject a file, does not decide the transaction, staff review via WhatsApp; OCR/text on scanner service, extracted text discarded, no external AI | `api/src/scanner.ts` (ClamAV verdict gate: only explicit "clean" is usable; production uploads blocked without scanner) **[snapshot]**; `api/src/inspect.ts` (`/inspect` PDF text/OCR on scanner service, text in memory, discarded) **[snapshot]**; `api/src/docMatch.ts` (document-type matching) **[snapshot]** |
| §5 Staff access by role: owner/manager all; agent assigned+unassigned; accountant finance only; two-step sign-in; document access logged | `staff.ts` `canSee`/role checks + audit log **[audit]**; roles `owner\|manager\|agent\|accountant` in `api/src/types.ts` **[snapshot]** |
| §5 App recipients: Cloudflare; scanner service (plaintext before sealing, host TBD); Brevo + Google Fonts in email; Meta WhatsApp client-initiated; Google/Apple sign-in; UAE authorities | `api/wrangler.toml` / Cloudflare bindings **[snapshot]**; `api/src/scanner.ts` `scannerFetch()` sends raw bytes to scanner service **[snapshot]**; `api/src/mail.ts` Brevo API + `fonts.googleapis.com` stylesheet in email HTML **[snapshot]**; `api/src/social.ts` **[snapshot]**; WhatsApp send path **[audit]** |
| §5 Website recipients: Framer host; Formspree forms; GTM/GA4 + Brevo Web SDK after consent; Meta WhatsApp | `website/contact-us.html` ("Made in Framer" generator, GTM-57BHZC3C, Brevo) **[snapshot]**; `website/form-shim.js` Formspree endpoint + WhatsApp fallback **[snapshot]** |
| §5 No WhatsApp Authentication templates, no Twilio, no SMS codes | `api/src/sms.ts` present in snapshot — **verify it is disabled/unused in production** or this sentence is false **[snapshot file, audit claim]** |
| §6/§7 TLS; documents/mobile/email encrypted with company keys before storage; rest in provider-encrypted DB; tokens in device secure store; malware scan; rate limits; encrypted backups; breach notification | `api/src/security.ts` (sessions/rate limits) **[snapshot]**; encryption/sealing + backup code in `api/src/index.ts` **[audit]**; `expo-secure-store` in `mobile/package.json` **[snapshot]** |
| §8 Retention: account while it exists; request/documents while carried out + legal/claims; quotations/invoices/receipts/payment per UAE commercial/tax law; website enquiries 12 months, currently report-only; newsletter until unsubscribe; codes minutes; security logs as needed | `retention.ts` **[audit]** — report-only website-enquiry step must stay matched to §8 wording until automatic deletion is activated |
| §8/§13 Deletion deletes profile/contact/documents/requests/sessions/passkeys/linked sign-ins immediately (in-app) or ≤30 days (web/email/WhatsApp); residuals = invoices/payment/finance/audit/security/consent records only, restricted | Deletion handler in `api/src/index.ts` **[audit]**; `website/delete-account.html` public instructions **[snapshot, updated to match]** |
| §9 Access/export/correct/delete/restrict/object/portability/withdraw; in-app Export + Delete; 30-day reply; UAE Data Office / EU authority complaint | Export + deletion endpoints in `api/src/index.ts` **[audit]** |
| §10 18+ only; family/minor documents on guardian authority + explicit consent | Age/consent capture in `api/src/index.ts` **[audit]** |
| §12 Material changes notified + re-consent; version shown; AR/EN authoritative, RU/ZH/FR/UR informational | `LEGAL_VERSION`/`PRIVACY_VERSION='2026-12-24.3'` in `mobile/src/legal.ts`; consent-version check in `api/src/index.ts` **[audit]**; `mobile/src/legalTranslations.ts` keyed by English, guarded by `mobile/scripts/test-legal-translations.mts` **[snapshot]** |
| §14 Transfers outside UAE/EU to §5 providers incl. scanner, Framer, Google Fonts; no non-UAE government sharing; PDPL/GDPR safeguards | Provider list above; contracts/SCCs are paperwork, not code — verify with each processor |
| §15 EU/EEA: GDPR Art. 6/9 bases, objection, local authority, transfer to UAE authorities at client's request | Text only; Art. 27 representative decision below |

## Decisions needed (owner / legal) — do not publish around these

1. **Refund/cancellation policy (Terms §5/§6).** Current draft invents
   nothing: terms in the written quotation before payment + gov fees
   refundable only by the authority + consumer rights preserved. Options:
   (a) keep quotation-by-quotation (quotations must then state terms
   every time); (b) fixed policy, e.g. full refund of service fee before
   work starts, pro-rata/earned-fee after stages completed, no refund
   after submission to authority; (c) fixed cancellation fee / cooling-off
   window. Whichever is chosen, align `finance.ts`, quotation template
   and support scripts, then state it in Terms and bump the version.
2. **Scanner host identity (Privacy §5/§14).** Name the scanner
   service host/processor, its region, contract/DPA and plaintext/OCR
   no-retention; replace the "to be named" placeholder before publishing.
   Until then the policy is a draft and must not be presented as adopted.
3. **Trade licence number / TRN.** Decide whether to publish them in
   Terms §12 / Privacy §1; not invented in this draft.
4. **Official-entity URLs (Terms §1).** Verify Amer (via
   https://gdrfad.gov.ae), Tas-heel/MOHRE, Dubai Police, Dubai Courts,
   ICP and UAE Data Office (https://uaedataoffice.gov.ae) resolve to the
   official sites; swap in a dedicated Amer/Tas-heel URL if the owner
   prefers one.
5. **Adoption + re-consent.** 2026-12-24.3 is a draft: owner approval,
   UAE-licensed lawyer review, then publish app + website + dashboard
   pages together and trigger re-consent for existing users.
6. **GDPR Art. 27 EU representative** if EU/EEA clients are targeted
   regularly; processor transfer safeguards (SCCs) to verify.
7. **Retention automation.** Activate automatic deletion of >12-month
   website enquiries (and Formspree/Brevo settings), or keep §8
   report-only wording.
8. **Cookie gate + GTM contents.** Confirm consent gate live on every
   website page and GTM container holds GA4 only.
9. **`api/src/sms.ts`** — confirm no Twilio/SMS or WhatsApp
   Authentication-template path is enabled in production.
10. **Attribution** — keep first-touch utm measurement (disclosed) or
    remove it from app + website form.

## Update 2026-12-24.3 — complete agreements code map (draft PR #4)

| Agreement / claim | Code / artefact |
|---|---|
| All six agreements, 6 languages, version 2026-12-24.3 | `mobile/src/legal.ts` (`LEGAL_DOCS`: TERMS 18, PRIVACY 18, COOKIES 6, REFUND 9, DATA_PROCESSING 6, ACCEPTABLE_USE 7 sections) + `mobile/src/legalTranslations.ts` (142 keys, 0 orphans) |
| Translation completeness + orphan guard | `mobile/scripts/test-legal-translations.mts` (in `mobile` npm test) |
| Generated ar/en pages, dashboard + website; 6-language markdown | `mobile/scripts/export-legal-pages.mts` → `dashboard/public/legal/*.html`, `website/{terms,privacy,cookies,refund,data-processing,acceptable-use}.html`, `docs/legal/*.md` |
| Website footer legal links (6 docs, 6 languages) | `website/legal-links.js` |
| Official legal sources + clause mapping | `docs/LEGAL-SOURCES.md` |
| Terms §§13–18 pre-contract breakdown, refund stages summary, re-performance, DET complaints/no mandatory arbitration <AED 50k, e-acceptance record, marketing opt-in | Text; quotation template + consent record (version/hash/timestamp) must match before publishing — verify consent logging stores hash/version reference |
| Refund stages (100% pre-work; ≤25% earned cap after review/preparation; unearned after submission; gov pass-through; company-fault override; 30d+2 reminders; 7–14 business days original method) | **Proposal for owner adoption** — align `api/src/finance.ts`/cancellation calc, quotation template, credit-note flow before it takes effect |
| Cookie Policy consent gate | Website gate must be live on every page before publishing; verify GTM container tags + cookie names/durations |
| Data Processing subprocessors (Cloudflare, scanner, Brevo/Google Fonts, Meta WhatsApp client-initiated, Google/Apple sign-in, Framer, Formspree, consent-only GTM/GA4/Brevo SDK) | Same code paths as Privacy §5 rows above; scanner host/region still to name |
| Acceptable Use cybercrime prohibitions/enforcement | Text; moderation/suspension + evidence-preservation process to operate as written |

### Minimal remaining owner decisions
1. Adopt/amend Refund Policy (stages, 25% cap, 7–14 business days).
2. Trade licence number / TRN publication.
3. Scanner host name/region/DPA.
4. GDPR Art. 27 representative (+ SCC/cookie-duration verification).
