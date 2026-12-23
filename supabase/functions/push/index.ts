// يشتغل كل دقيقة: ياخذ التنبيهات المستحقة ويرسلها
import webpush from "npm:web-push@3.6.7";
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, SECRET = Deno.env.get("PUSH_SECRET")!;
webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT")!, Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);
const h = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json" };
Deno.serve(async (q) => {
  if (!SECRET || q.headers.get("x-push-secret") !== SECRET) return new Response("no", { status: 403 });
  const r = await fetch(`${URL_}/rest/v1/rpc/take_due`, { method: "POST", headers: h, body: "{}" });
  if (!r.ok) return new Response("db", { status: 500 });
  const due: { endpoint: string; p256dh: string; auth: string; id: string; title: string; body: string; url: string }[] = await r.json();
  const out = await Promise.allSettled(due.map(async (d) => {
    try {
      await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify({ id: d.id, title: d.title, body: d.body, url: d.url }), { TTL: 3600, urgency: "high" });
    } catch (e) {
      const s = (e as { statusCode?: number }).statusCode; // جهاز انحذف منه التطبيق
      if (s === 404 || s === 410) await fetch(`${URL_}/rest/v1/subs?endpoint=eq.${encodeURIComponent(d.endpoint)}`, { method: "DELETE", headers: h });
      else throw e;
    }
  }));
  return Response.json({ due: due.length, failed: out.filter((x) => x.status === "rejected").length });
});
