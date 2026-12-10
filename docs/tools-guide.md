# Local analysis tools | أدوات التحليل المحلية

Everything below runs in your browser; nothing is uploaded. | كل ما يلي يعمل داخل متصفحك ولا يُرفع شيء.

| Tool | What it does | Limits / حدود |
|---|---|---|
| **EXIF data** | Reads camera, software, timestamps and GPS from JPEG/TIFF with a bounds-checked parser; shows the file SHA-256. | JPEG/TIFF only (not HEIC/PNG/WebP). Metadata can be edited or stripped. Values are shown as plain text. |
| **Strip metadata** | Redraws the image on a canvas and saves a clean JPEG/PNG without EXIF/GPS. | Re-encoding loses quality; animated images become a still frame. |
| **URL analysis** | Splits a URL, removes tracking parameters, flags `user@host` tricks, IP obfuscation, punycode/mixed-script lookalikes, shorteners, redirect parameters. | Heuristics only: it cannot know if a site is malicious. Does not follow redirects. |
| **Email headers** | Orders `Received` hops, extracts IPs, SPF/DKIM/DMARC results, and flags From / Return-Path / Reply-To / Message-ID mismatches. | Only the hop added by your own provider is trustworthy; earlier lines can be forged. |
| **IP & CIDR** | Validates IPv4/IPv6, classifies private/public ranges, converts forms, calculates subnets. | No geolocation or reputation (use the Lookup tab for that). |
| **Coordinates** | Parses decimal / DMS / Arabic digits, converts, measures distance and bearing (spherical Earth). | Great-circle model, error up to ~0.5% vs. ellipsoid. |
| **Time & IDs** | Decodes Unix time, Discord/X snowflakes, UUID v1/v7, MongoDB ObjectId into UTC dates. | Snowflake formats are inferred from the number: a number can match more than one platform; both are shown. |
| **Encode & hash** | Base64/hex/URL/ROT13, SHA-1/256/512 of text or a file (up to 200 MB). | Hashing needs a secure context (https or file/localhost). |
| **JWT** | Decodes header/payload, shows expiry, warns on `alg=none`. | Does NOT verify signatures. |

## Notebook | المفكرة
Cases and notes in localStorage; each note stores an ISO time and a SHA-256 of its title/text/source/time so later edits to exported evidence can be detected. Reliability (A–F) and credibility (1–6) are recorded per note. Export Markdown or JSON; import validates and sanitises the file. | الحالات والملاحظات في localStorage؛ لكل ملاحظة وقت وتجزئة SHA-256 لعنوانها ونصها ومصدرها ووقتها لكشف التعديل اللاحق على الأدلة المصدّرة.
