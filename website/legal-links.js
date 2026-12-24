// Legal-agreement links at the bottom of every page (the Framer footer itself is not edited).
(function () {
  if (document.getElementById('legal-links')) return; // static bar already in the HTML (homepages)
  var L = {
    ar: ['سياسة الخصوصية', 'شروط الاستخدام', 'سياسة ملفات الارتباط', 'سياسة الاسترداد والإلغاء', 'معالجة البيانات والمعالجون الفرعيون', 'سياسة الاستخدام المقبول'],
    ur: ['رازداری پالیسی', 'شرائطِ استعمال', 'کوکی پالیسی', 'واپسی و منسوخی پالیسی', 'ڈیٹا پروسیسنگ و ذیلی پروسیسرز', 'قابلِ قبول استعمال پالیسی'],
    ru: ['Политика конфиденциальности', 'Условия использования', 'Политика cookie', 'Политика возврата и отмены', 'Обработка данных и субобработчики', 'Политика допустимого использования'],
    zh: ['隐私政策', '使用条款', 'Cookie政策', '退款与取消政策', '数据处理与分处理者', '可接受使用政策'],
    fr: ['Politique de confidentialité', "Conditions d'utilisation", 'Politique relative aux cookies', 'Politique de remboursement et d’annulation', 'Traitement des données et sous-traitants', 'Politique d’utilisation acceptable'],
    en: ['Privacy Policy', 'Terms of Use', 'Cookie Policy', 'Refund and Cancellation Policy', 'Data Processing and Subprocessors', 'Acceptable Use Policy']
  };
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(), t = L[lang] || L.en;
  var d = document.createElement('div');
  d.id = 'legal-links';
  d.style.cssText = 'position:relative;z-index:2147482000;background:#0a0a0a;text-align:center;padding:18px 16px 84px;font:500 14px/1.6 system-ui,Cairo,sans-serif;display:flex;gap:24px;justify-content:center;flex-wrap:wrap';
  [[lang === 'ar' ? '/ar/privacy' : '/privacy', t[0]], [lang === 'ar' ? '/ar/terms' : '/terms', t[1]], ['/cookies', t[2]], ['/refund', t[3]], ['/data-processing', t[4]], ['/acceptable-use', t[5]]].forEach(function (x) {
    var a = document.createElement('a');
    a.href = x[0]; a.textContent = x[1]; a.style.cssText = 'color:#d9d9d9;text-decoration:underline;text-underline-offset:3px';
    d.appendChild(a);
  });
  document.body.appendChild(d);
})();
