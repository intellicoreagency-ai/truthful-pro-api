# Truthful analytics linking — Google / Meta / TikTok

Owner of every portal: **mrkmallah@gmail.com** (verified sole owner/admin of
Search Console, GA4, GTM, Google Ads, YouTube, Business Profile).

## Architecture (one hub, consent first)

```
Website ── analytics-consent.js ──► GTM-57BHZC3C ──► GA4 G-N54PZ79M60
App (web) ─ mobile/src/analytics.ts ─► dataLayer ──► Meta dataset (FB + IG)
                                                  └─► TikTok pixel
```

- Old ungated trackers are removed first (PR #67). This loader is then the
  only path to any tracker.
- Nothing loads before the visitor chooses. Three equal choices:
  **Accept all / Analytics only / Reject all** (AR + EN, RTL aware).
- Google Consent Mode v2: all denied by default; analytics choice grants
  `analytics_storage` only; accept-all also grants `ad_*` for Meta/TikTok.
- Meta and TikTok IDs live inside GTM tags, never hard-coded in the site.
- Events carry no personal data (allow-listed names/params, sanitised):
  `page_view`, `whatsapp_click`, `phone_click`, `booking_click`,
  `service_view`, `request_started`, `request_submitted`, `sign_up`, `login`.
- Attribution already in the app (`utm_source`/`utm_campaign`, first touch)
  feeds the same `source`/`campaign` params, so email/social campaigns are
  measured end to end.

## Portal setup still needed (browser, mrkmallah account)

1. **GTM** container `GTM-57BHZC3C`: GA4 tag (`G-N54PZ79M60`) on
   `analytics_storage=granted`; Meta + TikTok tags only on
   `ad_storage=granted`. Publish a new container version after preview test.
2. **Meta Business**: create/verify the dataset (pixel) for
   truthfulclearance.com, connect Facebook Page *Truthful Document
   Clearance* and Instagram *@truthfulclearing*, verify domain.
3. **TikTok Ads**: create pixel for truthfulclearance.com under
   *@truthfulclearance*, verify domain.
4. **GA4**: link Google Ads + Search Console + YouTube; mark
   `request_submitted`, `whatsapp_click`, `booking_click` as key events.
5. **Google Ads**: import GA4 key events as conversions (no spend needed).

## App phase 2 (native SDKs — not in this PR)

Firebase Analytics + Meta + TikTok native SDKs need: EAS dev build,
iOS App Tracking Transparency prompt, Google Play Data Safety + Apple
privacy labels, and legal text updates (current texts say the app has no
third-party analytics — that must change before enabling). Until then
`track()` is consent-checked and a safe no-op on native.

## Legal gate before enabling in production

- Update Privacy/Cookie policies (all languages) to name GA4, Meta and
  TikTok, purposes, retention and withdrawal — current texts name only
  GTM/GA4/Brevo and promise no advertising profiles.
- Staging first: verify with GTM Preview + GA4 DebugView + Meta/TikTok
  test events using dummy data only. No production publish without the
  owner's explicit approval for that step. Rollback: revert this PR and
  pause the GTM container version.
