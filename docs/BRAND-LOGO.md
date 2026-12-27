# Truthful logo — where it lives and how to update it

Owner order 2026-12-27: the OLD circular gold logo is restored everywhere
(the black/gold calligraphy logo from PR #79/#82 is retired). Master source:
`~/workspace/your_files/truthful-logo-old/logo-old-transparent.png` (1254²);
every asset below is generated from it. Do not redraw or recolour it. App UI
colours (blue/white) are unchanged.

**Shape (owner order 2026-12-27): the logo is the circle only — transparent
around it, black only inside the circle.** Every asset is a transparent PNG
(corners alpha 0) except where the platform forbids alpha: the iOS app icon
`icon.png` is opaque on a black background (App Store requirement). The
Android adaptive `backgroundColor: #000000` in `app.json` is the separate
fill behind the transparent foreground, matching the circle's black; the
splash `backgroundColor: #FFFFFF` and the PWA manifest `background_color`
are separate screen/settings backgrounds, the images themselves transparent.
The og:image 1200×630 is transparent too (circle centred); social scrapers
composite the transparent surround themselves.

## Why `.b64` chunks?

Binary files cannot be pushed through the GitHub connector (UTF-8 text only),
the same reason `mobile/public/email/*.b64.*` exists. Each binary is stored
as base64 chunks next to its target and decoded over the previous file at
install/build time by `mobile/scripts/decode-brand-assets.cjs`, wired into:

- `mobile/package.json` `postinstall` — local, CI, EAS, production `expo export`
- `dashboard/package.json` `prebuild` — staging and production dashboard builds
- `scripts/build-staging-previews.sh` — explicit step before both staging builds

The decoder is fail-soft: missing chunks leave the previous asset and never
break an install. Once someone with normal git access commits the decoded
binaries directly, the chunks and decoder can be deleted.

## Inventory

| Place | Asset | How the logo gets there |
| --- | --- | --- |
| App icon (iOS/Android/web) | `mobile/assets/app/icon.png` 1024² opaque black (iOS forbids alpha) | `.b64` decode |
| Android adaptive foreground | `mobile/assets/app/adaptive-icon.png` 1024² transparent, circle 66% (safe zone) | `.b64` decode; `app.json` background `#000000` |
| Android themed (mono) icon | `mobile/assets/app/adaptive-icon-mono.png` white silhouette from logo alpha | `.b64` decode |
| Splash | `mobile/assets/app/splash-icon.png` 1024² transparent, circle 80% | `.b64` decode; `app.json` splash background `#FFFFFF` |
| App web favicon | `mobile/assets/app/favicon.png` 196² transparent | `.b64` decode |
| In-app logo (welcome/login/home/services/account) | `mobile/assets/brand/truthful_official_logo.png` 1024² transparent | `.b64` decode (old `.jpg` chunks inert, no longer referenced) |
| Manager dashboard header + login | `dashboard/public/logo.png` 192² transparent | `.b64` decode at `prebuild` |
| Manager favicon / PWA icon | `dashboard/public/favicon.png` 48² transparent, `dashboard/public/icon-512.png` 512² transparent maskable-padded (circle 66%) | `.b64` decode at `prebuild`; manifest `background_color` is the separate background |
| Finance documents (invoice header) | `api/src/logo.ts` 256² transparent PNG data URI | text file, replaced directly |
| Email journey header logo | `mobile/public/email/logo-emblem.png` 384² transparent circle (shown 48²) | `.b64` chunks replaced (all 8); decoded into the staging Pages export by `build-staging-previews.sh`. Brevo templates already point at that host — no template edit needed |
| Website header + favicon + legal pages | `website/logo.svg` (text SVG, embedded transparent 512² PNG) | `website/_redirects` rewrites the old hashed Framer filename and `/privacy-logo.png` to `/logo.svg` (200) |
| Website og:image / twitter:image | `mobile/public/email/og-logo.png` 1200×630 transparent, circle centred | `.b64` chunks; decoded with the email assets on staging Pages; `website/_redirects` 302s the old og filename there because social scrapers need a raster, not SVG |

## Known limitations

- `apple-touch-icon` on the website uses the same URL as the header logo, so
  it serves SVG; iOS may fall back to a page screenshot for home-screen
  icons. Fix by committing a real PNG over
  `website/_fc/images/qJ6ivUzHfQgf2f49UPkIiJ6rtU4.png` with normal git access
  and removing the redirect.
- The og:image redirect depends on the staging Pages host staying up (the
  email templates already depend on it).
- Logo artwork embedded inside photographic banners (email header photos,
  service banners, `docs/logo-proposal/`) is not a file swap; it needs
  regenerated artwork.

## Regenerating

From the transparent master, crop the circle tight, then place it centred:
circle diameter ≈ 96% of square for normal icons/in-app/favicon/website/
invoice/email, 66% for adaptive foreground + mono + maskable PWA icon, 80%
for splash, 600px on the 1200×630 og canvas, opaque black only for the iOS
icon. Quantize PNGs to 256 colours, then re-chunk at ≤60000 base64 chars
into `<target>.b64.00`, `.01`, … — keeping at least as many chunks as the
set being replaced, because the connector cannot delete leftover chunk files.
