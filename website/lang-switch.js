/* Language switcher (globe) + client-side translation for ru / zh / fr / ur.
   ar and en are real pages (/ar/...). Other languages translate the English page from /i18n/<lang>.json. */
(function () {
  var L = [
    { c: 'en', n: 'English' }, { c: 'ar', n: 'العربية' }, { c: 'ru', n: 'Русский' },
    { c: 'zh', n: '简体中文' }, { c: 'fr', n: 'Français' }, { c: 'ur', n: 'Urdu' }
  ];
  var LIVE = { en: 1, ar: 1, ru: 1, zh: 1, fr: 1, ur: 1 };
  var KEY = 'tp_lang', isAr = /^\/ar(\/|$)/.test(location.pathname), cur = 'en';
  var stored = null; try { stored = localStorage.getItem(KEY); } catch (e) {}
  if (isAr) cur = 'ar'; else if (stored && /^(ru|zh|fr|ur)$/.test(stored)) cur = stored;
  var TITLE = { en: 'Language', ar: 'اللغة', ru: 'Язык', zh: '语言', fr: 'Langue', ur: 'زبان' };
  var APP = { en: ['Truthful PRO app', 'Coming soon to Google Play and the App Store.'], ar: ['تطبيق تروثفول برو', 'قريبًا على Google Play وApp Store.'],
    ru: ['Приложение Truthful PRO', 'Скоро в Google Play и App Store.'], zh: ['Truthful PRO 应用', '即将登陆 Google Play 和 App Store。'],
    fr: ['Application Truthful PRO', 'Bientôt sur Google Play et l’App Store.'], ur: ['ٹروتھفل پرو ایپ', 'جلد گوگل پلے اور ایپ اسٹور پر۔'] };
  var FONT = {
    ru: 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif',
    zh: '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif',
    ur: '"Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Geeza Pro","Noto Naskh Arabic",-apple-system,system-ui,Tahoma,sans-serif'
  };

  function enPath() { var p = location.pathname.replace(/^\/ar(?=\/|$)/, '') || '/'; return p; }
  function go(c) {
    if (c === cur) { return; }
    try { if (c === 'en' || c === 'ar') localStorage.removeItem(KEY); else localStorage.setItem(KEY, c); } catch (e) {}
    var p = enPath(), t = c === 'ar' ? (p === '/' ? '/ar/' : '/ar' + p) : p;
    if (t === location.pathname) location.reload(); else location.assign(t + location.search + location.hash);
  }
  (function () {
    if (cur === 'ar') return;
    var h = document.documentElement, d = cur === 'ur' ? 'rtl' : 'ltr';
    function fix() { if (h.getAttribute('lang') !== cur) h.setAttribute('lang', cur); if (h.getAttribute('dir') !== d) h.setAttribute('dir', d); }
    fix(); new MutationObserver(fix).observe(h, { attributes: true, attributeFilter: ['lang', 'dir'] });
  })();

  /* ---- chrome ---- */
  var css = document.createElement('style');
  css.textContent = '#lg{position:fixed;top:14px;left:104px;z-index:2147483000;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif}' +
    '#lg button{cursor:pointer;font:inherit;color:inherit}#lg .gb{width:44px;height:44px;border-radius:14px;border:1px solid #ffffff26;background:#0a0a0acc;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:grid;place-items:center;padding:0;color:#ff991c;transition:transform .15s ease,background .15s ease}' +
    '#lg .gb:hover{background:#1f1d1d}#lg .gb:active{transform:scale(.96)}#lg .gb:focus-visible,#lg .it:focus-visible{outline:2px solid #ff991c;outline-offset:2px}' +
    '#lg .mn{position:absolute;top:52px;left:0;min-width:180px;background:#141414;border:1px solid #ffffff26;border-radius:16px;padding:6px;box-shadow:0 12px 32px #0009;display:none}#lg.o .mn{display:block}#lg[data-s=r] .mn{left:auto;right:0}' +
    '#lg .mt{padding:8px 12px 6px;font-size:12px;color:#ffffff80;letter-spacing:.02em}' +
    '#lg .it{display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px;border:0;background:none;color:#fff;font-size:16px;line-height:1.4;padding:10px 12px;border-radius:10px;min-height:44px;text-align:start}' +
    '#lg .it:hover{background:#ffffff14}#lg .it[aria-checked=true]{color:#ff991c}#lg .it svg{opacity:0}#lg .it[aria-checked=true] svg{opacity:1}' +
    '@media (prefers-reduced-motion:reduce){#lg .gb{transition:none}}' + 
    (FONT[cur] ? 'html[lang=' + cur + '] body *:not(svg):not(svg *){font-family:' + FONT[cur] + '!important}html[lang=' + cur + '] #lg{font-family:' + FONT[cur] + '}' : '') +
    '';
  document.head.appendChild(css);

  function build() {
    if (document.getElementById('lg')) return;
    var d = document.createElement('div'); d.id = 'lg';
    var globe = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19"/><path d="M12 2.5c2.6 2.6 4 5.8 4 9.5s-1.4 6.9-4 9.5c-2.6-2.6-4-5.8-4-9.5s1.4-6.9 4-9.5z"/></svg>';
    var chk = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var h = '<button type="button" class="gb" aria-haspopup="menu" aria-expanded="false" aria-label="' + TITLE[cur] + '">' + globe + '</button><div class="mn" role="menu" aria-label="' + TITLE[cur] + '"><div class="mt">' + TITLE[cur] + '</div>';
    L.forEach(function (x) { if (!LIVE[x.c]) return; h += '<button type="button" class="it" role="menuitemradio" aria-checked="' + (x.c === cur) + '" lang="' + x.c + '" data-c="' + x.c + '"><span>' + x.n + '</span>' + chk + '</button>'; });
    d.innerHTML = h + '</div>'; document.body.appendChild(d);
    var gb = d.querySelector('.gb');
    function set(o) { d.classList.toggle('o', o); gb.setAttribute('aria-expanded', o); }
    gb.addEventListener('click', function (e) { e.stopPropagation(); set(!d.classList.contains('o')); if (d.classList.contains('o')) d.querySelector('.it[aria-checked=true]').focus(); });
    d.addEventListener('click', function (e) { var b = e.target.closest('.it'); if (b) { e.stopPropagation(); go(b.getAttribute('data-c')); } });
    document.addEventListener('click', function (e) { if (!d.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && d.classList.contains('o')) { set(false); gb.focus(); }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && d.classList.contains('o')) {
        var its = [].slice.call(d.querySelectorAll('.it')), i = its.indexOf(document.activeElement); e.preventDefault();
        its[(i + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length].focus();
      }
    });
  }

  /* ---- translation (ru/zh/fr/ur) ---- */
  function translate() {
    var sb = document.getElementById('store-badges');
    if (sb && APP[cur]) { sb.setAttribute('lang', cur); sb.setAttribute('dir', cur === 'ur' ? 'rtl' : 'ltr'); sb.querySelector('h2').textContent = APP[cur][0]; sb.querySelector('p').textContent = APP[cur][1]; }
    if (cur === 'en' || cur === 'ar') return;
    fetch('/i18n/' + cur + '.json').then(function (r) { return r.json(); }).then(function (D) {
      var ATTR = ['placeholder', 'aria-label', 'alt', 'title'], busy = false;
      function key(s) { return s.replace(/\s+/g, ' ').trim(); }
      function run() {
        busy = true;
        var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n, ex = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1 };
        while ((n = w.nextNode())) {
          var p = n.parentElement; if (!p || ex[p.tagName] || p.closest('#lg,#store-badges')) continue;
          var k = key(n.nodeValue); if (!k || !D[k]) continue;
          var v = n.nodeValue, lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0];
          n.nodeValue = lead + D[k] + trail;
        }
        document.querySelectorAll('[placeholder],[aria-label],[alt],[title]').forEach(function (e) {
          if (e.closest('#lg,#store-badges')) return;
          ATTR.forEach(function (a) { var v = e.getAttribute(a); if (v && D[key(v)]) e.setAttribute(a, D[key(v)]); });
        });
        busy = false;
      }
      var t = null;
      new MutationObserver(function () { if (busy) return; clearTimeout(t); t = setTimeout(run, 60); })
        .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
      run();
    }).catch(function () {});
  }

  function place() {
    var d = document.getElementById('lg'); if (!d) return;
    var box = document.querySelector('.framer-1559ned-container'), W = document.documentElement.clientWidth, S = 44, x, y = 14, rtl = false;
    if (box) {
      var logo = null, all = box.querySelectorAll('*'), end = null, i, r;
      var imgs = box.querySelectorAll('img');
      for (i = 0; i < imgs.length; i++) { r = imgs[i].getBoundingClientRect(); if (r.width > 20 && r.height > 20 && r.top < 120) { logo = r; break; } }
      rtl = logo ? logo.left + logo.width / 2 > W / 2 : document.documentElement.dir === 'rtl';
      for (i = 0; i < all.length; i++) {
        r = all[i].getBoundingClientRect();
        if (r.width < 30 || r.width > 260 || r.height < 30 || r.height > 80 || r.top > 110 || r.bottom < 0) continue;
        if (logo && r.left < logo.right + 4 && r.right > logo.left - 4) continue;
        if (!end || (rtl ? r.left < end.left : r.right > end.right)) end = r;
      }
      if (end) { y = Math.max(8, Math.round(end.top + end.height / 2 - S / 2)); x = rtl ? end.right + 12 : end.left - 12 - S; }
    }
    if (x == null) { rtl = document.documentElement.dir === 'rtl'; x = rtl ? 20 + 44 : W - 20 - 44 - 12 - S; }
    d.setAttribute('data-s', x > W / 2 ? 'r' : 'l'); d.style.top = y + 'px'; d.style.left = Math.round(Math.max(4, Math.min(W - S - 4, x))) + 'px';
  }
  function start() {
    build(); place();
    [300, 1200, 3000].forEach(function (t) { setTimeout(place, t); });
    window.addEventListener('resize', place);
    setTimeout(translate, 1200);
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();


// Keep the shared localization fixes active on exported pages.
(() => {
  const paths = ['/localization-review.js'];
  if (/^\/ar(?:\/|$)/.test(location.pathname)) paths.unshift('/arabic-layout.js');
  for (const path of paths) {
    if (document.querySelector('script[src="' + path + '"]')) continue;
    const script = document.createElement('script');
    script.src = path;
    script.async = false;
    document.head.append(script);
  }
})();
