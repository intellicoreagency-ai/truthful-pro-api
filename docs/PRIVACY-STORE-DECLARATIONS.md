# Privacy declarations mapping — TRUTHFUL PRO (proposal, 2026-12-24.3)

Source of truth: `mobile/src/legal.ts` PRIVACY (15 sections) and TERMS
(18 sections), both version 2026-12-24.3 (draft, re-consent on adoption),
mirrored in `website/privacy.html`, `dashboard/public/legal/privacy.html`
and `dashboard/public/legal/terms.html`. Fill the store consoles from this
table so the declarations match the policy in substance. Do not publish
until the owner approves and the flags at the bottom are resolved.
Sentence-to-code evidence: `docs/PRIVACY-CODE-MAP.md`.

## Facts the declarations must state

- Controller: Truthful Clearance Services LLC, Al Qusais Plaza, Al Qusais
  Industrial Area 2, Dubai, UAE. (Trade licence number / TRN: **owner
  decision needed** — not stated in the policy; do not invent.)
- Privacy contact: support@truthfulclearance.com; WhatsApp +971 58 514 4005;
  phone +971 52 594 9522.
- No sale of personal data. No sharing for third-party advertising and no
  advertising profiles. Government sharing only with UAE
  government/official bodies for the client's transaction.
- **App recipients:** Cloudflare (hosting/DB/encrypted storage); document
  scanner service (virus scan + OCR/text reading — file sent in readable
  form before sealing/encryption for storage, extracted text discarded;
  **scanner host to be named — owner decision needed before publication**);
  Brevo (account email/invoices; email fonts load from Google Fonts when
  the mail app loads them); Meta WhatsApp (client-initiated conversations
  only, including a verification code the client requests in that
  conversation — no WhatsApp Authentication-template messages, no Twilio,
  no SMS verification codes); Google/Apple sign-in only when offered and
  chosen (name + email + provider account ID only).
- **Website recipients:** Framer (website host); Formspree (contact forms);
  Google Tag Manager / Google Analytics 4 and Brevo Web SDK **only after
  explicit cookie consent**; Meta WhatsApp if the visitor messages us.
- Staff access (not a store field, but must match support answers):
  owner/manager = all requests; agent = assigned + unassigned; accountant
  = finance records only, not documents; two-step sign-in; document
  access logged.
- Passkeys: credential ID, public key, device name, signature counter and
  transports are stored server-side. Fingerprint/face (biometric) checks
  happen on device; biometric data never reach us — declare **no**
  biometric data collected.
- Location: **no device location** is collected (no GPS/coarse/fine
  location permission). The only "location" is free text the visitor types
  into the website contact form (location + country/emirate), i.e.
  self-reported form text — declare Location = **No** in both stores and
  do not map the form field to a location data type.
- Health/medical: no health data type is collected as such (no HealthKit /
  Health Connect, no health SDK). Medical documents a client chooses to
  upload are **user documents / sensitive info inside documents** (see
  tables), not a Health & Fitness collection.
- Website cookies/analytics: GTM (GTM-57BHZC3C), its GA4 tags and the Brevo
  Web SDK load only after explicit consent; "Reject" is as prominent and
  easy as "Accept"; rejecting or making no choice keeps them off; the
  choice can be changed/withdrawn via the "Cookie settings" link; there is
  no GTM <noscript> iframe. Website-only — no analytics/ads SDK in the app.
- Newsletter: the sign-up form is currently hidden; no new newsletter
  subscriptions are collected through the website (earlier subscribers may
  unsubscribe).
- Retention: the 12-month period applies only to website contact-form
  enquiries that do not become a transaction (12 months after last
  contact); it does not apply to app requests or to quotations/invoices/
  receipts/payment records. Currently report-only: enquiries older than
  12 months are identified/reported, automatic deletion is not yet in
  operation (policy section 8 says so).
- Account deletion (in-app My Account → Security & Privacy → Delete my
  account, immediate; web truthfulclearance.com/delete-account, within
  30 days) deletes profile, contact details, documents, requests,
  sessions, passkeys and linked sign-in methods. Residuals retained only
  where legally required or for security/claims, access-restricted:
  invoices, payment/finance records, audit/security logs, consent records.
  This is **partial deletion** for Play purposes (see below), not
  "all data deleted".
- Automated file check (malware + document-type, OCR/text on the scanner
  service, extracted text discarded, no external AI service) may reject a
  file; it does not decide the transaction; staff review on WhatsApp
  +971 58 514 4005.
- Encryption in transit (TLS) and at rest (company-key encryption of
  documents/mobile/email; provider-encrypted databases). Note the scanner
  receives the file in readable form before sealing — do not claim
  end-to-end encryption.
