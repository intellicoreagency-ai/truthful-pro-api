(() => {
  const arabic = /^\/ar(?:\/|$)/.test(location.pathname);
  const seoTemplate = /تحسين محركات البحث|وكالة سيو|\bwhat is seo\b|\bseo rankings\b|\bseo agency\b|\bsearch engine optimization\b/i;
  const unrelatedCopy = /^(إنشاء المحتوى وتحسينه|content creation and optimization)\s*[:：]?$/i;
  const newsletterCopy = new Map([
    ['Join our newsletter list', 'اشترك في نشرتنا البريدية'],
    ['Sign up to get the most recent blog articles in your email every week.', 'اشترك لتصلك أحدث الأدلة والمقالات عبر البريد الإلكتروني كل أسبوع.'],
    ['Subscribe', 'اشترك'],
    ['Your email address', 'بريدك الإلكتروني'],
    ['Enter your email', 'أدخل بريدك الإلكتروني'],
    ['Email', 'البريد الإلكتروني'],
  ]);
  const clearanceFaq = {
    ar: ['الأسئلة الشائعة عن تخليص المعاملات', 'ما الخدمات التي تقدمونها؟', 'نساعد الأفراد والشركات في إعداد المستندات ومتابعة المعاملات الحكومية في دبي والإمارات.', 'ما المستندات المطلوبة للبدء؟', 'تختلف المستندات حسب المعاملة. اختر الخدمة المطلوبة ليحدد لك الفريق المستندات المناسبة.', 'كيف تُدفع الرسوم الحكومية؟', 'تدفع الرسوم الحكومية مباشرة للجهة المختصة عبر رابطها الرسمي. أتعاب التخليص منفصلة.'],
    en: ['Document clearance FAQs', 'What services do you provide?', 'We help individuals and companies prepare documents and follow up on government transactions in Dubai and the UAE.', 'What documents do I need to get started?', 'Requirements depend on the transaction. Select your service and our team will tell you which documents you need.', 'How do I pay government fees?', 'You pay government fees directly to the relevant authority through its official link. Our service fees are separate.'],
    fr: ['Questions fréquentes sur les démarches administratives', 'Quels services proposez-vous ?', 'Nous aidons les particuliers et les entreprises à préparer leurs documents et à suivre leurs démarches administratives à Dubaï et aux Émirats arabes unis.', 'Quels documents faut-il pour commencer ?', 'Les pièces requises varient selon la démarche. Sélectionnez votre service et notre équipe vous indiquera les documents nécessaires.', 'Comment payer les frais administratifs ?', 'Vous réglez les frais directement auprès de l’autorité compétente via son lien officiel. Nos honoraires sont facturés séparément.'],
    ru: ['Частые вопросы об оформлении документов', 'Какие услуги вы предоставляете?', 'Мы помогаем частным лицам и компаниям подготовить документы и отслеживать ход государственных процедур в Дубае и ОАЭ.', 'Какие документы нужны для начала?', 'Список зависит от процедуры. Выберите услугу, и наша команда уточнит, какие документы понадобятся.', 'Как оплатить государственные сборы?', 'Оплатите сборы напрямую соответствующему ведомству по его официальной ссылке. Стоимость наших услуг оплачивается отдельно.'],
    zh: ['政府手续代办常见问题', '你们提供哪些服务？', '我们帮助个人和企业准备材料，并跟进在迪拜及阿联酋的政府手续。', '办理前需要准备哪些材料？', '所需材料因手续而异。请选择所需服务，我们的团队会告知您需要提供哪些材料。', '如何缴纳政府费用？', '请通过主管部门的官方链接直接缴费。我们的服务费单独收取。'],
    ur: ['سرکاری دستاویزات اور کارروائی سے متعلق عام سوالات', 'آپ کون سی خدمات فراہم کرتے ہیں؟', 'ہم دبئی اور متحدہ عرب امارات میں افراد اور کمپنیوں کو دستاویزات تیار کرنے اور سرکاری کارروائی کی پیروی میں مدد دیتے ہیں۔', 'درخواست شروع کرنے کے لیے کون سی دستاویزات درکار ہیں؟', 'مطلوبہ دستاویزات کارروائی کے مطابق مختلف ہوتی ہیں۔ اپنی خدمت منتخب کریں، ہماری ٹیم ضروری دستاویزات بتائے گی۔', 'سرکاری فیس کیسے ادا کی جاتی ہے؟', 'سرکاری فیس متعلقہ ادارے کے سرکاری لنک کے ذریعے براہ راست ادا کریں۔ ہماری سروس فیس الگ ہے۔'],
  };

  function insertClearanceFaq(template) {
    const lang = (document.documentElement.lang || 'en').split('-')[0];
    const copy = clearanceFaq[lang] || clearanceFaq.en;
    const anchor = template.closest('.ssr-variant') || template;
    const current = document.querySelector('.clearance-faq');
    if (current?.matches('.clearance-faq') && current.lang === lang) return;
    const faq = document.createElement('section');
    faq.className = 'clearance-faq';
    faq.lang = lang;
    faq.dir = /^(ar|ur)$/.test(lang) ? 'rtl' : 'ltr';
    const heading = document.createElement('h2');
    heading.textContent = copy[0];
    faq.append(heading);
    for (let i = 1; i < copy.length; i += 2) {
      const item = document.createElement('details');
      const title = document.createElement('summary');
      const answer = document.createElement('p');
      title.textContent = copy[i];
      answer.textContent = copy[i + 1];
      item.append(title, answer);
      faq.append(item);
    }
    if (current?.matches('.clearance-faq')) current.replaceWith(faq);
    else anchor.after(faq);
  }
  const style = document.createElement('style');
  style.textContent = `
    .clearance-faq{position:relative;z-index:2;color:inherit;width:min(100% - 32px,800px);margin:36px auto;text-align:start}
    .clearance-faq h2{color:#fff;font-size:28px;line-height:1.3;font-weight:700;margin:0 0 16px}
    .clearance-faq details{border-radius:24px;background:#181818;border:1px solid rgba(255,255,255,.1);color:#fff;margin:12px 0;padding:14px 16px}
    .clearance-faq summary{cursor:pointer;min-height:34px;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px;font-weight:600;font-size:16px}
    .clearance-faq summary::-webkit-details-marker{display:none}
    .clearance-faq summary::after{content:"+";flex:none;width:34px;height:34px;border-radius:10px;background:#ff991c;color:#0a0a0a;font-size:22px;font-weight:700;line-height:34px;text-align:center}
    .clearance-faq details[open] summary::after{content:"–"}
    .clearance-faq p{margin:12px 0 0;line-height:1.6;color:rgba(255,255,255,.8)}
    [data-template-hidden]{display:none!important}
    html[lang^="ar"] [data-framer-name="Question Wrapper"],
    html[lang^="ar"] [data-framer-name="Service Details"] {direction:rtl;text-align:right}
    html[lang^="ar"] [data-framer-name="Question Wrapper"] > div {direction:rtl}
    html[lang^="ar"] [data-framer-name="Question Wrapper"] :is(h3,h4),
    html[lang^="ar"] [data-framer-name="Service Details"] :is(h2,h3,h4,p,li) {text-align:right!important}
    html[lang^="ar"] [data-framer-name="Service Details"] :is(ul,ol) {direction:rtl;padding-right:1.35em;padding-left:0}
  `;
  document.head.append(style);
  function refresh() {
    for (const faq of document.querySelectorAll('[data-framer-name="FAQ"]')) {
      if ([...faq.querySelectorAll('h3,h4')].some(heading => seoTemplate.test(heading.textContent))) {
        faq.setAttribute('data-template-hidden', '');
        if (faq.getBoundingClientRect().width || !faq.closest('.ssr-variant') || getComputedStyle(faq.closest('.ssr-variant')).display !== 'none') insertClearanceFaq(faq);
      }
    }
    for (const paragraph of document.querySelectorAll('[data-framer-name="Service Details"] p')) {
      if (!unrelatedCopy.test(paragraph.textContent.trim())) continue;
      paragraph.setAttribute('data-template-hidden', '');
      const following = paragraph.nextElementSibling;
      if (following?.matches('ul,ol')) following.setAttribute('data-template-hidden', '');
    }
    if (!arabic) return;
    for (const section of document.querySelectorAll('[data-framer-name="Newsletter Signup"]')) {
      section.dir = 'rtl';
      for (const text of section.querySelectorAll('h2,h3,p,button,span')) {
        const translated = newsletterCopy.get(text.textContent.trim());
        if (translated && !text.childElementCount) text.textContent = translated;
      }
      for (const input of section.querySelectorAll('input[placeholder]')) {
        const translated = newsletterCopy.get(input.placeholder);
        if (translated) input.placeholder = translated;
      }
    }
  }
  function start() {
    refresh();
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        refresh();
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

/* tc-ph: replace Framer template placeholders on every page */
(() => {
  const map = { 'Jane Smith': 'Your full name', 'jane@framer.com': 'you@example.com' };
  function fix() { document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(i => { const t = map[i.placeholder]; if (t) i.placeholder = t; }); }
  let n = 0; const iv = setInterval(() => { fix(); if (++n > 15) clearInterval(iv); }, 1000);
  if (document.readyState !== 'loading') fix(); else document.addEventListener('DOMContentLoaded', fix);
})();
