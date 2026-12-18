(() => {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const labels = {
    'Join our newsletter list': 'اشترك في نشرتنا البريدية',
    'Sign up to get the most recent blog articles in your email every week': 'اشترك لتصلك أحدث الأدلة والمقالات عبر البريد الإلكتروني كل أسبوع',
    'Subscribe': 'اشترك',
    'you@example.com': 'البريد الإلكتروني',
  };

  const editorNote = /يجب إضافة نتيجة الترخيص المحددة وتاريخ الإنجاز هنا فقط إذا كانت مؤكدة بموجب سجلات الحالة الفعلية\./g;
  function formatArticleText() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const parent = node.parentElement;
      if (!parent || parent.closest('script,style,noscript,textarea,input,code,pre,bdi,[dir="ltr"],a[href^="tel:"],a[href^="mailto:"]')) continue;
      const value = node.nodeValue;
      let next = value.replace(editorNote, '');
      if (/[٠-٩\u0621-\u064a]/.test(next) || /^\s*[+.%\d,]+\s*$/.test(next)) {
        next = next.replace(/\+?\d[\d., -]*\d?|%/g, number => {
          if (/^(?:\+?971|0[245679])(?:[ -]?\d){7,}$/.test(number.trim())) return number;
          return number.replace(/[0-9]/g, digit => arabicDigits[digit]).replace(/,(?=[٠-٩])/g, '٬').replace(/\.(?=[٠-٩])/g, '٫').replace(/%/g, '٪');
        });
      }
      if (value !== next) node.nodeValue = next;
    }
  }
  function refresh() {
    formatArticleText();
    for (const label of document.querySelectorAll('[data-framer-name="Question Wrapper"] :is(h3,h4,p,span), select option, [role="option"], .tf-sl')) {
      const value = label.textContent;
      if (!label.childElementCount && /[0-9]/.test(value)) {
        label.textContent = value.replace(/[0-9]/g, digit => arabicDigits[digit]);
      }
    }
    for (const field of document.querySelectorAll('[data-framer-name="Newsletter Signup"] :is(h2,h3,p,span,button,input)')) {
      if (!field.childElementCount) {
        const translated = labels[field.textContent.trim().replace(/\.$/, '')];
        if (translated) field.textContent = translated;
      }
      for (const attribute of ['placeholder', 'value', 'aria-label']) {
        const translated = labels[field.getAttribute(attribute)];
        if (translated && (attribute !== 'value' || field.type === 'submit')) field.setAttribute(attribute, translated);
      }
    }
  }
  function start() {
    refresh();
    let frame;
    new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; refresh(); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