- Refunds (Terms §5/§6): cancellation/refund terms are those in the
  written quotation before payment; government fees refundable only by
  the authority; consumer rights preserved. No fixed refund policy is
  stated — **owner decision needed** (options in PRIVACY-CODE-MAP.md)
  before any store/support copy promises one.

## Google Play — Data Safety

"Shared" below follows Play's definition: transfer to a third party.
Service providers processing solely on our behalf under contract
(Cloudflare, Brevo, scanner service, Framer/Formspree for the website)
are **not** "shared" in Play's sense; UAE government bodies receiving
documents for the transaction **are** third-party sharing and must be
declared as shared. Google/Apple as sign-in providers receive the
authentication exchange; declare per the rows below and re-check against
Play's current service-provider guidance at submission.

| Data type | Collected | Shared (Play sense) | Purpose / notes |
|---|---|---|---|
| Name, email, phone | Yes — required for account | UAE gov bodies as needed for the transaction; processors not "shared" | Account management, transaction, contact |
| User IDs (account ID, Google/Apple provider ID) | Yes | No (processors only) | Account/sign-in. Google/Apple sign-in is **optional** (email/password also offered; social only when offered) — mark collection optional where the form allows |
| Documents/files (passport, Emirates ID, residence, licences, contracts, family docs, incl. any medical/financial/legal documents uploaded) | Yes | **Yes — UAE gov/official bodies for the transaction**; Cloudflare/scanner are processors | Transaction. Sensitive contents (ID numbers, DOB, nationality, medical/financial content) ride inside documents; there is no separate Health data type |
| Financial info — payment proofs, invoices, quotations (no card/bank data collected in app; gov fees paid by client directly to authority) | Yes | No (Brevo sends invoices as processor) | Billing/records. Declare under Financial info → "Other financial info" / purchase history as applicable; **not** payment-card data |
| Messages (WhatsApp/email/form enquiries) + Customer support content | Yes | Meta/Formspree are processors/channels the user initiates; gov bodies only if part of transaction | Contact/support |
| App activity / security logs (hashed IP, event times, sign-in attempts, campaign-source tag utm_source) | Yes | No (Cloudflare processor) | Security, fraud prevention, channel measurement |
| Passkey credential ID/public key/device name/counter/transports | Yes | No | Account security (declare under User IDs / device or other IDs as Play directs at submission) |
| Location (precise/approximate), contacts, audio, health & fitness, advertising ID, biometric data | **No** | No | Form "location" is self-reported text, not device location; medical uploads are documents above |

Declare: encrypted in transit = yes; account deletion = in-app +
truthfulclearance.com/delete-account; **partial deletion**: users can
request deletion of some data without deleting the account (policy §13),
and the residuals listed above are retained as legally
required/for security — answer Play's deletion questions accordingly, do
not claim every record is erased. Data not sold; no data shared for
advertising. Privacy policy URL: the published /privacy page.

## Apple — App Privacy (nutrition labels)

All types below are **linked to the user** (account-based service);
**none** is used to track the user; no ATT prompt. Purpose for every type
is **App Functionality** unless noted; do not add Advertising,
Third-Party Marketing, Product Personalisation or Analytics purposes for
the app (website GA4/Brevo is not app data).

| Apple data type | Collected | Linked | Purpose |
|---|---|---|---|
| Contact Info — name, email, phone | Yes | Linked | App Functionality (account, transaction, support) |
| Identifiers — user ID (account + Google/Apple provider ID; passkey credential ID) | Yes | Linked | App Functionality (sign-in/security) |
| User Content — documents/photos/files uploaded, messages, payment proofs | Yes | Linked | App Functionality (transaction); messages also Customer Support |
| Sensitive Info — ID numbers, DOB, nationality and any medical/financial/legal content inside uploaded documents | Yes (inside documents) | Linked | App Functionality (transaction only) |
| Financial Info — invoices, quotations, payment proofs (no card data) | Yes | Linked | App Functionality (billing/records) |
| Customer Support — WhatsApp/email/form enquiries and support messages | Yes | Linked | App Functionality / Customer Support |
| Diagnostics / Usage Data — security logs (hashed IP, event times, sign-in attempts), campaign-source tag | Yes | Linked | App Functionality (security/fraud prevention; channel measurement) |
| Location, Contacts, Health & Fitness, Audio, Browsing/Search History, Advertising data, biometric data | **No** | — | Form location text is user content, not Location; medical uploads are User Content/Sensitive Info, not Health & Fitness |

- Data **not linked** to the user: none claimed — everything above is
  account-linked; do not move security logs or the campaign tag to
  "not linked" unless engineering confirms they are stored unlinkably.
- Sign in with Apple offered alongside Google when social sign-in is
  offered (Guideline 4.8); account deletion in-app (5.1.1(v)); privacy
  policy URL + support contact as above.
- Third parties provide the same or equal protection (policy section 5).

## Meta (app dashboard / WhatsApp)

