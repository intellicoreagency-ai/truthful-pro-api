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
- No sale of personal data. No sharing for advertising/marketing. Government
  sharing only with UAE government/official bodies for the client's
  transaction. Processors only: Cloudflare (hosting/DB/encrypted storage),
  Brevo (account email/invoices/newsletter), Formspree (website forms),
  Twilio (SMS verification code), Meta WhatsApp (contact / sign-in code),
  Google & Apple (sign-in, name + email + provider ID only).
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
- WhatsApp use: client-initiated contact and, where configured, authentication
  template codes; no marketing messages without opt-in.

## Flags — resolve before publishing (code vs policy)

1. Website code (`website/contact-us.html` and likely other Framer pages)
   loads Google Tag Manager (GTM-57BHZC3C) and the Brevo Web SDK. These may
   set cookies and collect device/browsing data, contradicting a "no
   analytics/tracking" claim for the website. Policy section 11 carries a
   bracketed warning: remove them, or add prior consent for non-essential
   cookies and list every tag/purpose. The app itself has no such SDK.
2. First-touch campaign attribution (`mobile/src/attribution*.ts`, utm tag
   stored on device, attached to requests) and the hidden utm fields in the
   website form are now disclosed (sections 3/4/11) — keep them only if the
   owner wants channel measurement.
3. Twilio SMS OTP and Meta WhatsApp OTP are now named processors; confirm
   which are actually enabled in production and drop any that are not.
4. Newsletter signup (Formspree form + Brevo) is marketing by consent;
   confirm double opt-in/unsubscribe handling before relying on section 4.
5. Contact-form retention "12 months after last contact" (section 8) is a
   proposal — owner to confirm, and to confirm Formspree/Brevo retention
   settings match it.
6. EU/EEA clients: GDPR Art. 27 EU representative may be required if EU
   clients are targeted regularly; none is named in the policy. Owner/legal
   to decide. Transfer safeguards (SCCs etc.) with processors to be verified.
7. Formspree failure fallback (`website/form-shim.js`) opens WhatsApp with
   the full form text prefilled — user-visible, but confirm this is wanted.
8. Store console values were not inspected; verify Play Data Safety, App
   Store Connect labels and Meta dashboard against this file before release.
