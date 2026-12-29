export interface Env {
  DB: D1Database
  DOCS: R2Bucket
  ENVIRONMENT: string
  OTP_TTL_SECONDS?: string
  PEPPER: string
  DATA_KEY: string
  DEV_OTP_ECHO?: string         // local tests only: echoes the customer OTP code; ignored in production/staging (no SMS/template delivery exists)
  ALLOWED_ORIGINS?: string
  OWNER_SETUP_KEY?: string      // secret, 24+ random chars: lets the owner enrol their authenticator app once
  WEBAUTHN_RP_ID?: string       // e.g. ops.example.com (defaults to the request host)
  WEBAUTHN_ORIGINS?: string     // e.g. https://ops.example.com (comma separated; defaults to the request origin)
  CLIENT_WEBAUTHN_RP_ID?: string   // client passkeys, separate from staff: e.g. app.truthfulclearance.com (required in production/staging, no host fallback)
  CLIENT_WEBAUTHN_ORIGINS?: string // e.g. https://app.truthfulclearance.com (comma separated; required in production/staging)
  SCANNER_SERVICE?: Fetcher     // private Worker service binding, configured in staging after verification
  SCANNER_URL?: string          // https endpoint of the ClamAV service (secret-ish: keep as a Worker secret)
  SCANNER_TOKEN?: string        // bearer token for that service (Worker secret)
  SCANNER_MODE?: string         // 'fake-test' enables the explicit test scanner (ignored in production); anything else = no scanner
  INSPECT_MODE?: string         // 'ocr-http' = read document text on our scanner service (/inspect); 'fake-test' for tests; else no reading (uploads go to review)
  REQUIRE_VERIFIED_DOCUMENTS?: string // opt-in after the staging scanner and clients are ready
  INSPECT_URL?: string          // optional; defaults to SCANNER_URL with /scan replaced by /inspect
  GOV_PAY_HOSTS?: string        // extra allowed suffixes for official payment links, e.g. ".rta.ae,.dubaipolice.gov.ae" (default: .gov.ae)
  EMAIL_MODE?: string           // 'brevo' sends real email (needs BREVO_API_KEY + EMAIL_FROM); 'capture' is tests only; otherwise nothing is sent
  BREVO_API_KEY?: string        // secret
  EMAIL_FROM?: string           // a sender address verified in Brevo
  EMAIL_FROM_NAME?: string
  EMAIL_TEMPLATE_WELCOME?: string // optional Brevo transactional template id (welcome + confirm); params: confirm_url
  EMAIL_TEMPLATE_INVOICE?: string // optional Brevo transactional template id (invoice); params: invoice_number, amount, request_title_ar/en, payment_note, is_test
  GOOGLE_CLIENT_IDS?: string    // comma separated OAuth client ids (Web, Android, iOS); public identifiers, not secrets
  APPLE_CLIENT_IDS?: string     // comma separated Apple Services ID / bundle id
  APP_URL?: string              // link used in journey emails (the web app), default the website
  EMAIL_TEMPLATES?: string      // optional JSON overrides {"welcome":{"ar":679,...},...}: Brevo template id per journey step/language; defaults are built in (34 steps x 6 languages = ids 679-882, see emailJourney.ts)
  EMAIL_JOURNEY_TEMPLATES?: string // 'off' forces built-in HTML instead of the Brevo journey templates (rollback switch)
  APP_DOWNLOAD_URL?: string     // download link for the welcome email; defaults to APP_URL
  REVIEW_URL?: string           // review link for step 22; defaults to the app request page
  BOOKING_URL?: string          // booking link for steps 32/34; defaults to truthfulclearance.com/book
  PUBLIC_BASE_URL?: string      // e.g. https://api.example.com (used in the email confirmation link)
  COMPANY_PAYMENT_NOTE?: string // optional bank details / instructions shown in the invoice email
  COMPANY_IBAN?: string; COMPANY_BANK_NAME?: string; COMPANY_ACCOUNT_NAME?: string // shown to customers for the fee transfer (Worker vars)
  COMPANY_NAME_AR?: string
  COMPANY_NAME_EN?: string
  OWNER_PHONE?: string          // E.164; the first sign-in with this number creates the owner account
  WA_BUSINESS_NUMBER?: string   // digits only, e.g. 9715XXXXXXXX
  BOOKING_HOOK_SECRET?: string  // shared with scripts/booking-emails.gs; unset = endpoint off
  WA_APP_SECRET?: string        // Meta app secret (signs webhooks)
  WA_VERIFY_TOKEN?: string      // any random string you also enter in Meta's webhook setup
  WA_TOKEN?: string             // optional: lets us send a free confirmation reply
  WA_PHONE_NUMBER_ID?: string   // optional, needed with WA_TOKEN
  STAGING_TESTER_PHONES?: string // STAGING ONLY: comma-separated E.164 numbers that may confirm sign-in without WhatsApp (ignored unless ENVIRONMENT=staging)
  WA_GRAPH_BASE?: string        // defaults to https://graph.facebook.com/v21.0 (override only for local tests)
}
export type Vars = { userId: string; sessionId: string; staffId: string; staffRole: 'owner' | 'manager' | 'agent' | 'accountant' }
