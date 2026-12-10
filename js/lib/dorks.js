/* Search-operator builder and engine links. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSINT = Object.assign(root.OSINT || {}, { dorks: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  var SAFE_TOKEN = /^[^\s"()]+$/;
  function quote(v) { v = String(v).trim().replace(/"/g, ''); return /\s/.test(v) ? '"' + v + '"' : v; }
  function build(o) {
    var parts = [];
    if (o.exact) parts.push('"' + String(o.exact).replace(/"/g, '').trim() + '"');
    if (o.text) parts.push(String(o.text).trim());
    if (o.site) parts.push('site:' + String(o.site).trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''));
    if (o.filetype) parts.push('(' + String(o.filetype).split(/[,\s]+/).filter(Boolean).filter(function (x) { return SAFE_TOKEN.test(x); }).map(function (x) { return 'filetype:' + x.replace(/^\./, ''); }).join(' OR ') + ')');
    if (o.intitle) parts.push('intitle:' + quote(o.intitle));
    if (o.inurl) parts.push('inurl:' + quote(o.inurl));
    if (o.intext) parts.push('intext:' + quote(o.intext));
    if (o.exclude) String(o.exclude).split(/[,\s]+/).filter(Boolean).forEach(function (x) { parts.push('-' + x.replace(/^-/, '')); });
    if (o.after) parts.push('after:' + o.after);
    if (o.before) parts.push('before:' + o.before);
    return parts.filter(function (p) { return p && p !== '()'; }).join(' ');
  }
  var ENGINES = [
    { id: 'google', name: 'Google', url: 'https://www.google.com/search?q=' },
    { id: 'bing', name: 'Bing', url: 'https://www.bing.com/search?q=' },
    { id: 'ddg', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
    { id: 'yandex', name: 'Yandex', url: 'https://yandex.com/search/?text=' },
    { id: 'startpage', name: 'Startpage', url: 'https://www.startpage.com/do/search?q=' },
    { id: 'brave', name: 'Brave', url: 'https://search.brave.com/search?q=' }
  ];
  function links(query) { var q = encodeURIComponent(query); return ENGINES.map(function (e) { return { name: e.name, url: e.url + q }; }); }
  /* Presets for checking what is exposed about YOUR OWN domain (or one you are authorised to assess). */
  var EXPOSURE = [
    { id: 'docs', en: 'Public documents', ar: 'مستندات منشورة', q: 'site:{d} (filetype:pdf OR filetype:docx OR filetype:xlsx OR filetype:pptx)' },
    { id: 'login', en: 'Login & admin pages', ar: 'صفحات الدخول والإدارة', q: 'site:{d} (inurl:login OR inurl:admin OR inurl:signin)' },
    { id: 'index', en: 'Open directory listings', ar: 'مجلدات مفتوحة', q: 'site:{d} intitle:"index of"' },
    { id: 'cfg', en: 'Config / backup / log files', ar: 'ملفات إعدادات ونسخ وسجلات', q: 'site:{d} (ext:env OR ext:bak OR ext:log OR ext:sql OR ext:conf)' },
    { id: 'code', en: 'Mentions in code hosting', ar: 'ذكر النطاق في مواقع الأكواد', q: '"{d}" (site:github.com OR site:gitlab.com OR site:bitbucket.org)' },
    { id: 'paste', en: 'Mentions in paste sites', ar: 'ذكر النطاق في مواقع اللصق', q: '"{d}" (site:pastebin.com OR site:ghostbin.com OR site:paste.ee)' },
    { id: 'subs', en: 'Indexed subdomains', ar: 'نطاقات فرعية مفهرسة', q: 'site:*.{d} -www' },
    { id: 'errors', en: 'Error messages leaking info', ar: 'رسائل أخطاء تسرّب معلومات', q: 'site:{d} ("sql syntax" OR "stack trace" OR "Warning:" OR "Fatal error")' }
  ];
  return { build: build, links: links, ENGINES: ENGINES, EXPOSURE: EXPOSURE };
});
