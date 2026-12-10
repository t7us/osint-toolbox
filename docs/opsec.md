# Investigator OPSEC | أمان المحقق

## English
- **Separate environment:** a dedicated browser profile or VM for investigations. No personal logins, no personal extensions that leak.
- **Viewing is not invisible:** some platforms notify the profile owner or record the visit.
- **Hostile content:** treat links, documents and images as hostile. Scan unknown URLs (urlscan.io, VirusTotal) or open them in a sandbox. The *URL analysis* tool here inspects a link without opening it.
- **Downloads:** analyse in an isolated environment; never open unknown Office/PDF/archive files on your main machine.
- **No contact** with the subject unless it is part of an authorised plan.
- **Leave no secrets in notes:** the notebook stores text in your browser's localStorage (unencrypted). Do not paste passwords or API keys; export and store backups on encrypted media.
- **Metadata hygiene:** strip EXIF/GPS from photos you publish (*Strip metadata* tool). Check your own exposure with the *Self-exposure audit* checklist.
- **Your own breach hygiene:** unique passwords, 2FA, check Have I Been Pwned for your addresses.

## العربية
- **بيئة منفصلة:** ملف متصفح مخصص أو جهاز افتراضي للتحقيقات؛ بلا حسابات شخصية ولا إضافات شخصية تسرّب.
- **المشاهدة ليست خفية:** بعض المنصات تُشعر صاحب الملف أو تسجّل الزيارة.
- **محتوى عدائي:** تعامل مع الروابط والمستندات والصور كأنها عدائية. افحص الروابط المجهولة (urlscan.io وVirusTotal) أو افتحها في بيئة معزولة. أداة «تحليل الرابط» هنا تفحص الرابط دون فتحه.
- **التنزيلات:** حلّلها في بيئة معزولة، ولا تفتح ملفات Office/PDF/مضغوطة مجهولة على جهازك الأساسي.
- **لا تواصل** مع الهدف إلا ضمن خطة مصرّح بها.
- **لا أسرار في الملاحظات:** المفكرة تخزّن النص في localStorage بمتصفحك (غير مشفّر). لا تلصق كلمات سر أو مفاتيح API؛ وصدّر النسخ الاحتياطية إلى وسيط مشفّر.
- **نظافة البيانات الوصفية:** احذف EXIF/GPS من الصور التي تنشرها (أداة «حذف البيانات الوصفية») وراجع تعرّضك بقائمة «تدقيق التعرّض الذاتي».
- **نظافة حساباتك:** كلمات سر فريدة ومصادقة ثنائية وتحقق من بريدك في Have I Been Pwned.
