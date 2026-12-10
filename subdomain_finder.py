#!/usr/bin/env python3
"""Passive subdomain discovery from Certificate Transparency logs (crt.sh).

Sends ONE request to crt.sh and never contacts the target. Use it on domains you own
or are authorised to assess.   Python 3.8+, standard library only.

    python3 subdomain_finder.py example.com
    python3 subdomain_finder.py example.com --json -o subs.json
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

DOMAIN_RE = re.compile(r"^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$")
HOST_RE = re.compile(r"^[a-z0-9_]([a-z0-9_.-]*[a-z0-9])?$")
MAX_BYTES = 50 * 1024 * 1024


def clean_domain(value):
    v = (value or "").strip().lower()
    v = re.sub(r"^[a-z]+://", "", v).split("/")[0].split(":")[0].rstrip(".")
    v = re.sub(r"^\*\.", "", v)
    return v if DOMAIN_RE.match(v) else None


def parse_entries(data, domain):
    """Extract unique hostnames under `domain` from crt.sh JSON. Wildcards are dropped."""
    found = set()
    for entry in data if isinstance(data, list) else []:
        if not isinstance(entry, dict):
            continue
        for name in str(entry.get("name_value", "")).split("\n"):
            n = name.strip().lower()
            if not n or "*" in n or not HOST_RE.match(n):
                continue
            if n == domain or n.endswith("." + domain):
                found.add(n)
    return sorted(found)


def fetch(domain, timeout=30):
    base = os.environ.get("CRTSH_URL", "https://crt.sh/")
    url = base + ("&" if "?" in base else "?") + urllib.parse.urlencode({"q": "%." + domain, "output": "json"})
    req = urllib.request.Request(url, headers={"User-Agent": "osint-toolbox-subdomain-finder/2.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:  # noqa: S310 (fixed https endpoint, overridable for tests)
        raw = r.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("response too large")
    return json.loads(raw.decode("utf-8", "replace"))


def main(argv=None):
    ap = argparse.ArgumentParser(description="Passive subdomain discovery via Certificate Transparency (crt.sh).")
    ap.add_argument("domain")
    ap.add_argument("--json", action="store_true", help="print JSON")
    ap.add_argument("-o", "--output", help="write the result to a file")
    ap.add_argument("--timeout", type=int, default=30)
    args = ap.parse_args(argv)
    domain = clean_domain(args.domain)
    if not domain:
        print("error: not a valid domain name", file=sys.stderr)
        return 2
    try:
        subs = parse_entries(fetch(domain, args.timeout), domain)
    except (urllib.error.URLError, OSError, ValueError) as e:
        print("error: could not query crt.sh (%s)" % e, file=sys.stderr)
        return 1
    text = json.dumps({"domain": domain, "count": len(subs), "subdomains": subs}, ensure_ascii=False, indent=2) if args.json else "\n".join(subs)
    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(text + "\n")
    else:
        print(text)
    print("[%d subdomain(s) for %s]" % (len(subs), domain), file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
