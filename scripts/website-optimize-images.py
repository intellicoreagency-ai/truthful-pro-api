#!/usr/bin/env python3
"""Shrink the huge original JPEGs of the Framer mirror (up to 14 MB each): longest edge <= 1920 px, quality 80, progressive.
Same file names and formats, so no page needs to change. Safe to run again."""
import os, sys
from PIL import Image, ImageOps
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'website', '_fc', 'images')
before = after = 0
for f in sorted(os.listdir(D)):
    if not f.lower().endswith(('.jpg', '.jpeg')): continue
    p = os.path.join(D, f); sz = os.path.getsize(p)
    if sz < 250_000: continue
    im = Image.open(p); im = ImageOps.exif_transpose(im)
    if im.mode not in ('RGB', 'L'): im = im.convert('RGB')
    w, h = im.size; m = max(w, h)
    if m > 1920: im = im.resize((round(w * 1920 / m), round(h * 1920 / m)), Image.LANCZOS)
    tmp = p + '.tmp'; im.save(tmp, 'JPEG', quality=80, optimize=True, progressive=True)
    if os.path.getsize(tmp) < sz: os.replace(tmp, p); before += sz; after += os.path.getsize(p); print(f, w, h, '->', im.size, sz >> 10, 'KB ->', os.path.getsize(p) >> 10, 'KB')
    else: os.remove(tmp)
print('total', before >> 20, 'MB ->', after >> 20, 'MB')
