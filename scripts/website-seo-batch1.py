#!/usr/bin/env python3
"""Batch 1 SEO for website/: short titles+descriptions for 12 CMS pages (EN).
Run from inside website/. Idempotent. Writes seo-override.js and patches static <head>."""
import html, json, pathlib, re

PAGES = {
  "case-studies/uae-company-formation-australian-entrepreneur": ("UAE Company Formation for an Australian Investor | Truthful", "How we guided a foreign investor through UAE company formation: licence options, documents and approvals."),
  "case-studies/turkish-national-uae-residency-emirates-id": ("Overstay to UAE Residency & Emirates ID | Truthful", "A client with an overstay regularised his UAE status: work permit, visa, fines, medical test and Emirates ID."),
  "case-studies/commercial-debt-recovery-legal-action-uae": ("Commercial Debt Recovery in the UAE | Truthful", "How we coordinated claims, documents and legal follow-up until a business recovered its unpaid commercial debts."),
  "case-studies/company-ownership-change-ejari-renewal-uae": ("Company Ownership Change & Ejari Renewal Dubai | Truthful", "Partners removed and Ejari renewed while the owner was abroad: Notary Public, economic department and Ejari handled."),
  "case-studies/document-attestation-coordination-uae": ("Document Attestation Case Study UAE | Truthful", "How we organised and coordinated document attestation for use in a UAE administrative or business process."),
  "case-studies/uae-wps-compliance-establishment-block-resolution": ("WPS Compliance & Establishment Block Fix | Truthful", "A company establishment block caused by WPS salary issues, resolved with MOHRE and a WPS salary account."),
  "articles/uae-trade-licence-renewal-guide": ("UAE Trade Licence Renewal: Documents & Process | Truthful", "Renew your UAE trade licence: required documents, timelines and how our PRO team handles the application for you."),
  "articles/uae-customs-clearance-guide": ("UAE Customs Clearance Guide: Documents & Steps | Truthful", "How UAE customs clearance works, the documents usually required and how to prepare for import and export."),
  "articles/VATSLUG": ("UAE VAT Registration: Requirements & TRN | Truthful", "VAT registration for UAE businesses: documents, EmaraTax steps and how to obtain your Tax Registration Number."),
  "articles/appointing-legal-experts-uae": ("Appointing a Legal Expert in UAE Courts | Truthful", "How a legal expert is appointed in a UAE court case or dispute, and the document coordination we handle for you."),
  "articles/uae-company-liquidation-services": ("UAE Company Liquidation: Steps & Requirements | Truthful", "Closing a company in the UAE: liquidation procedures, documents and coordination with the licensing authority."),
  "articles/uae-tourist-schengen-visa-services": ("UAE Tourist & Schengen Visa Services | Truthful", "Help with UAE tourist visas and Schengen applications: requirements, document preparation and follow-up."),
}

import sys
VAT = sys.argv[1] if len(sys.argv) > 1 else "uae-residency-emirates-id-guide"
PAGES = {k.replace("VATSLUG", VAT): v for k, v in PAGES.items()}

def patch(path, title, desc):
    f = pathlib.Path(path, "index.html")
    if not f.exists():
        print("MISSING", path); return
    s = f.read_text(encoding="utf-8")
    t, d = html.escape(title, quote=False), html.escape(desc, quote=True)
    s = re.sub(r"<title>[^<]*</title>", lambda m: f"<title>{t}</title>", s, count=1)
    for pat in (r'(<meta name="description" content=")[^"]*(")',
                r'(<meta property="og:description" content=")[^"]*(")',
                r'(<meta name="twitter:description" content=")[^"]*(")'):
        s = re.sub(pat, lambda m: m.group(1) + d + m.group(2), s, count=1)
    for pat in (r'(<meta property="og:title" content=")[^"]*(")',
                r'(<meta name="twitter:title" content=")[^"]*(")'):
        s = re.sub(pat, lambda m: m.group(1) + t + m.group(2), s, count=1)
    f.write_text(s, encoding="utf-8")

for p, (t, d) in PAGES.items():
    patch(p, t, d)

# runtime guard: Framer re-sets the long CMS title after hydration/navigation
MAP = {"/" + p: {"t": t, "d": d} for p, (t, d) in PAGES.items()}
js = """(function () {
  var M = %s;
  function key() { return location.pathname.replace(/\\/+$/, ""); }
  function apply() {
    var e = M[key()]; if (!e) return;
    if (document.title !== e.t) document.title = e.t;
    [['meta[name="description"]', e.d], ['meta[property="og:description"]', e.d], ['meta[name="twitter:description"]', e.d],
     ['meta[property="og:title"]', e.t], ['meta[name="twitter:title"]', e.t]].forEach(function (x) {
      var el = document.head.querySelector(x[0]);
      if (el && el.getAttribute('content') !== x[1]) el.setAttribute('content', x[1]);
    });
  }
  function alts() {
    var ar = location.pathname.indexOf('/ar') === 0;
    document.querySelectorAll('img[src*="ytimg.com"]:not([alt]), img[src*="ytimg.com"][alt=""]').forEach(function (i) {
      i.setAttribute('alt', ar ? '\u062a\u0631\u0648\u062b\u0641\u0648\u0644 \u0644\u062a\u062e\u0644\u064a\u0635 \u0627\u0644\u0645\u0639\u0627\u0645\u0644\u0627\u062a \u2013 \u0641\u064a\u062f\u064a\u0648 \u062a\u0639\u0631\u064a\u0641\u064a \u0628\u0627\u0644\u0634\u0631\u0643\u0629' : 'Truthful Clearance Services \u2013 company overview video');
    });
  }
  apply();
  new MutationObserver(apply).observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['content'] });
  window.addEventListener('load', alts);
  [1500, 4000, 8000].forEach(function (t) { setTimeout(alts, t); });
})();
""" % json.dumps(MAP, ensure_ascii=False, indent=1)
pathlib.Path("seo-override.js").write_text(js, encoding="utf-8")

# inject once, right after form-shim.js
for f in pathlib.Path(".").rglob("index.html"):
    if "_fc" in f.parts:
        continue
    s = f.read_text(encoding="utf-8")
    if "/seo-override.js" in s or "/form-shim.js" not in s:
        continue
    s = s.replace('<script src="/form-shim.js"></script>', '<script src="/form-shim.js"></script><script src="/seo-override.js"></script>', 1)
    f.write_text(s, encoding="utf-8")
print("done", len(PAGES))
