// 예그린 앱 휴대폰 알림 보내기 (2026-12-10)
// 1) 알림(notices) 한 줄이 새로 생기면 DB 트리거가 {id} 로 부름 → 받을 교인의 휴대폰(push 구독)에 보냄
// 2) 토요일 오전 10시 cron 이 {cron:"serve"} 로 부름 → 주보 섬김 안내에서 이번 주일 섬김 목장을 찾아 그 목장에 알림을 만듦(→ 1번으로 보내짐)
// 비밀: VAPID_PUBLIC, VAPID_PRIVATE (Edge Functions › Secrets). SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY 는 자동.
// 「Verify JWT」는 끔: 대신 데이터베이스만 아는 열쇠(x-yg-key)를 확인한다 (2026-12-17, supabase/push.sql 의 yg_push_call·yg_push_ok).
//   내용은 DB에서 다시 읽으며, 한 번 보낸 알림은 pushed 표시로 다시 안 보냄.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

// 새 키 방식(SUPABASE_SECRET_KEYS)을 먼저 씀, 없으면 예전 service_role 키 (2026-12-10)
const secretKey = (() => { try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return k.default || Object.values(k)[0]; } catch { return undefined; } })() as string | undefined;
const sb = createClient(Deno.env.get("SUPABASE_URL")!, secretKey || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
webpush.setVapidDetails("https://elenglish123-ux.github.io/yegreen-app/", Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);
const SITE = "https://elenglish123-ux.github.io/yegreen-site/";
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

// 알림은 휴대폰 회사의 알림 주소로만 보냄 (2026-12-17, push.sql 의 yg_push_check 와 같은 목록)
const OK_HOST = /^https:\/\/(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)\//;
const canSend = (p: any) => p.sub && OK_HOST.test(String(p.sub.endpoint || ""));

type Doc = Record<string, any> & { id: string };
async function docs(col: string): Promise<Doc[]> {
  const { data, error } = await sb.from("docs").select("id,data").eq("col", col);
  if (error) throw error;
  return (data || []).map((r: any) => ({ ...(r.data || {}), id: r.id }));
}

// 받을 사람: all · 목장이름 · leader:목장 · sg:소모임
async function whoGets(to: string): Promise<Set<string>> {
  const ok = (await docs("members")).filter((m) => m.status === "approved");
  let list: Doc[];
  if (!to || to === "all") list = ok;
  else if (to.startsWith("leader:")) list = ok.filter((m) => m.group === to.slice(7) && m.role !== "member");
  else if (to.startsWith("sg:")) list = ok.filter((m) => (m.sgs || []).includes(to.slice(3)));
  else list = ok.filter((m) => m.group === to);
  const set = new Set(list.map((m) => m.id));
  if (to && to.startsWith("sg:")) {
    const g = (await docs("sgroups")).find((x) => x.id === to.slice(3) || x.name === to.slice(3));
    if (g && g.leaderUid) set.add(g.leaderUid);
  }
  return set;
}

async function sendNotice(id: string) {
  const { data: row, error: rerr } = await sb.from("docs").select("data").eq("col", "notices").eq("id", id).maybeSingle();
  if (rerr) throw rerr;
  if (!row) return { error: "no notice" };
  const n = row.data || {};
  if (n.pushed) return { skip: "already sent" };
  await sb.from("docs").update({ data: { ...n, pushed: Date.now() } }).eq("col", "notices").eq("id", id);
  const who = await whoGets(String(n.to || "all"));
  const subs = (await docs("push")).filter((p) => who.has(p.uid) && canSend(p));
  const payload = JSON.stringify({ title: n.title || "예그린교회", body: n.body || "", url: n.url || "#/", tag: "n-" + id });
  let sent = 0, gone = 0;
  await Promise.all(subs.map(async (p) => {
    try { await webpush.sendNotification(p.sub, payload, { TTL: 86400, urgency: "high" }); sent++; }
    catch (e: any) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) { gone++; await sb.from("docs").delete().eq("col", "push").eq("id", p.id); }
      else console.error("push fail", e && e.statusCode, e && e.body);
    }
  }));
  return { to: n.to, people: who.size, devices: subs.length, sent, gone };
}

