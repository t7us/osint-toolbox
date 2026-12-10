# Methodology | المنهجية

## English
**Cycle:** Plan → Collect → Process → Analyse → Report. Re-plan when a finding changes the question.

**Grade sources (Admiralty / NATO system)**
- *Reliability* A–F: A completely reliable … E unreliable, F cannot be judged.
- *Credibility* 1–6: 1 confirmed by independent sources … 5 improbable, 6 cannot be judged.
Grade them separately: a reliable source can pass on a false claim.

**Rules of thumb**
- Prefer primary sources (the document, the registry entry, the original upload) to screenshots and reposts.
- Two independent sources beat ten that copy each other. Trace claims back to the first appearance.
- Archive before you analyse: pages vanish. Save the URL, the time, and the SHA-256 hash of what you saved (the notebook does this for notes).
- Separate **fact**, **inference** and **assumption** in the report; attach a confidence level to each inference.
- Say what you could not verify and what evidence would change your mind.

**Image / video verification:** save original → reverse-search with several engines → crop distinctive parts → check metadata (can be forged/stripped) → geolocate (signs, skyline, terrain, OpenStreetMap/Overpass, satellite) → chronolocate (shadows with SunCalc, weather, daylight) → look for edits and AI generation artefacts. See `data/checklists.js` / the *Checklists* tab for full lists.

**Infrastructure review (authorised only):** passive first (certificate transparency, public DNS, archives) → registration and mail configuration (SPF/DKIM/DMARC) → TLS and security headers → what the search engines have indexed about your own domain → report through the owner's channel.

## العربية
**الدورة:** تخطيط ← جمع ← معالجة ← تحليل ← تقرير. أعد التخطيط حين تغيّر نتيجة ما السؤال.

**تقييم المصادر (نظام Admiralty/الناتو)**
- *الموثوقية* A–F: A موثوق تماماً … E غير موثوق وF لا يمكن التقييم.
- *المصداقية* 1–6: 1 مؤكَّد بمصادر مستقلة … 5 مستبعد و6 لا يمكن التقييم.
قيّم كلاً منهما على حدة: المصدر الموثوق قد ينقل ادعاءً خاطئاً.

**قواعد عملية**
- فضّل المصادر الأولية (الوثيقة أو سجل الجهة أو الرفع الأصلي) على لقطات الشاشة وإعادة النشر.
- مصدران مستقلان أفضل من عشرة ينسخ بعضها بعضاً. تتبّع الادعاء إلى أول ظهور له.
- أرشف قبل أن تحلل: الصفحات تختفي. احفظ الرابط والوقت وتجزئة SHA-256 للمحفوظ (المفكرة تفعل ذلك للملاحظات).
- افصل **الحقيقة** عن **الاستنتاج** عن **الافتراض** في التقرير وأرفق مستوى ثقة لكل استنتاج.
- اذكر ما لم تتحقق منه وما الدليل الذي قد يغيّر رأيك.

**التحقق من صورة/فيديو:** احفظ الأصل ← ابحث عكسياً بعدة محركات ← اقتطع الأجزاء المميزة ← افحص البيانات الوصفية (قد تُزوَّر أو تُحذف) ← حدّد الموقع (لافتات وأفق وتضاريس وOpenStreetMap/Overpass وأقمار) ← حدّد الزمن (الظلال بـ SunCalc والطقس وضوء النهار) ← ابحث عن آثار التعديل والتوليد بالذكاء الاصطناعي. القوائم الكاملة في تبويب «قوائم التحقق».

**مراجعة البنية (بتفويض فقط):** السلبي أولاً (شفافية الشهادات وDNS العام والأرشيف) ← التسجيل وإعدادات البريد (SPF/DKIM/DMARC) ← TLS وترويسات الأمان ← ما فهرسته محركات البحث عن نطاقك ← الإبلاغ عبر قناة المالك.
