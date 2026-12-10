/* Methodology checklists. Each item: [English, Arabic]. */
(function (root) {
  var LISTS = [
    { id: 'plan', en: 'Planning & legality', ar: 'التخطيط والقانونية', items: [
      ['Write the question you must answer and what would count as an answer.', 'اكتب السؤال المطلوب الإجابة عنه وما الذي يُعدّ إجابة.'],
      ['Confirm you are authorised (own assets, client contract, or purely public-interest research).', 'تأكد أنك مخوّل (أصول تملكها أو عقد عميل أو بحث للمصلحة العامة).'],
      ['Check local law and each site’s terms (data protection, cybercrime, harassment).', 'راجع النظام المحلي وشروط كل موقع (حماية البيانات والجرائم المعلوماتية والمضايقة).'],
      ['Decide what personal data you will collect, why, and when you will delete it.', 'حدّد البيانات الشخصية التي ستجمعها ولماذا ومتى ستحذفها.'],
      ['Prefer passive collection; never log in with someone else’s credentials or bypass access controls.', 'فضّل الجمع السلبي؛ لا تسجّل بحساب غيرك ولا تتجاوز ضوابط الوصول.'],
      ['Define a stop condition (time box / question answered / risk to a person).', 'حدّد شرط التوقف (مدة / الإجابة / خطر على شخص).']
    ] },
    { id: 'opsec', en: 'Investigator OPSEC', ar: 'أمان المحقق (OPSEC)', items: [
      ['Use a separate browser profile or VM for investigations; keep personal logins out of it.', 'استخدم ملف متصفح منفصلاً أو جهازاً افتراضياً؛ ولا تسجّل فيه حساباتك الشخصية.'],
      ['Remember that viewing a profile can notify its owner (LinkedIn, Instagram stories, etc.).', 'تذكّر أن مشاهدة الملف قد تُشعر صاحبه (لينكدإن وقصص إنستغرام وغيرها).'],
      ['Do not click unknown links directly: use a URL scanner or sandbox first.', 'لا تضغط الروابط المجهولة مباشرة: افحصها بأداة أو بيئة معزولة أولاً.'],
      ['Treat downloaded files as hostile; open them only in an isolated environment.', 'تعامل مع الملفات المنزّلة كعدائية؛ افتحها في بيئة معزولة فقط.'],
      ['Never interact with, message or befriend the subject unless that is explicitly part of an authorised engagement.', 'لا تتواصل مع الهدف ولا تراسله إلا إن كان ذلك ضمن تفويض صريح.'],
      ['Keep investigation accounts and tools separate from your real identity and your employer’s.', 'افصل حسابات وأدوات التحقيق عن هويتك الحقيقية وعن جهة عملك.']
    ] },
    { id: 'source', en: 'Evaluating a source', ar: 'تقييم المصدر', items: [
      ['Who published it first, and who is only repeating it? Trace back to the earliest version.', 'من نشره أولاً ومن يكرره فقط؟ تتبّع للنسخة الأقدم.'],
      ['Does the source have direct access to the event, or is it second-hand?', 'هل لدى المصدر وصول مباشر للحدث أم ينقل عن غيره؟'],
      ['Check the account’s age, history, language patterns and past accuracy.', 'افحص عمر الحساب وتاريخه وأنماط لغته ودقته السابقة.'],
      ['Look for motive: who benefits if this is believed?', 'ابحث عن الدافع: من المستفيد إن صُدّق هذا؟'],
      ['Rate reliability (A–F) and credibility (1–6) separately in your notes.', 'قيّم الموثوقية (A–F) والمصداقية (1–6) كلاً على حدة في ملاحظاتك.'],
      ['Find at least two independent sources before stating a conclusion.', 'ابحث عن مصدرين مستقلين على الأقل قبل الجزم.']
    ] },
    { id: 'image', en: 'Verifying an image', ar: 'التحقق من صورة', items: [
      ['Save the original file and its URL, then record the SHA-256 hash.', 'احفظ الملف الأصلي ورابطه وسجّل تجزئة SHA-256.'],
      ['Reverse-search with at least three engines (Google Lens, Yandex, TinEye, Bing).', 'ابحث عكسياً بثلاثة محركات على الأقل (Lens وYandex وTinEye وBing).'],
      ['Crop to distinctive parts (signs, buildings, vehicles) and search again.', 'اقتطع الأجزاء المميزة (لافتات ومبانٍ ومركبات) وأعد البحث.'],
      ['Read metadata, but remember most platforms strip it and it can be edited.', 'اقرأ البيانات الوصفية لكن تذكّر أن أغلب المنصات تحذفها ويمكن تعديلها.'],
      ['Look for editing artefacts, inconsistent shadows/lighting and repeated patches.', 'ابحث عن آثار التعديل وتناقض الظلال والإضاءة والرقع المتكررة.'],
      ['Consider AI-generated imagery: odd hands/text, over-smooth textures, no provenance.', 'ضع في الحسبان الصور المولّدة بالذكاء الاصطناعي: أيدٍ/نصوص غريبة وملمس مفرط النعومة وغياب المصدر.']
    ] },
    { id: 'video', en: 'Verifying a video', ar: 'التحقق من فيديو', items: [
      ['Extract keyframes and reverse-search them (InVID plugin).', 'استخرج الإطارات المفتاحية وابحث عنها عكسياً (إضافة InVID).'],
      ['Find the earliest upload; compare upload time with the claimed event time.', 'ابحث عن أقدم رفع وقارن وقته بوقت الحدث المزعوم.'],
      ['Check audio: language, accents and ambient sounds against the claimed location.', 'افحص الصوت: اللغة واللهجات والأصوات المحيطة مقابل الموقع المزعوم.'],
      ['Geolocate: match buildings, skyline, roads, signs and terrain with maps/satellite.', 'حدّد الموقع: طابق المباني والأفق والطرق واللافتات والتضاريس مع الخرائط والأقمار.'],
      ['Chronolocate: shadow direction, weather and daylight versus the claimed date/time.', 'حدّد الزمن: اتجاه الظل والطقس وضوء النهار مقابل التاريخ/الوقت المزعوم.'],
      ['Archive the video and the page it appeared on before it disappears.', 'أرشف الفيديو والصفحة التي ظهر فيها قبل أن تختفي.']
    ] },
    { id: 'geo', en: 'Geolocation workflow', ar: 'خطوات التحديد الجغرافي', items: [
      ['List every visible clue: language, signs, plates, architecture, vegetation, road markings.', 'دوّن كل دليل مرئي: اللغة واللافتات واللوحات والعمارة والنباتات وخطوط الطرق.'],
      ['Narrow to a country, then region, then city; do not jump to street level too early.', 'ضيّق إلى بلد ثم منطقة ثم مدينة؛ ولا تقفز للشارع مبكراً.'],
      ['Use OpenStreetMap/Overpass to query unique feature combinations.', 'استخدم OpenStreetMap وOverpass للاستعلام عن تركيبات عناصر فريدة.'],
      ['Confirm with satellite imagery and street-level photos from several angles.', 'أكّد بصور الأقمار وصور الشارع من زوايا متعددة.'],
      ['Record coordinates, the evidence for each match and your confidence level.', 'سجّل الإحداثيات ودليل كل مطابقة ومستوى ثقتك.']
    ] },
    { id: 'claim', en: 'Verifying a claim or news item', ar: 'التحقق من ادعاء أو خبر', items: [
      ['Search published fact-checks first (Google Fact Check Explorer, regional fact-checkers).', 'ابحث في التدقيقات المنشورة أولاً (Google Fact Check والمدققون الإقليميون).'],
      ['Find the primary document or statement; do not rely on screenshots of it.', 'ابحث عن الوثيقة أو التصريح الأصلي ولا تعتمد على لقطات شاشة منه.'],
      ['Check dates: old content is often recycled as new.', 'افحص التواريخ: المحتوى القديم يُعاد تدويره كجديد.'],
      ['Look at who amplified it and whether accounts behave in a coordinated way.', 'انظر من ضخّمه وهل تتصرف الحسابات بشكل منسّق.'],
      ['State what is confirmed, what is unconfirmed and what is false: separately.', 'اذكر المؤكَّد وغير المؤكَّد والخاطئ: كلاً على حدة.']
    ] },
    { id: 'infra', en: 'Authorised domain / infrastructure review', ar: 'مراجعة نطاق/بنية بتفويض', items: [
      ['Get written scope: domains, IP ranges and what is out of bounds.', 'احصل على نطاق مكتوب: النطاقات ونطاقات IP وما هو خارج الحدود.'],
      ['Enumerate passively first: certificate transparency, public DNS, archives.', 'ابدأ بالسلبي: شفافية الشهادات وDNS العام والأرشيفات.'],
      ['Review WHOIS/RDAP, MX/SPF/DKIM/DMARC and TLS configuration.', 'راجع WHOIS/RDAP وMX/SPF/DKIM/DMARC وإعدادات TLS.'],
      ['Check exposed documents, code and credentials with search operators on your own scope.', 'افحص المستندات والأكواد والاعتمادات المكشوفة بمعاملات البحث ضمن نطاقك.'],
      ['Report findings through the owner’s disclosure channel; never exploit what you find.', 'أبلغ عن النتائج عبر قناة الإفصاح لدى المالك؛ ولا تستغل ما تجده.']
    ] },
    { id: 'self', en: 'Self-exposure audit (you or your company)', ar: 'تدقيق التعرّض الذاتي (لك أو لشركتك)', items: [
      ['Search your name, usernames, emails and phone numbers in quotes on several engines.', 'ابحث عن اسمك ومعرّفاتك وبريدك وجوالك بين علامات اقتباس في عدة محركات.'],
      ['Check breaches for your addresses (Have I Been Pwned) and change reused passwords.', 'افحص التسريبات لعناوينك (HIBP) وغيّر كلمات السر المكررة.'],
      ['Review old accounts, forum profiles and public code for leaked emails or secrets.', 'راجع الحسابات القديمة وملفات المنتديات والأكواد العامة بحثاً عن بريد أو أسرار مسرّبة.'],
      ['Strip metadata (EXIF/GPS) from photos before publishing.', 'احذف البيانات الوصفية (EXIF/GPS) من الصور قبل نشرها.'],
      ['Reduce the footprint: remove unused accounts, tighten privacy settings, separate personal and work identities.', 'قلّل البصمة: احذف الحسابات غير المستخدمة وشدّد الخصوصية وافصل الشخصي عن العملي.'],
      ['For a company: check public documents, staff-posted photos of badges/screens and exposed subdomains.', 'للشركة: افحص المستندات العامة وصور الموظفين للبطاقات والشاشات والنطاقات الفرعية المكشوفة.']
    ] },
    { id: 'report', en: 'Documentation & reporting', ar: 'التوثيق والتقرير', items: [
      ['Record for each finding: what, where (URL), when you saw it, how you found it.', 'سجّل لكل نتيجة: ماذا وأين (الرابط) ومتى رأيتها وكيف وجدتها.'],
      ['Archive pages and keep hashes of saved evidence (the notebook does this for you).', 'أرشف الصفحات واحتفظ بتجزئات الأدلة المحفوظة (المفكرة تفعل ذلك).'],
      ['Separate facts, inferences and assumptions; give a confidence level for each.', 'افصل الحقائق عن الاستنتاجات والافتراضات؛ وأعطِ مستوى ثقة لكل منها.'],
      ['List what you could not verify and what would change your conclusion.', 'اذكر ما لم تستطع التحقق منه وما قد يغيّر استنتاجك.'],
      ['Minimise personal data in the final report; redact what the reader does not need.', 'قلّل البيانات الشخصية في التقرير النهائي واحجب ما لا يحتاجه القارئ.']
    ] }
  ];
  var api = { LISTS: LISTS.map(function (l) { return { id: l.id, en: l.en, ar: l.ar, items: l.items.map(function (i) { return { en: i[0], ar: i[1] }; }) }; }) };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.OSINT = Object.assign(root.OSINT || {}, { checklists: api });
})(typeof self !== 'undefined' ? self : this);
