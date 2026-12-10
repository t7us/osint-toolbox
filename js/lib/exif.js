/* Minimal, bounds-checked EXIF reader for JPEG/TIFF. Treats the file as hostile input. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSINT = Object.assign(root.OSINT || {}, { exif: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  var TAGS = {
    0x010F: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x0131: 'Software', 0x0132: 'DateTime',
    0x013B: 'Artist', 0x8298: 'Copyright', 0x010E: 'ImageDescription', 0xA430: 'CameraOwnerName',
    0xA431: 'BodySerialNumber', 0xA434: 'LensModel', 0x829A: 'ExposureTime', 0x829D: 'FNumber',
    0x8827: 'ISO', 0x9003: 'DateTimeOriginal', 0x9004: 'DateTimeDigitized', 0x920A: 'FocalLength',
    0xA002: 'PixelXDimension', 0xA003: 'PixelYDimension', 0x9286: 'UserComment', 0xA420: 'ImageUniqueID'
  };
  var GPS = { 1: 'GPSLatitudeRef', 2: 'GPSLatitude', 3: 'GPSLongitudeRef', 4: 'GPSLongitude', 5: 'GPSAltitudeRef', 6: 'GPSAltitude', 7: 'GPSTimeStamp', 29: 'GPSDateStamp' };
  var SIZES = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8 };
  var MAX_ENTRIES = 500;

  function parse(buf) {
    var out = { ok: false, tags: {}, gps: null, warnings: [] };
    var dv;
    try { dv = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength); } catch (e) { out.warnings.push('unreadable'); return out; }
    var len = dv.byteLength, tiff = -1;
    if (len >= 4 && dv.getUint16(0) === 0xFFD8) {
      var p = 2;
      while (p + 4 <= len) {
        if (dv.getUint8(p) !== 0xFF) break;
        var marker = dv.getUint8(p + 1), size = dv.getUint16(p + 2);
        if (marker === 0xDA || marker === 0xD9) break;
        if (marker === 0xE1 && p + 10 <= len && dv.getUint32(p + 4) === 0x45786966 && dv.getUint16(p + 8) === 0) { tiff = p + 10; break; }
        if (size < 2) break;
        p += 2 + size;
      }
    } else if (len >= 8 && (dv.getUint16(0) === 0x4949 || dv.getUint16(0) === 0x4D4D)) tiff = 0;
    if (tiff < 0) { out.warnings.push('no-exif'); return out; }
    var little;
    var bo = dv.getUint16(tiff);
    if (bo === 0x4949) little = true; else if (bo === 0x4D4D) little = false; else { out.warnings.push('bad-byte-order'); return out; }
    if (tiff + 8 > len || dv.getUint16(tiff + 2, little) !== 42) { out.warnings.push('bad-header'); return out; }

    function inb(o, n) { return o >= 0 && n >= 0 && o + n <= len; }
    function value(type, count, valOff) {
      var sz = SIZES[type]; if (!sz || count < 1 || count > 4096) return null;
      var total = sz * count, o = valOff;
      if (total > 4) { o = tiff + dv.getUint32(valOff, little); }
      if (!inb(o, total)) return null;
      var i, vals = [];
      if (type === 2) { var s = ''; for (i = 0; i < count; i++) { var c = dv.getUint8(o + i); if (c === 0) break; s += String.fromCharCode(c); } return s.trim(); }
      if (type === 7) { var h = ''; for (i = 0; i < Math.min(count, 64); i++) h += ('0' + dv.getUint8(o + i).toString(16)).slice(-2); return h; }
      for (i = 0; i < count; i++) {
        if (type === 1 || type === 6) vals.push(type === 1 ? dv.getUint8(o + i) : dv.getInt8(o + i));
        else if (type === 3) vals.push(dv.getUint16(o + i * 2, little));
        else if (type === 8) vals.push(dv.getInt16(o + i * 2, little));
        else if (type === 4) vals.push(dv.getUint32(o + i * 4, little));
        else if (type === 9) vals.push(dv.getInt32(o + i * 4, little));
        else if (type === 5) { var d = dv.getUint32(o + i * 8 + 4, little); vals.push(d ? dv.getUint32(o + i * 8, little) / d : 0); }
        else if (type === 10) { var d2 = dv.getInt32(o + i * 8 + 4, little); vals.push(d2 ? dv.getInt32(o + i * 8, little) / d2 : 0); }
      }
      return vals.length === 1 ? vals[0] : vals;
    }
    function readIfd(off, names, seen) {
      var res = {}, o = tiff + off;
      if (seen[off] || !inb(o, 2)) return res;
      seen[off] = true;
      var n = dv.getUint16(o, little);
      if (n > MAX_ENTRIES) { out.warnings.push('too-many-entries'); n = MAX_ENTRIES; }
      for (var i = 0; i < n; i++) {
        var e = o + 2 + i * 12;
        if (!inb(e, 12)) break;
        var tag = dv.getUint16(e, little), type = dv.getUint16(e + 2, little), count = dv.getUint32(e + 4, little);
        if (tag === 0x8769 || tag === 0x8825) { res['__' + tag] = dv.getUint32(e + 8, little); continue; }
        var name = names[tag]; if (!name) continue;
        var v; try { v = value(type, count, e + 8); } catch (err) { v = null; }
        if (v !== null && v !== '') res[name] = v;
      }
      return res;
    }
    var seen = {};
    var ifd0 = readIfd(dv.getUint32(tiff + 4, little), TAGS, seen);
    var sub = ifd0.__34665 !== undefined ? readIfd(ifd0.__34665, TAGS, seen) : {};
    var gpsRaw = ifd0.__34853 !== undefined ? readIfd(ifd0.__34853, GPS, seen) : {};
    Object.keys(ifd0).forEach(function (k) { if (k.indexOf('__') !== 0) out.tags[k] = ifd0[k]; });
    Object.keys(sub).forEach(function (k) { if (k.indexOf('__') !== 0) out.tags[k] = sub[k]; });
    function dms(a, ref) {
      if (!Array.isArray(a) || a.length !== 3) return null;
      var v = a[0] + a[1] / 60 + a[2] / 3600; if (!isFinite(v)) return null;
      return (ref === 'S' || ref === 'W') ? -v : v;
    }
    var lat = dms(gpsRaw.GPSLatitude, gpsRaw.GPSLatitudeRef), lon = dms(gpsRaw.GPSLongitude, gpsRaw.GPSLongitudeRef);
    if (lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      out.gps = { lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 };
      if (typeof gpsRaw.GPSAltitude === 'number') out.gps.alt = gpsRaw.GPSAltitude * (gpsRaw.GPSAltitudeRef === 1 ? -1 : 1);
      if (gpsRaw.GPSDateStamp) out.gps.date = gpsRaw.GPSDateStamp;
    }
    out.ok = Object.keys(out.tags).length > 0 || !!out.gps;
    if (!out.ok) out.warnings.push('empty');
    return out;
  }
  return { parse: parse, TAGS: TAGS };
});
