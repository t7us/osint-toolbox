/* Lookup tabs: validate input, then build links from URL templates. Every inserted value is validated or percent-encoded. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(typeof require === 'function' ? { ip: require('./ipcalc'), coords: require('./coords') } : null);
  else root.OSINT = Object.assign(root.OSINT || {}, { providers: factory(root.OSINT) });
})(typeof self !== 'undefined' ? self : this, function (deps) {
  var TAG = {
    social: ['Social', 'تواصل'], video: ['Video', 'فيديو'], msg: ['Messaging', 'مراسلة'], code: ['Code', 'برمجة'], forum: ['Forum', 'منتدى'],
    search: ['Search', 'بحث'], breach: ['Breach check', 'فحص تسريب'], verify: ['Verify', 'تحقق'], whois: ['Registration', 'تسجيل'], dns: ['DNS', 'DNS'],
    certs: ['Certificates', 'شهادات'], scan: ['Scan', 'فحص'], rep: ['Reputation', 'سمعة'], archive: ['Archive', 'أرشيف'], tech: ['Technology', 'تقنيات'],
    ports: ['Ports/Hosts', 'منافذ/مضيفون'], bgp: ['Routing', 'توجيه'], corp: ['Registry', 'سجلات'], sanc: ['Sanctions', 'عقوبات'], leaks: ['Investigations', 'تحقيقات'],
    reverse: ['Reverse image', 'بحث عكسي'], forensic: ['Forensics', 'تحليل جنائي'], map: ['Map', 'خرائط'], sat: ['Satellite', 'أقمار'], shadow: ['Shadow/Sun', 'ظل/شمس'],
    street: ['Street-level', 'مستوى الشارع'], osm: ['OSM data', 'بيانات OSM'], weather: ['Weather', 'طقس'], chain: ['Blockchain', 'بلوكتشين'], fact: ['Fact-check', 'تدقيق'],
    live: ['Live search', 'بحث مباشر'], priv: ['Privacy', 'خصوصية'], face: ['Face search (high privacy impact)', 'بحث بالوجه (أثر خصوصية عالٍ)']
  };
  function L(name, tag, url) { return { name: name, tag: TAG[tag] || ['', ''], url: url }; }
  var RE = { user: /^[A-Za-z0-9._-]{1,64}$/, email: /^[^\s@<>()"']{1,64}@[A-Za-z0-9.-]{1,255}\.[A-Za-z]{2,}$/, domain: /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
    btc: /^(bc1[a-z0-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/, eth: /^0x[a-fA-F0-9]{40}$/, trx: /^T[1-9A-HJ-NP-Za-km-z]{33}$/ };
  var enc = encodeURIComponent;
  function toDomain(s) { s = String(s).trim().toLowerCase(); try { if (/^https?:\/\//.test(s)) s = new URL(s).hostname; } catch (e) { return null; } s = s.replace(/^www\./, '').replace(/\/.*$/, '').replace(/\.$/, ''); return RE.domain.test(s) ? s : null; }

  var TABS = {
    username: {
      validate: function (v) { v = v.replace(/^@/, ''); return RE.user.test(v) ? { u: v } : null; },
      build: function (c) {
        var u = c.u;
        return [L('X (Twitter)', 'social', 'https://x.com/' + u), L('Instagram', 'social', 'https://www.instagram.com/' + u + '/'), L('TikTok', 'video', 'https://www.tiktok.com/@' + u),
          L('Snapchat', 'social', 'https://www.snapchat.com/add/' + u), L('Telegram', 'msg', 'https://t.me/' + u), L('GitHub', 'code', 'https://github.com/' + u), L('GitLab', 'code', 'https://gitlab.com/' + u),
          L('Reddit', 'forum', 'https://www.reddit.com/user/' + u), L('YouTube', 'video', 'https://www.youtube.com/@' + u), L('Twitch', 'video', 'https://www.twitch.tv/' + u),
          L('Pinterest', 'social', 'https://www.pinterest.com/' + u + '/'), L('Facebook', 'social', 'https://www.facebook.com/' + u), L('LinkedIn', 'social', 'https://www.linkedin.com/in/' + u),
          L('Medium', 'social', 'https://medium.com/@' + u), L('Linktree', 'social', 'https://linktr.ee/' + u), L('Steam', 'social', 'https://steamcommunity.com/id/' + u),
          L('WhatsMyName', 'search', 'https://whatsmyname.app/'), L('Google', 'search', 'https://www.google.com/search?q=' + enc('"' + u + '"'))];
      }
    },
    email: {
      validate: function (v) { return RE.email.test(v) ? { e: v } : null; },
      build: function (c) {
        var e = enc(c.e);
        return [L('Have I Been Pwned', 'breach', 'https://haveibeenpwned.com/account/' + e), L('Epieos', 'verify', 'https://epieos.com/?q=' + e + '&t=email'), L('Hunter verifier', 'verify', 'https://hunter.io/email-verifier/' + e),
          L('EmailRep', 'rep', 'https://emailrep.io/' + e), L('Google (exact)', 'search', 'https://www.google.com/search?q=' + enc('"' + c.e + '"')),
          L('Pastes (via Google)', 'search', 'https://www.google.com/search?q=' + enc('site:pastebin.com "' + c.e + '"')), L('GitHub commits', 'code', 'https://github.com/search?q=' + enc('"' + c.e + '"') + '&type=commits')];
      }
    },
    phone: {
      validate: function (v) { var d = v.replace(/[^\d]/g, ''); return d.length >= 6 && d.length <= 15 ? { d: d } : null; },
      build: function (c) {
        return [L('WhatsApp', 'msg', 'https://wa.me/' + c.d), L('Telegram', 'msg', 'https://t.me/+' + c.d), L('Truecaller', 'verify', 'https://www.truecaller.com/search/global/' + c.d),
          L('Google', 'search', 'https://www.google.com/search?q=' + enc('"' + c.d + '"')), L('Google (+)', 'search', 'https://www.google.com/search?q=' + enc('"+' + c.d + '"'))];
      }
    },
    domain: {
      validate: function (v) { var d = toDomain(v); return d ? { d: d } : null; },
      build: function (c) {
        var d = c.d, q = enc(d);
        return [L('ICANN Lookup', 'whois', 'https://lookup.icann.org/en/lookup?name=' + q), L('who.is', 'whois', 'https://who.is/whois/' + d), L('crt.sh', 'certs', 'https://crt.sh/?q=' + enc('%.' + d)),
          L('DNSDumpster', 'dns', 'https://dnsdumpster.com/'), L('SecurityTrails', 'dns', 'https://securitytrails.com/domain/' + d + '/dns'), L('MXToolbox', 'dns', 'https://mxtoolbox.com/SuperTool.aspx?action=mx%3a' + q),
          L('ViewDNS reverse IP', 'dns', 'https://viewdns.info/reverseip/?host=' + q + '&t=1'), L('VirusTotal', 'rep', 'https://www.virustotal.com/gui/domain/' + d), L('urlscan.io', 'scan', 'https://urlscan.io/search/#' + q),
          L('Shodan', 'ports', 'https://www.shodan.io/search?query=' + q), L('Censys', 'ports', 'https://search.censys.io/search?resource=hosts&q=' + q), L('BuiltWith', 'tech', 'https://builtwith.com/' + d),
          L('Security Headers', 'scan', 'https://securityheaders.com/?q=' + q + '&followRedirects=on'), L('SSL Labs', 'scan', 'https://www.ssllabs.com/ssltest/analyze.html?d=' + q), L('Hardenize', 'scan', 'https://www.hardenize.com/report/' + d),
          L('Wayback Machine', 'archive', 'https://web.archive.org/web/*/' + d), L('archive.ph', 'archive', 'https://archive.ph/' + d), L('Google (site:)', 'search', 'https://www.google.com/search?q=' + enc('site:' + d))];
      }
    },
    ip: {
      validate: function (v) { var r = deps.ip.inspect(v); return r.ok ? { ip: v.trim(), v: r.version, public: r.public } : null; },
      build: function (c) {
        var ip = enc(c.ip);
        return [L('IPinfo', 'rep', 'https://ipinfo.io/' + ip), L('AbuseIPDB', 'rep', 'https://www.abuseipdb.com/check/' + ip), L('GreyNoise', 'rep', 'https://viz.greynoise.io/ip/' + ip), L('VirusTotal', 'rep', 'https://www.virustotal.com/gui/ip-address/' + ip),
          L('Shodan', 'ports', 'https://www.shodan.io/host/' + ip), L('Censys', 'ports', 'https://search.censys.io/hosts/' + ip), L('BGP.HE.net', 'bgp', 'https://bgp.he.net/ip/' + ip), L('RIPEstat', 'bgp', 'https://stat.ripe.net/' + ip),
          L('ARIN RDAP', 'whois', 'https://search.arin.net/rdap/?query=' + ip)];
      }
    },
    url: {
      validate: function (v) { try { var u = new URL(/^[a-z]+:\/\//i.test(v) ? v : 'http://' + v); return /^https?:$/.test(u.protocol) ? { href: u.href, host: u.hostname } : null; } catch (e) { return null; } },
      build: function (c) {
        var q = enc(c.href);
        return [L('VirusTotal', 'rep', 'https://www.virustotal.com/gui/search/' + q), L('urlscan.io', 'scan', 'https://urlscan.io/'), L('Google Safe Browsing', 'rep', 'https://transparencyreport.google.com/safe-browsing/search?url=' + q),
          L('Sucuri SiteCheck', 'scan', 'https://sitecheck.sucuri.net/results/' + enc(c.host)), L('Wayback Machine', 'archive', 'https://web.archive.org/web/*/' + c.href), L('archive.ph (newest)', 'archive', 'https://archive.ph/newest/' + c.href)];
      }
    },
    wallet: {
      validate: function (v) { v = v.trim(); return RE.btc.test(v) ? { a: v, k: 'btc' } : RE.eth.test(v) ? { a: v, k: 'eth' } : RE.trx.test(v) ? { a: v, k: 'trx' } : null; },
      build: function (c) {
        var a = enc(c.a);
        if (c.k === 'btc') return [L('mempool.space', 'chain', 'https://mempool.space/address/' + a), L('Blockchair', 'chain', 'https://blockchair.com/bitcoin/address/' + a), L('Blockchain.com', 'chain', 'https://www.blockchain.com/explorer/addresses/btc/' + a), L('Chainabuse', 'rep', 'https://www.chainabuse.com/')];
        if (c.k === 'eth') return [L('Etherscan', 'chain', 'https://etherscan.io/address/' + a), L('Blockchair', 'chain', 'https://blockchair.com/ethereum/address/' + a), L('Chainabuse', 'rep', 'https://www.chainabuse.com/')];
        return [L('Tronscan', 'chain', 'https://tronscan.org/#/address/' + a), L('Chainabuse', 'rep', 'https://www.chainabuse.com/')];
      }
    },
    company: {
      validate: function (v) { v = v.trim(); return v.length >= 2 && v.length <= 120 ? { q: v } : null; },
      build: function (c) {
        var q = enc(c.q);
        return [L('OpenCorporates', 'corp', 'https://opencorporates.com/companies?q=' + q), L('Companies House (UK)', 'corp', 'https://find-and-update.company-information.service.gov.uk/search?q=' + q), L('SEC EDGAR', 'corp', 'https://www.sec.gov/edgar/search/#/q=' + q),
          L('GLEIF (LEI)', 'corp', 'https://search.gleif.org/#/search/simpleSearch=' + q), L('Open Ownership', 'corp', 'https://register.openownership.org/search?q=' + q), L('Aleph (OCCRP)', 'leaks', 'https://aleph.occrp.org/search?q=' + q),
          L('OpenSanctions', 'sanc', 'https://www.opensanctions.org/search/?q=' + q), L('ICIJ Offshore Leaks', 'leaks', 'https://offshoreleaks.icij.org/search?q=' + q), L('Wikidata', 'search', 'https://www.wikidata.org/w/index.php?search=' + q),
          L('LinkedIn companies', 'social', 'https://www.linkedin.com/search/results/companies/?keywords=' + q)];
      }
    },
    image: {
      validate: function (v) { try { var u = new URL(v); return /^https?:$/.test(u.protocol) ? { href: u.href } : null; } catch (e) { return null; } },
      build: function (c) {
        var q = enc(c.href);
        return [L('Google Lens', 'reverse', 'https://lens.google.com/uploadbyurl?url=' + q), L('Yandex Images', 'reverse', 'https://yandex.com/images/search?rpt=imageview&url=' + q), L('TinEye', 'reverse', 'https://tineye.com/search?url=' + q),
          L('Bing Visual Search', 'reverse', 'https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:' + q), L('FotoForensics', 'forensic', 'https://fotoforensics.com/'), L('Forensically', 'forensic', 'https://29a.ch/photo-forensics/'),
          L('InVID plugin', 'verify', 'https://www.invid-project.eu/tools-and-services/invid-verification-plugin/'), L('PimEyes', 'face', 'https://pimeyes.com/en')];
      }
    },
    coords: {
      validate: function (v) { var r = deps.coords.parse(v); return r.ok ? { lat: r.lat.toFixed(6), lon: r.lon.toFixed(6) } : null; },
      build: function (c) {
        var a = c.lat, o = c.lon;
        return [L('Google Maps', 'map', 'https://www.google.com/maps?q=' + a + ',' + o), L('Street View', 'street', 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + a + ',' + o), L('OpenStreetMap', 'map', 'https://www.openstreetmap.org/?mlat=' + a + '&mlon=' + o + '#map=17/' + a + '/' + o),
          L('Bing Maps', 'map', 'https://www.bing.com/maps?cp=' + a + '~' + o + '&lvl=17&style=h'), L('Yandex Maps', 'sat', 'https://yandex.com/maps/?ll=' + o + ',' + a + '&z=17&l=sat'), L('Google Earth', 'sat', 'https://earth.google.com/web/@' + a + ',' + o + ',500a,1000d,35y,0h,0t,0r'),
          L('Sentinel Hub', 'sat', 'https://apps.sentinel-hub.com/eo-browser/?zoom=14&lat=' + a + '&lng=' + o), L('Zoom Earth', 'sat', 'https://zoom.earth/#view=' + a + ',' + o + ',12z'), L('NASA FIRMS', 'sat', 'https://firms.modaps.eosdis.nasa.gov/map/#d:24hrs;@' + o + ',' + a + ',12z'),
          L('SunCalc', 'shadow', 'https://www.suncalc.org/#/' + a + ',' + o + ',16/null/null/null/null'), L('Mapillary', 'street', 'https://www.mapillary.com/app/?lat=' + a + '&lng=' + o + '&z=17'), L('Windy', 'weather', 'https://www.windy.com/' + a + '/' + o), L('Overpass Turbo', 'osm', 'https://overpass-turbo.eu/')];
      }
    },
    verify: {
      validate: function (v) { v = v.trim(); return v.length >= 3 && v.length <= 200 ? { q: v } : null; },
      build: function (c) {
        var q = enc(c.q), qq = enc('"' + c.q + '"');
        return [L('Google Fact Check Explorer', 'fact', 'https://toolbox.google.com/factcheck/explorer/search/' + q), L('Snopes', 'fact', 'https://www.snopes.com/?s=' + q), L('AFP Fact Check', 'fact', 'https://www.google.com/search?q=' + enc('site:factcheck.afp.com ' + c.q)),
          L('Reuters Fact Check', 'fact', 'https://www.google.com/search?q=' + enc('site:reuters.com/fact-check ' + c.q)), L('Fatabyyano', 'fact', 'https://www.google.com/search?q=' + enc('site:fatabyyano.net ' + c.q)), L('Misbar', 'fact', 'https://www.google.com/search?q=' + enc('site:misbar.com ' + c.q)),
          L('X (latest)', 'live', 'https://x.com/search?q=' + q + '&f=live'), L('Reddit', 'live', 'https://www.reddit.com/search/?q=' + q), L('YouTube', 'live', 'https://www.youtube.com/results?search_query=' + q), L('TikTok', 'live', 'https://www.tiktok.com/search?q=' + q), L('Google (exact)', 'search', 'https://www.google.com/search?q=' + qq)];
      }
    }
  };
  function generate(tab, raw) {
    var t = TABS[tab]; if (!t) return { ok: false, error: 'unknown-tab' };
    var v = String(raw || '').trim(); if (!v) return { ok: false, error: 'empty' };
    var c = t.validate(v); if (!c) return { ok: false, error: 'invalid' };
    return { ok: true, links: t.build(c), parsed: c };
  }
  return { generate: generate, TABS: Object.keys(TABS), TAG: TAG, toDomain: toDomain };
});
