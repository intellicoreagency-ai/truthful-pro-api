/* Hides leftover Framer template sections (fake testimonials, SEO FAQ, "Proof" process) on the 7 service pages. */
(function () {
  var s = document.createElement('style'); s.textContent = '[data-tpl-hide]{display:none!important}'; document.head.appendChild(s);
  function len(e) { return (e.innerText || '').length; }
  function up(e, extra) { var base = len(e), S = e.closest('section') || e; while (e.parentElement && e.parentElement !== document.body && len(e.parentElement) <= base + extra && ![].some.call(e.parentElement.querySelectorAll('section'), function (x) { return x !== S && !S.contains(x); })) e = e.parentElement; return e; }
  function texts(re) { var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n, o = []; while ((n = w.nextNode())) { if (re.test(n.nodeValue.trim()) && n.parentElement && !/SCRIPT|STYLE/.test(n.parentElement.tagName)) o.push(n.parentElement); } return o; }
  function lca(a) { var e = a[0]; while (e && !a.every(function (x) { return e.contains(x); })) e = e.parentElement; return e; }
  function hide(e) { if (e && !e.hasAttribute('data-tpl-hide')) e.setAttribute('data-tpl-hide', ''); }
  function run() {
    var cel = texts(/Celestial Solutions/);
    if (cel.length) { var sec = cel[0].closest('section'); if (sec) hide(up(sec, 120)); }
    var seo = texts(/\bSEO\b/).filter(function (x) { return x.closest('section'); });
    if (seo.length >= 3) { var f = seo[0].closest('section'); if (f && len(f) < 3500) hide(up(f, 80)); }
    var pr = texts(/^(Profitable Pricing Plans|خطط تسعير مربحة)$/); if (pr.length) hide(up(pr[0], 20));
    var sm = texts(/^(Some Samples of Our Works|نماذج من أعمالنا)$/); if (sm.length) hide(up(sm[0], 20));
    var steps = texts(/^(Discovery Phase|Strategy Development|Implementation and Execution|Monitoring and Optimization|مرحلة الاكتشاف|تطوير الاستراتيجية|التنفيذ والتطبيق|المراقبة والتحسين)$/).filter(function (x) { return x.tagName === 'H3'; });
    if (steps.length >= 3) { var c = lca(steps); if (c) hide(up(c, 220)); }
  }
  var t0 = Date.now(), iv = setInterval(function () { run(); if (Date.now() - t0 > 12000) clearInterval(iv); }, 400);
  run();
})();
