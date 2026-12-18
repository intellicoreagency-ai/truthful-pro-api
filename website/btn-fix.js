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
