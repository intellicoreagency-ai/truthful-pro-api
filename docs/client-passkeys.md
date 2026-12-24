# Client passkeys (biometric sign-in)

Server side for client (customer) passkeys. Separate from staff passkeys in
every respect: own tables (`client_passkeys`, `client_webauthn_challenges`,
migration `0028_client_passkeys.sql`), own routes, namespaced user handle
(`client:<user_id>`), and own RP ID / origin configuration. A staff credential
cannot authenticate a client and a client credential cannot authenticate
staff; enrolment on either side rejects a credential id that already exists
in the other namespace.

## Configuration (required before enabling; not set by this PR)

Set as Worker vars/secrets by the owner — no values are changed in
`wrangler.toml` here:

- `CLIENT_WEBAUTHN_RP_ID` — e.g. `app.truthfulclearance.com`
- `CLIENT_WEBAUTHN_ORIGINS` — e.g. `https://app.truthfulclearance.com`
  (comma-separated; native-app origins such as `android:apk-key-hash:...`
  can be added when the mobile app is wired up)

In production/staging the endpoints fail closed (`503 not_configured`) until
both are set, and every `https://` origin's host must be the RP ID or a
subdomain of it. There is deliberately no fallback to the request host.
Apply migration `0028` before deploying code that references the new tables
(staff enrolment also checks `client_passkeys`).

Migration numbering: `0026`/`0027` are taken by an unmerged PR, so this is
`0028`. The gap is harmless for D1; renumber before merge only if that PR is
abandoned and `0026` is still free.

## API

| Route | Auth | Notes |
|---|---|---|
| `POST /v1/auth/passkey/options` | public | Discoverable credential; returns `{challengeId, options}` |
| `POST /v1/auth/passkey/verify` | public | `{challengeId, response}` → same session shape as other logins (`accessToken`, `refreshToken`, `expiresIn`, `isNewUser:false`) |
| `POST /v1/me/passkeys/register/options` | client session, signed in <15 min ago | `403 reauth_required` when the session is older (a refresh does not extend this) |
| `POST /v1/me/passkeys/register/verify` | client session, signed in <15 min ago | `{challengeId, response, deviceName?}`; max 10 devices |
| `GET /v1/me/passkeys` | client session | `id`, `device_name`, `created_at`, `last_used_at` only |
| `DELETE /v1/me/passkeys/:id` | client session, signed in <15 min ago | Owner-scoped; `404` for anyone else's device |

Challenges are single-use (burnt atomically, even on failure), bound to the
purpose and — for registration — to the account, and expire after 3 minutes.
User verification (fingerprint/face/PIN) is required for enrolment and
sign-in. Deleting the account (`DELETE /v1/me`) deletes its passkeys and
pending challenges in the same batch.

## Wiring the biometric button (PR1 / UI follow-up, not in this PR)

This PR is API-only so it does not conflict with the PR1 UI branch
(`fix/ui-regressions`, frozen login/register screens). To light up the
existing biometric button once PR1 lands:

- **Web** (`app.truthfulclearance.com`): call `/v1/auth/passkey/options`,
  pass `options` to `navigator.credentials.get({publicKey: ...})` (or
  `@simplewebauthn/browser`'s `startAuthentication`), then post the result
  to `/v1/auth/passkey/verify` with the `challengeId`. Enrolment from inside
  the account is the same shape with `navigator.credentials.create(...)`
  against `/v1/me/passkeys/register/*`; on `403 reauth_required`, ask the
  user to sign in again first. Show "قريبًا" / hide the button when the
  options call returns `503 not_configured`.
- **Mobile**: needs a native passkey module plus associated-domains /
  asset-links for the RP ID domain, and the app origins added to
  `CLIENT_WEBAUTHN_ORIGINS`. That is an owner decision (new dependency +
  domain association files) and is intentionally not bundled here.
