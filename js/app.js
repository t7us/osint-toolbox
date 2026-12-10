/* OSINT Toolbox UI. All dynamic content is inserted with textContent / DOM nodes (never innerHTML). */
(function () {
  'use strict';
  var O = window.OSINT, I = O.i18n, store = safeStorage();

  function safeStorage() {
    var mem = {};
    try { var k = '__t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return { get: function (x) { return localStorage.getItem(x); }, set: function (x, v) { localStorage.setItem(x, v); } }; }
    catch (e) { return { get: function (x) { return mem[x] === undefined ? null : mem[x]; }, set: function (x, v) { mem[x] = String(v); } }; }
  }
  function load(key, def) { try { var v = JSON.parse(store.get(key)); return v === null ? def : v; } catch (e) { return def; } }
  function save(key, v) { try { store.set(key, JSON.stringify(v)); } catch (e) { toast('Storage is full or blocked'); } }

  var state = { lang: store.get('osint.lang') || 'ar', theme: store.get('osint.theme') || 'dark', section: 'lookup', tab: 'username', tool: 'exif', val: {}, results: null, dir: { q: '', cat: '', cost: '', fav: false } };
  var SECTIONS = ['lookup', 'analyze', 'notebook', 'checklists', 'directory', 'learn'];
  var LOOKUP_TABS = ['username', 'email', 'phone', 'domain', 'ip', 'url', 'wallet', 'company', 'image', 'coords', 'verify', 'dorks'];
  var TOOLS = ['exif', 'strip', 'url', 'mail', 'ip', 'coords', 'time', 'codec', 'jwt'];

  function t(k) { return (I[state.lang] && I[state.lang][k]) || I.en[k] || k; }
  function pick(o) { return o[state.lang] || o.en; }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    });
    (function add(list) { list.forEach(function (c) { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) return add(c); el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); }); })(Array.prototype.slice.call(arguments, 2));
    return el;
  }
  function safeHref(u) { try { var x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; } }
  var toastTimer;
  function toast(msg) { var n = document.getElementById('toast'); n.textContent = msg; n.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { n.classList.remove('show'); }, 1800); }
  function copy(text) { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(t('copied')); }, function () { toast('Copy failed'); }); else toast('Copy not available'); }
  function input(key, attrs) { var el = h(attrs && attrs.rows ? 'textarea' : 'input', Object.assign({ type: 'text', dir: 'auto', autocomplete: 'off', spellcheck: 'false' }, attrs)); el.value = state.val[key] || ''; el.addEventListener('input', function () { state.val[key] = el.value; }); return el; }
  function labeled(text, el) { return h('label', { class: 'field' }, h('span', { class: 'lbl', text: text }), el); }
  function kv(rows) { var tb = h('table', { class: 'kv' }); rows.forEach(function (r) { tb.appendChild(h('tr', null, h('th', { text: r[0] }), h('td', { dir: 'auto', text: String(r[1]) }))); }); return tb; }
  function flagsList(flags) {
    if (!flags.length) return h('p', { class: 'muted', text: t('none') });
    var ul = h('ul', { class: 'flags' });
    flags.forEach(function (f) { ul.appendChild(h('li', { class: 'flag sev-' + f.severity }, h('span', { class: 'sev', text: t('sev.' + f.severity) }), h('span', { dir: 'auto', text: pick(f) }))); });
    return ul;
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function readFile(file, max) { return new Promise(function (res, rej) { if (file.size > max) return rej(new Error('File too large')); var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; r.readAsArrayBuffer(file); }); }

  /* ---------- shell ---------- */
  function applyChrome() {
    var d = document.documentElement; d.lang = state.lang; d.dir = state.lang === 'ar' ? 'rtl' : 'ltr'; d.setAttribute('data-theme', state.theme);
    document.title = t('title') + ' | OSINT';
  }
  function renderShell() {
    applyChrome();
    var root = document.getElementById('app'); root.textContent = '';
    var langBtn = h('button', { class: 'btn ghost', type: 'button', onclick: function () { state.lang = state.lang === 'ar' ? 'en' : 'ar'; store.set('osint.lang', state.lang); renderShell(); } }, t('lang'));
    var themeBtn = h('button', { class: 'btn ghost', type: 'button', 'aria-label': t('theme'), onclick: function () { state.theme = state.theme === 'dark' ? 'light' : 'dark'; store.set('osint.theme', state.theme); applyChrome(); } }, state.theme === 'dark' ? '☀' : '☾');
    root.appendChild(h('header', { class: 'top' }, h('div', { class: 'brand' }, h('p', { class: 'eyebrow', text: t('subtitle') }), h('h1', { text: t('title') }), h('p', { class: 'desc', text: t('desc') })), h('div', { class: 'tools' }, langBtn, themeBtn)));
    var nav = h('nav', { class: 'nav', 'aria-label': 'sections' });
    SECTIONS.forEach(function (s) { nav.appendChild(h('button', { type: 'button', class: 'navbtn' + (state.section === s ? ' active' : ''), 'aria-current': state.section === s ? 'page' : null, onclick: function () { state.section = s; renderShell(); } }, t('nav.' + s))); });
    root.appendChild(nav);
    var main = h('main', { id: 'main' }); root.appendChild(main);
    var fn = { lookup: renderLookup, analyze: renderAnalyze, notebook: renderNotebook, checklists: renderChecklists, directory: renderDirectory, learn: renderLearn }[state.section];
    fn(main);
    root.appendChild(h('footer', null, h('p', { text: t('learn.legal') }), h('p', { class: 'muted', text: t('privacy.note') })));
  }
  function chips(items, current, label, onPick) {
    var row = h('div', { class: 'chips', role: 'tablist' });
    items.forEach(function (k) { row.appendChild(h('button', { type: 'button', role: 'tab', class: 'chip' + (k === current ? ' active' : ''), 'aria-selected': k === current ? 'true' : 'false', onclick: function () { onPick(k); } }, t(label + k))); });
    return row;
  }

  /* ---------- lookup ---------- */
  function linkCard(l) { return h('a', { class: 'card', href: l.url, target: '_blank', rel: 'noopener noreferrer' }, h('span', { class: 'name', text: l.name }), h('span', { class: 'tag', text: l.tag[state.lang === 'ar' ? 1 : 0] })); }
  function renderLookup(main) {
    main.appendChild(chips(LOOKUP_TABS, state.tab, 'tab.', function (k) { state.tab = k; state.results = null; renderShell(); }));
    if (state.tab === 'dorks') return renderDorks(main);
    var out = h('div', { class: 'grid', 'aria-live': 'polite' }), msg = h('p', { class: 'err', role: 'alert' }), extra = h('div', { class: 'extra' });
    var inp = input('look.' + state.tab, { placeholder: t('ph.' + state.tab), 'aria-label': t('tab.' + state.tab) });
    function go() {
      out.textContent = ''; msg.textContent = ''; extra.textContent = '';
      var r = O.providers.generate(state.tab, inp.value);
      if (!r.ok) { msg.textContent = t('err.' + r.error); return; }
      r.links.forEach(function (l) { out.appendChild(linkCard(l)); });
      if (state.tab === 'ip') { var i = O.ip.inspect(inp.value); extra.appendChild(kv([[t('an.ip'), (i.public ? '🌐 ' : '🔒 ') + pick(i)]])); }
      if (state.tab === 'coords') { var c = O.coords.parse(inp.value), f = O.coords.format(c.lat, c.lon); extra.appendChild(kv([['DD', f.decimal], ['DMS', f.dms]])); }
      if (state.tab === 'url') { var a = O.url.analyze(inp.value); extra.appendChild(flagsList(a.flags || [])); }
      out.insertAdjacentElement('beforebegin', h('p', { class: 'muted count', text: r.links.length + ' ' + t('res.count') }));
      var old = main.querySelectorAll('.count'); for (var i2 = 0; i2 < old.length - 1; i2++) old[i2].remove();
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    main.appendChild(h('div', { class: 'searchrow' }, inp, h('button', { type: 'button', class: 'btn primary', onclick: go }, t('go'))));
    main.appendChild(h('p', { class: 'muted', text: t('help.' + state.tab) }));main.appendChild(msg);main.appendChild(extra);main.appendChild(out);
    if (inp.value) go();
  }
  function renderDorks(main) {
    var F = ['exact', 'text', 'site', 'filetype', 'intitle', 'inurl', 'intext', 'exclude', 'after', 'before'], els = {}, form = h('div', { class: 'formgrid' });
    F.forEach(function (k) { els[k] = input('dk.' + k, { placeholder: '', 'aria-label': t('dk.' + k) }); form.appendChild(labeled(t('dk.' + k), els[k])); });
    var q = h('code', { class: 'query', dir: 'ltr' }), links = h('div', { class: 'grid' }), msg = h('p', { class: 'err' });
    function upd() {
      var o = {}; F.forEach(function (k) { o[k] = els[k].value; });
      var s = O.dorks.build(o); q.textContent = s; links.textContent = ''; msg.textContent = '';
      if (!s) { msg.textContent = t('dk.empty'); return; }
      O.dorks.links(s).forEach(function (l) { links.appendChild(h('a', { class: 'card', href: l.url, target: '_blank', rel: 'noopener noreferrer' }, h('span', { class: 'name', text: l.name }), h('span', { class: 'tag', text: t('dk.engines') }))); });
    }
    F.forEach(function (k) { els[k].addEventListener('input', upd); });
    main.appendChild(h('h2', { text: t('dk.title') }));main.appendChild(form);main.appendChild(h('div', { class: 'qrow' }, q, h('button', { type: 'button', class: 'btn', onclick: function () { if (q.textContent) copy(q.textContent); } }, t('copy'))));main.appendChild(msg);main.appendChild(links);
    var dom = input('dk.domain', { placeholder: 'example.com', 'aria-label': t('dk.domain'), dir: 'ltr' }), pre = h('div', { class: 'grid' });
    function ex() {
      pre.textContent = ''; var d = O.providers.toDomain(dom.value); if (!d) return;
      O.dorks.EXPOSURE.forEach(function (p) { var s = p.q.replace(/\{d\}/g, d); pre.appendChild(h('a', { class: 'card', href: 'https://www.google.com/search?q=' + encodeURIComponent(s), target: '_blank', rel: 'noopener noreferrer' }, h('span', { class: 'name', text: pick(p) }), h('span', { class: 'tag', dir: 'ltr', text: s.length > 48 ? s.slice(0, 46) + '…' : s }))); });
    }
    dom.addEventListener('input', ex);
    main.appendChild(h('h2', { class: 'sp', text: t('dk.exposure') }));main.appendChild(labeled(t('dk.domain'), dom));main.appendChild(pre); ex(); upd();
  }

  /* ---------- analyze ---------- */
  function renderAnalyze(main) {
    main.appendChild(chips(TOOLS, state.tool, 'an.', function (k) { state.tool = k; renderShell(); }));
    var box = h('div', { class: 'panel' }); main.appendChild(box);
    ({ exif: toolExif, strip: toolStrip, url: toolUrl, mail: toolMail, ip: toolIp, coords: toolCoords, time: toolTime, codec: toolCodec, jwt: toolJwt })[state.tool](box);
  }
  function toolExif(box) {
    var out = h('div', { 'aria-live': 'polite' }), f = h('input', { type: 'file', accept: 'image/*,.jpg,.jpeg,.tif,.tiff', 'aria-label': t('an.exif') });
    f.addEventListener('change', function () {
      var file = f.files[0]; out.textContent = ''; if (!file) return;
      readFile(file, 60 * 1024 * 1024).then(function (buf) {
        var r = O.exif.parse(buf), rows = [];
        Object.keys(r.tags).forEach(function (k) { rows.push([k, Array.isArray(r.tags[k]) ? r.tags[k].join(', ') : r.tags[k]]); });
        out.appendChild(h('p', { class: 'muted', text: file.name + ' · ' + file.size + ' B' }));
        if (!r.ok) out.appendChild(h('p', { text: t('exif.none') })); else out.appendChild(kv(rows));
        if (r.gps) {
          var m = 'https://www.openstreetmap.org/?mlat=' + r.gps.lat + '&mlon=' + r.gps.lon + '#map=17/' + r.gps.lat + '/' + r.gps.lon;
          out.appendChild(h('p', { class: 'gps' }, h('strong', { text: t('exif.gps') + ': ' }), h('span', { dir: 'ltr', text: r.gps.lat + ', ' + r.gps.lon + ' ' }), h('a', { href: m, target: '_blank', rel: 'noopener noreferrer', text: t('exif.map') })));
        }
        out.appendChild(h('p', { class: 'muted', text: t('exif.warn') }));
        return crypto.subtle ? crypto.subtle.digest('SHA-256', buf).then(function (d) { out.appendChild(kv([[t('exif.hash'), hex(d)]])); }) : null;
      }).catch(function (e) { out.appendChild(h('p', { class: 'err', text: e.message })); });
    });
    box.appendChild(h('p', { text: t('exif.pick') })); box.appendChild(f); box.appendChild(out);
  }
  function toolStrip(box) {
    var out = h('div'), f = h('input', { type: 'file', accept: 'image/*', 'aria-label': t('an.strip') });
    f.addEventListener('change', function () {
      var file = f.files[0]; out.textContent = ''; if (!file) return;
      createImageBitmap(file).then(function (bmp) {
        var c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
        var type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        c.toBlob(function (blob) {
          if (!blob) { out.appendChild(h('p', { class: 'err', text: 'Could not encode' })); return; }
          var url = URL.createObjectURL(blob), base = file.name.replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '_').slice(0, 60) || 'image';
          out.appendChild(h('a', { class: 'btn primary', href: url, download: base + '-clean.' + (type === 'image/png' ? 'png' : 'jpg') }, t('strip.done') + ' (' + blob.size + ' B)'));
          out.appendChild(h('p', { class: 'muted', text: t('strip.note') }));
        }, type, 0.92);
      }).catch(function () { out.appendChild(h('p', { class: 'err', text: t('err.invalid') })); });
    });
    box.appendChild(h('p', { text: t('strip.pick') })); box.appendChild(f); box.appendChild(out);
  }
  function toolUrl(box) {
    var inp = input('an.url', { placeholder: t('url.ph'), dir: 'ltr' }), out = h('div', { 'aria-live': 'polite' });
    function upd() {
      out.textContent = ''; var r = O.url.analyze(inp.value); if (!inp.value.trim()) return;
      if (!r.ok) { out.appendChild(h('p', { class: 'err', text: t('err.invalid') })); return; }
      out.appendChild(kv([[t('url.host'), r.host + (r.unicodeHost !== r.host ? '  (' + r.unicodeHost + ')' : '')], ['TLD', r.tld], ['Path', r.path], [t('url.clean'), r.cleaned]]));
      if (r.params.length) { var tb = h('table', { class: 'kv' }); r.params.forEach(function (p) { tb.appendChild(h('tr', { class: p.tracking ? 'trk' : '' }, h('th', { dir: 'ltr', text: p.key }), h('td', { dir: 'auto', text: p.value }))); }); out.appendChild(h('h3', { text: t('url.params') })); out.appendChild(tb); }
      out.appendChild(h('h3', { text: t('url.flags') })); out.appendChild(flagsList(r.flags));
      out.appendChild(h('button', { type: 'button', class: 'btn', onclick: function () { copy(r.cleaned); } }, t('copy') + ' · ' + t('url.clean')));
    }
    inp.addEventListener('input', upd); box.appendChild(inp); box.appendChild(out); upd();
  }
  function toolMail(box) {
    var inp = input('an.mail', { rows: 10, placeholder: t('mail.ph'), dir: 'ltr' }), out = h('div', { 'aria-live': 'polite' });
    function upd() {
      out.textContent = ''; if (!inp.value.trim()) return; var r = O.mail.analyze(inp.value);
      if (!r.ok) { out.appendChild(h('p', { class: 'err', text: t('err.invalid') })); return; }
      var s = r.summary; out.appendChild(kv([['From', s.from], ['To', s.to], ['Subject', s.subject], ['Date', s.date], ['Return-Path', s.returnPath], ['Reply-To', s.replyTo], ['Message-ID', s.messageId], ['X-Originating-IP', s.originatingIp]].filter(function (x) { return x[1]; })));
      out.appendChild(h('h3', { text: t('mail.auth') })); out.appendChild(kv(['spf', 'dkim', 'dmarc'].map(function (k) { return [k.toUpperCase(), r.auth[k] || '—']; })));
      out.appendChild(h('h3', { text: t('url.flags') })); out.appendChild(flagsList(r.flags));
      if (r.hops.length) { out.appendChild(h('h3', { text: t('mail.hops') })); var ol = h('ol', { class: 'hops' }); r.hops.forEach(function (hp) { ol.appendChild(h('li', { dir: 'ltr', text: (hp.from || '?') + ' → ' + (hp.by || '?') + (hp.ips.length ? '  [' + hp.ips.join(', ') + ']' : '') + (hp.date ? '  · ' + hp.date : '') + (hp.delaySec ? '  (+' + hp.delaySec + 's)' : '') })); }); out.appendChild(ol); }
      out.appendChild(h('p', { class: 'muted', text: t('mail.note') }));
    }
    inp.addEventListener('input', upd); box.appendChild(inp); box.appendChild(out); upd();
  }
  function toolIp(box) {
    var inp = input('an.ip', { placeholder: t('ip.ph'), dir: 'ltr' }), out = h('div');
    function upd() {
      out.textContent = ''; var v = inp.value.trim(); if (!v) return;
      var c = O.ip.cidr(v); if (c.ok) { out.appendChild(kv([['Network', c.network + '/' + c.prefix], ['Mask', c.mask], ['Wildcard', c.wildcard], ['Range', c.first + ' – ' + c.last], ['Broadcast', c.broadcast], ['Hosts', c.hosts]])); return; }
      var r = O.ip.inspect(v); if (!r.ok) { out.appendChild(h('p', { class: 'err', text: t('err.invalid') })); return; }
      var rows = [['Version', 'IPv' + r.version], [t('an.ip'), (r.public ? '🌐 ' : '🔒 ') + pick(r)]];
      if (r.version === 4) rows.push(['Decimal', r.decimal], ['Hex', r.hex], ['Binary', r.binary], ['PTR', r.reverseDns]); else rows.push(['Expanded', r.expanded]);
      out.appendChild(kv(rows));
    }
    inp.addEventListener('input', upd); box.appendChild(inp); box.appendChild(out); upd();
  }
  function toolCoords(box) {
    var a = input('an.coords', { placeholder: t('ph.coords'), dir: 'ltr' }), b = input('an.coords2', { placeholder: t('coords.ph2'), dir: 'ltr' }), out = h('div');
    function upd() {
      out.textContent = ''; if (!a.value.trim()) return; var p = O.coords.parse(a.value);
      if (!p.ok) { out.appendChild(h('p', { class: 'err', text: t('err.invalid') })); return; }
      var f = O.coords.format(p.lat, p.lon), rows = [['DD', f.decimal], ['DMS', f.dms]];
      if (b.value.trim()) { var q = O.coords.parse(b.value); if (q.ok) { var d = O.coords.distance(p, q); rows.push([t('coords.dist'), (d / 1000).toFixed(3) + ' km (' + d.toFixed(0) + ' m)'], [t('coords.bear'), O.coords.bearing(p, q).toFixed(1) + '°']); } }
      out.appendChild(kv(rows));
      out.appendChild(h('a', { class: 'btn', href: 'https://www.openstreetmap.org/?mlat=' + p.lat.toFixed(6) + '&mlon=' + p.lon.toFixed(6) + '#map=17/' + p.lat.toFixed(6) + '/' + p.lon.toFixed(6), target: '_blank', rel: 'noopener noreferrer' }, 'OpenStreetMap'));
    }
    a.addEventListener('input', upd); b.addEventListener('input', upd); box.appendChild(a); box.appendChild(b); box.appendChild(out); upd();
  }
  function toolTime(box) {
    var inp = input('an.time', { placeholder: t('time.ph'), dir: 'ltr' }), out = h('div');
    function upd() {
      out.textContent = ''; if (!inp.value.trim()) return; var r = O.timeid.decode(inp.value);
      if (!r.length) { out.appendChild(h('p', { class: 'muted', text: t('time.none') })); return; }
      out.appendChild(kv(r.map(function (x) { return [x.type, x.iso || x.note]; })));
    }
    inp.addEventListener('input', upd); box.appendChild(inp); box.appendChild(out); upd();
  }
  function toolCodec(box) {
    var inp = input('an.codec', { rows: 5, placeholder: t('codec.ph'), dir: 'auto' }), sel = h('select', { 'aria-label': 'operation' }), out = h('pre', { class: 'outbox', dir: 'auto' }), hashes = h('div'), file = h('input', { type: 'file', 'aria-label': 'file hash' });
    O.codec.ops.forEach(function (o) { sel.appendChild(h('option', { value: o, text: o })); });
    function run() { try { out.textContent = O.codec.run(sel.value, inp.value); } catch (e) { out.textContent = '⚠ ' + e.message; } }
    sel.addEventListener('change', run); inp.addEventListener('input', run);
    function showHashes(label, fn) { hashes.textContent = 'SHA…'; Promise.all(['SHA-1', 'SHA-256', 'SHA-512'].map(function (a) { return fn(a).then(function (x) { return [a, x]; }); })).then(function (rows) { hashes.textContent = ''; hashes.appendChild(kv(rows)); }).catch(function (e) { hashes.textContent = e.message; }); }
    box.appendChild(sel); box.appendChild(inp); box.appendChild(out);
    box.appendChild(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: function () { copy(out.textContent); } }, t('copy')), h('button', { type: 'button', class: 'btn', onclick: function () { showHashes('text', function (a) { return O.codec.hash(a, inp.value); }); } }, t('codec.hash'))));
    file.addEventListener('change', function () { var fl = file.files[0]; if (!fl) return; readFile(fl, 200 * 1024 * 1024).then(function (buf) { showHashes('file', function (a) { return O.codec.hashBytes(a, buf); }); }).catch(function (e) { hashes.textContent = e.message; }); });
    box.appendChild(file); box.appendChild(hashes); run();
  }
  function toolJwt(box) {
    var inp = input('an.jwt', { rows: 4, placeholder: t('jwt.ph'), dir: 'ltr' }), out = h('div');
    function upd() {
      out.textContent = ''; if (!inp.value.trim()) return; var r = O.codec.jwt(inp.value);
      if (!r.ok) { out.appendChild(h('p', { class: 'err', text: t('err.invalid') })); return; }
      out.appendChild(h('h3', { text: 'Header' })); out.appendChild(h('pre', { class: 'outbox', dir: 'ltr', text: JSON.stringify(r.header, null, 2) }));
      out.appendChild(h('h3', { text: 'Payload' })); out.appendChild(h('pre', { class: 'outbox', dir: 'ltr', text: JSON.stringify(r.payload, null, 2) }));
      r.notes.forEach(function (n) { out.appendChild(h('p', { class: 'muted', text: pick(n) })); });
    }
    inp.addEventListener('input', upd); box.appendChild(inp); box.appendChild(out); upd();
  }

  /* ---------- notebook ---------- */
  var NB_KEY = 'osint.nb.v1';
  function nbLoad() { var d = load(NB_KEY, null); if (!d || !d.cases || !Object.keys(d.cases).length) { d = { current: 'c1', cases: { c1: { name: state.lang === 'ar' ? 'قضيتي الأولى' : 'My first case', notes: [] } } }; } if (!d.cases[d.current]) d.current = Object.keys(d.cases)[0]; return d; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clip(s, n) { return String(s == null ? '' : s).slice(0, n); }
  function renderNotebook(main) {
    var d = nbLoad(), cur = d.cases[d.current], q = '';
    var sel = h('select', { 'aria-label': t('nb.case') }); Object.keys(d.cases).forEach(function (id) { var o = h('option', { value: id, text: d.cases[id].name }); if (id === d.current) o.selected = true; sel.appendChild(o); });
    sel.addEventListener('change', function () { d.current = sel.value; save(NB_KEY, d); renderShell(); });
    var bar = h('div', { class: 'row' }, labeled(t('nb.case'), sel),
      h('button', { type: 'button', class: 'btn', onclick: function () { var n = prompt(t('nb.name')); if (n && n.trim()) { var id = uid(); d.cases[id] = { name: clip(n.trim(), 80), notes: [] }; d.current = id; save(NB_KEY, d); renderShell(); } } }, t('nb.new')),
      h('button', { type: 'button', class: 'btn', onclick: function () { var n = prompt(t('nb.name'), cur.name); if (n && n.trim()) { cur.name = clip(n.trim(), 80); save(NB_KEY, d); renderShell(); } } }, t('nb.rename')),
      h('button', { type: 'button', class: 'btn danger', onclick: function () { if (confirm(t('nb.confirm'))) { delete d.cases[d.current]; d.current = Object.keys(d.cases)[0]; save(NB_KEY, d); renderShell(); } } }, t('nb.delete')));
    main.appendChild(bar);
    var title = h('input', { type: 'text', maxlength: 160, dir: 'auto', 'aria-label': t('nb.title') }), text = h('textarea', { rows: 5, maxlength: 20000, dir: 'auto', 'aria-label': t('nb.text') }), src = h('input', { type: 'text', maxlength: 500, dir: 'ltr', 'aria-label': t('nb.source') }), tags = h('input', { type: 'text', maxlength: 200, dir: 'auto', 'aria-label': t('nb.tags') });
    var rel = h('select', { 'aria-label': t('nb.rel') }), cred = h('select', { 'aria-label': t('nb.cred') });
    'ABCDEF'.split('').forEach(function (k) { rel.appendChild(h('option', { value: k, text: t('rel.' + k) })); }); rel.value = 'F';
    '123456'.split('').forEach(function (k) { cred.appendChild(h('option', { value: k, text: t('cred.' + k) })); }); cred.value = '6';
    var list = h('div', { class: 'notes' });
    function renderList() {
      list.textContent = ''; var ns = cur.notes.filter(function (n) { var s = (n.title + ' ' + n.text + ' ' + (n.tags || []).join(' ') + ' ' + (n.source || '')).toLowerCase(); return !q || s.indexOf(q.toLowerCase()) >= 0; });
      if (!ns.length) { list.appendChild(h('p', { class: 'muted', text: t('nb.empty') })); return; }
      ns.slice().reverse().forEach(function (n) {
        var href = n.source ? safeHref(n.source) : null;
        list.appendChild(h('article', { class: 'note' }, h('header', null, h('h3', { dir: 'auto', text: n.title || '—' }), h('span', { class: 'badge', text: n.rel + n.cred }), h('button', { type: 'button', class: 'btn small danger', onclick: function () { if (confirm(t('nb.confirm'))) { cur.notes = cur.notes.filter(function (x) { return x.id !== n.id; }); save(NB_KEY, d); renderList(); } } }, t('nb.del'))),
          h('p', { class: 'body', dir: 'auto', text: n.text }), href ? h('p', { class: 'src' }, h('a', { href: href, target: '_blank', rel: 'noopener noreferrer', dir: 'ltr', text: href })) : (n.source ? h('p', { class: 'src', dir: 'ltr', text: n.source }) : null),
          (n.tags && n.tags.length) ? h('p', { class: 'tags' }, n.tags.map(function (x) { return h('span', { class: 'tagchip', text: x }); })) : null,
          h('p', { class: 'meta muted', dir: 'ltr', text: n.at + '  ·  SHA-256: ' + n.hash.slice(0, 16) + '…' })));
      });
    }
    function add() {
      if (!text.value.trim() && !title.value.trim()) return;
      var n = { id: uid(), at: new Date().toISOString(), title: clip(title.value.trim(), 160), text: clip(text.value, 20000), source: clip(src.value.trim(), 500), rel: rel.value, cred: cred.value, tags: tags.value.split(',').map(function (x) { return clip(x.trim(), 40); }).filter(Boolean).slice(0, 12) };
      O.codec.hash('SHA-256', JSON.stringify([n.title, n.text, n.source, n.at])).then(function (hh) { n.hash = hh; }, function () { n.hash = '0'.repeat(64); }).then(function () {
        cur.notes.push(n); save(NB_KEY, d); title.value = text.value = src.value = tags.value = ''; renderList();
      });
    }
    main.appendChild(h('div', { class: 'formgrid' }, labeled(t('nb.title'), title), labeled(t('nb.source'), src), labeled(t('nb.rel'), rel), labeled(t('nb.cred'), cred), labeled(t('nb.tags'), tags)));
    main.appendChild(labeled(t('nb.text'), text));
    main.appendChild(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: add }, t('nb.add')),
      h('button', { type: 'button', class: 'btn', onclick: function () { download(cur.name + '.md', toMarkdown(cur), 'text/markdown'); } }, t('nb.export.md')),
      h('button', { type: 'button', class: 'btn', onclick: function () { download('osint-notebook.json', JSON.stringify(d, null, 2), 'application/json'); } }, t('nb.export.json')),
      h('label', { class: 'btn' }, t('nb.import'), h('input', { type: 'file', accept: 'application/json,.json', class: 'hidefile', onchange: function (e) { importJson(e.target.files[0], d); } })),
      h('button', { type: 'button', class: 'btn', onclick: function () { window.print(); } }, t('nb.print'))));
    var search = h('input', { type: 'search', placeholder: t('nb.search'), 'aria-label': t('nb.search'), dir: 'auto' }); search.addEventListener('input', function () { q = search.value; renderList(); });
    main.appendChild(h('p', { class: 'muted', text: t('nb.local') })); main.appendChild(search); main.appendChild(list); renderList();
  }
  function toMarkdown(c) {
    var L = ['# ' + c.name, ''];
    c.notes.forEach(function (n) { L.push('## ' + (n.title || '—'), '', '- Time: ' + n.at, '- Reliability/Credibility: ' + n.rel + n.cred, n.source ? '- Source: ' + n.source : '', (n.tags && n.tags.length) ? '- Tags: ' + n.tags.join(', ') : '', '- SHA-256: ' + n.hash, '', n.text, ''); });
    return L.filter(function (x, i, a) { return x !== '' || a[i - 1] !== ''; }).join('\n');
  }
  function download(name, text, type) { var url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })), a = h('a', { href: url, download: name.replace(/[^\w.؀-ۿ-]+/g, '_') }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000); }
  function importJson(file, d) {
    if (!file) return;
    readFile(file, 10 * 1024 * 1024).then(function (buf) {
      var j = JSON.parse(new TextDecoder().decode(buf)), added = 0;
      if (!j || typeof j.cases !== 'object') throw new Error('bad');
      Object.keys(j.cases).slice(0, 50).forEach(function (k) {
        var c = j.cases[k]; if (!c || typeof c.name !== 'string' || !Array.isArray(c.notes)) return;
        var id = uid() + added++; d.cases[id] = { name: clip(c.name, 80), notes: c.notes.slice(0, 5000).map(function (n) { return { id: uid() + Math.random().toString(36).slice(2, 5), at: clip(n.at, 40), title: clip(n.title, 160), text: clip(n.text, 20000), source: clip(n.source, 500), rel: /^[A-F]$/.test(n.rel) ? n.rel : 'F', cred: /^[1-6]$/.test(n.cred) ? n.cred : '6', tags: Array.isArray(n.tags) ? n.tags.slice(0, 12).map(function (x) { return clip(x, 40); }) : [], hash: /^[0-9a-f]{64}$/.test(n.hash) ? n.hash : '0'.repeat(64) }; }) };
      });
      if (!added) throw new Error('bad'); save(NB_KEY, d); toast(t('nb.imported')); renderShell();
    }).catch(function () { toast(t('nb.badfile')); });
  }

  /* ---------- checklists ---------- */
  function renderChecklists(main) {
    var st = load('osint.cl.v1', {});
    O.checklists.LISTS.forEach(function (l) {
      var done = st[l.id] || {}, bar = h('div', { class: 'bar' }, h('span', { class: 'fill' })), lab = h('span', { class: 'muted' });
      function prog() { var n = l.items.filter(function (_, i) { return done[i]; }).length; bar.firstChild.style.width = Math.round(n * 100 / l.items.length) + '%'; lab.textContent = n + '/' + l.items.length + ' ' + t('cl.progress'); }
      var ul = h('ul', { class: 'cl' });
      l.items.forEach(function (it, i) {
        var cb = h('input', { type: 'checkbox' }); cb.checked = !!done[i];
        cb.addEventListener('change', function () { if (cb.checked) done[i] = true; else delete done[i]; st[l.id] = done; save('osint.cl.v1', st); prog(); });
        ul.appendChild(h('li', null, h('label', null, cb, h('span', { dir: 'auto', text: pick(it) }))));
      });
      main.appendChild(h('section', { class: 'cl-sec' }, h('div', { class: 'row between' }, h('h2', { text: pick(l) }), lab), bar, ul,
        h('button', { type: 'button', class: 'btn small', onclick: function () { delete st[l.id]; save('osint.cl.v1', st); renderShell(); } }, t('cl.reset')))); prog();
    });
  }

  /* ---------- directory ---------- */
  function renderDirectory(main) {
    var C = O.catalog, favs = load('osint.fav.v1', []), D = state.dir, list = h('div', { class: 'dir' }), count = h('p', { class: 'muted', 'aria-live': 'polite' });
    var qi = h('input', { type: 'search', placeholder: t('dir.search'), 'aria-label': t('dir.search'), dir: 'auto' }); qi.value = D.q;
    var cs = h('select', { 'aria-label': 'category' }); cs.appendChild(h('option', { value: '', text: t('dir.all') })); C.CATEGORIES.forEach(function (c) { cs.appendChild(h('option', { value: c.id, text: pick(c) })); }); cs.value = D.cat;
    var co = h('select', { 'aria-label': t('dir.cost') }); co.appendChild(h('option', { value: '', text: t('dir.cost') + ': ' + t('cost.any') })); ['free', 'freemium', 'paid', 'oss'].forEach(function (k) { co.appendChild(h('option', { value: k, text: t('cost.' + k) })); }); co.value = D.cost;
    var fv = h('input', { type: 'checkbox' }); fv.checked = D.fav;
    function norm(s) { return String(s).toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا'); }
    function draw() {
      list.textContent = ''; var q = norm(D.q), n = 0;
      C.CATEGORIES.forEach(function (cat) {
        if (D.cat && cat.id !== D.cat) return;
        var items = C.ENTRIES.filter(function (e) { return e.cat === cat.id && (!D.cost || e.cost === D.cost) && (!D.fav || favs.indexOf(e.id) >= 0) && (!q || norm(e.name + ' ' + e.en + ' ' + e.ar + ' ' + e.url).indexOf(q) >= 0); });
        if (!items.length) return; n += items.length;
        var sec = h('section', { class: 'dir-sec' }, h('h2', { text: pick(cat) + ' (' + items.length + ')' })), g = h('div', { class: 'dir-list' });
        items.forEach(function (e) {
          var star = h('button', { type: 'button', class: 'star' + (favs.indexOf(e.id) >= 0 ? ' on' : ''), 'aria-label': t('dir.favs'), 'aria-pressed': favs.indexOf(e.id) >= 0 ? 'true' : 'false', onclick: function () { var i = favs.indexOf(e.id); if (i >= 0) favs.splice(i, 1); else favs.push(e.id); save('osint.fav.v1', favs); draw(); } }, favs.indexOf(e.id) >= 0 ? '★' : '☆');
          var host = ''; try { host = new URL(e.url).hostname; } catch (x) { host = e.url; }
          g.appendChild(h('div', { class: 'item' }, h('div', { class: 'row between' }, h('a', { class: 'iname', href: e.url, target: '_blank', rel: 'noopener noreferrer', dir: 'ltr', text: e.name }), star),
            h('p', { class: 'idesc', dir: 'auto', text: e[state.lang] }), h('p', { class: 'imeta' }, h('span', { class: 'cost ' + e.cost, text: t('cost.' + e.cost) }), h('span', { class: 'host', dir: 'ltr', text: host }))));
        });
        sec.appendChild(g); list.appendChild(sec);
      });
      count.textContent = n + ' ' + t('dir.found'); if (!n) list.appendChild(h('p', { class: 'muted', text: t('dir.none') }));
    }
    qi.addEventListener('input', function () { D.q = qi.value; draw(); }); cs.addEventListener('change', function () { D.cat = cs.value; draw(); }); co.addEventListener('change', function () { D.cost = co.value; draw(); }); fv.addEventListener('change', function () { D.fav = fv.checked; draw(); });
    main.appendChild(h('div', { class: 'filters' }, qi, cs, co, h('label', { class: 'check' }, fv, h('span', { text: t('dir.fav') }))));
    main.appendChild(count); main.appendChild(list); draw();
  }

  /* ---------- learn ---------- */
  function renderLearn(main) {
    var P = state.lang === 'ar' ? [
      ['دورة العمل', ['التخطيط وتحديد السؤال', 'الجمع (سلبي أولاً)', 'المعالجة والتنقية', 'التحليل والربط وتقييم المصادر', 'التقرير والتوثيق مع مستويات الثقة']],
      ['حدود أخلاقية وقانونية', ['اجمع فقط ما تحتاجه للسؤال المحدد، واحذفه عند الانتهاء.', 'لا تتجاوز ضوابط الوصول ولا تستخدم اعتمادات غيرك.', 'لا تتواصل مع الهدف ولا تنتحل صفة ضمن التحقيق إلا بتفويض صريح.', 'بيانات الأفراد حساسة: ما هو متاح علناً ليس بالضرورة مباحاً جمعه وتجميعه.', 'تحقق من الأنظمة المحلية (مثل نظام حماية البيانات الشخصية ونظام مكافحة الجرائم المعلوماتية في السعودية) وشروط كل موقع.']],
      ['تقييم المصدر (Admiralty)', ['الموثوقية A–F: هل المصدر موثوق تاريخياً؟', 'المصداقية 1–6: هل المعلومة نفسها مؤكَّدة بمصادر مستقلة؟', 'قيّم كلاً منهما على حدة؛ مصدر موثوق قد ينقل معلومة خاطئة.']]
    ] : [
      ['Workflow', ['Plan and define the question', 'Collect (passive first)', 'Process and clean', 'Analyse, correlate and grade sources', 'Report and document with confidence levels']],
      ['Ethical & legal limits', ['Collect only what the defined question needs, and delete it when finished.', 'Never bypass access controls or use someone else’s credentials.', 'Do not contact the subject or use a false identity unless explicitly authorised.', 'Data about individuals is sensitive: public does not automatically mean fair to collect and aggregate.', 'Check local law (e.g. Saudi PDPL and Anti-Cyber Crime Law) and each site’s terms.']],
      ['Grading a source (Admiralty)', ['Reliability A–F: has this source been reliable historically?', 'Credibility 1–6: is the information itself confirmed by independent sources?', 'Grade them separately; a reliable source can pass on a wrong claim.']]
    ];
    P.forEach(function (sec) { main.appendChild(h('section', { class: 'learn' }, h('h2', { text: sec[0] }), h('ul', null, sec[1].map(function (x) { return h('li', { dir: 'auto', text: x }); })))); });
    main.appendChild(h('p', { class: 'muted', text: t('learn.docs') }));
    main.appendChild(h('a', { class: 'btn', href: 'https://github.com/t7us/osint-toolbox/tree/main/docs', target: '_blank', rel: 'noopener noreferrer' }, 'docs/ on GitHub'));
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.body.appendChild(h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }));
    renderShell();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js').catch(function () {});
  });
  O.__state = state;
})();
