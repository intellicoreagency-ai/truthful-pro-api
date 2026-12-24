// Privacy + Terms links at the bottom of every page (the Framer footer itself is not edited).
(function () {
  var L = { ar: ['سياسة الخصوصية', 'شروط الاستخدام'], ur: ['رازداری کی پالیسی', 'استعمال کی شرائط'], ru: ['Политика конфиденциальности', 'Условия использования'], zh: ['隐私政策', '使用条款'], fr: ['Politique de confidentialité', "Conditions d'utilisation"], en: ['Privacy Policy', 'Terms of Use'] };
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(), t = L[lang] || L.en;
  var d = document.createElement('div');
  d.id = 'legal-links';
  d.style.cssText = 'position:relative;z-index:2147482000;background:#0a0a0a;text-align:center;padding:18px 16px 84px;font:500 14px/1.6 system-ui,Cairo,sans-serif;display:flex;gap:24px;justify-content:center;flex-wrap:wrap';
  [['/privacy', t[0]], ['/terms', t[1]]].forEach(function (x) {
    var a = document.createElement('a');
    a.href = x[0]; a.textContent = x[1]; a.style.cssText = 'color:#d9d9d9;text-decoration:underline;text-underline-offset:3px';
    d.appendChild(a);
  });
  document.body.appendChild(d);
})();
