# Truthful logo — where it lives and how to update it

Approved logo (2026-12-27): black/gold Arabic calligraphy with `TRUTHFUL` and
«تخليص معاملات». Master source: transparent PNG kept by the owner
(`truthful-logo-transparent.png`); every asset below is generated from it.
Do not redraw or recolour it. App UI colours (blue/white) are unchanged;
only the logo artwork and the splash/adaptive-icon background (now white,
so the black calligraphy stays legible) changed.

**Transparency (owner order 2026-12-27): no white plate baked into the logo
image anywhere the platform allows transparency.** In-app, dashboard,
website header, favicons, PWA icons, adaptive foreground, splash and the
invoice logo are transparent PNGs (corners alpha 0). Opaque backgrounds
remain only where the platform requires them, as a separate setting where
possible: iOS app icon `icon.png` (App Store forbids alpha — white baked
in), Android adaptive `backgroundColor: #FFFFFF` and splash
`backgroundColor: #FFFFFF` in `app.json` (separate settings, foreground
image itself transparent), PWA manifest `background_color` (separate
setting, icon image transparent), and the website og:image 1200×630
(social scrapers composite transparency unpredictably, often on black,
which would hide the black calligraphy — white canvas kept). The email
header emblem keeps its white circular badge (corners transparent) so the
black calligraphy stays legible on dark email headers; it was not part of
the transparency order.

## Why `.b64` chunks?

Binary files cannot be pushed through the GitHub connector (UTF-8 text only),
the same reason `mobile/public/email/*.b64.*` exists. Each new binary is stored
as base64 chunks next to its target and decoded over the old file at
install/build time by `mobile/scripts/decode-brand-assets.cjs`, wired into:

- `mobile/package.json` `postinstall` — local, CI, EAS, production `expo export`
- `dashboard/package.json` `prebuild` — staging and production dashboard builds
- `scripts/build-staging-previews.sh` — explicit step before both staging builds

The decoder is fail-soft: missing chunks leave the old asset and never break
an install. Once someone with normal git access commits the decoded binaries
directly, the chunks and decoder can be deleted.

## Inventory

| Place | Asset | How the new logo gets there |
| --- | --- | --- |
| App icon (iOS/Android/web) | `mobile/assets/app/icon.png` 1024² white | `.b64` decode |
| Android adaptive foreground | `mobile/assets/app/adaptive-icon.png` transparent, safe-zone sized | `.b64` decode; `app.json` background `#FFFFFF` |
| Android themed (mono) icon | `mobile/assets/app/adaptive-icon-mono.png` white silhouette from logo alpha | `.b64` decode |
| Splash | `mobile/assets/app/splash-icon.png` transparent | `.b64` decode; `app.json` splash background `#FFFFFF` |
| App web favicon | `mobile/assets/app/favicon.png` 196² transparent | `.b64` decode |
| In-app logo (welcome/login/home/services/account) | `mobile/assets/brand/truthful_official_logo.png` 1024² transparent, circular-crop safe | `.b64` decode (old `.jpg` chunks inert, no longer referenced) |
| Manager dashboard header + login | `dashboard/public/logo.png` 192² transparent | `.b64` decode at `prebuild` |
| Manager favicon / PWA icon | `dashboard/public/favicon.png` 48² transparent, `dashboard/public/icon-512.png` 512² transparent maskable-padded | `.b64` decode at `prebuild`; manifest `background_color` is the separate background |
| Finance documents (invoice header) | `api/src/logo.ts` 256² transparent PNG data URI | text file, replaced directly |
| Email journey header logo | `mobile/public/email/logo-emblem.png` 384² white badge (shown 48²) | `.b64` chunks replaced (all 8); decoded into the staging Pages export by `build-staging-previews.sh`. Brevo templates already point at that host — no template edit needed |
| Website header + favicon + legal pages | `website/logo.svg` (text SVG, embedded transparent PNG) | `website/_redirects` rewrites the old hashed Framer filename and `/privacy-logo.png` to `/logo.svg` (200). The Framer-export HTML references the old file in 60+ pages and has no build step, so a rewrite is the only connector-safe swap |
| Website og:image / twitter:image | `mobile/public/email/og-logo.png` 1200×630 | `.b64` chunks; decoded with the email assets on staging Pages; `website/_redirects` 302s the old og filename there because social scrapers need a raster, not SVG |

## Known limitations

- `apple-touch-icon` on the website uses the same URL as the header logo, so
  it now serves SVG; iOS may fall back to a page screenshot for home-screen
  icons. Fix by committing a real PNG over
  `website/_fc/images/qJ6ivUzHfQgf2f49UPkIiJ6rtU4.png` with normal git access
  and removing the redirect.
- The og:image redirect depends on the staging Pages host staying up (the
  email templates already depend on it). Same direct-commit fix applies to
  `website/_fc/images/kI19HIOjY1yZvVxOv7sBo2FLvE.png` and its `_fc/assets/`
  twin.
- Old logo still embedded inside photographic artwork is **not** replaced:
  email header photos (`mobile/public/email/header-*.jpg`), the website og
  banner photo itself, service banners, and `docs/logo-proposal/` (old
  proposal, not shipped). Those need regenerated artwork, not a file swap.
- `emails/signature.html` points at `truthfulclearance.com/email/footer-rashid.png`,
  which is not in this repo; update it wherever that file is hosted.

## Regenerating

From the transparent master, generate each size above (transparent
background everywhere except the iOS app icon and og:image, which stay
opaque white; logo height ≈ 78% of square for normal icons, ≈ 51% for the
adaptive foreground safe zone, ≈ 66% for maskable), quantize PNGs to 256
colours, then re-chunk:
`base64 -w60000` split into `<target>.b64.00`, `.01`, … — keeping at least as
many chunks as the set being replaced, because the connector cannot delete
leftover chunk files.
