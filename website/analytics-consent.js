/* Truthful analytics hub — consent-gated, no tracker loads before a choice.
   One GTM container (owner: mrkmallah@gmail.com) fans out to GA4, Meta
   (Facebook/Instagram) and TikTok tags configured inside GTM. IDs for Meta
   and TikTok live in GTM, never hard-coded here. Reject = nothing loads. */
(function () {
  "use strict";
  var GTM_ID = "GTM-57BHZC3C";
  var KEY = "tc_analytics_consent_v2";
  var MAX_AGE_DAYS = 180;
  var isAr = (document.documentElement.lang || "").toLowerCase().indexOf("ar") === 0 ||
    /^\/ar(\/|$)/.test(location.pathname);
  var T = isAr ? {
    title: "ملفات تعريف الارتباط",
    body: "نستخدم التحليلات (Google) والتسويق (Facebook وInstagram وTikTok) فقط بعد موافقتك. الرفض لا يؤثر على استخدام الموقع، ويمكنك تغيير اختيارك في أي وقت.",
    analytics: "التحليلات فقط", all: "قبول الكل", reject: "رفض الكل",
    settings: "إعدادات ملفات الارتباط", label: "موافقة ملفات الارتباط"
  } : {
    title: "Cookies",
    body: "We use analytics (Google) and marketing (Facebook, Instagram, TikTok) only after you agree. Rejecting does not affect using the site, and you can change your choice at any time.",
    analytics: "Analytics only", all: "Accept all", reject: "Reject all",
    settings: "Cookie settings", label: "Cookie consent"
  };

  function readChoice() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!v || ["analytics", "all", "denied"].indexOf(v.choice) < 0) return null;
      if (Date.now() - v.ts > MAX_AGE_DAYS * 864e5) return null;
      return v.choice;
    } catch (e) { return null; }
  }
  function saveChoice(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ choice: choice, ts: Date.now() })); } catch (e) {}
  }

  var loaded = false;
  function loadGtm(choice) {
    if (loaded || choice === "denied") return;
    loaded = true;
    var marketing = choice === "all" ? "granted" : "denied";
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    /* Consent Mode v2: everything denied first, then grant what was chosen.
       GTM tags for Meta/TikTok must trigger on ad_storage=granted only. */
    window.gtag("consent", "default", {
      ad_storage: "denied", ad_user_data: "denied",
      ad_personalization: "denied", analytics_storage: "denied",
      wait_for_update: 500
    });
    window.gtag("consent", "update", {
      ad_storage: marketing, ad_user_data: marketing,
      ad_personalization: marketing, analytics_storage: "granted"
    });
    window.dataLayer.push({ event: "tc_consent", tc_consent_choice: choice });
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
    document.head.appendChild(s);
    /* Conversion clicks, no personal data: WhatsApp / phone / booking. */
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      var href = a.getAttribute("href") || "";
      var name = /wa\.me|whatsapp/i.test(href) ? "whatsapp_click"
        : /^tel:/i.test(href) ? "phone_click"
        : /\/book(\b|\/|\?)/.test(href) ? "booking_click" : null;
      if (name) window.dataLayer.push({ event: name, page_path: location.pathname });
    });
  }

  function hideBanner() {
    var el = document.getElementById("tc-consent");
    if (el) el.remove();
    var pill = document.getElementById("tc-cookie-settings");
    if (pill) pill.style.display = "";
  }
  function showBanner() {
    hideBanner();
    var pill = document.getElementById("tc-cookie-settings");
    if (pill) pill.style.display = "none";
    var box = document.createElement("div");
    box.id = "tc-consent";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", T.label);
    box.dir = isAr ? "rtl" : "ltr";
    box.style.cssText = "position:fixed;inset-inline:16px;bottom:16px;z-index:2147483000;max-width:560px;margin-inline:auto;background:#0e1626;color:#f4f7fb;border:1px solid rgba(255,255,255,.25);border-radius:16px;padding:20px 22px;box-shadow:0 18px 50px rgba(0,0,0,.45);font-family:system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif";
    var h = document.createElement("h2");
    h.textContent = T.title;
    h.style.cssText = "margin:0 0 8px;font-size:17px";
    var p = document.createElement("p");
    p.textContent = T.body;
    p.style.cssText = "margin:0 0 16px;font-size:14px;line-height:1.65";
    box.appendChild(h); box.appendChild(p);
    var row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap";
    [["all", T.all], ["analytics", T.analytics], ["denied", T.reject]].forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = pair[1];
      b.style.cssText = "flex:1 1 140px;min-height:48px;padding:12px 14px;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer;border:2px solid #2f6fed;background:" +
        (pair[0] === "all" ? "#2f6fed;color:#fff" : "transparent;color:#f4f7fb");
      b.addEventListener("click", function () {
        saveChoice(pair[0]); hideBanner(); loadGtm(pair[0]);
      });
      row.appendChild(b);
    });
    box.appendChild(row);
    document.body.appendChild(box);
  }
  function showSettingsLink() {
    if (document.getElementById("tc-cookie-settings")) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "tc-cookie-settings";
    btn.textContent = T.settings; btn.dir = isAr ? "rtl" : "ltr";
    btn.style.cssText = "position:fixed;inset-inline-start:16px;bottom:16px;z-index:2147482999;background:#0e1626;color:#f4f7fb;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:9px 16px;font-size:13px;font-weight:600;cursor:pointer;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif";
    btn.addEventListener("click", showBanner);
    document.body.appendChild(btn);
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-cookie-settings]");
    if (t) { e.preventDefault(); showBanner(); }
  });
  function init() {
    showSettingsLink();
    var choice = readChoice();
    if (choice === "all" || choice === "analytics") loadGtm(choice);
    else if (choice !== "denied") showBanner();
  }
  if (document.body) init();
  else document.addEventListener("DOMContentLoaded", init);
})();
