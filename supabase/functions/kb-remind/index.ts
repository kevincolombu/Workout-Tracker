// Lock-screen reminders for the Supplements + nutrition tab. The phone saves its plan here and pg_cron calls {"a":"tick"} every
// minute. No login (the app has none), so nothing here ever returns stored plans, and only real push services are contacted.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { handle, type Row, type Store, type Send } from "./handler.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// deno-lint-ignore no-explicit-any
const ok = <T>(r: { data: T; error: any }) => { if (r.error) throw new Error(r.error.message); return r.data; };

// The signing key pair is made on first use and never leaves the database.
let keys: { publicKey: string; privateKey: string } | null = null;
async function vapid() {
  if (keys) return keys;
  const read = async () => ok(await db.from("kb_push_keys").select("keys").eq("id", 1).maybeSingle())?.keys;
  let k = await read();
  if (!k) {
    ok(await db.from("kb_push_keys").upsert({ id: 1, keys: webpush.generateVAPIDKeys() }, { onConflict: "id", ignoreDuplicates: true }));
    k = await read();
  }
  return (keys = k);
}

const store: Store = {
  publicKey: async () => (await vapid())!.publicKey,
  save: async (id, sub, state) => { ok(await db.from("kb_push").upsert({ id, sub, state, updated_at: new Date().toISOString() })); },
  get: async (id) => ok(await db.from("kb_push").select("*").eq("id", id).maybeSingle()) as Row | null,
  all: async () => ok(await db.from("kb_push").select("*")) as Row[],
  count: async () => { const r = await db.from("kb_push").select("id", { count: "exact", head: true }); ok(r); return r.count ?? 0; },
  remove: async (id) => { ok(await db.from("kb_push").delete().eq("id", id)); },
  claim: async (id, t, day) => ok(await db.rpc("kb_push_claim", { p_id: id, p_t: t, p_day: day })) as boolean,
};

const send: Send = async (sub, payload) => {
  const d = webpush.generateRequestDetails(sub, payload, {
    TTL: 3600, urgency: "high", vapidDetails: { subject: "https://kc-kettlebell.vercel.app", ...(await vapid())! },
  });
  const headers = { ...d.headers } as Record<string, string>;
  delete headers["Content-Length"];
  const r = await fetch(d.endpoint, { method: "POST", headers, body: new Uint8Array(d.body), redirect: "error" });
  await r.body?.cancel();
  return r.status;
};

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  let out: [number, unknown];
  try {
    const txt = await req.text();
    out = txt.length > 60000 ? [413, { error: "too big" }] : await handle(JSON.parse(txt), store, send);
  } catch (e) { console.error(e); out = [500, { error: "failed" }]; }
  return Response.json(out[1], { status: out[0], headers: cors });
});
