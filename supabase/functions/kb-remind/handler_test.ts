// deno test supabase/functions/kb-remind/handler_test.ts
import { due, handle, local, type Row, type Store } from "./handler.ts";
const eq = (a: unknown, b: unknown, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };

const sub = { endpoint: "https://web.push.apple.com/abc", keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) } };
const ALL = [0, 1, 2, 3, 4, 5, 6];
const state = { tz: "Australia/Sydney", done: { d: "", ids: [] as string[] }, slots: [
  { id: "a@1", t: "07:00", days: ALL, label: "Creatine 5 g" }, { id: "b@1", t: "07:00", days: ALL, label: "Vitamin D 1 tablet" },
  { id: "c@1", t: "21:00", days: [0], label: "Magnesium 300 mg" }] };
const at = Date.parse("2026-12-21T20:02:00Z"); // Tue 22 Dec, 07:02 in Sydney
const row = (o = {}): Row => ({ id: "x", sub, state, sent: {}, ...o });
function mem() {
  const m = new Map<string, Row>();
  const s: Store = {
    publicKey: () => Promise.resolve("pk"), all: () => Promise.resolve([...m.values()]), count: () => Promise.resolve(m.size),
    get: (id) => Promise.resolve(m.get(id) ?? null), remove: (id) => { m.delete(id); return Promise.resolve(); },
    save: (id, sub, state) => { m.set(id, { id, sub, state, sent: m.get(id)?.sent ?? {} }); return Promise.resolve(); },
    claim: (id, t, d) => { const r = m.get(id)!; if (r.sent[t] === d) return Promise.resolve(false); r.sent[t] = d; return Promise.resolve(true); },
  };
  return { m, s };
}
Deno.test("local time, including daylight saving", () => {
  eq(local(at, "Australia/Sydney"), { day: "2026-12-22", min: 422, wd: 1 });
  eq(local(Date.parse("2026-06-30T21:00:00Z"), "Australia/Sydney").min, 420);
  eq(local(Date.parse("2026-12-21T13:00:00Z"), "Australia/Sydney").min, 0);
});
Deno.test("due groups one time, skips ticked, sent, early, stale and other days", () => {
  const d = due(row(), at); eq(d.length, 1); eq(JSON.parse(d[0].payload).title, "2 to take now");
  eq(JSON.parse(due(row({ state: { ...state, done: { d: "2026-12-22", ids: ["a@1"] } } }), at)[0].payload).title, "Time for Vitamin D 1 tablet");
  eq(due(row({ state: { ...state, done: { d: "2026-12-21", ids: ["a@1", "b@1"] } } }), at).length, 1, "yesterday's ticks don't count");
  eq(due(row({ sent: { "07:00": "2026-12-22" } }), at).length, 0);
  eq(due(row(), at - 3 * 60000).length, 0); eq(due(row(), at + 8 * 60000).length, 0);
  eq(due(row(), Date.parse("2026-12-22T10:00:00Z")).length, 0, "Tuesday 21:00, Monday-only item");
  eq(due(row(), Date.parse("2026-12-21T10:00:00Z")).length, 1, "Monday 21:00");
});
Deno.test("every other day, across a month end and before the start date", () => {
  const on = (alt: string, now = at) => due(row({ state: { ...state, slots: [{ id: "d@1", t: "07:00", days: [], label: "D", alt }] } }), now).length;
  eq([on("2026-12-22"), on("2026-12-21"), on("2026-11-30"), on("2026-12-01"), on("2026-12-23"), on("2026-12-24")], [1, 0, 1, 0, 0, 1]);
});
Deno.test("save, tick once, off, expired", async () => {
  const { m, s } = mem(), out: string[] = []; let st = 201;
  const send = (_: unknown, p: string) => { out.push(p); return Promise.resolve(st); };
  eq((await handle({ a: "save", sub, state }, s, send))[0], 200);
  await handle({ a: "tick" }, s, send, at); await handle({ a: "tick" }, s, send, at + 60000); eq(out.length, 1, "sent once");
  await handle({ a: "save", sub, state }, s, send); await handle({ a: "tick" }, s, send, at + 120000); eq(out.length, 1, "a re-save doesn't resend");
  eq((await handle({ a: "test", sub }, s, send))[0], 200); eq(out.length, 2);
  st = 410; await handle({ a: "tick" }, s, send, at + 86400000); eq(m.size, 0, "expired device removed");
  await handle({ a: "save", sub, state }, s, send); await handle({ a: "off", sub }, s, send); eq(m.size, 0);
});
Deno.test("rejects bad input", async () => {
  const { s } = mem(), send = () => Promise.resolve(201);
  for (const endpoint of ["https://evil.example/x", "http://web.push.apple.com/x", "https://web.push.apple.com.evil.example/x", "https://web.push.apple.com:8443/x"]) {
    eq((await handle({ a: "save", sub: { ...sub, endpoint }, state }, s, send))[0], 400, endpoint);
  }
  eq((await handle({ a: "save", sub, state: { ...state, tz: "Nope/Zone" } }, s, send))[0], 400);
  eq((await handle({ a: "save", sub, state: { ...state, slots: [{ id: "a", t: "25:00", days: [], label: "" }] } }, s, send))[0], 400);
  eq((await handle({ a: "save", sub, state: { ...state, slots: [{ id: "a", t: "07:00", days: [], label: "", alt: "soon" }] } }, s, send))[0], 400);
  eq((await handle({ a: "list" }, s, send))[0], 400);
});
