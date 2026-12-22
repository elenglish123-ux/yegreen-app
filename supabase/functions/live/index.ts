// 예배 생방송 자동 확인 (2026-12-22). 2분마다 cron 이 부름 → 교회 유튜브 채널이 지금 방송 중인지 보고 DB 에 적음(바뀔 때만)
// 「Verify JWT」는 끔: 데이터베이스만 아는 열쇠(x-yg-key)를 확인. 성도 자료는 읽지도 보내지도 않음.
import { createClient } from "npm:@supabase/supabase-js@2";

const CHANNEL = "UCcIk9qVxhHSqUNX4VDgwkHQ";
type Deps = { fetch: (u: string, o?: any) => Promise<Response>; ok: (k: string) => Promise<boolean>; save: (p: any) => Promise<any>; channel?: string };

// 유튜브 「채널/live」 주소: 방송 중이면 그 영상 화면, 아니면 채널 화면이 옴
export function readPage(html: string, channel: string): any {
  if (!html.includes(channel)) return { ok: false };   // 로봇 확인·오류 화면이면 「모름」
  const m = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/);
  if (!m) return html.includes('<link rel="canonical" href="https://www.youtube.com/channel/' + channel) ? { ok: true, vid: "" } : { ok: false };
  if (!/"isLive":true/.test(html) || /"isUpcoming":true/.test(html)) return { ok: true, vid: "" };
  const t = html.match(/<meta name="title" content="([^"]*)"/);
  const title = (t ? t[1] : "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;|&gt;/g, "").replace(/&amp;/g, "&").slice(0, 100);
  if (/성경\s*통독/.test(title)) return { ok: true, vid: "" };   // 통독 영상 공개는 예배가 아님
  return { ok: true, vid: m[1], title, embed: !/"playableInEmbed":false/.test(html) };
}
async function handle(req: Request, D: Deps): Promise<Response> {
  const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (req.method !== "POST" || !(await D.ok(req.headers.get("x-yg-key") || ""))) return J({ error: "no" }, 401);
  const ch = D.channel || CHANNEL; let p: any = { ok: false };
  try {
    const r = await D.fetch("https://www.youtube.com/channel/" + ch + "/live", { headers: { "accept-language": "ko", "user-agent": "Mozilla/5.0 (compatible)", cookie: "SOCS=CAI" }, signal: AbortSignal.timeout(15000) });
    if (r.ok) p = readPage(await r.text(), ch);
  } catch { /* 모름으로 저장 */ }
  await D.save(p);
  return J(p);
}
// @deploy
const secretKey = (() => { try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return k.default || Object.values(k)[0]; } catch { return undefined; } })() as string | undefined;
const sb = createClient(Deno.env.get("SUPABASE_URL")!, secretKey || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
Deno.serve((req) => handle(req, {
  fetch: (u, o) => fetch(u, o),
  ok: async (k) => !!k && (await sb.rpc("yg_push_ok", { k })).data === true,
  save: async (p) => { const { error } = await sb.rpc("yg_live_set", { p }); if (error) throw error; },
}));
