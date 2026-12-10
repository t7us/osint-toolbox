# صندوق أدوات OSINT | OSINT Toolbox

[![CI](https://github.com/t7us/osint-toolbox/actions/workflows/ci.yml/badge.svg)](https://github.com/t7us/osint-toolbox/actions/workflows/ci.yml)

موقع ثابت ثنائي اللغة (عربي/إنجليزي) لمجال **الاستخبارات من المصادر المفتوحة (OSINT)**: روابط بحث جاهزة، أدوات تحليل تعمل داخل متصفحك، مفكرة تحقيق، قوائم تحقق، ودليل من 149 أداة. **لا خادم، لا حسابات، لا طلبات شبكة من الصفحة، ولا يُرفع أي ملف.**

A bilingual (Arabic/English) static site for **open-source intelligence**: ready-made lookup links, in-browser analysis tools, an investigation notebook, checklists and a 149-tool directory. **No server, no accounts, no network requests from the page, nothing is uploaded.**

## الأقسام | Sections
| القسم | Section | المحتوى |
|---|---|---|
| بحث | Lookup | اسم مستخدم، بريد، جوال، نطاق، IP، رابط، محفظة عملات، شركة، صورة، إحداثيات، تحقق من خبر، وبناء استعلامات البحث + فحص تعرّضك الذاتي |
| تحليل محلي | Local analysis | EXIF، حذف البيانات الوصفية، تحليل الروابط، ترويسات البريد، IP/CIDR، إحداثيات، الوقت والمعرّفات، ترميز وتجزئة، JWT |
| مفكرة | Notebook | حالات متعددة، تقييم المصدر A–F/1–6، وسوم، SHA-256 لكل ملاحظة، تصدير/استيراد، طباعة |
| قوائم تحقق | Checklists | تخطيط، OPSEC، مصادر، صور، فيديو، موقع، ادعاءات، بنية، تعرّض ذاتي، تقرير |
| الدليل | Directory | 149 أداة في 16 فئة مع بحث وفلاتر ومفضلة ([الكتالوج](docs/CATALOG.md)) |
| تعلّم | Learn | سير العمل، الحدود الأخلاقية والقانونية، تقييم المصادر |

## التشغيل | Run
افتح `index.html` مباشرة، أو انشره على **GitHub Pages**: Settings → Pages → Branch `main` / `(root)` → Save. (ملف `.nojekyll` مضمّن.) أضف وصفاً ووسوماً (topics) من ⚙ بجانب About.
Open `index.html` directly, or deploy with GitHub Pages as above.

## الخصوصية والأمان | Privacy & security
- سياسة CSP صارمة؛ لا خطوط أو سكربتات خارجية؛ لا `innerHTML` (كل شيء يُعرض كنص).
- كل قيمة تُدخل في رابط يتم التحقق منها أو ترميزها.
- البيانات في `localStorage` بمتصفحك فقط (غير مشفّرة) — لا تحفظ أسراراً.
- فتح روابط البحث يرسل ما أدخلته إلى المواقع الخارجية المعنية؛ التحليل المحلي لا يرسل شيئاً.

## حدود | Limits
- الروابط الخارجية لم تُفحص تلقائياً في بيئة البناء؛ يفحصها سير عمل أسبوعي (`links.yml`).
- EXIF يدعم JPEG/TIFF فقط؛ البيانات الوصفية قد تُزوَّر. أسطر `Received` الأقدم في البريد قد تُزوَّر. تحليل الرابط تقدير إرشادي لا حكم.
- الدليل يصف الأدوات ولا يضمن استمرارها أو سياساتها.

## ⚖ تنبيه | Legal notice
للاستخدام المشروع والمصرّح به فقط. اقرأ [الأخلاقيات والقانون](docs/ethics-and-law.md). Use only lawfully and with authorisation.

## الوثائق | Docs
[Ethics & law](docs/ethics-and-law.md) · [Methodology](docs/methodology.md) · [OPSEC](docs/opsec.md) · [Tools guide](docs/tools-guide.md) · [Catalog](docs/CATALOG.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## الاختبار | Tests
`npm test` (Node + Python) و`python3 tests/ui_test.py` (Playwright). التفاصيل في [CONTRIBUTING.md](CONTRIBUTING.md).

## ما الجديد في v2 | What's new in v2
إصلاح ثغرة XSS في قارئ EXIF، إزالة الاعتماد الخارجي وGoogle Fonts وGoogle Cache (متوقف)، وإعادة بناء كاملة. انظر [CHANGELOG](CHANGELOG.md).

**الترخيص | License:** [LICENSE](LICENSE)
