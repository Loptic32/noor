# نور

تطبيق للأعمال والأذكار اليومية وقراءة الكتب، يشتغل بالتليفون والآيباد وبدون نت.

- التاريخ الهجري هو الأساس، وبداية كل شهر تتحدد من التطبيق.
- أعمال عامة، وأعمال الشهر، وأعمال اليوم والليلة، وتعقيبات كل صلاة، وكل عمل له عداد وتقويم.
- قارئ PDF يكبر كلام الصفحات المصورة ويحفظ مكانك بالضبط.
- المزامنة اختيارية (Supabase). بدونها كل شي محفوظ بالجهاز بس.

الكتب نفسها مو موجودة هني، كل واحد يرفع نسخته من التطبيق.

## التشغيل

ملفات ثابتة بدون بناء. فعّل GitHub Pages من الفرع `main`، أو جربه محلياً:

    node test/serve.mjs 8080

## المزامنة

1. شغل `supabase/schema.sql` في مشروع Supabase.
2. حط الرابط والمفتاح العام في `js/config.js`. المفتاح العام مو سر، والحماية بقواعد قاعدة البيانات.
3. أول حساب يتسجل هو صاحب البرنامج، والي بعده ينتظر موافقته.
4. التنبيهات: انشر `supabase/functions/push`، حط أسرارها (`PUSH_SECRET`, `VAPID_SUBJECT`, `VAPID_PUBLIC`, `VAPID_PRIVATE`)، وبعدين `supabase/cron.sql`.

## الاختبارات

    node test/time.test.mjs
    node test/reflow.test.mjs
    bash test/db.sh

## الحقوق

- نص القرآن: [quran-json](https://github.com/risan/quran-json)، رخصة CC BY-SA 4.0.
- الخطوط: Amiri و Amiri Quran و IBM Plex Sans Arabic، رخصة SIL OFL 1.1.
- عرض PDF: [PDF.js](https://mozilla.github.io/pdf.js/)، رخصة Apache 2.0.
