# Privacy declarations mapping — TRUTHFUL PRO (proposal, 2026-12-24)

Source of truth: `mobile/src/legal.ts` PRIVACY (15 sections, version 2026-12-24),
mirrored in `website/privacy.html` and `dashboard/public/legal/privacy.html`.
Fill the store consoles from this table so the declarations match the policy
word for word in substance. Do not publish until the owner approves and the
flags at the bottom are resolved.

## Facts the declarations must state

- Controller: Truthful Clearance Services LLC, Dubai, UAE.
- Privacy contact: support@truthfulclearance.com; WhatsApp +971585144005;
  phone +971525949522.
- No sale of personal data. No sharing for third-party advertising and no
  advertising profiles. Government sharing only with UAE
  government/official bodies for the client's transaction. Processors only:
  Cloudflare (hosting/DB/encrypted storage), Brevo (account email/invoices;
  Web SDK on the website only after explicit cookie consent), Formspree
  (website contact forms), Meta WhatsApp (client-initiated conversations
  only, including a verification code the client requests in that
  conversation — no WhatsApp Authentication-template messages, no Twilio,
  no SMS verification codes), Google (Google Tag Manager / Google
  Analytics 4 on the website only after explicit cookie consent; sign-in),
  Apple (sign-in; Google/Apple sign-in = name + email + provider ID only).
- Website cookies/analytics: Google Tag Manager, the Google Analytics 4
  tags loaded through it and the Brevo Web SDK load only after explicit
  consent in the cookie banner; "Reject" is as prominent and easy as
  "Accept"; rejecting or making no choice keeps them off; the choice can
  be changed/withdrawn via the "Cookie settings" link; there is no Google
  Tag Manager <noscript> iframe. This is website-only — it does not change
  the app declarations below (no analytics/ads SDK in the app).
- Newsletter: the sign-up form is currently hidden; no new newsletter
  subscriptions are collected through the website (earlier subscribers may
  unsubscribe).
- Retention: the 12-month period applies only to website contact-form
  enquiries that do not become a transaction (12 months after last
  contact); it does not apply to app requests or to quotations/invoices/
  receipts/payment records. Currently report-only: enquiries older than
  12 months are identified/reported, automatic deletion is not yet in
  operation (policy section 8 says so).
- No advertising or third-party analytics SDK in the app; no cross-app
  tracking; no location, contacts or microphone. Camera/photo library only
  on user choice. Biometrics stay on device; passkey = public key only.
- Automated file check (malware + document-type, OCR/text in server memory,
  extracted text discarded, no external AI service) may reject a file; it
  does not decide the transaction; staff review on WhatsApp +971 58 514 4005.
- In-app account deletion (My Account → Security & Privacy → Delete my
  account), immediate; web route truthfulclearance.com/delete-account,
  completed within 30 days. Invoices/payment records kept only as UAE
  commercial/tax law requires.
- Encryption in transit (TLS) and at rest (company-key encryption of
  documents/mobile/email; provider-encrypted databases).

## Google Play — Data Safety

| Data type | Collected | Shared | Purpose |
|---|---|---|---|
| Name, email, phone | Yes | Processors + UAE gov bodies as needed | Account, transaction, contact |
| User IDs (account, Google/Apple provider ID) | Yes | Processors | Account/sign-in |
| Documents/files (passport, Emirates ID, residence, licences, contracts, family docs) | Yes | UAE gov bodies for the transaction; Cloudflare storage | Transaction |
| Financial info (payment proofs/invoices; no card data in app) | Yes | Processors (Brevo invoices) | Billing/records |
| Messages (WhatsApp/email/form enquiries) | Yes | Meta/Formspree/Brevo as applicable | Contact/support |
| App activity / security logs (hashed IP, event times, sign-in attempts, campaign-source tag) | Yes | Cloudflare | Security, fraud prevention, channel measurement |
| Location, contacts, audio, health (as a data type), advertising ID | No | No | — (medical documents, if uploaded, are user documents above) |

Declare: encrypted in transit = yes; deletion request mechanism = in-app +
truthfulclearance.com/delete-account; data not sold; no data shared for
advertising. Privacy policy URL: the published /privacy page.

## Apple — App Privacy (nutrition labels)

- Data linked to the user: contact info (name, email, phone), identifiers
  (account/provider ID), user content (documents, messages, payment proofs),
  sensitive info contained in uploaded documents, diagnostics/security logs.
- Data used to track the user: none. No ATT prompt (no tracking).
- Purposes: app functionality, account management, security/fraud prevention.
  Not advertising, not third-party marketing, not product personalisation.
- Sign in with Apple offered alongside Google (Guideline 4.8); account
  deletion in-app (5.1.1(v)); privacy policy URL + support contact as above.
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

1. Cookie gate must actually be live before this policy is published:
   Google Tag Manager (GTM-57BHZC3C), its Google Analytics 4 tags and the
   Brevo Web SDK load only after explicit consent, "Reject" equal to
   "Accept", a working "Cookie settings" change/withdraw link, and no GTM
   <noscript> iframe — on every website page, not only
   `website/contact-us.html`. Verify the GTM container contains no tags
   beyond GA4 (any extra tag/purpose must be listed in section 11), and
   that nothing fires before consent / after rejection or withdrawal.
   The app itself has no such SDK.
2. First-touch campaign attribution (`mobile/src/attribution*.ts`, utm tag
   stored on device, attached to requests) and the hidden utm fields in the
   website form are now disclosed (sections 3/4/11) — keep them only if the
   owner wants channel measurement.
3. WhatsApp verification is client-initiated only: confirm no
   Authentication template is configured/sent and no Twilio/SMS code path
   is enabled in production, matching sections 5/14.
4. Newsletter sign-up form is hidden: confirm it is hidden on every page
   and no new subscriptions are collected; earlier subscribers'
   unsubscribe handling must still work.
5. Website-enquiry retention (section 8) is report-only: enquiries older
   than 12 months (not converted; app requests and invoices excluded) are
   identified/reported but not yet automatically deleted. Activate
   deletion (and match Formspree/Brevo retention settings) before
   publishing, or keep the report-only wording in section 8.
6. EU/EEA clients: GDPR Art. 27 EU representative may be required if EU
   clients are targeted regularly; none is named in the policy. Owner/legal
   to decide. Transfer safeguards (SCCs etc.) with processors to be verified.
7. Formspree failure fallback (`website/form-shim.js`) opens WhatsApp with
   the full form text prefilled — user-visible, but confirm this is wanted.
8. Store console values were not inspected; verify Play Data Safety, App
   Store Connect labels and Meta dashboard against this file before release.
