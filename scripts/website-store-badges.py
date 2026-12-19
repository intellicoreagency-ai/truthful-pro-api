#!/usr/bin/env python3
"""Inject the 'coming soon' store-badge strip before </body> in every page. Run inside website/. Idempotent."""
import pathlib
CSS = ('<style id="store-badges-css">.sb{position:relative;z-index:5;background:#0a0a0a;color:#fff;padding:32px 20px 36px;text-align:center;border-top:1px solid #ffffff1a}'
       '.sb h2{margin:0;color:#ff991c;font:600 1.25rem/1.4 -apple-system,"SF Arabic","SF Pro Text",system-ui,"Segoe UI",Tahoma,sans-serif}.sb p{margin:6px 0 14px;color:#ffffffb3;font:400 .95rem/1.5 -apple-system,"SF Arabic","SF Pro Text",system-ui,"Segoe UI",Tahoma,sans-serif}'
       '.sb div{display:flex;justify-content:center;flex-wrap:wrap;gap:12px;align-items:center}.sb img{display:block;height:auto;max-width:100%}</style>')
T = {"en": ("Truthful PRO app", "Coming soon to Google Play and the App Store.", "ltr"),
     "ar": ("تطبيق تروثفول برو", "قريبًا على متجر جوجل بلاي ومتجر آب ستور.", "rtl")}
def block(l):
    h, p, d = T[l]
    return (f'<section class="sb" id="store-badges" lang="{l}" dir="{d}" aria-labelledby="sb-h"><h2 id="sb-h">{h}</h2><p>{p}</p><div>'
            '<img src="/store-badges/google-play.png" width="152" height="59" alt="Google Play" loading="lazy">'
            '<img src="/store-badges/app-store.svg" width="132" height="44" alt="App Store" loading="lazy"></div></section>')
n = 0
for f in pathlib.Path(".").rglob("*.html"):
    if "_fc" in f.parts or "store-badges" in f.parts: continue
    s = f.read_text(encoding="utf-8")
    if 'id="store-badges"' in s or "</body>" not in s: continue
    l = "ar" if f.parts[0] == "ar" else "en"
    s = s.replace("</body>", CSS + block(l) + "</body>", 1)
    f.write_text(s, encoding="utf-8"); n += 1
print("injected", n)
