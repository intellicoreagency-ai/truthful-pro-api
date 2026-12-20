// Sends the Contact form to Formspree (same endpoint the newsletter form already uses) instead of api.framer.com.
// If delivery fails, opens WhatsApp with the message prefilled so the lead is never lost.
(function () {
  var FORM = 'https://formspree.io/f/xgaogrqj', WA = '971585144005', nativeFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : input && input.url;
    if (!/api\.framer\.com\/forms\/v1\/forms\/[^/]+\/submit/.test(url || '')) return nativeFetch.apply(this, arguments);
    var data = {};
    if (init && init.body instanceof FormData) init.body.forEach(function (v, k) { if (typeof v === 'string') data[k] = v; });
    var ok = function () { return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }); };
    if (data.website || data.company) return Promise.resolve(ok());
    if (data.email && !data._replyto) data._replyto = data.email;
    data._subject = 'Contact form: ' + (data.service_interest || data.category || 'website');
    return nativeFetch(FORM, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error('send failed'); return ok(); })
      .catch(function () {
        var text = Object.keys(data).filter(function (k) { return data[k] && k.charAt(0) !== '_'; }).map(function (k) { return k + ': ' + data[k]; }).join('\n');
        location.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
        return ok();
      });
  };
})();
