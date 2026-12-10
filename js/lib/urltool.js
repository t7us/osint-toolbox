/* URL analysis: structure, tracking parameters, lookalike/obfuscation hints. Pure functions, no network. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSINT = Object.assign(root.OSINT || {}, { url: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  var TRACKING = /^(utm_[a-z0-9_]+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|igshid|igsh|mc_cid|mc_eid|yclid|_hsenc|_hsmi|ref_src|ref_url|si|s_cid|spm|vero_id|oly_enc_id|oly_anon_id)$/i;
  var SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 'tiny.cc', 'rb.gy', 'lnkd.in', 'wa.me', 'amzn.to', 'youtu.be'];
  var RISKY_TLD = ['zip', 'mov', 'xyz', 'top', 'click', 'link', 'country', 'gq', 'tk', 'ml', 'cf', 'ga', 'work', 'support', 'rest', 'fit'];

  function punyDecode(input) {
    var base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700, out = [], i = 0, n = 128, bias = 72;
    var basic = input.lastIndexOf('-'); if (basic < 0) basic = 0;
    for (var j = 0; j < basic; j++) out.push(input.charCodeAt(j));
    function adapt(delta, num, first) {
      var k = 0; delta = first ? Math.floor(delta / damp) : delta >> 1; delta += Math.floor(delta / num);
      for (; delta > ((base - tMin) * tMax) >> 1; k += base) delta = Math.floor(delta / (base - tMin));
      return Math.floor(k + (base - tMin + 1) * delta / (delta + skew));
    }
    for (var idx = basic > 0 ? basic + 1 : 0; idx < input.length;) {
      var oldi = i;
      for (var w = 1, k = base; ; k += base) {
        if (idx >= input.length) return null;
        var cp = input.charCodeAt(idx++), digit = cp - 48 < 10 ? cp - 22 : cp - 65 < 26 ? cp - 65 : cp - 97 < 26 ? cp - 97 : base;
        if (digit >= base) return null;
        i += digit * w; var t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
        if (digit < t) break; w *= base - t;
      }
      var len = out.length + 1; bias = adapt(i - oldi, len, oldi === 0); n += Math.floor(i / len); i %= len;
      if (n > 0x10FFFF) return null;
      out.splice(i++, 0, n);
    }
    try { return String.fromCodePoint.apply(null, out); } catch (e) { return null; }
  }
  function toUnicodeHost(host) {
    return host.split('.').map(function (l) { if (l.slice(0, 4).toLowerCase() === 'xn--') { var d = punyDecode(l.slice(4)); return d || l; } return l; }).join('.');
  }
  function scripts(s) {
    var set = {};
    for (var ch of s) {
      var c = ch.codePointAt(0);
      if (/[A-Za-z]/.test(ch)) set.Latin = 1;
      else if (c >= 0x400 && c <= 0x52F) set.Cyrillic = 1;
      else if (c >= 0x370 && c <= 0x3FF) set.Greek = 1;
      else if (c >= 0x600 && c <= 0x6FF) set.Arabic = 1;
      else if (c > 127) set.Other = 1;
    }
    return Object.keys(set);
  }
  function ipv4Odd(host) {
    if (/^\d+$/.test(host) && host.length > 3) return 'decimal';
    if (/^0x[0-9a-f]+$/i.test(host)) return 'hex';
    if (/^(\d+\.){1,3}\d+$/.test(host) && host.split('.').some(function (p) { return /^0\d+/.test(p); })) return 'octal';
    return null;
  }
  function flag(id, sev, en, ar) { return { id: id, severity: sev, en: en, ar: ar }; }

  function analyze(input) {
    var res = { ok: false, flags: [], params: [], tracking: [] };
    var s = String(input || '').trim();
    if (!s) return res;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'http://' + s;
    var u; try { u = new URL(s); } catch (e) { res.error = 'invalid'; return res; }
    res.ok = true; res.scheme = u.protocol.replace(':', ''); res.host = u.hostname; res.port = u.port; res.path = u.pathname;
    res.hash = u.hash; res.username = u.username; res.query = u.search;
    var host = u.hostname.toLowerCase();
    res.unicodeHost = toUnicodeHost(host);
    var parts = host.split('.'), tld = parts[parts.length - 1];
    res.tld = tld; res.registrable = parts.slice(-2).join('.');
    u.searchParams.forEach(function (v, k) { var t = TRACKING.test(k); res.params.push({ key: k, value: v, tracking: t }); if (t) res.tracking.push(k); });
    var clean = new URL(u.href);
    res.tracking.forEach(function (k) { clean.searchParams.delete(k); });
    if (clean.searchParams.toString() === '') clean.search = '';
    res.cleaned = clean.href;
    var F = res.flags;
    if (/^(javascript|data|vbscript|file)$/.test(res.scheme)) F.push(flag('scheme', 'high', 'Dangerous scheme: ' + res.scheme, 'بروتوكول خطير: ' + res.scheme));
    if (res.scheme === 'http') F.push(flag('http', 'low', 'No HTTPS (traffic is not encrypted).', 'بدون HTTPS (الاتصال غير مشفّر).'));
    if (u.username || u.password) F.push(flag('userinfo', 'high', 'URL contains user info before @ - the real host is "' + host + '", not what comes first.', 'الرابط يحوي بيانات قبل @ — المضيف الحقيقي هو "' + host + '" وليس ما يسبقه.'));
    var rawm = /^[a-z][a-z0-9+.-]*:\/\/(?:[^@\/?#]*@)?(\[[^\]]+\]|[^\/:?#]+)/i.exec(s), odd = ipv4Odd(rawm ? rawm[1] : host);
    if (odd) F.push(flag('ip-obf', 'high', 'Host is an IP written in ' + odd + ' form (really ' + host + ').', 'المضيف عنوان IP مكتوب بصيغة ' + odd + ' (والحقيقي ' + host + ').'));
    else if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) F.push(flag('ip', 'medium', 'Host is a raw IP address.', 'المضيف عنوان IP مباشر.'));
    if (/(^|\.)xn--/.test(host)) {
      F.push(flag('idn', 'medium', 'Internationalized (punycode) domain; it displays as: ' + res.unicodeHost, 'نطاق دولي (punycode) ويظهر كـ: ' + res.unicodeHost));
      parts.forEach(function (l) { var sc = scripts(toUnicodeHost(l)); if (sc.length > 1) F.push(flag('mixed', 'high', 'Label "' + toUnicodeHost(l) + '" mixes scripts (' + sc.join('+') + ') - classic homograph trick.', 'الجزء "' + toUnicodeHost(l) + '" يخلط أنظمة كتابة (' + sc.join('+') + ') — حيلة تشابه الحروف الكلاسيكية.')); });
    }
    if (SHORTENERS.indexOf(res.registrable) >= 0 || SHORTENERS.indexOf(host) >= 0) F.push(flag('shortener', 'medium', 'URL shortener: the destination is hidden until you expand it safely.', 'رابط مختصر: الوجهة مخفية حتى تفكّه بأمان.'));
    if (RISKY_TLD.indexOf(tld) >= 0) F.push(flag('tld', 'low', 'TLD ".' + tld + '" is frequently abused (weak signal only).', 'النطاق العلوي ".' + tld + '" يُساء استخدامه كثيراً (مؤشر ضعيف فقط).'));
    if (parts.length >= 5) F.push(flag('depth', 'low', 'Many subdomain levels: check the registrable domain "' + res.registrable + '".', 'مستويات نطاقات فرعية كثيرة: انتبه للنطاق الأساسي "' + res.registrable + '".'));
    if (/%25[0-9a-f]{2}/i.test(u.href)) F.push(flag('double-enc', 'medium', 'Double URL-encoding detected.', 'ترميز مزدوج للرابط.'));
    if (res.tracking.length) F.push(flag('tracking', 'info', 'Tracking parameters present: ' + res.tracking.join(', '), 'معاملات تتبّع موجودة: ' + res.tracking.join('، ')));
    var inner = u.searchParams.get('url') || u.searchParams.get('redirect') || u.searchParams.get('redirect_uri') || u.searchParams.get('next') || u.searchParams.get('u');
    if (inner && /^https?:\/\//i.test(inner)) F.push(flag('redirect', 'medium', 'Contains an embedded redirect target: ' + inner, 'يحوي وجهة إعادة توجيه مضمّنة: ' + inner));
    return res;
  }
  return { analyze: analyze, punyDecode: punyDecode, toUnicodeHost: toUnicodeHost, TRACKING: TRACKING };
});
