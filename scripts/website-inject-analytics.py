#!/usr/bin/env python3
"""Inject the consent-gated analytics loader into every website page.

Run after scripts/website-remove-tracking.py (PR #67): old ungated trackers
must be gone first, so this loader is the only path to GTM/GA4/Meta/TikTok.
Idempotent: pages already containing analytics-consent.js are skipped.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / "website"
TAG = '<script src="/analytics-consent.js" defer></script>'


def main() -> int:
    pages = sorted(ROOT.rglob("*.html"))
    changed = 0
    for page in pages:
        html = page.read_text(encoding="utf-8")
        if "analytics-consent.js" in html:
            continue
        if "</body>" not in html:
            print(f"SKIP (no </body>): {page.relative_to(ROOT)}")
            continue
        page.write_text(html.replace("</body>", TAG + "</body>", 1), encoding="utf-8")
        changed += 1
    print(f"injected into {changed} page(s), {len(pages)} total")
    return 0


if __name__ == "__main__":
    sys.exit(main())
