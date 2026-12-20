#!/usr/bin/env python3
"""Build website/i18n/<lang>.json from numbered line files tr/<lang>*.txt ("idx|text") + en-keep.json (index -> English)."""
import json, sys, glob, pathlib
src = pathlib.Path(sys.argv[1]); keep = json.load(open(src / "en-keep.json"))
for lang in ("ru", "zh", "fr", "ur"):
    d = {}
    for f in sorted(glob.glob(str(src / "tr" / f"{lang}*.txt"))):
        for line in open(f, encoding="utf-8"):
            line = line.rstrip("\n")
            if not line: continue
            i, _, t = line.partition("|")
            d[keep[int(i)]] = t
    miss = len(keep) - len(d)
    pathlib.Path("website/i18n").mkdir(exist_ok=True)
    json.dump(d, open(f"website/i18n/{lang}.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(lang, len(d), "missing", miss)
