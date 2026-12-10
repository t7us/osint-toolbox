/* Time & identifier decoding: Unix time, Discord/X snowflakes, UUIDv1/v7, MongoDB ObjectId. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSINT = Object.assign(root.OSINT || {}, { timeid: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  var DISCORD = 1420070400000n, TWITTER = 1288834974657n;
  function iso(ms) { var d = new Date(Number(ms)); return isNaN(d.getTime()) ? null : d.toISOString(); }
  function snowflake(id, epoch) { return iso((BigInt(id) >> 22n) + epoch); }
  function decode(input) {
    var s = String(input || '').trim().replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; });
    var out = [];
    if (!s) return out;
    var m;
    if ((m = /^([0-9a-f]{8})-([0-9a-f]{4})-([1-7])[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.exec(s))) {
      var ver = +m[3];
      if (ver === 1) {
        var hex = s.replace(/-/g, ''), tl = hex.slice(0, 8), tm = hex.slice(8, 12), th = hex.slice(13, 16);
        var t = BigInt('0x' + th + tm + tl), ms = Number(t / 10000n) - 12219292800000;
        var d1 = iso(ms); if (d1) out.push({ type: 'UUID v1', iso: d1 });
      } else if (ver === 7) {
        var d7 = iso(parseInt(s.replace(/-/g, '').slice(0, 12), 16)); if (d7) out.push({ type: 'UUID v7', iso: d7 });
      } else out.push({ type: 'UUID v' + ver, iso: null, note: 'no timestamp inside' });
      return out;
    }
    if (/^[0-9a-f]{24}$/i.test(s)) { var d = iso(parseInt(s.slice(0, 8), 16) * 1000); if (d) out.push({ type: 'MongoDB ObjectId', iso: d }); return out; }
    if (/^\d{15,20}$/.test(s)) {
      var dd = snowflake(s, DISCORD), tw = snowflake(s, TWITTER), now = Date.now();
      var ok = function (x) { if (!x) return false; var t2 = Date.parse(x); return t2 > Date.parse('2015-01-01') && t2 <= now + 86400000; };
      if (ok(dd)) out.push({ type: 'Discord snowflake', iso: dd });
      if (ok(tw)) out.push({ type: 'X (Twitter) snowflake', iso: tw });
      return out;
    }
    if (/^-?\d{9,13}(\.\d+)?$/.test(s)) {
      var n = parseFloat(s), digits = s.replace(/^-/, '').split('.')[0].length;
      var msv = digits >= 12 ? n : n * 1000, i = iso(msv);
      if (i) out.push({ type: digits >= 12 ? 'Unix (milliseconds)' : 'Unix (seconds)', iso: i });
      return out;
    }
    var p = Date.parse(s);
    if (!isNaN(p)) out.push({ type: 'Date text', iso: new Date(p).toISOString(), unix: Math.floor(p / 1000) });
    return out;
  }
  return { decode: decode };
});
