#!/usr/bin/env node
/**
 * Decode the Truthful logo (old circular gold logo restored 2026-12-27: circle only,
 * transparent around it, black only inside the circle; iOS app icon opaque on black
 * because App Store forbids alpha) over the previous binary assets.
 *
 * Why: binary files cannot be pushed through the GitHub connector (UTF-8 only),
 * so — like mobile/public/email/*.b64.* — each new logo binary is stored as
 * base64 text chunks next to its target (`icon.png.b64.00`, ...) and decoded
 * at install/build time:
 *   - mobile:    `postinstall` in mobile/package.json (covers local, CI, EAS,
 *                and the production workflow's `expo export`)
 *   - dashboard: `prebuild` in dashboard/package.json
 *   - staging:   scripts/build-staging-previews.sh runs this explicitly
 *
 * Fail-soft by design: a missing chunk set or an unwritable target logs a
 * warning and exits 0 so installs never break; the old binary then stays in
 * place. See docs/BRAND-LOGO.md for the full inventory and regeneration steps.
 */
const fs = require('fs');
const path = require('path');

// mobile/scripts -> repo root. In an EAS archive only mobile/ may be present;
// dashboard targets are then skipped because their chunks do not exist.
const ROOT = path.join(__dirname, '..', '..');

const TARGETS = [
  'mobile/assets/app/icon.png',
  'mobile/assets/app/adaptive-icon.png',
  'mobile/assets/app/adaptive-icon-mono.png',
  'mobile/assets/app/splash-icon.png',
  'mobile/assets/app/favicon.png',
  'mobile/assets/brand/truthful_official_logo.png',
  'dashboard/public/logo.png',
  'dashboard/public/favicon.png',
  'dashboard/public/icon-512.png',
];

for (const rel of TARGETS) {
  const target = path.join(ROOT, rel);
  const dir = path.dirname(target);
  const base = path.basename(target);
  try {
    if (!fs.existsSync(dir)) continue;
    const chunks = fs
      .readdirSync(dir)
      .filter((f) => f.startsWith(base + '.b64.'))
      .sort();
    if (!chunks.length) continue;
    const b64 = chunks
      .map((f) => fs.readFileSync(path.join(dir, f), 'utf8'))
      .join('')
      .replace(/\s+/g, '');
    const buf = Buffer.from(b64, 'base64');
    if (!buf.length) throw new Error('decoded to zero bytes');
    fs.writeFileSync(target, buf);
    console.log(`[brand] ${rel} <- ${chunks.length} chunk(s), ${buf.length} bytes`);
  } catch (e) {
    console.warn(`[brand] WARNING: could not decode ${rel}: ${e.message} (old asset kept)`);
  }
}
