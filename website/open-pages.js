/* Every internal link opens its page directly (full page load) instead of going through
   Framer's client-side router, which needs Framer's servers and CMS range responses.
   Links are resolved against the page URL without a trailing slash, as Framer does. */
(function () {
  function clean(p) { return p.length > 1 && p !== '/ar/' && p.slice(-1) === '/' ? p.slice(0, -1) : p; }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var u;
    try { u = new URL(a.getAttribute('href'), location.origin + clean(location.pathname)); } catch (x) { return; }
    if (u.origin !== location.origin || /^\/_fc\//.test(u.pathname) || /\.[a-z0-9]{2,5}$/i.test(u.pathname)) return;
    var path = u.pathname.replace(/\/$/, '') || '/';
    if (path === (clean(location.pathname).replace(/\/$/, '') || '/') && u.hash) return; /* same-page anchor */
    e.preventDefault();
    e.stopImmediatePropagation();
    location.assign((u.pathname === '/ar/' ? '/ar/' : path) + u.search + u.hash);
  }, true);
})();

/* tc-top: a freshly opened page always starts at the top (no jump to newsletter/contact), unless the URL has a #hash */
(function () {
  if (location.hash) return;
  var moved = false;
  ['wheel', 'touchmove', 'keydown', 'mousedown'].forEach(function (e) { addEventListener(e, function () { moved = true; }, { passive: true, once: true }); });
  function top() { if (!moved && window.scrollY > 0) window.scrollTo(0, 0); }
  if ('scrollRestoration' in history) { try { history.scrollRestoration = 'manual'; } catch (e) {} }
  [0, 300, 900, 1800, 3200].forEach(function (t) { setTimeout(top, t); });
  addEventListener('load', top);
})();

/* tc-anchor-guard: during the first seconds after load, ignore sudden page-sized scroll jumps that the user did not cause
   (late layout changes) so the visitor stays where they started. */
(function () {
  if (location.hash) return;
  var t0 = Date.now(), last = window.scrollY, user = 0;
  function mark() { user = Date.now(); }
  ['touchstart', 'touchmove', 'wheel', 'keydown', 'mousedown', 'click'].forEach(function (e) { addEventListener(e, mark, { passive: true, capture: true }); });
  addEventListener('scroll', function () {
    var y = window.scrollY;
    if (Date.now() - t0 < 8000 && Math.abs(y - last) > innerHeight * 1.2 && Date.now() - user > 400) { window.scrollTo(0, last); return; }
    last = y;
  }, { passive: true });
})();
