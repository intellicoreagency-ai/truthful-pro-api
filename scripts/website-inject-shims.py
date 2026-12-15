#!/usr/bin/env python3
"""Run from inside website/. Idempotent: injects open-pages.js before form-shim.js in every page."""
import pathlib
TAG = '<script src="/open-pages.js"></script>'
n = 0
for f in pathlib.Path(".").rglob("*.html"):
    if "_fc" in f.parts:
        continue
    s = f.read_text(encoding="utf-8")
    if TAG in s or '<script src="/form-shim.js">' not in s:
        continue
    f.write_text(s.replace('<script src="/form-shim.js">', TAG + '<script src="/form-shim.js">', 1), encoding="utf-8")
    n += 1
print("injected", n)
