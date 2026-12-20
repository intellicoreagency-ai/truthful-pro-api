/* Framer loads CMS data as /_fc/cms/*.framercms?range=a-b,c-d and expects only those bytes back.
   Static hosting ignores ?range and returns the whole file, which makes Framer throw
   "Unexpected response length" and breaks client-side navigation to CMS pages.
   Fetch the file once and slice it here (ranges are inclusive, joined in order). */
(function () {
  var nativeFetch = window.fetch, files = {};
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || String(input);
    var m = /\/_fc\/cms\/[^?]*\.framercms\?(?:[^#]*&)?range=([\d,-]+)/.exec(url);
    if (!m) return nativeFetch.apply(this, arguments);
    var base = url.split('?')[0];
    var spans = m[1].split(',').map(function (r) { var p = r.split('-'); return [+p[0], +p[1] + 1]; });
    var whole = files[base] || (files[base] = nativeFetch(base).then(function (r) {
      if (!r.ok) throw new Error('cms ' + r.status);
      return r.arrayBuffer();
    }).catch(function (e) { delete files[base]; throw e; }));
    return whole.then(function (buf) {
      var size = spans.reduce(function (n, s) { return n + (s[1] - s[0]); }, 0), out = new Uint8Array(size), at = 0;
      spans.forEach(function (s) { out.set(new Uint8Array(buf, s[0], s[1] - s[0]), at); at += s[1] - s[0]; });
      return new Response(out, { status: 200, headers: { 'Content-Type': 'application/octet-stream' } });
    });
  };
})();
