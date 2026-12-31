#!/usr/bin/env python3
"""Complete the static Framer mirror: download every module/asset/CMS file that the
mirrored code references but that is missing locally (needed for client-side navigation).
Run from inside website/. Idempotent. Applies the same rewrites as the original mirror:
  https://framerusercontent.com/  ->  /_fc/
  new URL(x, "/_fc/...")          ->  new URL(x, location.origin+"/_fc/...")
"""
import pathlib, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

SITE = "3GFs22EHXLhqJ6zE8fexVk-c1"
CDN = "https://framerusercontent.com/"
FC = pathlib.Path("_fc")
TEXT = (".mjs", ".js", ".json", ".css")


def fetch(rel: str) -> bool:
    dst = FC / rel
    if dst.exists():
        return True
    dst.parent.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(["curl", "-sf", "--max-time", "60", "-o", str(dst), CDN + rel], capture_output=True)
    if r.returncode != 0:
        dst.unlink(missing_ok=True)
        return False
    return True


def rewrite(p: pathlib.Path) -> None:
    s = p.read_text(encoding="utf-8", errors="surrogateescape")
    t = s.replace(CDN, "/_fc/")
    t = re.sub(r'new URL\(([^,()]+),(["`\'])(/_fc/[^"`\']*)\2\)',
               lambda m: f"new URL({m.group(1)},location.origin+{m.group(2)}{m.group(3)}{m.group(2)})", t)
    if t != s:
        p.write_text(t, encoding="utf-8", errors="surrogateescape")


def scan() -> set[str]:
    need: set[str] = set()
    site_dir = FC / "sites" / SITE
    for p in list(FC.rglob("*")):
        if not p.is_file() or p.suffix not in TEXT:
            continue
        s = p.read_text(encoding="utf-8", errors="ignore")
        # sibling module references inside the site folder
        for m in re.finditer(r'["`\'](?:\./|/_fc/sites/%s/)([A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.mjs)["`\']' % SITE, s):
            need.add(f"sites/{SITE}/{m.group(1)}")
        # any other CDN-hosted file (already rewritten to /_fc/...)
        for m in re.finditer(r'/_fc/((?:assets|images|modules|third-party-assets|cms|sites)/[A-Za-z0-9_\-./]+\.[A-Za-z0-9]+)', s):
            need.add(m.group(1))
        # CMS chunks next to a module:  new URL(`./x.framercms`, .../modules/<a>/<b>/<file>.js)
        for m in re.finditer(r'new URL\(`\./([\w\-]+\.framercms)`,location\.origin\+`/_fc/modules/(\w+)/(\w+)/', s):
            need.add(f"cms/{m.group(2)}/{m.group(3)}/{m.group(1)}")
    return {n for n in need if not (FC / n).exists()}


total = 0
for rnd in range(1, 8):
    miss = scan()
    if not miss:
        print("round", rnd, "closure reached")
        break
    with ThreadPoolExecutor(12) as ex:
        res = dict(zip(sorted(miss), ex.map(fetch, sorted(miss))))
    ok = [n for n, v in res.items() if v]
    bad = [n for n, v in res.items() if not v]
    for n in ok:
        if n.endswith(TEXT):
            rewrite(FC / n)
    total += len(ok)
    print(f"round {rnd}: wanted {len(miss)}, downloaded {len(ok)}, unavailable {len(bad)}")
    if bad:
        print("  e.g.", bad[:3])
    if not ok:
        break
print("downloaded total", total)
