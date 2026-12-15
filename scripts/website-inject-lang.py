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
