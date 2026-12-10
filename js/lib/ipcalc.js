/* IP helpers: validation, classification, CIDR math (IPv4 full, IPv6 basic). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSINT = Object.assign(root.OSINT || {}, { ip: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  function parse4(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s).trim());
    if (!m) return null;
    var n = 0;
    for (var i = 1; i <= 4; i++) { var o = +m[i]; if (o > 255 || (m[i].length > 1 && m[i][0] === '0')) return null; n = n * 256 + o; }
    return n;
  }
  function str4(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); }
  var RANGES = [
    ['0.0.0.0', 8, 'This network (reserved)', 'هذه الشبكة (محجوز)'], ['10.0.0.0', 8, 'Private (RFC1918)', 'خاص (RFC1918)'],
    ['100.64.0.0', 10, 'Carrier-grade NAT', 'NAT مزوّد الخدمة'], ['127.0.0.0', 8, 'Loopback', 'عنوان محلي (Loopback)'],
    ['169.254.0.0', 16, 'Link-local', 'محلي الارتباط'], ['172.16.0.0', 12, 'Private (RFC1918)', 'خاص (RFC1918)'],
    ['192.0.0.0', 24, 'IETF protocol assignments', 'تخصيصات IETF'], ['192.0.2.0', 24, 'Documentation (TEST-NET-1)', 'توثيق (TEST-NET-1)'],
    ['192.168.0.0', 16, 'Private (RFC1918)', 'خاص (RFC1918)'], ['198.18.0.0', 15, 'Benchmarking', 'اختبارات الأداء'],
    ['198.51.100.0', 24, 'Documentation (TEST-NET-2)', 'توثيق (TEST-NET-2)'], ['203.0.113.0', 24, 'Documentation (TEST-NET-3)', 'توثيق (TEST-NET-3)'],
    ['224.0.0.0', 4, 'Multicast', 'بث متعدد'], ['240.0.0.0', 4, 'Reserved', 'محجوز']
  ];
  function maskOf(len) { return len === 0 ? 0 : (0xFFFFFFFF << (32 - len)) >>> 0; }
  function classify4(n) {
    for (var i = 0; i < RANGES.length; i++) { var r = RANGES[i], base = parse4(r[0]); if ((n & maskOf(r[1])) >>> 0 === base) return { public: false, en: r[2], ar: r[3], range: r[0] + '/' + r[1] }; }
    return { public: true, en: 'Public (routable)', ar: 'عام (قابل للتوجيه)' };
  }
  function expand6(s) {
    s = String(s).trim().toLowerCase().split('%')[0];
    if (!/^[0-9a-f:.]+$/.test(s) || s.split('::').length > 2) return null;
    var tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
    if (tail) { var v4 = parse4(tail[1]); if (v4 === null) return null; s = s.slice(0, -tail[1].length) + ((v4 >>> 16).toString(16)) + ':' + ((v4 & 0xFFFF).toString(16)); }
    var halves = s.split('::'), a = halves[0] ? halves[0].split(':') : [], b = halves.length > 1 && halves[1] ? halves[1].split(':') : [];
    var fill = halves.length > 1 ? 8 - a.length - b.length : 0;
    if (halves.length === 1 && a.length !== 8) return null;
    if (fill < (halves.length > 1 ? 1 : 0)) return null;
    var groups = a.concat(new Array(fill).fill('0')).concat(b);
    if (groups.length !== 8) return null;
    for (var i = 0; i < 8; i++) { if (!/^[0-9a-f]{1,4}$/.test(groups[i])) return null; groups[i] = ('0000' + groups[i]).slice(-4); }
    return groups.join(':');
  }
  function classify6(full) {
    var w0 = parseInt(full.slice(0, 4), 16);
    if (full === '0000:0000:0000:0000:0000:0000:0000:0001') return { public: false, en: 'Loopback', ar: 'عنوان محلي (Loopback)' };
    if (full === '0000:0000:0000:0000:0000:0000:0000:0000') return { public: false, en: 'Unspecified', ar: 'غير محدد' };
    if ((w0 & 0xFFC0) === 0xFE80) return { public: false, en: 'Link-local', ar: 'محلي الارتباط' };
    if ((w0 & 0xFE00) === 0xFC00) return { public: false, en: 'Unique local (private)', ar: 'محلي فريد (خاص)' };
    if ((w0 & 0xFF00) === 0xFF00) return { public: false, en: 'Multicast', ar: 'بث متعدد' };
    if (full.indexOf('2001:0db8') === 0) return { public: false, en: 'Documentation', ar: 'توثيق' };
    return { public: true, en: 'Global unicast (likely public)', ar: 'عام (غالباً قابل للتوجيه)' };
  }
  function inspect(input) {
    var s = String(input || '').trim();
    var n = parse4(s);
    if (n !== null) {
      var c = classify4(n);
      return { ok: true, version: 4, ip: s, public: c.public, en: c.en, ar: c.ar, range: c.range, decimal: n, hex: '0x' + ('00000000' + n.toString(16)).slice(-8), binary: [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].map(function (o) { return ('00000000' + o.toString(2)).slice(-8); }).join('.'), reverseDns: s.split('.').reverse().join('.') + '.in-addr.arpa' };
    }
    var f = expand6(s);
    if (f) { var c6 = classify6(f); return { ok: true, version: 6, ip: s, expanded: f, public: c6.public, en: c6.en, ar: c6.ar }; }
    return { ok: false };
  }
  function cidr(input) {
    var m = /^\s*([\d.]+)\s*\/\s*(\d{1,2})\s*$/.exec(String(input || ''));
    if (!m) return { ok: false };
    var ip = parse4(m[1]), len = +m[2];
    if (ip === null || len > 32) return { ok: false };
    var mask = maskOf(len), net = (ip & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0, total = Math.pow(2, 32 - len);
    var hosts = len >= 31 ? total : total - 2;
    return { ok: true, network: str4(net), broadcast: str4(bc), mask: str4(mask), wildcard: str4((~mask) >>> 0), first: len >= 31 ? str4(net) : str4(net + 1), last: len >= 31 ? str4(bc) : str4(bc - 1), total: total, hosts: hosts, prefix: len };
  }
  return { inspect: inspect, cidr: cidr, parse4: parse4, expand6: expand6 };
});
