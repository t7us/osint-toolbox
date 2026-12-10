const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const L = (p) => require(path.join(__dirname, '..', p));
const exif = L('js/lib/exif'), urltool = L('js/lib/urltool'), mail = L('js/lib/mailheader'), ip = L('js/lib/ipcalc'), coords = L('js/lib/coords'),
  timeid = L('js/lib/timeid'), codec = L('js/lib/codec'), dorks = L('js/lib/dorks'), providers = L('js/lib/providers'), catalog = L('data/catalog'), checklists = L('data/checklists'), i18n = L('js/i18n');

test('exif: reads tags and GPS from a crafted JPEG, keeps hostile strings as plain data', () => {
  const r = exif.parse(fs.readFileSync(path.join(__dirname, 'fixtures/exif_xss.jpg')));
  assert.equal(r.ok, true); assert.equal(r.tags.Make, 'TestCam'); assert.match(r.tags.Artist, /<img src=x/);
  assert.deepEqual(r.gps, { lat: 24.713583, lon: 46.675306 });
});
test('exif: survives garbage, truncation and offset bombs', () => {
  assert.equal(exif.parse(new Uint8Array([1, 2, 3]).buffer).ok, false);
  const good = fs.readFileSync(path.join(__dirname, 'fixtures/exif_xss.jpg'));
  for (let n = 0; n < good.length; n += 7) assert.doesNotThrow(() => exif.parse(good.subarray(0, n)));
  const bad = Buffer.from(good); for (let i = 30; i < 60; i++) { const c = Buffer.from(bad); c[i] = 0xFF; assert.doesNotThrow(() => exif.parse(c)); }
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff);
  for (let k = 0; k < 300; k++) { const c = Buffer.from(good); for (let j = 0; j < 4; j++) c[rnd() % c.length] = rnd() & 255; assert.doesNotThrow(() => exif.parse(c)); }
});
test('urltool: userinfo trick, IDN homograph, shorteners, tracking removal', () => {
  const a = urltool.analyze('https://paypal.com@evil.example/login?utm_source=x&id=5&fbclid=abc');
  assert.ok(a.flags.some(f => f.id === 'userinfo')); assert.equal(a.host, 'evil.example'); assert.equal(a.cleaned, 'https://paypal.com@evil.example/login?id=5'); // userinfo is kept (and flagged), only tracking params are removed
  assert.deepEqual(a.tracking.sort(), ['fbclid', 'utm_source']);
  const idn = urltool.analyze('http://xn--pple-43d.com'); assert.ok(idn.flags.some(f => f.id === 'idn')); assert.equal(idn.unicodeHost, 'аpple.com');
  assert.ok(idn.flags.some(f => f.id === 'mixed' || f.id === 'idn'));
  assert.ok(urltool.analyze('https://bit.ly/abc').flags.some(f => f.id === 'shortener'));
  assert.ok(urltool.analyze('http://2130706433/').flags.some(f => f.id === 'ip-obf'));
  assert.ok(urltool.analyze('javascript:alert(1)').flags.some(f => f.id === 'scheme'));
  assert.ok(urltool.analyze('https://x.com/?next=https://evil.example').flags.some(f => f.id === 'redirect'));
  assert.equal(urltool.analyze('http://').ok, false); assert.equal(urltool.analyze('').ok, false);
});
test('punycode decode', () => { assert.equal(urltool.toUnicodeHost('xn--mnchen-3ya.de'), 'münchen.de'); assert.equal(urltool.toUnicodeHost('xn--mgbh0fb.com'), 'مثال.com'); });
const HDR = `Received: from mail.victim.example (mail.victim.example [203.0.113.9])
	by mx.google.com with ESMTPS; Tue, 02 Jan 2024 10:00:05 +0000
Received: from unknown (HELO evil.example) (198.51.100.7)
	by mail.victim.example with SMTP; Tue, 02 Jan 2024 09:59:58 +0000
Authentication-Results: mx.google.com; spf=fail smtp.mailfrom=evil.example; dkim=none; dmarc=fail
Return-Path: <bounce@evil.example>
From: "Bank" <support@bank.example>
Reply-To: <help@other.example>
Message-ID: <abc@evil.example>
Subject: Urgent
Date: Tue, 02 Jan 2024 09:59:50 +0000

body`;
test('mailheader: hops, auth failures, mismatches', () => {
  const r = mail.analyze(HDR);
  assert.equal(r.ok, true); assert.equal(r.hops.length, 2); assert.equal(r.hops[0].ips[0], '198.51.100.7'); assert.equal(r.hops[1].delaySec, 7);
  assert.equal(r.auth.spf, 'fail'); const ids = r.flags.map(f => f.id);
  for (const id of ['spf-fail', 'dmarc-fail', 'rp-mismatch', 'rt-mismatch', 'mid-mismatch']) assert.ok(ids.includes(id), id);
  assert.equal(mail.analyze('hello').ok, false);
});
test('ipcalc: classification and CIDR', () => {
  assert.equal(ip.inspect('10.1.2.3').public, false); assert.equal(ip.inspect('8.8.8.8').public, true); assert.equal(ip.inspect('100.64.0.1').en, 'Carrier-grade NAT');
  assert.equal(ip.inspect('256.1.1.1').ok, false); assert.equal(ip.inspect('01.2.3.4').ok, false); assert.equal(ip.inspect('8.8.8.8').decimal, 134744072);
  assert.equal(ip.inspect('::1').en, 'Loopback'); assert.equal(ip.inspect('fe80::1').public, false); assert.equal(ip.inspect('2001:4860:4860::8888').public, true);
  assert.equal(ip.inspect('2001:db8::1').en, 'Documentation'); assert.equal(ip.inspect(':::1').ok, false); assert.equal(ip.inspect('1::2::3').ok, false);
  const c = ip.cidr('192.168.1.77/24'); assert.deepEqual([c.network, c.broadcast, c.mask, c.hosts, c.first, c.last], ['192.168.1.0', '192.168.1.255', '255.255.255.0', 254, '192.168.1.1', '192.168.1.254']);
  assert.equal(ip.cidr('10.0.0.0/0').total, 4294967296); assert.equal(ip.cidr('10.0.0.1/32').hosts, 1); assert.equal(ip.cidr('1.2.3.4/33').ok, false);
});
test('coords: formats, hemispheres, Arabic digits, geodesy', () => {
  const a = coords.parse('24.7136, 46.6753'); assert.equal(a.ok, true); assert.ok(Math.abs(a.lat - 24.7136) < 1e-9);
  const b = coords.parse('24°42\'48.9"N 46°40\'31.1"E'); assert.ok(Math.abs(b.lat - 24.713583) < 1e-5 && Math.abs(b.lon - 46.675306) < 1e-5);
  const c = coords.parse('33.8688 S, 151.2093 E'); assert.ok(c.lat < 0 && c.lon > 0);
  const d = coords.parse('٢٤٫٧،٤٦'.replace('٫', '.')); assert.equal(d.ok, true);
  assert.equal(coords.parse('91, 10').ok, false); assert.equal(coords.parse('abc').ok, false);
  assert.ok(coords.format(24.7136, 46.6753).dms.endsWith('E'));
  const km = coords.distance({ lat: 24.7136, lon: 46.6753 }, { lat: 21.4225, lon: 39.8262 }) / 1000; assert.ok(km > 780 && km < 800, String(km));
  assert.ok(Math.abs(coords.bearing({ lat: 0, lon: 0 }, { lat: 0, lon: 10 }) - 90) < 0.01);
});
test('timeid: snowflakes, unix, uuid, objectid', () => {
  assert.equal(timeid.decode('175928847299117063')[0].iso, '2016-04-30T11:18:25.796Z');
  assert.equal(timeid.decode('1700000000')[0].iso, '2023-11-14T22:13:20.000Z'); assert.equal(timeid.decode('1700000000000')[0].iso, '2023-11-14T22:13:20.000Z');
  assert.equal(timeid.decode('507f1f77bcf86cd799439011')[0].iso, '2012-10-17T21:13:27.000Z');
  assert.equal(timeid.decode('c232ab00-9414-11ec-b3c8-9f6bdeced846')[0].type, 'UUID v1'); assert.equal(timeid.decode('')[0], undefined);
  assert.equal(timeid.decode('018f3e5c-8a3b-7c1d-9e2f-0123456789ab')[0].type, 'UUID v7');
});
test('codec: round trips, hashes, jwt', async () => {
  for (const [a, b] of [['base64-encode', 'base64-decode'], ['hex-encode', 'hex-decode'], ['url-encode', 'url-decode'], ['rot13', 'rot13']]) { const s = 'مرحبا Hello & 123'; assert.equal(codec.run(b, codec.run(a, s)), s); }
  assert.equal(await codec.hash('SHA-256', 'abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.throws(() => codec.run('hex-decode', 'zz'));
  const tok = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxIiwiZXhwIjoxNzAwMDAwMDAwfQ.'; const j = codec.jwt(tok); assert.equal(j.ok, true); assert.ok(j.notes.some(n => /unsigned/.test(n.en))); assert.equal(codec.jwt('nope').ok, false);
});
test('dorks: builder and presets', () => {
  assert.equal(dorks.build({ site: 'https://www.example.com/x', filetype: 'pdf, .docx', exclude: 'cats -dogs', exact: 'a "b"' }), '"a b" site:www.example.com (filetype:pdf OR filetype:docx) -cats -dogs');
  assert.equal(dorks.build({}), ''); assert.equal(dorks.links('a b')[0].url, 'https://www.google.com/search?q=a%20b');
  assert.ok(dorks.EXPOSURE.every(p => p.q.includes('{d}')));
});
test('providers: validation prevents injection into URLs', () => {
  assert.equal(providers.generate('username', '../../evil?x=1').ok, false); assert.equal(providers.generate('username', 'a/b').ok, false);
  assert.equal(providers.generate('domain', 'evil .com').ok, false); assert.equal(providers.generate('domain', 'evil.com/../x y').parsed.d, 'evil.com'); assert.equal(providers.generate('domain', 'a$b.com').ok, false); assert.equal(providers.generate('email', 'a b@c.com').ok, false);
  assert.equal(providers.generate('wallet', 'not-a-wallet').ok, false); assert.equal(providers.generate('ip', '1.2.3').ok, false); assert.equal(providers.generate('coords', '1,2,3').ok, false);
  assert.equal(providers.generate('url', 'javascript:alert(1)').ok, false);
  const r = providers.generate('company', 'A&B "Corp" <x>'); assert.ok(r.links.every(l => !/[<>"]/.test(l.url)));
  for (const [tab, v] of [['username', 'john_doe'], ['email', 'a@b.co'], ['phone', '+966 50 000 0000'], ['domain', 'Example.COM'], ['ip', '8.8.8.8'], ['url', 'example.com/p?q=1'], ['wallet', '0x' + 'a'.repeat(40)], ['company', 'Aramco'], ['image', 'https://e.com/a.jpg'], ['coords', '24.7,46.6'], ['verify', 'some claim']]) {
    const g = providers.generate(tab, v); assert.equal(g.ok, true, tab); assert.ok(g.links.length >= 3, tab);
    for (const l of g.links) { assert.match(l.url, /^https?:\/\/[^\s"'<>]+$/, tab + ' ' + l.url); assert.ok(l.name && l.tag[0] && l.tag[1] !== undefined, tab + l.name); }
  }
  assert.equal(providers.generate('domain', 'https://www.Example.com/x').parsed.d, 'example.com');
});
test('catalog: unique ids, valid categories, https/http urls, bilingual text, no duplicate urls', () => {
  const ids = new Set(), urls = new Set(), cats = new Set(catalog.CATEGORIES.map(c => c.id));
  assert.ok(catalog.ENTRIES.length >= 140);
  for (const e of catalog.ENTRIES) {
    assert.ok(!ids.has(e.id), 'dup id ' + e.id); ids.add(e.id); assert.ok(cats.has(e.cat), e.id); assert.match(e.url, /^https?:\/\//, e.id);
    assert.ok(['free', 'freemium', 'paid', 'oss'].includes(e.cost), e.id); assert.ok(e.en.length > 10, e.id); assert.match(e.ar, /[؀-ۿ]/, e.id); assert.doesNotMatch(e.en, /[؀-ۿ]/, e.id);
    assert.ok(!urls.has(e.url), 'dup url ' + e.url); urls.add(e.url);
  }
  for (const c of catalog.CATEGORIES) assert.ok(catalog.ENTRIES.some(e => e.cat === c.id), 'empty category ' + c.id);
  assert.ok(!catalog.ENTRIES.some(e => /webcache\.googleusercontent/.test(e.url)));
});
test('checklists: bilingual and non-empty', () => {
  assert.ok(checklists.LISTS.length >= 8);
  for (const l of checklists.LISTS) { assert.ok(l.items.length >= 5, l.id); for (const i of l.items) { assert.match(i.ar, /[؀-ۿ]/); assert.doesNotMatch(i.en, /[؀-ۿ]/); } }
});
test('i18n: both languages define the same keys, and every key used by the UI exists', () => {
  assert.deepEqual(Object.keys(i18n.ar).sort(), Object.keys(i18n.en).sort());
  const src = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8'); const used = new Set();
  for (const m of src.matchAll(/\bt\('([a-z0-9.]+)'\)/g)) used.add(m[1]);
  for (const k of used) assert.ok(k in i18n.en, 'missing i18n key ' + k);
  for (const tab of ['username', 'email', 'phone', 'domain', 'ip', 'url', 'wallet', 'company', 'image', 'coords', 'verify']) for (const p of ['tab.', 'ph.', 'help.']) assert.ok((p + tab) in i18n.en, p + tab);
  for (const tool of ['exif', 'strip', 'url', 'mail', 'ip', 'coords', 'time', 'codec', 'jwt']) assert.ok(('an.' + tool) in i18n.en);
  for (const k of ['A', 'B', 'C', 'D', 'E', 'F']) assert.ok(('rel.' + k) in i18n.en); for (const k of [1, 2, 3, 4, 5, 6]) assert.ok(('cred.' + k) in i18n.en);
});
test('source hygiene: no innerHTML/eval/document.write/inline handlers, no external scripts or fonts', () => {
  for (const f of ['js/app.js', 'js/lib/exif.js', 'js/lib/urltool.js', 'js/lib/mailheader.js', 'js/lib/providers.js', 'index.html', 'css/style.css', 'sw.js']) {
    const s = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.doesNotMatch(s, /\.innerHTML\s*=|insertAdjacentHTML|\beval\(|new Function\(|document\.write/, f);
    assert.doesNotMatch(s, /\son[a-z]+\s*=\s*"/i, f + ' inline handler');
  }
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.doesNotMatch(html, /<script[^>]+src="https?:/); assert.doesNotMatch(html, /fonts\.googleapis|cdn\./);
  assert.match(html, /Content-Security-Policy/);
});
