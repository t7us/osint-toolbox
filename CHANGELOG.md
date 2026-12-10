# Changelog

## 2.0.0
**Security fixes (from v1)**
- Fixed a stored-style XSS in the EXIF viewer: metadata values were written with `innerHTML`; a crafted photo could run script. Everything is now rendered as text, with a regression test using a hostile JPEG.
- Usernames/domains/etc. were pasted into link URLs unvalidated; they are now validated or percent-encoded.
- Removed the third-party `exif-js` CDN script and Google Fonts: the page now makes no network requests and ships a Content-Security-Policy.
- Removed the retired Google Cache link (Google discontinued cached pages in 2024).

**New**
- Rebuilt as organised files (HTML/CSS/JS, data files) instead of one 700-line page; add a tool by editing one row.
- Arabic/English interface with RTL/LTR switching, light/dark theme, mobile layout, accessibility labels.
- New lookups: IP, URL, crypto wallet (BTC/ETH/TRON), claim/news verification; richer domain, company and coordinate lookups.
- Local analysis tools: EXIF reader (own safe parser), metadata stripper, URL analyser, email-header analyser, IP/CIDR, coordinates, time & snowflake decoder, encode/hash, JWT.
- Investigation notebook: cases, source grading (A–F / 1–6), per-note SHA-256, tags, search, export/import, print.
- Checklists (9) and a searchable directory of 149 tools in 16 categories with favourites.
- Search-query builder and an exposure self-check for your own domain.
- Installable PWA (offline when served over https).
- Tests: Node library tests, Python tests, Playwright browser tests; CI and a weekly link checker.
- `subdomain_finder.py` rewritten: standard library only (no `requests`), input validation, JSON output, tests.
