# Fonts — one beautiful face per language

Owner request (24 Dec 2026): the most beautiful open-license font for each app
language. The mapping lives in `src/ui/fonts.ts`; faces are registered with
expo-font in `App.tsx` and bundled at build time from `@expo-google-fonts/*`
npm packages, so **no font binaries are committed to this repo**. Every bundled
family is licensed under the SIL Open Font License 1.1 (the npm packages are
MIT; each package ships its `LICENSE_FONT`).

| Language | Body face (weights) | Display face (large titles) | Why |
|---|---|---|---|
| Arabic `ar` | IBM Plex Sans Arabic 400/500/600/700 | Amiri Bold | Plex Arabic is a premium, highly legible UI face with true 400–700 weights; Amiri is a classical Naskh display face that suits the sapphire/gold luxury identity on hero titles only |
| Urdu `ur` | Noto Nastaliq Urdu 400/600/700 | Noto Nastaliq Urdu Bold | Nastaliq is the script Urdu is actually read in; weight drops one step and line height is ~1.9–2.1× so nothing clips |
| English `en` | Manrope 400/500/600/700 | Unbounded SemiBold | Manrope is a modern geometric sans that pairs with the gold/navy identity |
| French `fr` | Manrope (latin-ext) | Unbounded SemiBold | Full French accents (à â é è ê ë î ï ô ù û ü ç ÿ œ æ) verified in the font cmap |
| Russian `ru` | Manrope (Cyrillic) | Unbounded SemiBold (Cyrillic) | **Fix:** the previous face, Plus Jakarta Sans, contains no Cyrillic at all (verified in its cmap), so Russian silently fell back glyph-by-glyph to the system font. Manrope + Unbounded both carry full Cyrillic |
| Chinese `zh` | Platform system font (PingFang SC / Noto Sans CJK / Microsoft YaHei) | System bold | Deliberate: `@expo-google-fonts/noto-sans-sc` is ~10.5 MB **per weight** (~21 MB for regular+bold, 96 MB unpacked package), while every platform already ships a high-quality Simplified Chinese face. Bundling it would grow the app by ~21 MB for no visible gain. A subset font was rejected because dynamic content (names, service text) would fall back inconsistently |

## What changed vs. before

- Arabic is now one face everywhere: auth screens and inputs used Cairo, the
  main UI used Plex Medium/Bold only, and Urdu inputs also got Cairo. Now:
  Plex 400/500/600/700 everywhere, Nastaliq for Urdu everywhere (including
  inputs, tab labels and the legacy `AppText`).
- English/French/Russian move from Plus Jakarta Sans (500/700, no Cyrillic) /
  system font on auth screens to Manrope 400/500/600/700 everywhere.
- `ReferenceArabic` (NotoSansArabic-Bold.ttf) was loaded on every start but
  never referenced by any style; it is no longer loaded (the file stays in
  `assets/fonts/` untouched).
- Line-height guards in `fonts.ts`: Nastaliq ≈1.9–2.1×, Arabic ≥1.55×
  (Amiri display ≥1.9×), Chinese ≥1.45×; Latin/Cyrillic unchanged.

## Bundle size (font payload actually registered in `App.tsx`)

| | Before | After |
|---|---|---|
| Faces | Cairo ×3, Plus Jakarta ×2, Plex ×2, Nastaliq ×3, Unbounded ×1, ReferenceArabic ×1 | Plex ×4, Amiri ×1, Nastaliq ×3, Manrope ×4, Unbounded ×1 |
| Total TTF bytes | 3,154,572 (~3.15 MB) | 3,685,220 (~3.69 MB) |

Net **+0.53 MB** of registered font payload for full 400–700 weights in five
languages plus the Amiri display face. Chinese adds 0 bytes.

In the actual web export the payload **shrinks**: before, root imports
(`@expo-google-fonts/cairo` etc.) pulled every weight of Cairo, Nastaliq and
Unbounded into the bundle — 25 TTFs, 6,828,420 bytes. Now every face is
imported by weight subpath, so exactly the 13 registered TTFs ship —
3,685,220 bytes, **−3.14 MB**.

## Rollback

Revert the single commit: `package.json`/`package-lock.json` return to
Cairo + Plus Jakarta Sans, and `src/ui/fonts.ts` is removed. No data, config
or API changes are involved.
