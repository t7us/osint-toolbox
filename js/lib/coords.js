/* Coordinate parsing/formatting and geodesy helpers. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSINT = Object.assign(root.OSINT || {}, { coords: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  function norm(s) {
    return String(s || '').replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; })
      .replace(/[′’‘`´]/g, "'").replace(/[″“”]/g, '"').replace(/º|˚/g, '°').replace(/،/g, ',').trim();
  }
  function one(tok) {
    var t = tok.trim(), m = /([NSEWنسشغ])/i.exec(t), hemi = null;
    if (m) { hemi = m[1].toUpperCase(); t = t.replace(m[0], ' '); }
    var neg = /^\s*-/.test(t);
    var nums = (t.match(/\d+(?:\.\d+)?/g) || []).map(Number);
    if (!nums.length || nums.length > 3) return null;
    var v = nums[0] + (nums[1] || 0) / 60 + (nums[2] || 0) / 3600;
    if ((nums[1] !== undefined && nums[1] >= 60) || (nums[2] !== undefined && nums[2] >= 60)) return null;
    if (neg) v = -v;
    if (hemi === 'S' || hemi === 'W' || hemi === 'ج' || hemi === 'غ') v = -Math.abs(v);
    return { v: v, hemi: hemi };
  }
  function parse(input) {
    var s = norm(input);
    if (!s) return { ok: false };
    var parts;
    if (s.indexOf(',') > -1) parts = s.split(',');
    else if (/[NSnsن]\s*[\d-]/.test(s) || /[\dNSnsن°'"]\s+[\d-]*\d+[^,]*[EWewشغ]/.test(s) || /[NSEW]/i.test(s)) {
      var mm = /^(.*?[NS])\s*(.*)$/i.exec(s) || /^(.*?[NS]?)\s+([^\s].*?[EW]?)$/i.exec(s); parts = mm ? [mm[1], mm[2]] : [s];
    } else { var p = s.split(/\s+/); parts = p.length === 2 ? p : [s]; }
    if (parts.length !== 2) return { ok: false };
    var a = one(parts[0]), b = one(parts[1]);
    if (!a || !b) return { ok: false };
    var lat = a.v, lon = b.v;
    if (a.hemi === 'E' || a.hemi === 'W' || a.hemi === 'ش' || a.hemi === 'غ') { var t = lat; lat = lon; lon = t; }
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return { ok: false, error: 'range' };
    return { ok: true, lat: lat, lon: lon };
  }
  function toDMS(v, isLat) {
    var hemi = isLat ? (v < 0 ? 'S' : 'N') : (v < 0 ? 'W' : 'E'), a = Math.abs(v), d = Math.floor(a), mf = (a - d) * 60, m = Math.floor(mf), s = (mf - m) * 60;
    s = Math.round(s * 100) / 100; if (s >= 60) { s = 0; m += 1; } if (m >= 60) { m = 0; d += 1; }
    return d + '°' + m + "'" + s + '"' + hemi;
  }
  function format(lat, lon) { return { decimal: lat.toFixed(6) + ', ' + lon.toFixed(6), dms: toDMS(lat, true) + ' ' + toDMS(lon, false) }; }
  var R = 6371008.8, rad = Math.PI / 180;
  function distance(a, b) {
    var dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function bearing(a, b) {
    var y = Math.sin((b.lon - a.lon) * rad) * Math.cos(b.lat * rad), x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lon - a.lon) * rad);
    return (Math.atan2(y, x) / rad + 360) % 360;
  }
  return { parse: parse, format: format, distance: distance, bearing: bearing, toDMS: toDMS };
});