// 주보 섬김 안내 → 이번 주일 섬김 목장마다 알림 한 줄 (같은 주일·목장은 한 번만)
const gKey = (s: string) => String(s || "").replace(/\s+/g, "").replace(/목장$/, "");
const addDays = (d: string, n: number) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
async function serveRemind() {
  const txt = await (await fetch(SITE + "bulletin/bulletins.js?t=" + Date.now())).text();
  const L: any[] = JSON.parse(txt.slice(txt.indexOf("["), txt.lastIndexOf("]") + 1));
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // 한국 날짜
  let hit: { day: string; s: any } | null = null;
  for (const b of L.sort((a, c) => (a.date < c.date ? 1 : -1))) {
    (b.serve || []).forEach((s: any, i: number) => { const k = addDays(b.date, 7 * i); if (!hit && k >= today && k <= addDays(today, 6)) hit = { day: k, s }; });
    if (hit) break;
  }
  if (!hit) return { none: true };
  const h = hit as { day: string; s: any };
  const rows = [["c", "청소"], ["m", "식사·설거지"], ["g", "안내"]];
  const md = `${+h.day.slice(5, 7)}월 ${+h.day.slice(8, 10)}일`;
  const made: string[] = [];
  for (const g of (await docs("groups")).map((x) => x.name || x.id)) {
    const jobs = rows.filter((r) => String(h.s[r[0]] || "").split(/\n|,|·/).some((x) => gKey(x) === gKey(g))).map((r) => r[1]);
    if (!jobs.length) continue;
    const { error } = await sb.from("docs").insert({ col: "notices", id: `serve_${h.day}_${g}`, data: {
      kind: "group", title: "이번 주일 우리 목장 섬김이 있어요 🍽", body: `${md} ${g} ${jobs.join(" · ")} 섬김이에요. 함께 준비해요!`,
      url: "#/talk/group", to: g, ts: Date.now(), by: "예그린 앱" } });
    if (!error) made.push(g);
  }
  return { day: h.day, made };
}

// 3) 목사님께 온 기도(pastorNotes)에 댓글이 늘면 DB 트리거가 {reply:id} 로 부름 (2026-12-12)
//    목사님이 쓰면 → 기도 보낸 분에게, 보낸 분이 쓰면 → 목사님(role pastor)에게. 기도 내용은 알림에 넣지 않음(잠금 화면에 보여서)
async function sendReply(id: string) {
  const { data: row } = await sb.from("docs").select("data").eq("col", "pastorNotes").eq("id", id).maybeSingle();
  if (!row) return { error: "no note" };
  const n = row.data || {}, cm: any[] = n.comments || [], last = cm[cm.length - 1];
  if (!last) return { skip: "no comment" };
  const fromOwner = last.uid && last.uid === n.uid;
  let who: Set<string>, title: string, body: string;
  if (fromOwner) {
    const ps = (await docs("members")).filter((m) => m.status === "approved" && m.role === "pastor");
    who = new Set(ps.map((m) => m.id));
    title = "🙏 목사님께 온 기도에 한마디가 왔어요"; body = `${n.author || "성도"}님이 답글에 한마디를 남겼어요.`;
  } else {
    who = new Set((await docs("members")).filter((m) => m.status === "approved" && m.id === n.uid).map((m) => m.id));
    title = "💌 목사님 답글이 왔어요"; body = "목사님께 보낸 기도에 답글이 왔어요. 눌러서 확인해 보세요.";
  }
  const subs = (await docs("push")).filter((p) => who.has(p.uid) && canSend(p));
  const payload = JSON.stringify({ title, body, url: "#/talk/prayer?t=pastor", tag: "r-" + id + "-" + cm.length });
  let sent = 0;
  await Promise.all(subs.map(async (p) => {
    try { await webpush.sendNotification(p.sub, payload, { TTL: 86400, urgency: "high" }); sent++; }
    catch (e: any) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await sb.from("docs").delete().eq("col", "push").eq("id", p.id); }
  }));
  return { reply: id, to: fromOwner ? "pastor" : "owner", devices: subs.length, sent };
}

Deno.serve(async (req) => {
  try {
    const key = req.headers.get("x-yg-key") || "";
    const { data: ok } = key.length === 64 ? await sb.rpc("yg_push_ok", { k: key }) : { data: false };
    if (ok !== true) return J({ error: "not allowed" }, 401);
    const b = await req.json().catch(() => ({}));
    if (b && b.cron === "serve") return J(await serveRemind());
    if (b && b.reply) return J(await sendReply(String(b.reply)));
    if (b && b.id) return J(await sendNotice(String(b.id)));
    return J({ ok: true });
  } catch (e: any) {
    console.error(e);
    return J({ error: "server" }, 500);   // 자세한 내용은 함수 기록에만
  }
});
