/* Readable button labels: Framer CTA/nav labels are 11-12px; raise them (larger, no uppercase for Arabic-script languages). */
(function () {
  var A = 'html[lang^=ar] ', U = 'html[lang=ur] ';
  var css = '[data-tpl-btn] p,[data-tpl-btn] span{font-size:14px!important;line-height:1.25!important;text-align:center}[data-tpl-btn]{cursor:pointer}' +
    '[data-tpl-nav] p,[data-tpl-nav] span{font-size:13px!important}';
  [A, U].forEach(function (h) {
    css += h + '[data-tpl-btn] p,' + h + '[data-tpl-btn] span{font-size:16px!important;font-weight:600!important;text-transform:none!important;letter-spacing:0!important}' +
      h + '[data-tpl-nav] p,' + h + '[data-tpl-nav] span{font-size:15px!important;text-transform:none!important;letter-spacing:0!important}';
  });
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function mark() {
    var a = document.querySelectorAll('a,button');
    for (var i = 0; i < a.length; i++) {
      var e = a[i]; if (e.closest('#lg,#store-badges,#pricing') || e.hasAttribute('data-tpl-btn') || e.hasAttribute('data-tpl-nav')) continue;
      var r = e.getBoundingClientRect(), t = (e.innerText || '').trim();
      if (t && e.closest('nav') && r.height > 20) { e.setAttribute('data-tpl-nav', ''); continue; }
      if (!t || t.length > 34 || r.width < 90 || r.height < 40 || r.height > 64) continue;
      e.setAttribute(e.closest('nav') ? 'data-tpl-nav' : 'data-tpl-btn', '');
    }
  }
  var n = 0, iv = setInterval(function () { mark(); if (++n > 30) clearInterval(iv); }, 500);
  window.addEventListener('load', mark);
})();
