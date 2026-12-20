// "Start your request" button on every page -> the web version of the customer app (same account, same requirements,
// same documents, managed from the manager dashboard). Campaign tags on the site URL are passed on so the dashboard KPI sees the source.
// BEFORE PUBLIC LAUNCH: set APP_URL to the production web app (e.g. https://app.truthfulclearance.com). Now = staging, for the owner's tests.
(function () {
  var APP_URL = 'https://truthful-pro-app-staging.pages.dev';
  if (!APP_URL) return;
  var L = { ar: 'ابدأ طلبك', ur: 'اپنی درخواست شروع کریں', ru: 'Начать заявку', zh: '开始办理', fr: 'Démarrer ma demande', en: 'Start your request' };
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var p = new URLSearchParams(location.search), q = new URLSearchParams();
  q.set('utm_source', p.get('utm_source') || p.get('src') || 'website');
  q.set('utm_campaign', p.get('utm_campaign') || p.get('c') || 'site');
  var a = document.createElement('a');
  a.id = 'app-cta'; a.href = APP_URL + '/?' + q.toString(); a.rel = 'noopener'; a.textContent = L[lang] || L.en;
  a.style.cssText = 'position:fixed;z-index:2147483000;bottom:18px;inset-inline-end:18px;background:#0a0a0a;color:#ff991c;border:1px solid #ff991c;border-radius:16px;padding:14px 22px;font:700 16px/1.2 system-ui,Cairo,sans-serif;text-decoration:none;box-shadow:0 8px 24px rgba(0,0,0,.35)';
  document.body.appendChild(a);
})();
