(function () {
  var M = {
 "/case-studies/uae-company-formation-australian-entrepreneur": {
  "t": "UAE Company Formation for an Australian Investor | Truthful",
  "d": "How we guided a foreign investor through UAE company formation: licence options, documents and approvals."
 },
 "/case-studies/turkish-national-uae-residency-emirates-id": {
  "t": "Overstay to UAE Residency & Emirates ID | Truthful",
  "d": "A client with an overstay regularised his UAE status: work permit, visa, fines, medical test and Emirates ID."
 },
 "/case-studies/commercial-debt-recovery-legal-action-uae": {
  "t": "Commercial Debt Recovery in the UAE | Truthful",
  "d": "How we coordinated claims, documents and legal follow-up until a business recovered its unpaid commercial debts."
 },
 "/case-studies/company-ownership-change-ejari-renewal-uae": {
  "t": "Company Ownership Change & Ejari Renewal Dubai | Truthful",
  "d": "Partners removed and Ejari renewed while the owner was abroad: Notary Public, economic department and Ejari handled."
 },
 "/case-studies/document-attestation-coordination-uae": {
  "t": "Document Attestation Case Study UAE | Truthful",
  "d": "How we organised and coordinated document attestation for use in a UAE administrative or business process."
 },
 "/case-studies/uae-wps-compliance-establishment-block-resolution": {
  "t": "WPS Compliance & Establishment Block Fix | Truthful",
  "d": "A company establishment block caused by WPS salary issues, resolved with MOHRE and a WPS salary account."
 },
 "/articles/uae-trade-licence-renewal-guide": {
  "t": "UAE Trade Licence Renewal: Documents & Process | Truthful",
  "d": "Renew your UAE trade licence: required documents, timelines and how our PRO team handles the application for you."
 },
 "/articles/uae-customs-clearance-guide": {
  "t": "UAE Customs Clearance Guide: Documents & Steps | Truthful",
  "d": "How UAE customs clearance works, the documents usually required and how to prepare for import and export."
 },
 "/articles/uae-vat-registration-procedures": {
  "t": "UAE VAT Registration: Requirements & TRN | Truthful",
  "d": "VAT registration for UAE businesses: documents, EmaraTax steps and how to obtain your Tax Registration Number."
 },
 "/articles/appointing-legal-experts-uae": {
  "t": "Appointing a Legal Expert in UAE Courts | Truthful",
  "d": "How a legal expert is appointed in a UAE court case or dispute, and the document coordination we handle for you."
 },
 "/articles/uae-company-liquidation-services": {
  "t": "UAE Company Liquidation: Steps & Requirements | Truthful",
  "d": "Closing a company in the UAE: liquidation procedures, documents and coordination with the licensing authority."
 },
 "/articles/uae-tourist-schengen-visa-services": {
  "t": "UAE Tourist & Schengen Visa Services | Truthful",
  "d": "Help with UAE tourist visas and Schengen applications: requirements, document preparation and follow-up."
 }
};
  function key() { return location.pathname.replace(/\/+$/, ""); }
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
      i.setAttribute('alt', ar ? 'تروثفول لتخليص المعاملات – فيديو تعريفي بالشركة' : 'Truthful Clearance Services – company overview video');
    });
  }
  apply();
  new MutationObserver(apply).observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['content'] });
  window.addEventListener('load', alts);
  [1500, 4000, 8000].forEach(function (t) { setTimeout(alts, t); });
})();
