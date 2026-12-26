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

## مخزن الكتب (اختياري)

مخزن Supabase المجاني جيجا وحدة. و`cloudflare/` مخزن ثاني على Cloudflare R2 (١٠ جيجا ببلاش)، ويوقف الرفع عند ٩٫٥ عشان ما تنحسب فلوس.

1. فعّل R2 بحساب Cloudflare.
2. انشر المخزن: [اضغط هني](https://deploy.workers.cloudflare.com/?url=https://github.com/Loptic32/noor/tree/main/cloudflare)، أو `npx wrangler deploy` من المجلد.
3. حط عنوانه في `books` بـ `js/config.js`. الكتب المرفوعة من قبل تنتقل له بروحها.

## الاختبارات

    node test/time.test.mjs
    node test/reflow.test.mjs
    bash test/db.sh

## الحقوق

- نص القرآن: [quran-json](https://github.com/risan/quran-json)، رخصة CC BY-SA 4.0، ومطابق لنص مصحف المدينة (حفص).
- خط السور: KFGQPC HAFS Uthmanic Script 2.2 من مجمع الملك فهد لطباعة المصحف الشريف، مجاني وينتشر مثل ما هو بدون بيع ولا تعديل.
- باجي الخطوط: Amiri و Scheherazade New و IBM Plex Sans Arabic، رخصة SIL OFL 1.1.
- عرض PDF: [PDF.js](https://mozilla.github.io/pdf.js/)، رخصة Apache 2.0.
