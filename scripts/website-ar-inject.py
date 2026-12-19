#!/usr/bin/env python3
"""Idempotent head injection: self-hosted fonts, Arabic cleanup (Cairo, mirrored layout, Western digits)."""
import glob, os, re
W = os.path.join(os.path.dirname(__file__), '..', 'website')
MARK = '<!--tc-fonts-->'
COMMON = MARK + '<style>html{background:#0a0a0a}#store-badges{display:none}html.tc-ready #store-badges{display:block}html,body{overflow-anchor:none}input.tf-fld,.tf-dds{display:block;-webkit-appearance:none;appearance:none;background-clip:padding-box}.tf-fld,.tf-fld:focus,.tf-fld:focus-visible,.tf-dds:focus,.tf-dds:focus-visible,.tf-ddb:focus-visible{outline:0!important;-webkit-tap-highlight-color:transparent}.tf-fld::-webkit-textfield-decoration-container{outline:0;box-shadow:none}*{-webkit-tap-highlight-color:transparent}[data-framer-name="Hero Heading Content"]{opacity:1!important;transform:none!important}a[data-highlight="true"]:has(>[data-framer-name="Text Wrapper"][style*="4fdd7769"]){background-color:var(--token-4fdd7769-e1d0-45b2-8e3d-fe484baba321,#ff991c)}[data-framer-name="Video Container"],[data-framer-name="Map"]{display:none!important}[data-framer-name="Main"]:has([data-framer-name="Contact Information"]){padding-top:96px!important}[data-framer-name="Contact Information"]{display:none!important}[data-framer-name="Main"]:has([data-framer-name="Contact Information"])>div>[data-framer-name="Heading"],[data-framer-name="Main"]:has([data-framer-name="Contact Information"])>[data-framer-name="Heading"]{display:none!important}[data-framer-name="Main"]:has([data-framer-name="Contact Information"])>[data-framer-name="Service Request Form"]{order:-1}</style><link rel="stylesheet" href="/fonts/fonts.css"><script defer src="/localization-review.js"></script><!--/tc-fonts-->'
AR = ('<!--tc-ar-->'
      '<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/cairo-arabic-wght-normal.woff2">'
      '<style id="arabic-layout">'
      'html[dir="rtl"] body{direction:rtl}html[lang^="ar"] body *{text-transform:none!important;letter-spacing:0!important}'
      'html[lang^="ar"] body *:not(svg):not(svg *){font-family:"Cairo",system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif!important}'
      'html[dir="rtl"] :is([data-framer-name="Service Details"],[data-framer-name="Newsletter Signup"],[data-framer-name="Question Wrapper"],main article,[role="listbox"],.tf-box){direction:rtl}'
      'html[dir="rtl"] [data-framer-name="Service Details"] :is(ul,ol){padding-inline-start:1.35em;padding-inline-end:0}'
      'html[dir="rtl"] :is(input[type="email"],input[type="tel"],input[type="url"]){direction:ltr;text-align:right}'
      'html[lang^="ar"] section:has(>ul[style*="list-style-type"]),html[lang^="ar"] ul[style*="list-style-type"],html[lang^="ar"] [data-framer-name="Tags"],html[lang^="ar"] [data-framer-name="Tags"] *{direction:ltr!important}'
      'html[dir="rtl"] ul.framer-text{direction:rtl!important;padding-left:0!important;padding-right:1.35em!important}html[dir="rtl"] ul.framer-text>li{direction:rtl!important;text-align:right!important}'
      'html[dir="rtl"] ol{direction:rtl!important;padding-left:0;padding-right:1.7em}html[dir="rtl"] ol>li{direction:rtl!important;text-align:right}'
      '</style><style id="hero-first-paint">[data-framer-name="Hero Heading Content"]{opacity:1!important;transform:none!important}</style>'
      '<script defer src="/ar-fix.js"></script><!--/tc-ar-->')
n = 0
for f in glob.glob(W + '/**/*.html', recursive=True):
    if '/_fc/' in f.replace('\\', '/'): continue
    s = open(f, encoding='utf-8').read(); o = s
    s = re.sub(r'<!--tc-fonts-->.*?<!--/tc-fonts-->', '', s, flags=re.S)
    s = re.sub(r'<!--tc-ar-->.*?<!--/tc-ar-->', '', s, flags=re.S)
    # remove Codex's earlier live-only blocks if present (replaced by the ones above)
    s = re.sub(r'<style id="arabic-layout">.*?</style>', '', s, flags=re.S)
    s = re.sub(r'<style id="hero-first-paint">.*?</style>', '', s, flags=re.S)
    s = re.sub(r'<script defer src="/(arabic-layout|localization-review)\.js"></script>', '', s)
    s = s.replace('fetchPriority="low" src="/_fc/sites/', 'fetchPriority="high" src="/_fc/sites/')
    for js in ('open-pages', 'lang-switch', 'btn-fix', 'form-shim', 'seo-override'):  # head scripts no longer block first paint
        s = s.replace('<script src="/%s.js"></script>' % js, '<script defer src="/%s.js"></script>' % js)
    is_ar = os.path.relpath(f, W).replace('\\', '/').startswith('ar/')
    s = s.replace('</head>', COMMON + (AR if is_ar else '') + '</head>', 1)
    if s != o: open(f, 'w', encoding='utf-8').write(s); n += 1
print('pages updated', n)
