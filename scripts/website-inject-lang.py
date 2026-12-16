#!/usr/bin/env python3
"""Inject <script src=/lang-switch.js> after open-pages.js in every page. Run inside website/. Idempotent."""
import pathlib
n=0
for f in pathlib.Path(".").rglob("*.html"):
    if "_fc" in f.parts: continue
    s=f.read_text(encoding="utf-8")
    if "/lang-switch.js" in s: continue
    if "/open-pages.js" not in s:
        f.write_text(s.replace("</body>","<script src=\"/lang-switch.js\"></script></body>",1),encoding="utf-8");n+=1;continue
    f.write_text(s.replace('<script src="/open-pages.js"></script>','<script src="/open-pages.js"></script><script src="/lang-switch.js"></script>',1),encoding="utf-8");n+=1
print("injected",n)
# btn-fix.js is injected right after lang-switch.js (see scripts/website-inject-btnfix in git history); re-run: sed-style replace below
for f in pathlib.Path(".").rglob("*.html"):
    if "_fc" in f.parts: continue
    s=f.read_text(encoding="utf-8")
    if "/btn-fix.js" not in s and '<script src="/lang-switch.js"></script>' in s:
        f.write_text(s.replace('<script src="/lang-switch.js"></script>','<script src="/lang-switch.js"></script><script src="/btn-fix.js"></script>',1),encoding="utf-8")