- Privacy policy URL: published /privacy page.
- User data deletion instructions URL: truthfulclearance.com/delete-account
  (policy section 13 also covers data received via Meta).
- Contact email: support@truthfulclearance.com.
- WhatsApp use: client-initiated contact only, including a verification
  code the client requests in a conversation they started. No WhatsApp
  Authentication-template messages, no Twilio/SMS codes, no marketing
  messages without opt-in.

## Flags — resolve before publishing (code vs policy)

1. **Scanner host unnamed** in policy §5/§14 (placeholder wording is in
   the draft). Name the host/processor and confirm its contract, region
   and no-retention of plaintext/OCR text before publishing.
2. **Refund/cancellation policy undecided**: Terms §5/§6 now point to the
   written quotation. Owner to pick a policy (options in
   PRIVACY-CODE-MAP.md) and make quotations actually state it before
   payment; only then consider stating it in Terms.
3. **Trade licence number / TRN** not stated anywhere — owner decision
   whether to publish them in Terms §12 / Privacy §1.
4. Cookie gate must actually be live before this policy is published:
   GTM (GTM-57BHZC3C), its GA4 tags and the Brevo Web SDK load only after
   explicit consent, "Reject" equal to "Accept", a working "Cookie
   settings" change/withdraw link, and no GTM <noscript> iframe — on
   every website page, not only `website/contact-us.html`. Verify the GTM
   container contains no tags beyond GA4 (any extra tag/purpose must be
   listed in section 11), and that nothing fires before consent / after
   rejection or withdrawal. The app itself has no such SDK.
5. First-touch campaign attribution (`mobile/src/attribution*.ts`, utm tag
   stored on device, attached to requests) and the hidden utm fields in
   the website form are disclosed (sections 3/4/11) — keep them only if
   the owner wants channel measurement.
6. WhatsApp verification is client-initiated only: confirm no
   Authentication template is configured/sent and no Twilio/SMS code path
   is enabled in production, matching sections 5/14.
7. Newsletter sign-up form is hidden: confirm it is hidden on every page
   and no new subscriptions are collected; earlier subscribers'
   unsubscribe handling must still work.
8. Website-enquiry retention (section 8) is report-only: enquiries older
   than 12 months (not converted; app requests and invoices excluded) are
   identified/reported but not yet automatically deleted. Activate
   deletion (and match Formspree/Brevo retention settings) before
   publishing, or keep the report-only wording in section 8.
9. EU/EEA clients: GDPR Art. 27 EU representative may be required if EU
   clients are targeted regularly; none is named in the policy. Owner/
   legal to decide. Transfer safeguards (SCCs etc.) with processors to be
   verified.
10. Formspree failure fallback (`website/form-shim.js`) opens WhatsApp
    with the full form text prefilled — user-visible, but confirm this is
    wanted.
11. Verify the official-entity URLs added to Terms §1 resolve to the
    official sites (in particular UAE Data Office
    https://uaedataoffice.gov.ae and Amer via https://gdrfad.gov.ae)
    before publishing.
12. Store console values were not inspected; verify Play Data Safety,
    App Store Connect labels and Meta dashboard against this file before
    release, including Play's current service-provider vs "shared"
    guidance and the passkey-ID data-type mapping.

## Update 2026-12-24.3 — complete agreements (draft PR #4)

Six agreements, all version 2026-12-24.3, ar/en authoritative +
ru/zh/fr/ur same meaning (142 keys, test-legal-translations passes):
Terms (18 sections), Privacy (18), Cookie Policy (6), Refund &
Cancellation Policy (9, **proposal for owner adoption**), Data
Processing & Subprocessors (6), Acceptable Use (7). Generated pages:
`dashboard/public/legal/<slug>.html` and `website/<slug>.html` for
terms/privacy/cookies/refund/data-processing/acceptable-use, plus
full six-language texts in `docs/legal/<slug>.md`; website footer
links added in `website/legal-links.js`. Sources: `docs/LEGAL-SOURCES.md`
(official URLs only).

Store-declaration impact: none of the data types, purposes, sharing or
tracking answers change. Privacy §4 no longer copies a general
legitimate-interests basis for UAE PDPL (GDPR Art. 6(1)(f) named only
for EU/EEA); §§16–18 add separate/provable consent + marketing opt-in,
processor-instruction/subprocessor list, and breach notice without
undue delay (72h = policy target in UAE, GDPR period for EU).
Cookie Policy restates the consent gate (GTM/GA4/Brevo Web SDK blocked
before opt-in, equal Reject, "Cookie settings" withdrawal, no
`<noscript>` iframe) — website only, app labels unchanged.
Refund/Acceptable-Use/Data-Processing pages are consumer/contract
documents, not store privacy declarations; do not submit the refund
proposal to a store console as adopted policy until the owner adopts it.
