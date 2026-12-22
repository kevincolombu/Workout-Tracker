// Request handling and due-time logic, kept free of Deno and Supabase so it can be tested on its own.
export type Slot = { id: string; t: string; days: number[]; label: string; alt?: string }; // alt: every other day, counted from this date
export type State = { tz: string; slots: Slot[]; done: { d: string; ids: string[] } };
export type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };
export type Row = { id: string; sub: Sub; state: State; sent: Record<string, string> };
export interface Store {
  publicKey(): Promise<string>;
  save(id: string, sub: Sub, state: State): Promise<void>;
  get(id: string): Promise<Row | null>;
  all(): Promise<Row[]>;
  count(): Promise<number>;
  remove(id: string): Promise<void>;
  claim(id: string, t: string, day: string): Promise<boolean>;
}
export type Send = (sub: Sub, payload: string) => Promise<number>; // HTTP status from the push service

const WINDOW = 10; // minutes a reminder may be late before it's dropped
const MAX_ROWS = 20; // one person's devices; stops strangers filling the table
const HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

export function local(now: number, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`;
  return { day, min: +p.hour * 60 + +p.minute, wd: (new Date(day + "T00:00:00Z").getUTCDay() + 6) % 7 };
}

const onDay = (s: Slot, day: string, wd: number) =>
  s.alt ? Math.round((Date.parse(day) - Date.parse(s.alt)) / 86400000) % 2 === 0 : s.days.includes(wd);

export function due(row: Row, now: number) {
  const { day, min, wd } = local(now, row.state.tz);
  const done = new Set(row.state.done.d === day ? row.state.done.ids : []);
  const by: Record<string, Slot[]> = {};
  for (const s of row.state.slots) {
    const [h, m] = s.t.split(":").map(Number), late = min - (h * 60 + m);
    if (late < 0 || late >= WINDOW || !onDay(s, day, wd) || done.has(s.id) || row.sent[s.t] === day) continue;
    (by[s.t] = by[s.t] || []).push(s);
  }
  return Object.entries(by).map(([t, l]) => ({
    t, day,
    payload: JSON.stringify({
      title: l.length === 1 ? "Time for " + l[0].label : `${l.length} to take now`,
      body: l.length === 1 ? "Tap to tick it off." : l.map((s) => s.label).join(", ").slice(0, 300),
      tag: "kb-" + t,
    }),
  }));
}

function checkSub(s: unknown): Sub {
  const x = s as Sub;
  let host = "";
  try { const u = new URL(x.endpoint); if (u.protocol === "https:" && !u.port) host = u.hostname; } catch { /* rejected below */ }
  if (!HOSTS.test(host) || x.endpoint.length > 1000) throw new Error("bad subscription");
  const ok = (v: unknown) => typeof v === "string" && /^[A-Za-z0-9_\-=+/]{10,200}$/.test(v);
  if (!ok(x.keys?.p256dh) || !ok(x.keys?.auth)) throw new Error("bad subscription");
  return { endpoint: x.endpoint, keys: { p256dh: x.keys.p256dh, auth: x.keys.auth } };
}

function checkState(s: unknown): State {
  const x = s as State;
  try { new Intl.DateTimeFormat("en", { timeZone: x.tz }); } catch { throw new Error("bad time zone"); }
  if (typeof x.tz !== "string" || !Array.isArray(x.slots) || x.slots.length > 100 || !Array.isArray(x.done?.ids)) throw new Error("bad plan");
  const str = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  return {
    tz: x.tz,
    slots: x.slots.map((i) => {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(i.t) || !Array.isArray(i.days) || (i.alt != null && !(/^\d{4}-\d\d-\d\d$/.test(i.alt) && Date.parse(i.alt)))) throw new Error("bad plan");
      return { id: str(i.id, 80), t: i.t, days: i.days.filter((d) => Number.isInteger(d) && d >= 0 && d < 7).slice(0, 7), label: str(i.label, 90), ...(i.alt ? { alt: i.alt } : {}) };
    }),
    done: { d: str(x.done.d, 10), ids: x.done.ids.slice(0, 100).map((i) => str(i, 80)) },
  };
}

const idOf = async (endpoint: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint)))].map((b) => b.toString(16).padStart(2, "0")).join("");

// deno-lint-ignore no-explicit-any
export async function handle(b: any, store: Store, send: Send, now = Date.now()): Promise<[number, unknown]> {
  if (b?.a === "key") return [200, { key: await store.publicKey() }];
  if (b?.a === "tick") {
    let sent = 0;
    for (const row of await store.all()) {
      try {
        for (const d of due(row, now)) {
          if (!await store.claim(row.id, d.t, d.day)) continue;
          const st = await send(row.sub, d.payload);
          if (st === 404 || st === 410) { await store.remove(row.id); break; } // app removed or permission revoked
          if (st < 300) sent++; else console.error("push refused", st);
        }
      } catch (e) { console.error("reminder failed", e); }
    }
    return [200, { sent }];
  }
  if (!["save", "off", "test"].includes(b?.a)) return [400, { error: "unknown action" }];
  let sub: Sub, state: State | null = null;
  try { sub = checkSub(b.sub); if (b.a === "save") state = checkState(b.state); } catch (e) { return [400, { error: (e as Error).message }]; }
  const id = await idOf(sub.endpoint);
  if (b.a === "off") { await store.remove(id); return [200, { ok: true }]; }
  const row = await store.get(id);
  if (b.a === "save") {
    if (!row && await store.count() >= MAX_ROWS) return [429, { error: "too many devices" }];
    await store.save(id, sub, state!);
    return [200, { ok: true }];
  }
  if (!row) return [404, { error: "not registered" }];
  const st = await send(row.sub, JSON.stringify({ title: "Reminders are working", body: "This is what a supplement reminder looks like.", tag: "kb-test" }));
  return st < 300 ? [200, { ok: true }] : [502, { error: "push service said " + st }];
}
