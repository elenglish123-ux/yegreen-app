// 예그린 앱 로그인·가입·비밀번호 바꾸기 (2026-12-18, 로그인 잠금)
// 4자리 비밀번호는 그대로. 맞는지·몇 번 틀렸는지는 DB 함수(yg_pin_*)가 확인하고,
// 맞으면 이 함수가 수파베이스 계정의 비밀번호를 매번 새 긴 값으로 바꿔 로그인한 뒤 그 세션만 앱에 돌려줌.
// 「Verify JWT」는 끔(로그인 전에 부르므로). 비밀번호 바꾸기·다시 정해 주기는 로그인 토큰을 직접 확인함.
// SUPABASE_URL · SUPABASE_ANON_KEY · SUPABASE_SERVICE_ROLE_KEY(또는 SUPABASE_SECRET_KEYS)는 자동.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://elenglish123-ux.github.io"];
const DOMAIN = "@members.yegrin.church";

export async function handle(req: Request, D: any): Promise<Response> {
  const origin = req.headers.get("origin") || "";
  const cors: Record<string, string> = {
    "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
    "access-control-allow-methods": "POST, OPTIONS",
    "vary": "origin",
  };
  const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "content-type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return J({ error: "bad" }, 405);

  let b: any = {};
  try { b = await req.json(); } catch { return J({ error: "bad" }, 400); }
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim().slice(0, 64);
  const phone = String(b.phone || "").replace(/\D/g, "");
  const pin = String(b.pin || "");
  const email = phone + DOMAIN;
  const rpc = async (fn: string, args: Record<string, unknown>) => {
    const { data, error } = await D.admin.rpc(fn, args);
    if (error) throw new Error("rpc " + fn + ": " + error.message);
    return data as any;
  };
  const fail = (r: any) => J({ error: r.why || "wrong", left: r.left, until: r.until }, r.why === "locked" ? 429 : 400);
  // 계정 비밀번호를 아무도 모르는 새 값으로 바꾸고 바로 로그인 → 세션만 돌려줌
  const session = async (uid: string) => {
    for (let i = 0; i < 2; i++) {
      const pw = D.randomPw();
      const up = await D.admin.auth.admin.updateUserById(uid, { password: pw });
      if (up.error) throw new Error("update " + up.error.message);
      const s = await D.anon().auth.signInWithPassword({ email, password: pw });
      if (!s.error && s.data.session) return J({ access_token: s.data.session.access_token, refresh_token: s.data.session.refresh_token, uid });
    }
    throw new Error("signin");
  };
  // 로그인한 사람 확인 (비밀번호 바꾸기·다시 정해 주기)
  const me = async () => {
    const t = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
    if (!t) return null;
    const { data, error } = await D.admin.auth.getUser(t);
    return error || !data.user ? null : data.user;
  };

  try {
    if (b.action === "login") {
      const r = await rpc("yg_pin_login", { p_email: email, p_pin: pin, p_ip: ip });
      if (!r.ok) return fail(r);
      return await session(r.uid);
    }
    if (b.action === "join") {
      if (!/^01\d{8,9}$/.test(phone) || !/^\d{4}$/.test(pin)) return J({ error: "bad" }, 400);
      const c = await D.admin.auth.admin.createUser({ email, password: D.randomPw(), email_confirm: true });
      if (c.error) {
        if (/already|registered|exists/i.test(c.error.message)) return J({ error: "exists" }, 409);
        throw new Error("create " + c.error.message);
      }
      const uid = c.data.user.id;
      const s = await rpc("yg_pin_set", { p_uid: uid, p_pin: pin });
      if (!s.ok) { await D.admin.auth.admin.deleteUser(uid); return J({ error: "bad" }, 400); }
      return await session(uid);
    }
    if (b.action === "pin") {
      const u = await me();
      if (!u) return J({ error: "auth" }, 401);
      const r = await rpc("yg_pin_change", { p_uid: u.id, p_old: String(b.old || ""), p_new: String(b.new || ""), p_ip: ip });
      return r.ok ? J({ ok: true }) : fail(r);
    }
    if (b.action === "reset") {
      const u = await me();
      if (!u) return J({ error: "auth" }, 401);
      const r = await rpc("yg_pin_reset", { p_by: u.id, p_target: String(b.uid || ""), p_new: String(b.new || "") });
      return r.ok ? J({ ok: true }) : J({ error: r.why || "bad" }, r.why === "denied" ? 403 : 400);
    }
    return J({ error: "bad" }, 400);
  } catch (e) {
    console.error("[login]", (e as Error).message);   // 비밀번호·토큰은 남기지 않음
    return J({ error: "server" }, 500);
  }
}

if (typeof Deno !== "undefined") {
  const secret = (() => { try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return k.default || Object.values(k)[0]; } catch { return undefined; } })() as string | undefined;
  const url = Deno.env.get("SUPABASE_URL")!;
  const pub = () => { try { const k = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}"); return (k.default || Object.values(k)[0]) as string | undefined; } catch { return undefined; } };
  const opt = { auth: { persistSession: false, autoRefreshToken: false } };
  const D = {
    admin: createClient(url, secret || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, opt),
    anon: () => createClient(url, Deno.env.get("SUPABASE_ANON_KEY") || pub() || secret || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, opt),
    randomPw: () => { const a = new Uint8Array(32); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)); },
  };
  Deno.serve((req) => handle(req, D));
}
