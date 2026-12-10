# Contributing | المساهمة

**Add a tool to the directory** — edit one row in `data/catalog.js`:
`['id', 'category', 'Name', 'https://url', 'free|freemium|paid|oss', 'English description', 'وصف عربي']`, then run `npm test` and `node scripts/gen_catalog_md.js`.
Rules: stable official URL, a useful bilingual description, no tools whose main use is stalking, doxxing, credential theft or access-control bypass; privacy-sensitive tools must say so in the description.

**أضف أداة للدليل** — عدّل سطراً واحداً في `data/catalog.js` ثم شغّل `npm test` و`node scripts/gen_catalog_md.js`. الشروط: رابط رسمي ثابت ووصف ثنائي اللغة مفيد، ولا أدوات غرضها الأساسي الملاحقة أو كشف البيانات الشخصية أو سرقة الاعتمادات أو تجاوز الحماية؛ والأدوات الحساسة للخصوصية يجب أن يذكر وصفها ذلك.

**Run tests / تشغيل الاختبارات**
```
node --test tests/lib.test.js
python3 -m unittest discover -s tests -p 'test_*.py'
pip install playwright && python -m playwright install chromium && python3 tests/ui_test.py
```
Code rules: no `innerHTML`, no `eval`, no external scripts/fonts/network calls (a test enforces this), every URL placeholder must be validated or percent-encoded.
