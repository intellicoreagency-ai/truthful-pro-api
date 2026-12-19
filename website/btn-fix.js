/* Readable button labels: Framer CTA/nav labels are 11-12px; raise them (larger, no uppercase for Arabic-script languages). */
(function () {
  var A = 'html[lang^=ar] ', U = 'html[lang=ur] ';
  var css = '[data-tpl-btn] p,[data-tpl-btn] span{font-size:15px!important;line-height:1.25!important;font-weight:700!important;text-align:center!important}[data-tpl-ic] p,[data-tpl-ic] span{width:100%}[data-tpl-btn]{cursor:pointer;min-height:48px!important;align-items:center!important}' +
    '[data-tpl-btn] div{justify-content:center!important;align-items:center!important;text-align:center!important}[data-tpl-ic]{position:relative!important}[data-tpl-ic]>div:first-child{flex:1 1 auto!important;min-height:48px;display:flex!important;padding-inline:46px!important}[data-tpl-ic]>div:last-child{position:absolute!important;top:0!important;bottom:0!important;inset-inline-end:0!important;width:44px!important}[data-tpl-btn] svg{flex:none}' +
    '[data-tpl-nav] p,[data-tpl-nav] span{font-size:13px!important}';
  [A, U].forEach(function (h) {
    css += h + '[data-tpl-btn] p,' + h + '[data-tpl-btn] span{font-size:17px!important;font-weight:700!important;text-transform:none!important;letter-spacing:0!important}' +
      h + '[data-tpl-nav] p,' + h + '[data-tpl-nav] span{font-size:15px!important;text-transform:none!important;letter-spacing:0!important}';
  });
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function mark() {
    var a = document.querySelectorAll('a,button');
    for (var i = 0; i < a.length; i++) {
      var e = a[i]; if (e.closest('#lg,#store-badges,#pricing') || e.hasAttribute('data-tpl-btn') || e.hasAttribute('data-tpl-nav')) continue;
      var r = e.getBoundingClientRect(), t = (e.innerText || '').trim();
      if (t && e.closest('nav') && r.height > 20) { e.setAttribute('data-tpl-nav', ''); continue; }
      if (!t || t.length > 34 || r.width < 80 || r.height < 28 || r.height > 70) continue;
      e.setAttribute(e.closest('nav') ? 'data-tpl-nav' : 'data-tpl-btn', '');
    }
  }
  function icons() {
    document.querySelectorAll('[data-tpl-btn]').forEach(function (e) {
      var ok = e.children.length === 2 && e.lastElementChild.querySelector('svg') && !e.firstElementChild.querySelector('svg');
      if (ok) e.setAttribute('data-tpl-ic', ''); else e.removeAttribute('data-tpl-ic');
    });
  }
  var n = 0, iv = setInterval(function () { mark(); icons(); if (++n > 30) clearInterval(iv); }, 500);
  window.addEventListener('load', function () { mark(); icons(); });
})();

/* tc-form: native form submit buttons keep their full height (wrapper was fixed at 40px and clipped them);
   tc-video: the silent testimonial video under the reviews is removed on every page. */
(function () {
  var st = document.createElement('style');
  st.textContent = 'form div:has(>button){height:auto!important;min-height:48px}form div:has(>button)>button{min-height:48px!important;height:48px!important;width:100%!important;display:flex!important;align-items:center!important;justify-content:center!important}form div:has(>button)>button>div{height:100%!important;min-height:48px!important;width:100%!important;display:flex!important;align-items:center!important;justify-content:center!important}form div:has(>button)>button p{font-size:16px!important;font-weight:700!important;text-align:center!important;line-height:1.2!important}form{overflow:visible!important}[data-framer-name="Form Container"]{overflow:visible!important}' +
    '.framer-1lez4wn{background-color:#ff991c!important}.framer-1lez4wn svg,.framer-1lez4wn svg *,.framer-1lez4wn [data-framer-name="Icon"]{color:#0a0a0a!important;fill:#0a0a0a!important}' +
    '[data-framer-name="Video Container"],[data-framer-name="Video 2"],[data-framer-name="Play Button Tablet and Phone"]{display:none!important}';
  (document.head || document.documentElement).appendChild(st);
  function rm() {
    document.querySelectorAll('[data-framer-name="Testimonial"] iframe,[data-framer-name="Video Container"] iframe,[data-framer-name="Map"] iframe,iframe[src*="maps.google"]').forEach(function (f) { f.remove(); });
  }
  rm(); var n = 0, iv = setInterval(function () { rm(); if (++n > 20) clearInterval(iv); }, 500);
})();

/* tc-hardnav: internal links do a normal page load. Framer's in-page navigation briefly showed the
   store-badges strip on a blank page and kept the old scroll position; a normal load opens the page from the top. */
(function () {
  window.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault(); e.stopImmediatePropagation(); location.assign(u.href);
  }, true);
})();

/* tc-ready: the store-badge strip stays hidden until the page has finished loading (it used to flash alone on refresh). */
(function () {
  var d = document.documentElement, go = function () { d.classList.add('tc-ready'); };
  if (document.readyState === 'complete') go(); else { window.addEventListener('load', go, { once: true }); setTimeout(go, 6000); }
})();
