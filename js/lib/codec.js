/* Encoders/decoders and hashing (hashing uses WebCrypto; nothing leaves the browser). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSINT = Object.assign(root.OSINT || {}, { codec: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  function utf8Bytes(s) { return new TextEncoder().encode(s); }
  function b64enc(s) { var b = utf8Bytes(s), bin = ''; for (var i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]); return btoa(bin); }
  function b64dec(s) {
    s = String(s).trim().replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), b = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: false }).decode(b);
  }
  function hexEnc(s) { return Array.prototype.map.call(utf8Bytes(s), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function hexDec(s) {
    s = String(s).replace(/0x|\s|:/gi, ''); if (!/^([0-9a-f]{2})+$/i.test(s)) throw new Error('bad hex');
    var b = new Uint8Array(s.length / 2); for (var i = 0; i < b.length; i++) b[i] = parseInt(s.substr(i * 2, 2), 16);
    return new TextDecoder().decode(b);
  }
  function rot(s, n) { return String(s).replace(/[a-z]/gi, function (c) { var b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + n + 26) % 26 + b); }); }
  var OPS = {
    'base64-encode': b64enc, 'base64-decode': b64dec, 'hex-encode': hexEnc, 'hex-decode': hexDec,
    'url-encode': encodeURIComponent, 'url-decode': function (s) { return decodeURIComponent(s); }, 'rot13': function (s) { return rot(s, 13); }
  };
  function run(op, input) { if (!OPS[op]) throw new Error('unknown op'); return OPS[op](String(input)); }
  async function hash(alg, text) {
    var subtle = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : null;
    if (!subtle) throw new Error('WebCrypto unavailable (needs https or localhost)');
    var d = await subtle.digest(alg, utf8Bytes(text));
    return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  async function hashBytes(alg, bytes) {
    var d = await crypto.subtle.digest(alg, bytes);
    return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function jwt(token) {
    var parts = String(token || '').trim().split('.');
    if (parts.length < 2 || parts.length > 3) return { ok: false };
    try {
      var header = JSON.parse(b64dec(parts[0])), payload = JSON.parse(b64dec(parts[1])), notes = [];
      if (String(header.alg).toLowerCase() === 'none') notes.push({ en: 'alg=none: the token is unsigned.', ar: 'alg=none: التوكن غير موقّع.' });
      if (typeof payload.exp === 'number') notes.push({ en: 'Expires: ' + new Date(payload.exp * 1000).toISOString(), ar: 'ينتهي: ' + new Date(payload.exp * 1000).toISOString() });
      if (typeof payload.iat === 'number') notes.push({ en: 'Issued: ' + new Date(payload.iat * 1000).toISOString(), ar: 'صدر: ' + new Date(payload.iat * 1000).toISOString() });
      notes.push({ en: 'Signature is NOT verified here.', ar: 'التوقيع لا يُتحقق منه هنا.' });
      return { ok: true, header: header, payload: payload, notes: notes };
    } catch (e) { return { ok: false }; }
  }
  return { run: run, ops: Object.keys(OPS), hash: hash, hashBytes: hashBytes, jwt: jwt, b64dec: b64dec };
});
