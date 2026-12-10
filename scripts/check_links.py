#!/usr/bin/env python3
"""Checks that every URL in data/catalog.js still answers. Run by the weekly CI job (needs internet).

Dead = DNS failure, connection error, 404, 410 or 5xx. 401/403/429/999 etc. are reported as "unverifiable"
(many sites block bots) and do not fail the run. Exit 1 only when something is dead.
"""
import concurrent.futures
import os
import re
import ssl
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "Mozilla/5.0 (compatible; osint-toolbox-linkcheck/1.0; +https://github.com/t7us/osint-toolbox)"


def urls():
    with open(os.path.join(ROOT, "data", "catalog.js"), encoding="utf-8") as f:
        src = f.read()
    return sorted(set(re.findall(r"\['[a-z0-9-]+', '[a-z]+', '[^']*', '(https?://[^']+)'", src)))


def check(url, timeout=20):
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=ssl.create_default_context()) as r:
                return url, "ok", r.status
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (400, 403, 405, 501):
                continue
            kind = "dead" if e.code in (404, 410) or e.code >= 500 else "unverifiable"
            return url, kind, e.code
        except (urllib.error.URLError, OSError, ssl.SSLError) as e:
            return url, "dead", str(getattr(e, "reason", e))[:80]
    return url, "unverifiable", 0


def main():
    items = urls()
    print("checking %d urls" % len(items))
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        results = list(ex.map(check, items))
    dead = [r for r in results if r[1] == "dead"]
    unv = [r for r in results if r[1] == "unverifiable"]
    for u, _, c in unv:
        print("  ? %s (%s)" % (u, c))
    for u, _, c in dead:
        print("  X %s (%s)" % (u, c))
    print("ok=%d unverifiable=%d dead=%d" % (len(results) - len(dead) - len(unv), len(unv), len(dead)))
    return 1 if dead else 0


if __name__ == "__main__":
    if "--list" in sys.argv:
        print("\n".join(urls()))
        sys.exit(0)
    sys.exit(main())
