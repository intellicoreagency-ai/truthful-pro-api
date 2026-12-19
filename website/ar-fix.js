/* Arabic page cleanup (runs only under /ar/): English is the master layout.
   - Western digits everywhere (no mixed digit systems)
   - text alignment mirrored from the English master (left -> right, centre stays)
   - directional arrows flipped
   - newsletter / leftover English labels translated */
(function () {
  if (!/^\/ar(\/|$)/.test(location.pathname)) return;
  var LAB = {
    'Join our newsletter list': 'اشترك في نشرتنا البريدية',
    'Sign up to get the most recent blog articles in your email every week': 'اشترك لتصلك أحدث الأدلة والمقالات عبر البريد الإلكتروني كل أسبوع',
    'Subscribe': 'اشترك', 'you@example.com': 'البريد الإلكتروني', 'Your email address': 'بريدك الإلكتروني',
    'Enter your email': 'أدخل بريدك الإلكتروني', 'Email': 'البريد الإلكتروني',
    'Trusted by 2000+ Clients in UAE': 'يثق بنا أكثر من 2000 عميل في الإمارات',
    'INSIGHTS': 'مقالات ورؤى', 'Insights': 'مقالات ورؤى', 'جين سميث': 'اسمك الكامل', 'jane@framer.com': 'you@example.com'
  };
  var SEP = { '٬': ',', '٫': '.', '٪': '%' };
  var st = document.createElement('style');
  st.textContent = '[data-fl]{scale:-1 1}';
  document.head.appendChild(st);

  function digits(n) {
    var v = n.nodeValue;
    if (!/[٠-٩٬٫٪]/.test(v)) return;
    n.nodeValue = v.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[٬٫٪]/g, function (c) { return SEP[c]; });
  }
  function labels(n) {
    var v = n.nodeValue, t = v.trim().replace(/\.$/, '');
    if (LAB[t]) { n.nodeValue = v.replace(t, LAB[t]); return; }
    var st = /^Step (\d+) of (\d+)$/i.exec(t);
    if (st) { n.nodeValue = v.replace(t, 'الخطوة ' + st[1] + ' من ' + st[2]); return; }
    if (/^[\w.+-]+@[\w.-]+\.\w+$/.test(t) && n.parentElement) { n.parentElement.style.setProperty('direction', 'ltr'); n.parentElement.style.setProperty('text-align', 'right', 'important'); }
    /* one script per sentence: Arabic text uses the Arabic brand name */
    if (/[\u0600-\u06FF]/.test(v) && /TRUTHFUL|Truthful/.test(v))
      n.nodeValue = v.replace(/\s*\((?:TRUTHFUL|Truthful)\)/g, '').replace(/\b(?:TRUTHFUL|Truthful)\b/g, 'تروثفول');
  }
  function walk() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var p = n.parentElement;
      if (!p || p.closest('script,style,noscript')) continue;
      digits(n); labels(n);
    }
    document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(function (i) {
      var t = LAB[i.placeholder]; if (t) i.placeholder = t;
      if (/[٠-٩]/.test(i.placeholder)) i.placeholder = i.placeholder.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; });
    });
  }
  function mirror() {
    var els = document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,summary,label,[data-framer-component-type="RichText"] *');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.hasAttribute('data-m') || e.closest('#lg,#store-badges,.tf')) continue;
      if (!(e.textContent || '').trim()) continue;
      var a = getComputedStyle(e).textAlign;
      if (a === 'left') { e.style.setProperty('text-align', 'right', 'important'); e.setAttribute('data-m', 'l'); }
      else if (a === 'right') e.setAttribute('data-m', 'r'); /* Framer already right-aligns RTL text */
      else e.setAttribute('data-m', 'c');
    }
  }
  function arrows() {
    document.querySelectorAll('a svg,button svg').forEach(function (s) {
      if (s.closest('[data-fl]') || s.closest('#lg,#store-badges,.tf,#pricing')) return;
      var a = s.closest('a,button'), r = s.getBoundingClientRect();
      if (r.width < 8 || r.width > 48 || !a || !(a.textContent || '').trim()) return;
      /* flip the outermost small wrapper so a rotated icon box is mirrored in screen space */
      var top = s;
      while (top.parentElement && top.parentElement !== a && top.parentElement.getBoundingClientRect().width <= 60) top = top.parentElement;
      top.setAttribute('data-fl', '');
    });
  }
  /* wide Arabic counters (e.g. "+181 مليون") must stay inside their round badge */
  function fit() {
    document.querySelectorAll('p').forEach(function (e) {
      if (e.hasAttribute('data-fit') || e.children.length) return;
      var fs0 = parseFloat(getComputedStyle(e).fontSize), tl = e.textContent.trim().length;
      /* long Arabic titles in big-type cards must not wrap over the label below */
      if (fs0 >= 40 && tl > 12 && e.getClientRects().length) { e.style.setProperty('font-size', '30px', 'important'); e.style.setProperty('line-height', '1.3', 'important'); e.setAttribute('data-fit', ''); return; }
      if (!/مليون|ألف/.test(e.textContent)) return;
      var r = e.getBoundingClientRect(), fs = parseFloat(getComputedStyle(e).fontSize);
      if (r.width > 170 && fs <= 42 && fs >= 30) { e.style.setProperty('font-size', '30px', 'important'); e.setAttribute('data-fit', ''); }
    });
  }
  /* rotated orange highlight boxes: room for Arabic descenders (the tail of the last letter was drawn outside the box) */
  function hl() {
    document.querySelectorAll('div[style*="rotate("]').forEach(function (d) {
      if (d.hasAttribute('data-hl')) return;
      var cs = getComputedStyle(d);
      if (cs.backgroundColor !== 'rgb(255, 153, 28)' || (d.textContent || '').length > 40) return;
      d.setAttribute('data-hl', '');
      d.style.setProperty('padding-bottom', '12px', 'important'); d.style.setProperty('padding-top', '2px', 'important');
      d.style.setProperty('padding-left', '8px', 'important'); d.style.setProperty('padding-right', '8px', 'important'); d.style.setProperty('height', 'auto', 'important');
      d.querySelectorAll('p').forEach(function (p) { p.style.setProperty('line-height', '1.45', 'important'); });
    });
  }
  function lnk() {
    document.querySelectorAll('a[href*="/articles/"],a[href*="/case-studies/"]').forEach(function (a) {
      var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
      if (u.hostname.replace(/^www\./, '') !== 'truthfulclearance.com' && u.origin !== location.origin) return;
      if (/^\/(articles|case-studies)\//.test(u.pathname)) { a.setAttribute('href', '/ar' + u.pathname); a.removeAttribute('target'); }
    });
  }
  var cmap = null;
  function ctry() {
    var sels = document.querySelectorAll('select,datalist'); if (!sels.length || !window.Intl || !Intl.DisplayNames) return;
    if (!cmap) {
      cmap = {}; var en = new Intl.DisplayNames(['en'], { type: 'region' }), ar = new Intl.DisplayNames(['ar'], { type: 'region' }), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (var i = 0; i < 26; i++) for (var j = 0; j < 26; j++) { var c = A[i] + A[j]; try { var n = en.of(c); if (n && n !== c) cmap[n] = ar.of(c); } catch (e) {} }
      cmap['Congo - Kinshasa'] = ar.of('CD'); cmap['Congo - Brazzaville'] = ar.of('CG'); cmap['Myanmar (Burma)'] = ar.of('MM');
    }
    sels.forEach(function (s) {
      s.querySelectorAll('option').forEach(function (o) {
        var m = /^([A-Za-z\u00C0-\u017F][^+]*?)\s*(\+\d[\d\s-]*)?$/.exec(o.textContent.trim()); if (!m) return;
        var a = cmap[m[1].trim()]; if (a) o.textContent = a + (m[2] ? ' ' + m[2] : '');
      });
    });
  }
  var busy = 0;
  function run() { if (busy) return; busy = 1; setTimeout(function () { busy = 0; walk(); mirror(); arrows(); fit(); hl(); ctry(); lnk(); }, 120); }
  function start() {
    run();
    new MutationObserver(run).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
