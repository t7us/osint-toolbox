/* Email header analysis. Parses pasted raw headers; makes no network requests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSINT = Object.assign(root.OSINT || {}, { mail: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  function unfold(raw) {
    var text = String(raw || '').replace(/\r\n/g, '\n');
    var cut = text.indexOf('\n\n'); if (cut >= 0) text = text.slice(0, cut);
    var lines = text.split('\n'), out = [], cur = null;
    lines.forEach(function (l) {
      if (/^[ \t]/.test(l) && cur) cur.value += ' ' + l.trim();
      else { var m = /^([A-Za-z0-9-]+):\s?(.*)$/.exec(l); if (m) { cur = { name: m[1].toLowerCase(), value: m[2].trim() }; out.push(cur); } }
    });
    return out;
  }
  function domainOf(addr) { var m = /@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/.exec(addr || ''); return m ? m[1].toLowerCase() : ''; }
  function ips(s) {
    var found = [], re = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g, m;
    while ((m = re.exec(s))) found.push(m[0]);
    return found;
  }
  function parseReceived(v) {
    var semi = v.lastIndexOf(';'), datePart = semi >= 0 ? v.slice(semi + 1).trim() : '', body = semi >= 0 ? v.slice(0, semi) : v;
    var from = /\bfrom\s+(\S+)/i.exec(body), by = /\bby\s+(\S+)/i.exec(body), t = Date.parse(datePart);
    return { from: from ? from[1] : '', by: by ? by[1] : '', ips: ips(body), time: isNaN(t) ? null : t, date: datePart, raw: v };
  }
  function authResult(headers) {
    var res = {}, ar = headers.filter(function (h) { return h.name === 'authentication-results'; });
    ar.forEach(function (h) { ['spf', 'dkim', 'dmarc'].forEach(function (k) { var m = new RegExp('\\b' + k + '=(\\w+)', 'i').exec(h.value); if (m && !res[k]) res[k] = m[1].toLowerCase(); }); });
    headers.filter(function (h) { return h.name === 'received-spf'; }).forEach(function (h) { var m = /^(\w+)/.exec(h.value); if (m && !res.spf) res.spf = m[1].toLowerCase(); });
    return res;
  }
  function flag(id, sev, en, ar) { return { id: id, severity: sev, en: en, ar: ar }; }
  function analyze(raw) {
    var headers = unfold(raw);
    var res = { ok: headers.length > 0, headers: headers.length, hops: [], flags: [], auth: {}, summary: {} };
    if (!res.ok) return res;
    var get = function (n) { var h = headers.filter(function (x) { return x.name === n; })[0]; return h ? h.value : ''; };
    res.summary = { from: get('from'), to: get('to'), subject: get('subject'), date: get('date'), messageId: get('message-id'), returnPath: get('return-path'), replyTo: get('reply-to'), originatingIp: get('x-originating-ip').replace(/[\[\]]/g, '') };
    res.hops = headers.filter(function (h) { return h.name === 'received'; }).map(function (h) { return parseReceived(h.value); }).reverse();
    for (var i = 1; i < res.hops.length; i++) {
      var a = res.hops[i - 1].time, b = res.hops[i].time;
      res.hops[i].delaySec = (a !== null && b !== null) ? Math.round((b - a) / 1000) : null;
    }
    res.auth = authResult(headers);
    var F = res.flags, fd = domainOf(res.summary.from), rp = domainOf(res.summary.returnPath), rt = domainOf(res.summary.replyTo), mid = domainOf(res.summary.messageId);
    ['spf', 'dkim', 'dmarc'].forEach(function (k) {
      var v = res.auth[k];
      if (!v) F.push(flag(k + '-missing', 'low', k.toUpperCase() + ' result not found in headers.', 'لا توجد نتيجة ' + k.toUpperCase() + ' في الترويسات.'));
      else if (v !== 'pass') F.push(flag(k + '-fail', 'high', k.toUpperCase() + ' = ' + v, k.toUpperCase() + ' = ' + v));
    });
    if (fd && rp && fd !== rp && !(fd.endsWith('.' + rp) || rp.endsWith('.' + fd))) F.push(flag('rp-mismatch', 'medium', 'From domain (' + fd + ') differs from Return-Path (' + rp + ').', 'نطاق From (' + fd + ') يختلف عن Return-Path (' + rp + ').'));
    if (fd && rt && fd !== rt) F.push(flag('rt-mismatch', 'medium', 'Reply-To (' + rt + ') differs from From (' + fd + '): replies go elsewhere.', 'Reply-To (' + rt + ') يختلف عن From (' + fd + '): الردود تذهب لجهة أخرى.'));
    if (fd && mid && fd !== mid && !(mid.endsWith('.' + fd) || fd.endsWith('.' + mid))) F.push(flag('mid-mismatch', 'low', 'Message-ID domain (' + mid + ') differs from From (' + fd + ').', 'نطاق Message-ID (' + mid + ') يختلف عن From (' + fd + ').'));
    var neg = res.hops.filter(function (h) { return h.delaySec !== null && h.delaySec !== undefined && h.delaySec < -60; });
    if (neg.length) F.push(flag('clock', 'low', 'Timestamps go backwards between hops (clock skew or forged Received lines).', 'الأوقات تتراجع بين القفزات (انحراف ساعة أو أسطر Received مزوّرة).'));
    if (!res.hops.length) F.push(flag('no-received', 'low', 'No Received headers: message may be locally generated or stripped.', 'لا توجد ترويسات Received: قد تكون الرسالة محلية أو مجرّدة.'));
    res.note = 'Only the hop added by YOUR mail provider is trustworthy; earlier Received lines can be forged by the sender.';
    return res;
  }
  return { analyze: analyze, unfold: unfold };
});
