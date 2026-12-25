# Brevo email journey — server wiring

Templates: 20 steps × 6 languages (ar/en/ur/fr/ru/zh), Brevo IDs **190–309**, created
2026-12-25 and **inactive**. Map: `api/src/brevoTemplates.ts`.

**Nothing sends from Brevo templates until both happen:** (1) the owner activates the
templates in Brevo, (2) `BREVO_JOURNEY_ENABLED=true` is set on the Worker. Until then
`EMAIL_MODE=brevo` keeps sending the built-in HTML, and staging email stays off.
Merging this PR alone changes no client email.

## Triggers, waits, exits, dedupe

All journey mail goes through `email_outbox`: queued until the address is confirmed
(welcome + confirm-reminder excepted), deduped by the unique index
`(user_id, kind, ref_id)` with a stable event key, retried by the cron `flushAll`
(max 6 attempts), and re-checked against its exit condition at send time — a stale
queued email is marked `skipped`, never sent.

| Step | Trigger | Wait | Exit at send time |
|---|---|---|---|
| S1-01 welcome | email set / change requested | — | — |
| S1-02 confirm-reminder | same | 24h | confirmed, or pending changed |
| S1-03 confirmed | confirmation link used | — | — |
| S1-04 code | password reset | — | **built-in HTML only** (see blocker) |
| S1-05 email-change-alert | change requested, to old address | — | — |
| S2-01 request-received | request submitted | — | once per request |
| S2-02 documents-needed | staff asks for documents | — | no longer needs documents |
| S2-03 documents-received | last missing document supplied | — | staff asked for more / closed |
| S2-04 quote-sent | staff issues quote | — | quote superseded/declined/closed |
| S2-05 government-fees | gov fee + official link attached, or gov stage created with link | — | already reported/verified, link gone, closed |
| S2-06 invoice | customer accepts quote | — | invoice voided |
| S2-07 payment-reminder | invoice issued | 3d | invoice paid/voided |
| S2-08 receipt-rejected | payment or gov receipt rejected | — | decision changed |
| S2-09 payment-received | payment approved / gov stage verified | — | decision changed |
| S2-10 under-review | request enters review | — | closed |
| S2-11 submitted | request goes to the authority | — | no longer with authority |
| S2-12 status-update | ready/decision/rejected/cancelled | — | carries current status |
| S2-13 completed | request completed | — | no longer completed |
| S2-14 review-request | completion | 2d, once | no longer completed |
| S2-15 renewal-reminder | expiry reminders fire | 30d + 7d before expiry, max 2 | renewal started / closed |

Params sent to Brevo: `confirm_url`, `action_url`, `secure_account_url`, `code`
(not used yet), `request_ref`, `documents`, `service_fee`, `gov_amount`,
`gov_payment_url`, `invoice_ref`, `amount`, `status`, `next_step`, `document`,
`review_url`, `expiry_date`. Reply-To is `support@truthfulclearance.com`.

## Blocker before activation

S1-04 code templates (IDs 208–213) contain a hard-coded dummy code and no
`{{params.code}}` placeholder. The server refuses to resolve them
(`brevoTemplateId('code')` is NaN) so the reset code always uses built-in HTML.
Fix those 6 templates in Brevo first, then remove the guard in a follow-up PR.

## Activation checklist (owner approval each step)

1. Fix S1-04 placeholders; review `bg-gov.jpg` authority-logo rights.
2. Activate the 120 templates in Brevo.
3. Set `BREVO_JOURNEY_ENABLED=true` (staging first, dummy inbox test).
4. Production publish is a separate approval; production asset mirror
   `https://app.truthfulclearance.com/email/` must be verified first.
