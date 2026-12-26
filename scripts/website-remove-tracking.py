#!/usr/bin/env python3
"""Remove legacy third-party tracking from the static website mirror.

Owner decision (2026-12-26): cancel Framer and break old tracking links.
Removes, from every website/*.html page:
  - Google Tag Manager snippet + noscript iframe (GTM-57BHZC3C)
  - Google Analytics gtag init + loader (G-N54PZ79M60)
  - Metricool tracker snippet
  - Pixelary snippet
  - Brevo Web SDK snippet
  - Framer events script (events.framer.com)
Keeps: page content/design (_fc assets are self-hosted), social profile
links (Facebook/Instagram/TikTok), YouTube/Maps embeds, Google Fonts.
Idempotent: safe to re-run. Run from repo root.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / "website"

SNIPPET_IDS = ["z5OuiE2R9", "Z70ktOT77", "iGb6rZZqM", "IS6Yi6OEI", "XdTDdA_1m"]

PATTERNS = [
    # Framer custom-code snippet blocks (GTM, Metricool, Pixelary,
    # GTM noscript, Brevo SDK)
    *[
        re.compile(
            r"<!-- Snippet: " + sid + r" -->.*?<!-- SnippetEnd: " + sid + r" -->",
            re.S,
        )
        for sid in SNIPPET_IDS
    ],
    # gtag init block
    re.compile(
        r"<!-- Initialize gtag before head-end custom code can call it\. -->"
        r"\s*<script>.*?gtag\('config'.*?</script>",
        re.S,
    ),
    # GA loader + its comment
    re.compile(
        r"<!-- Global site tag \(gtag\.js\) - Google Analytics -->\s*"
        r'<script async src="https://www\.googletagmanager\.com/gtag/js\?id=[^"]+"></script>'
    ),
    # Framer analytics events script
    re.compile(r'\s*<script async src="https://events\.framer\.com/script[^"]*"[^>]*></script>'),
]

FORBIDDEN = [
    "googletagmanager.com",
    "GTM-57BHZC3C",
    "G-N54PZ79M60",
    "tracker.metricool.com",
    "cdn.pixelary.app",
    "events.framer.com",
    "cdn.brevo.com/js/sdk-loader.js",
]


def main() -> int:
    changed = 0
    leftovers = []
    for page in sorted(ROOT.rglob("*.html")):
        text = page.read_text(encoding="utf-8", errors="ignore")
        new = text
        for pat in PATTERNS:
            new = pat.sub("", new)
        if new != text:
            page.write_text(new, encoding="utf-8")
            changed += 1
        for needle in FORBIDDEN:
            if needle in new:
                leftovers.append(f"{page.relative_to(ROOT)}: {needle}")
    print(f"pages changed: {changed}")
    if leftovers:
        print("LEFTOVER TRACKING REFERENCES:")
        print("\n".join(leftovers))
        return 1
    print("no legacy tracking references remain in website HTML")
    return 0


if __name__ == "__main__":
    sys.exit(main())
