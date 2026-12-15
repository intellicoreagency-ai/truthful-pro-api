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
