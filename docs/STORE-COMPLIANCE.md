# Store compliance checklist (Apple App Store + Google Play), 22 Dec 2026

Policy texts are written in-house (owner decision) in `mobile/src/legal.ts`, mirrored in `website/privacy.html`, `website/terms.html`, and `website/delete-account.html` (public deletion URL).

## URLs to paste in the consoles
- Privacy policy: https://truthfulclearance.com/privacy
- Terms: https://truthfulclearance.com/terms
- Account deletion (Play "Data deletion" question): https://truthfulclearance.com/delete-account
- Support: WhatsApp +971 58 514 4005 / info email of the company

## Google Play: Data safety form
| Data type | Collected | Shared | Purpose | Optional | Encrypted in transit | Deletable |
|---|---|---|---|---|---|---|
| Name, email | yes | no (service providers only) | account, service | no | yes | yes |
| Phone number | yes (when given for a request) | no | service | yes | yes | yes |
| Government IDs, passport, licences, contracts (files) | yes | gov. authorities involved in the request | service | no | yes | yes |
| Photos (documents picked or shot by the user) | yes | same | service | yes | yes | yes |
| Purchase history / invoices | yes | no | service, legal | no | yes | partly (legal retention) |
| Device or other IDs, location, contacts, audio | no | | | | | |
Declare: no ads, no third-party analytics, no tracking. Account deletion: in-app + web URL above. Target API 36 (check in the built AAB).

## Apple: App Privacy labels
Data linked to the user, used only for App Functionality: Name, Email, Phone, Photos, Other user content (documents), Purchases (invoices). No tracking, so no ATT prompt and no NSUserTrackingUsageDescription.

## Apple review notes (paste in App Store Connect)
- Test account with a sample request will be provided in the review notes (create before submission).
- Sign in with Apple offered next to Google (guideline 4.8). In-app account deletion present (5.1.1(v)).
- The company is a private service centre, not a government entity; the app and store listing say so. No government logos on store assets.
- Payments are not collected in the app (fees paid by bank transfer for real-world services, guideline 3.1.3(e)).

## Before submit
- Government logos (owner decision, 22 Dec): shown only as "authorities we deal with" (never as app icon, never as the main visual of a screenshot), always with the non-affiliation line. Mention in the review notes: "We process transactions at these authorities for customers; logos identify them and imply no affiliation." If the company holds an Amer/Tas-heel centre licence or written permission, attach it to the review notes.
- Store description must include: "Private company, not affiliated with any government authority."
- iOS: EAS build needs the owner's Expo/Apple login; Apple Services ID only for the web button.
