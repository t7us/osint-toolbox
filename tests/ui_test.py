"""Browser smoke tests (Playwright + Chromium). Run: python3 tests/ui_test.py"""
import json, os, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "file://" + os.path.join(ROOT, "index.html")
FIX = os.path.join(ROOT, "tests", "fixtures", "exif_xss.jpg")
fails = []


def check(name, cond, extra=""):
    print(("ok   " if cond else "FAIL ") + name + ((" :: " + str(extra)) if (extra and not cond) else ""))
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1100, "height": 900}, accept_downloads=True)
    pg = ctx.new_page()
    problems, requests = [], []
    pg.on("pageerror", lambda e: problems.append(str(e)))
    pg.on("console", lambda m: problems.append(m.text) if m.type in ("error", "warning") else None)
    pg.on("request", lambda r: requests.append(r.url))
    pg.on("dialog", lambda d: d.accept("Case Two"))
    pg.goto(URL)
    pg.wait_for_selector("h1")
    check("default language is Arabic RTL", pg.evaluate("document.documentElement.dir") == "rtl")

    # lookup tabs
    pg.fill("input[type=text]", "john_doe"); pg.press("input[type=text]", "Enter")
    check("username lookup makes cards", pg.locator(".card").count() >= 15)
    check("cards open safely", pg.evaluate("[...document.querySelectorAll('.card')].every(a=>a.rel==='noopener noreferrer'&&a.target==='_blank'&&/^https:/.test(a.href))"))
    pg.fill("input[type=text]", "../../x"); pg.press("input[type=text]", "Enter")
    check("invalid username rejected with message", pg.locator(".err").inner_text() != "" and pg.locator(".card").count() == 0)
    for tab, val in [("domain", "example.com"), ("ip", "8.8.8.8"), ("coords", "24.7136, 46.6753"), ("url", "https://bit.ly/x?utm_source=a"), ("wallet", "0x" + "a" * 40)]:
        pg.evaluate("t=>{const i=[...document.querySelectorAll('.chip')];}", tab)
        idx = ["username","email","phone","domain","ip","url","wallet","company","image","coords","verify","dorks"].index(tab)
        pg.locator(".chip").nth(idx).click()
        pg.fill("input[type=text]", val); pg.press("input[type=text]", "Enter")
        check("lookup " + tab, pg.locator(".card").count() >= 3)

    # dork builder
    pg.locator(".chip").nth(11).click()
    pg.fill("input[aria-label='الموقع']", "example.com"); pg.fill("input[aria-label^='أنواع الملفات']", "pdf")
    check("dork query built", "site:example.com (filetype:pdf)" in pg.locator("code.query").inner_text())
    pg.fill("input[aria-label='النطاق']", "example.com")
    check("exposure presets", pg.locator(".grid .card").count() >= 8 + 6)

    # EXIF: hostile metadata must render as text, never execute
    pg.locator("button.navbtn").nth(1).click()
    pg.locator("input[type=file]").set_input_files(FIX)
    pg.wait_for_selector("table.kv")
    check("exif shows Make", "TestCam" in pg.locator("table.kv").first.inner_text())
    check("exif XSS payload is inert text", pg.evaluate("window.__pwned") is None and pg.locator("main img").count() == 0)
    check("exif payload visible as text", "<img src=x" in pg.locator("main").inner_text())
    check("gps map link", pg.locator("a:has-text('الخريطة')").count() == 1)
    pg.wait_for_function("document.querySelectorAll('table.kv').length>=2")
    check("file hash shown", len(pg.locator("table.kv").nth(1).inner_text().split()[-1]) == 64)

    # strip metadata
    pg.locator(".chip").nth(1).click()
    png = os.path.join(tempfile.mkdtemp(), "t.png")
    pg.evaluate("""()=>{}""")
    import base64
    open(png, "wb").write(base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="))
    pg.locator("input[type=file]").set_input_files(png)
    pg.wait_for_selector("a.btn.primary[download]")
    with pg.expect_download() as dl:
        pg.click("a.btn.primary[download]")
    check("clean image downloads", dl.value.suggested_filename.endswith("-clean.png"))

    # URL / mail / IP / time / codec / jwt tools
    pg.locator(".chip").nth(2).click(); pg.fill("input[type=text]", "https://paypal.com@evil.example/?utm_x=1&a=2")
    check("url tool flags userinfo", pg.locator(".flag.sev-high").count() >= 1)
    pg.locator(".chip").nth(3).click()
    pg.fill("textarea", "Received: from a (a [198.51.100.7])\n by b; Tue, 02 Jan 2024 10:00:05 +0000\nAuthentication-Results: x; spf=fail\nFrom: <a@x.example>\nReturn-Path: <b@y.example>\n\nbody")
    check("mail tool shows hop + fail", pg.locator("ol.hops li").count() == 1 and pg.locator(".flag.sev-high").count() >= 1)
    pg.locator(".chip").nth(4).click(); pg.fill("input[type=text]", "192.168.1.5/24")
    check("cidr", "192.168.1.0" in pg.locator("table.kv").inner_text())
    pg.locator(".chip").nth(6).click(); pg.fill("input[type=text]", "175928847299117063")
    check("snowflake", "2016-04-30" in pg.locator("table.kv").inner_text())
    pg.locator(".chip").nth(7).click(); pg.fill("textarea", "hi"); pg.select_option("select", "base64-encode")
    check("codec base64", pg.locator("pre.outbox").inner_text() == "aGk=")
    pg.click("button:has-text('حساب التجزئات')"); pg.wait_for_function("document.querySelectorAll('table.kv').length>=1")
    check("sha256 of 'hi'", "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4" in pg.locator("table.kv").inner_text())

    # notebook
    pg.locator("button.navbtn").nth(2).click()
    pg.fill("input[aria-label='عنوان الملاحظة']", "<b>Title</b>"); pg.fill("textarea", "evidence <script>window.__pwned=2</script>")
    pg.fill("input[aria-label='رابط المصدر (اختياري)']", "javascript:alert(1)"); pg.click("button:has-text('إضافة')")
    pg.wait_for_selector("article.note")
    check("note rendered as text", pg.locator("article.note h3").inner_text() == "<b>Title</b>" and pg.evaluate("window.__pwned") is None)
    check("javascript: source not linked", pg.locator("article.note .src a").count() == 0)
    check("note has hash", "SHA-256" in pg.locator("article.note .meta").inner_text())
    with pg.expect_download() as dl:
        pg.click("button:has-text('تصدير JSON')")
    path = dl.value.path(); data = json.load(open(path, encoding="utf-8"))
    check("export contains note", any(c["notes"] for c in data["cases"].values()))
    pg.click("button:has-text('قضية جديدة')"); pg.wait_for_selector("article.note", state="detached")
    check("new case is empty and selected", pg.locator("select").first.input_value() != list(data["cases"].keys())[0])
    pg.locator("input.hidefile").set_input_files(path)
    pg.wait_for_function("document.querySelector('select') && document.querySelector('select').options.length>=3", timeout=5000)
    check("import adds a case", pg.locator("select").first.locator("option").count() >= 3)
    bad = os.path.join(tempfile.mkdtemp(), "bad.json"); open(bad, "w").write('{"cases":{"x":{"name":1}}}')
    pg.locator("input.hidefile").set_input_files(bad)
    check("bad import rejected", pg.locator("select").first.locator("option").count() >= 3)
    pg.reload(); pg.wait_for_selector("h1"); pg.locator("button.navbtn").nth(2).click()
    check("notebook persists", pg.locator("select").first.locator("option").count() >= 3)

    # checklists
    pg.locator("button.navbtn").nth(3).click()
    pg.locator(".cl input").first.check(); pg.reload(); pg.wait_for_selector("h1"); pg.locator("button.navbtn").nth(3).click()
    check("checklist tick persists", pg.locator(".cl input").first.is_checked())

    # directory
    pg.locator("button.navbtn").nth(4).click()
    check("directory lists all", pg.locator(".item").count() >= 140)
    pg.fill("input[type=search]", "shodan"); check("search filters", 0 < pg.locator(".item").count() < 6)
    pg.fill("input[type=search]", "فتبينوا"); check("arabic search", pg.locator(".item").count() >= 1)
    pg.fill("input[type=search]", ""); pg.locator(".star").first.click(); pg.locator("label.check input").check()
    check("favourites filter", pg.locator(".item").count() == 1)

    # language + theme
    pg.locator("button.navbtn").nth(0).click(); pg.click("button.btn.ghost >> nth=0")
    check("switch to English LTR", pg.evaluate("document.documentElement.dir") == "ltr" and "OSINT Toolbox" in pg.locator("h1").inner_text())
    pg.click("button.btn.ghost >> nth=1"); check("light theme", pg.evaluate("document.documentElement.dataset.theme") == "light")
    pg.locator("button.navbtn").nth(5).click(); check("learn section", pg.locator(".learn").count() == 3)

    # privacy: nothing but local files was requested
    ext = [u for u in requests if not u.startswith("file://") and not u.startswith("blob:") and not u.startswith("data:")]
    check("no network requests", not ext, ext)
    check("no console errors", not problems, problems)

    # mobile layout has no horizontal overflow
    m = b.new_context(viewport={"width": 360, "height": 740}).new_page(); m.goto(URL); m.wait_for_selector("h1")
    for i in range(6):
        m.locator("button.navbtn").nth(i).click()
        check("no horizontal overflow in section %d" % i, m.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"))
    b.close()
print("\nFAILED: %d" % len(fails) if fails else "\nall UI checks passed")
sys.exit(1 if fails else 0)
