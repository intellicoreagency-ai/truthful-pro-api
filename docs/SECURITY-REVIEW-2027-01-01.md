# Truthful Pro — review of the 27 security controls (1 January 2027)

Scope: repository `intellicoreagency-ai/truthful-pro-api`, main baseline `f7e45bc`, customer app (native and web source), staff dashboard, API, ClamAV/OCR scanner and static company website. No customer data, real messages, payments, live attack traffic, production deployment, APK or design changes. This is a code and local test review, not a claim of perfect security or a penetration-test certificate.

| # | Control | Result / evidence |
|---|---|---|
| 01 | Login | Customer password/OTP and staff TOTP/passkeys; existing anti-replay tests. Refresh now checks active identity and unrevoked, unexpired session at write; reset accepts one concurrent winner. Apple and native Google remain disabled until configured. |
| 02 | API keys | Server-side environment/Worker secrets; tracked public OAuth IDs are not secrets. Pattern scan: no obvious matching private keys/access tokens in the inspected source/history. Live secret inventory/rotation remains operations work. |
| 03 | Database lock | Separate D1/R2 staging and production, encrypted documents. Application ownership and staff roles enforced. Cloudflare R2 checked: both production/staging public managed domains disabled and no custom domains. Verify other live access policies independently. |
| 04 | HTTPS | API and app HSTS already set; website HSTS added. Cloudflare zone verified: SSL full, Always Use HTTPS off, minimum TLS 1.0. Owner/Muse must enable HTTPS redirect and minimum TLS 1.2 after release approval; confirm origin cert before Full (strict). No live zone TLS changes made. |
| 05 | Password hashing | Salted PBKDF2-SHA256 (100,000 iterations per existing Workers runtime constraint); passwords never stored plaintext. No destructive key or password migration. |
| 06 | Server validation | Request-size/type, identity, ownership, service IDs, document slots and monetary checks at server; tests cover isolation/tampering. |
| 07 | XSS | React escapes content; existing API/dashboard CSP; website adds object/base restrictions and anti-framing. Full script-source CSP for Framer's inline scripts/analytics is not yet verified; web refresh credentials remain script-accessible. |
| 08 | Audit trail | Existing D1 audit events, restricted staff access, structured errors. Audit delivery/retention monitoring not verified in live environment. |
| 09 | Admin lock | Staff bearer sessions, roles, TOTP/passkeys, inactive-user checks. Confirm owner access and role assignments on staging with test account. |
| 10 | SQL | Parameterized statements in inspected API paths; concurrent limits enforced in a single D1 insert statement; no schema change. |
| 11 | Environment variables | Git ignore for env files/dev vars; separate staging bindings; existing CI verifies staging secret names. No secret values exported. |
| 12 | Rate limits | Existing D1 rate limits; added refresh limits and staff upload limit; clients retain local sessions during temporary rejection/outage. Live WAF and load test outstanding. |
| 13 | CORS | Exact configured origins only, no wildcard; Vary: Origin on rejected/allowed requests; app CSP now pins two API origins. |
| 14 | Security headers | Added website HSTS, X-Frame-Options, restricted Permissions-Policy and partial CSP. API/dashboard/app existing headers maintained. |
| 15 | Session cookies | No ambient reliance on cookies; explicitly supplied bearer, native SecureStore. Web refresh localStorage/staff sessionStorage is a remaining risk; redesign with secure HttpOnly first-party session cookie requires coordinated auth migration. |
| 16 | CSRF | API uses explicit Authorization bearer or JSON credential body, restrictive CORS; not an ambient cookie-auth flow. Reassess on any future cookie migration. |
| 17 | Link expiry | Existing token expiry, email confirmation, reset window and session rotation; reset concurrency fixed. Verify live email links/delivery using synthetic account. |
| 18 | Upload limits | 5 MB, signature checks, scanner gate, per-request/vault limits; new atomic quota checks and cleanup; added staff upload limit. |
| 19 | Price validation | Server fees/catalogue, quote versions and integer fils; API tests cover price tampering and payment workflow. No changes to fees. |
| 20 | Debug | Dev OTP gated by environment; production preview tools disabled; no raw exception/customer data logging. Verify live variables and production logs separately. |
| 21 | Library update | Hono 4.13.28 and compatible mobile transitive upgrades; audit removed API low and mobile critical finding, remaining mobile 5 moderate/2 high advisories linked to Expo fingerprint/minimatch and react-native-svg/css-select chain. Forced SDK/SVG downgrade rejected; require compatible upstream releases and native regression tests. |
| 22 | Package cleanup | No new runtime libraries; lockfile-only compatible updates. No removal of dependencies in use. |
| 23 | Exposed files | Tracked filename and obvious secret-pattern scan; no matching env/private key/backup paths. Confirm deployed static asset list and storage privacy separately. |
| 24 | Git history | Fetched complete history of merged staging ancestry (612 commits) and scanned for common private key/provider token patterns; no matches in checked paths. A dedicated secret scanner/provider token inventory is still recommended. |
| 25 | Revoke keys | No confirmed leaked secret identified; no indiscriminate revocation. Owner/provider must rotate any confirmed exposure with key migration plan; sessions revoked as appropriate. |
| 26 | Comprehensive review | Control mapping, authentication, storage, financial paths, scanner, browser checks and dependency audit; external infrastructure review and full penetration testing not complete. |
| 27 | Testing/report | Local API 230 tests (9 suites), dashboard 23 (4 suites), mobile scripted suite, scanner suite, dashboard Playwright login and six browser smoke checks (website/app/dashboard at 390px and 1366px); builds/type checks passed. Merged staging code also passed 230 API tests, 23 dashboard tests, all mobile scripts and type checks. Native real-device and real staging customer journey, load test, and encrypted independent backup/restore still required. |

## Release rules
- Merge only security changes into the staging branch; preserve its separate unreleased pricing/email changes. Do not copy those commits into main.
- Production API/App release remains manual through approved GitHub Actions. Website Pages was configured to auto-deploy from main at inspection; do not allow an unintended production deployment.
- Website Pages preview was disabled; enabled preview only for deploy/staging, preserving production settings. Confirm website preview deployment independently.
- Check post-deploy staging health, response headers, and customer/staff authentication with authorized test accounts. Do not claim 100% security.
