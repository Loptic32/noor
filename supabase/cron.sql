-- يشغل دالة التنبيهات كل دقيقة. بدّل REF برقم المشروع و SECRET بنفس قيمة PUSH_SECRET قبل التشغيل، ولا تحفظ القيم هني
create extension if not exists pg_cron; create extension if not exists pg_net;
select cron.schedule('noor-push', '* * * * *', $$ select net.http_post(url := 'https://REF.supabase.co/functions/v1/push', headers := '{"content-type":"application/json","x-push-secret":"SECRET"}'::jsonb, body := '{}'::jsonb) $$);
