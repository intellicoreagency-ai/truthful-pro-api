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
- Home → Services (individuals / companies) → category → service page (transactions listed first; tapping one starts the request) → Request wizard (5 steps: details, documents, review, payment, confirmation) → My Requests → Request details (files, finance, missing documents, share) → Account (profile, language, privacy, delete account, export data).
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
