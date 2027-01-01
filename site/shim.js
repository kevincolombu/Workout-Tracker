/* Web-host shim for the Kettlebell tracker.
   The page was written for a claude.ai artifact, which provides window.claude.use("db" | "assets" | "mcp" | "sample").
   This file provides the same interface backed by Supabase (data, login, files) and the Spotify Web API (music),
   so the page code stays almost identical to the artifact version. */
(function () {
  "use strict";
  const CFG = window.KB_CONFIG || {};
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = m => {
    let t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div"); t.id = "toast";
      t.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(90px + env(safe-area-inset-bottom,0px));background:#1c1c1c;color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:9999;max-width:90vw;box-shadow:0 6px 24px rgba(0,0,0,.4)";
      document.body.appendChild(t);
    }
    t.textContent = m; t.style.opacity = "1"; clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = "0"; }, 3200);
  };

  /* ---------------- Supabase ---------------- */
  // A stalled signal must fail, not hang: a request that never ends would hold up every save behind it.
  const timedFetch = (u, o = {}) => {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), /\/storage\/v1\/object\/(?!sign)/.test(String(u && u.url || u)) ? 60000 : 12000);
    if (o.signal) o.signal.addEventListener("abort", () => ctl.abort());
    return fetch(u, { ...o, signal: ctl.signal }).finally(() => clearTimeout(t));
  };
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
    global: { fetch: timedFetch },
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "kb-auth" },
  });

  /* ---------------- Login gate ---------------- */
  let ready; const readyP = new Promise(r => (ready = r));
  const gateCss = `#kbgate{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:24px;background:radial-gradient(130% 55% at 50% -8%,#5a0d14 0%,#25090c 38%,#0c0a0a 70%) no-repeat,#0c0a0a;color:#f4efee;font:16px/1.5 "Inter Tight",system-ui,sans-serif}
#kbgate form{width:min(380px,100%);display:grid;gap:12px;background:rgba(32,26,27,.72);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.08);border-radius:24px;padding:24px}
#kbgate h1{margin:0 0 4px;font-size:28px;letter-spacing:-.02em}#kbgate p{margin:0;color:#a39b9b;font-size:14px}
#kbgate input{width:100%;padding:12px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.35);color:inherit;font:inherit}
#kbgate button{padding:13px;border-radius:999px;border:0;font:inherit;font-weight:600;cursor:pointer}
#kbgate .p{background:#d83036;color:#fff}#kbgate .g{background:transparent;color:#a39b9b;padding:6px}
#kbgate .fg a{color:#ff8a8f}#kbgate .sh{display:flex;align-items:center;gap:10px;min-height:44px;color:#a39b9b;font-size:15px}#kbgate .sh input{width:22px;height:22px;padding:0;accent-color:#d83036}
#kbgate .err{color:#ff8a8f;font-size:14px;min-height:1em}`;
  const domReady = () => new Promise(r => document.body ? r() : document.addEventListener("DOMContentLoaded", r, { once: true }));
  async function showGate(msg) {
    await domReady();
    if (!document.getElementById("kbgatecss")) { const st = document.createElement("style"); st.id = "kbgatecss"; st.textContent = gateCss; document.head.appendChild(st); }
    let g = document.getElementById("kbgate");
    if (!g) { g = document.createElement("div"); g.id = "kbgate"; g.setAttribute("role", "dialog"); g.setAttribute("aria-label", "Sign in"); document.body.appendChild(g); }
    g.innerHTML = `<form autocomplete="on"><h1>Sign in</h1><p>Use the same email and password as Gifteo. You stay signed in on this phone.</p>
<input type="email" name="email" autocomplete="username" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Email" aria-label="Email" value="${esc(LS.get("kb-email", ""))}" required>
<input type="password" name="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Password" aria-label="Password" required>
<label class="sh"><input type="checkbox" data-show> Show password</label>
<div class="err" role="alert">${esc(msg || "")}</div>
<button class="p" type="submit">Sign in</button>
<p class="fg"><a href="https://gifteo.vercel.app/signin" target="_blank" rel="noopener">Forgot your password?</a> In Gifteo, tap “Email me a link instead”, then set a new password under Privacy and use it here.</p>
<button class="g" type="button" data-no>Not now</button></form>`;
    const f = g.querySelector("form"), er = g.querySelector(".err"), btn = g.querySelector(".p");
    g.querySelector("[data-show]").onchange = e => { f.password.type = e.target.checked ? "text" : "password"; };
    g.querySelector("[data-no]").onclick = () => g.remove();
    f.onsubmit = async ev => {
      ev.preventDefault(); btn.disabled = true; btn.textContent = "One moment…"; er.textContent = "";
      try {
        const email = f.email.value.trim().toLowerCase(), pw = f.password.value; LS.set("kb-email", email);
        let { error } = await sb.auth.signInWithPassword({ email, password: pw });
        // a pasted or autofilled password often brings a stray space with it
        if (error && /invalid login/i.test(error.message) && pw !== pw.trim()) ({ error } = await sb.auth.signInWithPassword({ email, password: pw.trim() }));
        if (error) throw error;
        const own = await sb.rpc("kb_claim_app");
        if (own.error) throw own.error;
        if (!own.data) { await sb.auth.signOut({ scope: "local" }); throw new Error("That account can't open this tracker."); }
        await afterLogin(); toast("Signed in");
      } catch (e) {
        const m = e.message || String(e);
        er.textContent = /invalid login/i.test(m) ? "That email and password don't match. Check the email above letter by letter, then tick Show password." : /abort|fetch|network/i.test(m) ? "No connection. Try again in a moment." : m;
        btn.disabled = false; btn.textContent = "Sign in";
      }
    };
  }
  /* Sign-in (Kevin, 2026-12-28; replaces open access): the app still opens straight away and never blocks a workout.
     Until you sign in, everything is kept on this phone and goes up afterwards. The page shows a sign-in card. */
  let serverDown = false, signedIn = !!LS.get("kb-auth", null);
  const canSync = () => signedIn || !!CFG.openAccess;
  // Without a live session the database answers "no rows", which must never be mistaken for an empty history.
  async function authed() {
    if (CFG.openAccess && !signedIn) return true;
    const { data } = await sb.auth.getSession();
    return !!(data && data.session);
  }
  async function afterLogin() {
    signedIn = true;
    const g = document.getElementById("kbgate"); if (g) g.remove();
    retryStuck(); flush(); refetchAll(); ensureRealtime(); lastBackup(); Object.keys(listeners).forEach(notify);
  }
  ready();
  sb.auth.onAuthStateChange(ev => {
    if (ev !== "SIGNED_OUT" || !signedIn) return;
    signedIn = false; mclear(); setTimeout(() => Object.keys(listeners).forEach(notify), 0);
  });
  // 3D demo models: private bucket, readable only by the owner's signed-in account. Returns a Blob, or null.
  // Kept on the phone after the first load (IndexedDB "kb-models", one entry per account + model version),
  // so later opens skip the download. Deleted on sign-out, and never kept for anyone who isn't signed in.
  const MDB = () => new Promise((ok, no) => { const r = indexedDB.open("kb-models", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const mdo = (mode, fn) => MDB().then(db => new Promise((ok, no) => { const t = db.transaction("f", mode), st = t.objectStore("f"); let out; Promise.resolve(fn(st)).then(v => out = v); t.oncomplete = () => { db.close(); ok(out); }; t.onerror = () => { db.close(); no(t.error); }; }));
  const mget = k => mdo("readonly", st => new Promise(ok => { const r = st.get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); })).catch(() => null);
  const mput = (k, v, prefix) => mdo("readwrite", st => { const r = st.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if (String(c.key).endsWith("|" + k.split("|").pop()) && c.key !== k) c.delete(); else if (!String(c.key).startsWith(prefix)) c.delete(); c.continue(); }; st.put(v, k); }).catch(() => {});
  const mclear = () => new Promise(ok => { try { const r = indexedDB.deleteDatabase("kb-models"); r.onsuccess = r.onerror = r.onblocked = () => ok(); } catch (e) { ok(); } });
  const inflight = {};
  window.KB_MODEL = async (path, ver = "1") => {
    if (!signedIn) return null;
    const { data: ses } = await sb.auth.getSession(); const uid = ses && ses.session && ses.session.user && ses.session.user.id;
    if (!uid) return null;
    const key = uid + "|" + ver + "|" + path;
    if (inflight[key]) return inflight[key];
    return inflight[key] = (async () => {
      const hit = await mget(key); if (hit) return hit;
      try { const { data, error } = await sb.storage.from("kb-models").download(path); if (error || !data) return null; await mput(key, data, uid + "|"); return data; } catch (e) { return null; }
    })().finally(() => setTimeout(() => delete inflight[key], 0));
  };
  window.KB_MODEL_CLEAR = mclear;
  // Diagnostics from the 3D viewer: one row per failure in kb_docs (coll "diag"), owner-only like the rest.
  window.KB_LOG = async (kind, data) => {
    try { if (!signedIn) return; await sb.from("kb_docs").upsert({ coll: "diag", id: kind + "-" + Date.now(), data: { ...data, at: new Date().toISOString() } }); } catch (e) {}
  };
  window.KB_SIGNIN = () => showGate();
  window.KB_SIGNOUT = async () => { await sb.auth.signOut({ scope: "local" }); await mclear(); LS.del("kb-cache"); LS.del("kb-queue"); LS.del("kb-stuck"); LS.del("kb-fuel-sync"); location.reload(); };

  /* ---------------- Local-first document store ---------------- */
  const cache = LS.get("kb-cache", {});       // {coll:{id:data}}
  let queue = LS.get("kb-queue", []);         // [{op,c,id,data}]
  const listeners = {};                        // coll -> [cb]
  const saveCache = () => LS.set("kb-cache", cache);
  const saveQueue = () => LS.set("kb-queue", queue);
  const snap = c => ({ docs: Object.entries(cache[c] || {}).map(([id, d]) => ({ id, data: () => d })) });
  const notify = c => (listeners[c] || []).forEach(l => { try { l.cb(snap(c)); } catch (e) { console.error(e); } });
  let stuck = LS.get("kb-stuck", []);          // changes the database refused: kept here so they can't block the rest
  const saveStuck = () => LS.set("kb-stuck", stuck);
  const pendingKey = (c, id) => queue.some(q => q.c === c && q.id === id) || stuck.some(q => q.c === c && q.id === id);
  // Only a complaint about the change itself sets it aside. No signal, a busy server or a sign-in problem means wait.
  const refused = r => r.status >= 400 && r.status < 500 && ![401, 403, 408, 425, 429].includes(r.status) && r.error.code !== "42501" && !/^PGRST3/.test(r.error.code || "");
  function retryStuck() { if (!stuck.length) return; queue = stuck.filter(q => !queue.some(x => x.c === q.c && x.id === q.id)).map(({ why, ...q }) => q).concat(queue); stuck = []; saveQueue(); saveStuck(); }
  retryStuck();
  let flushing = false;
  async function flush() {
    if (flushing || !queue.length || !navigator.onLine || !canSync()) return;
    flushing = true;
    try {
      if (!await authed()) return;
      while (queue.length) {
        const q = queue[0];
        const r = q.op === "set"
          ? await sb.from("kb_docs").upsert({ coll: q.c, id: q.id, data: q.data })
          : await sb.from("kb_docs").delete().eq("coll", q.c).eq("id", q.id);
        if (r.error) {
          console.warn("sync failed", r.error);
          if (!refused(r)) break;
          if (queue.includes(q)) { stuck.push({ ...q, why: r.error.message || "" }); saveStuck(); }
        }
        queue = queue.filter(x => x !== q); saveQueue(); // the same item may have been saved again while this one was going up
      }
    } catch (e) { console.warn("sync failed", e); } finally { flushing = false; }
  }
  addEventListener("online", () => { flush(); refetchAll(); });
  setTimeout(flush, 500); setInterval(flush, 15000);
  setInterval(() => { if (serverDown && navigator.onLine) refetchAll(); }, 30000);

  async function fetchColl(c) {
    if (!canSync()) { notify(c); return; }
    if (!await authed()) { if (!signedIn) { notify(c); return; } throw new Error("Couldn't check your sign-in"); }
    const out = {}; let from = 0;
    for (;;) {
      const { data, error } = await sb.from("kb_docs").select("id,data").eq("coll", c).range(from, from + 999);
      if (error) throw error;
      data.forEach(r => (out[r.id] = r.data));
      if (data.length < 1000) break; from += 1000;
    }
    // Not signed in: "no rows" can also mean the database is now closed to us, so never let it replace what's on this phone.
    if (!signedIn && !Object.keys(out).length && Object.keys(cache[c] || {}).length) { notify(c); return; }
    // keep local edits that haven't reached the server yet
    stuck.concat(queue).forEach(q => { if (q.c !== c) return; if (q.op === "set") out[q.id] = q.data; else delete out[q.id]; });
    cache[c] = out; saveCache(); notify(c); serverDown = false;
  }
  function refetchAll() { Object.keys(listeners).forEach(c => fetchColl(c).catch(() => {})); }
  let channel = null;
  function ensureRealtime() {
    if (channel || !canSync()) return;
    channel = sb.channel("docs").on("postgres_changes", { event: "*", schema: "public", table: "kb_docs" }, p => {
      const row = p.new && p.new.coll ? p.new : p.old;
      if (!row || !row.coll || pendingKey(row.coll, row.id)) return;
      cache[row.coll] = cache[row.coll] || {};
      if (p.eventType === "DELETE") delete cache[row.coll][row.id]; else cache[row.coll][row.id] = p.new.data;
      saveCache(); notify(row.coll);
    }).subscribe();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { flush(); refetchAll(); } });
  }

  /* ---------------- Backups ---------------- */
  // The database keeps a copy of everything each night (kb_backups). This is the copy you can hold yourself.
  let backupDay = LS.get("kb-backup-day", null);
  async function lastBackup() {
    try {
      if (!signedIn || !navigator.onLine || !await authed()) return;
      const { data } = await sb.from("kb_backups").select("day").order("day", { ascending: false }).limit(1);
      if (data && data[0] && data[0].day !== backupDay) { backupDay = data[0].day; LS.set("kb-backup-day", backupDay); notify("sessions"); }
    } catch (e) {}
  }
  setTimeout(lastBackup, 3000);
  window.KB_DATA = {
    get signedIn() { return signedIn; }, get needsSignIn() { return !signedIn; }, get open() { return !!CFG.openAccess; }, get backupDay() { return backupDay; },
    get waiting() { return queue.length; }, get stuck() { return stuck.length; },
    // What the database holds now for one collection, or null if it couldn't be asked (signed out, no signal). Never a guess from the saved copy.
    async pull(c) {
      if (!signedIn || !navigator.onLine || !await authed()) return null;
      await fetchColl(c); return { ...(cache[c] || {}) };
    },
    async export() {
      const docs = Object.entries(cache).flatMap(([coll, o]) => Object.entries(o).map(([id, data]) => ({ coll, id, data })));
      const out = { app: "kettlebell", exported: new Date().toISOString(), docs, nutrition: LS.get("kb-fuel", null), current: LS.get("kb-active", null) };
      const d = new Date(), name = `kettlebell-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
      const file = new File([JSON.stringify(out, null, 1)], name, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === "AbortError") return false; }
      }
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
    },
  };

  const db = {
    doc(path) {
      const [c, ...rest] = String(path).split("/"); const id = rest.join("/");
      return {
        async set(data) {
          data = JSON.parse(JSON.stringify(data));
          (cache[c] = cache[c] || {})[id] = data; saveCache();
          stuck = stuck.filter(q => !(q.c === c && q.id === id)); saveStuck(); queue = queue.filter(q => !(q.c === c && q.id === id)); queue.push({ op: "set", c, id, data }); saveQueue();
          notify(c); flush();
        },
        async delete() {
          if (cache[c]) delete cache[c][id]; saveCache();
          stuck = stuck.filter(q => !(q.c === c && q.id === id)); saveStuck(); queue = queue.filter(q => !(q.c === c && q.id === id)); queue.push({ op: "delete", c, id }); saveQueue();
          notify(c); flush();
        },
        async get() { const d = (cache[c] || {})[id]; return { exists: d !== undefined, id, data: () => d }; },
      };
    },
    collection(c) {
      return {
        onSnapshot(cb, errCb) {
          const l = { cb }; (listeners[c] = listeners[c] || []).push(l);
          if (cache[c]) setTimeout(() => cb(snap(c)), 0);
          ensureRealtime();
          fetchColl(c).catch(e => { serverDown = true; if (!cache[c] && errCb) errCb(e); });
          return () => { listeners[c] = listeners[c].filter(x => x !== l); };
        },
      };
    },
  };

  /* ---------------- Files (scale photos, video loops) ---------------- */
  // Condenser: scale photos only need the readout, so stored images are cut to
  // 800px on the long edge, greyscale, JPEG q0.6 (~30-60 KB instead of ~280 KB).
  // Videos and anything that fails to decode are stored as they are.
  const COND = { max: 800, q: 0.6 };
  async function condense(blob) {
    if (!/^image\//.test(blob.type || "")) return blob;
    try {
      let src, w, h;
      if (window.createImageBitmap) { src = await createImageBitmap(blob); w = src.width; h = src.height; }
      else {
        src = await new Promise((ok, no) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(); }; im.src = u; });
        w = src.naturalWidth; h = src.naturalHeight;
      }
      const k = Math.min(1, COND.max / Math.max(w, h)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const g = c.getContext("2d"); g.drawImage(src, 0, 0, c.width, c.height); if (src.close) src.close();
      const px = g.getImageData(0, 0, c.width, c.height), d = px.data;
      for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = d[i + 1] = d[i + 2] = y; }
      g.putImageData(px, 0, 0);
      const out = await new Promise(r => c.toBlob(r, "image/jpeg", COND.q));
      return out && out.size < blob.size ? out : blob;
    } catch (e) { return blob; }
  }
  const assets = {
    async upload(blob) {
      const ext = (blob.type || "").split("/")[1] || "bin";
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + "." + ext.replace(/[^a-z0-9]/gi, "");
      const { error } = await sb.storage.from("kb-media").upload(id, blob, { contentType: blob.type || undefined, upsert: false });
      if (error) throw error;
      return { id };
    },
  };
  // The page stores files as "/_blob/<id>"; swap those for short-lived signed links when shown.
  const signed = {};
  let signedUrl = async function (id) {
    const s = signed[id]; if (s && s.exp > Date.now()) return s.url;
    const { data, error } = await sb.storage.from("kb-media").createSignedUrl(id, 3600);
    if (error) return null;
    signed[id] = { url: data.signedUrl, exp: Date.now() + 3500e3 }; return data.signedUrl;
  };
  function fixBlobs(root) {
    (root.querySelectorAll ? root.querySelectorAll('img[src^="/_blob/"],video[src^="/_blob/"],source[src^="/_blob/"],a[href^="/_blob/"]') : []).forEach(async el => {
      const attr = el.tagName === "A" ? "href" : "src"; const v = el.getAttribute(attr);
      if (!v || el.dataset.kbBlob === v) return; el.dataset.kbBlob = v;
      const u = await signedUrl(v.slice(7));
      if (u) el.setAttribute(attr, u);
      else if (el.tagName === "IMG") el.style.display = "none"; // e.g. photos left behind in the old project
    });
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && fixBlobs(n.parentNode || n)))).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------------- Spotify (Web API, PKCE) ---------------- */
  const SP_SCOPES = "user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private";
  const redirectUri = location.origin + "/";
  const sp = { tok: LS.get("kb-sp", null) };
  const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  async function spConnect() {
    if (!CFG.spotifyClientId) { toast("Spotify isn't set up yet. Add the Client ID first."); return; }
    const v = b64u(crypto.getRandomValues(new Uint8Array(48)));
    const ch = b64u(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)));
    const st = b64u(crypto.getRandomValues(new Uint8Array(12)));
    sessionStorage.setItem("kb-sp-v", v); sessionStorage.setItem("kb-sp-st", st);
    LS.set("kb-sp-v", v); LS.set("kb-sp-st", st); // iOS home-screen apps may lose sessionStorage across the redirect
    const q = new URLSearchParams({ client_id: CFG.spotifyClientId, response_type: "code", redirect_uri: redirectUri, code_challenge_method: "S256", code_challenge: ch, scope: SP_SCOPES, state: st });
    location.href = "https://accounts.spotify.com/authorize?" + q;
  }
  async function spTokenReq(body) {
    const r = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error_description || j.error || "Spotify sign-in failed");
    sp.tok = { access: j.access_token, refresh: j.refresh_token || (sp.tok && sp.tok.refresh), exp: Date.now() + (j.expires_in - 60) * 1000 };
    LS.set("kb-sp", sp.tok);
  }
  (async () => { // finish the redirect
    const u = new URL(location.href), code = u.searchParams.get("code"), st = u.searchParams.get("state"), err = u.searchParams.get("error");
    if (!code && !err) return;
    history.replaceState(null, "", location.pathname + location.hash);
    if (err) { setTimeout(() => toast("Spotify wasn't connected"), 800); return; }
    const want = sessionStorage.getItem("kb-sp-st") || LS.get("kb-sp-st"), v = sessionStorage.getItem("kb-sp-v") || LS.get("kb-sp-v");
    if (!v || st !== want) { setTimeout(() => toast("Spotify sign-in expired, try again"), 800); return; }
    try { await spTokenReq({ grant_type: "authorization_code", code, redirect_uri: redirectUri, client_id: CFG.spotifyClientId, code_verifier: v }); setTimeout(() => toast("Spotify connected"), 800); }
    catch (e) { setTimeout(() => toast(e.message), 800); }
    LS.del("kb-sp-v"); LS.del("kb-sp-st");
  })();
  async function spToken() {
    if (!sp.tok) return null;
    if (Date.now() < sp.tok.exp) return sp.tok.access;
    try { await spTokenReq({ grant_type: "refresh_token", refresh_token: sp.tok.refresh, client_id: CFG.spotifyClientId }); return sp.tok.access; }
    catch (e) { sp.tok = null; LS.del("kb-sp"); return null; }
  }
  async function spApi(method, path, body) {
    const t = await spToken(); if (!t) { const e = new Error("not connected"); e.code = "approval_required"; throw e; }
    const r = await fetch("https://api.spotify.com/v1" + path, { method, headers: { Authorization: "Bearer " + t, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 204) return null;
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (r.status === 401) { sp.tok = null; LS.del("kb-sp"); const e = new Error("reconnect"); e.code = "approval_required"; throw e; }
    if (!r.ok) { const e = new Error((j && j.error && j.error.message) || ("Spotify error " + r.status)); e.status = r.status; e.reason = j && j.error && j.error.reason; throw e; }
    return j;
  }
  const watchers = new Set();
  async function pollOne(w) {
    try { const j = await spApi("GET", "/me/player"); w.last = j; sp.now = j; sp.nowAt = Date.now(); paintMini(); w.cb({ type: "data", result: { payload: j } }); }
    catch (e) { w.cb({ type: "error", error: { code: e.code || "bad_request", message: e.message } }); }
  }
  const pollAll = () => watchers.forEach(pollOne);
  async function withDevice(fn) {
    try { return await fn(""); }
    catch (e) {
      if (e.status !== 404) throw e;
      const d = await spApi("GET", "/me/player/devices"); const dev = (d && d.devices || []).find(x => x.is_active) || (d && d.devices || [])[0];
      if (!dev) { const er = new Error("Open Spotify on your phone first, then try again."); er.noDevice = true; throw er; }
      return fn("?device_id=" + encodeURIComponent(dev.id));
    }
  }
  const spCmd = {
    async toggle() { const s = await spApi("GET", "/me/player"); await withDevice(q => spApi("PUT", (s && s.is_playing ? "/me/player/pause" : "/me/player/play") + q)); },
    async next() { await withDevice(q => spApi("POST", "/me/player/next" + q)); },
    async prev() { await withDevice(q => spApi("POST", "/me/player/previous" + q)); },
    async play(url) {
      const m = String(url || "").match(/open\.spotify\.com\/(playlist|album|artist|show|track)\/([A-Za-z0-9]+)/);
      if (!m) throw new Error("That isn't a Spotify link");
      const body = m[1] === "track" ? { uris: ["spotify:track:" + m[2]] } : { context_uri: `spotify:${m[1]}:${m[2]}` };
      await withDevice(q => spApi("PUT", "/me/player/play" + q, body));
    },
  };
  /* Mini player, after Spotify's own: art, title, artist, device, controls, progress */
  const miniCss = `.mbar{flex-wrap:wrap}.mbar #npl{flex:1 0 100%;order:-1;margin:0}
.mbar:has(#npl .kbhd){row-gap:8px;padding-top:4px;padding-bottom:8px}
.mbar:has(#npl .kbhd) .mt small{display:none}.mbar:has(#npl .kbhd) .mt strong{font-size:14px}
.mbar:has(#npl .kbhd) .mi svg{width:16px;height:16px}
.mbar:has(#npl .kbhd) .btn.sm{padding:4px 12px;min-height:0;height:30px;font-size:13px;line-height:1}
.kbhd{display:flex;align-items:center;gap:10px;margin:6px 0 8px}.kbhd img{height:22px;width:auto;display:block}.kbhd span{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#a39b9b;padding-left:10px;border-left:1px solid rgba(255,255,255,.14)}
.kbmini{display:grid;grid-template-columns:56px 1fr auto;gap:14px;align-items:center;padding:10px 10px 14px;border-radius:16px;background:rgba(0,0,0,.35);position:relative;overflow:hidden;width:100%}
.kbmini img,.kbmini .ph{width:56px;height:56px;border-radius:10px;object-fit:cover;background:#2a2222}
.kbmini .tt{min-width:0}.kbmini .tt b{display:block;font-weight:600;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kbmini .tt span{display:block;color:#a39b9b;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kbmini .cx{display:flex;gap:2px;align-items:center}.kbmini .cx button{width:42px;height:42px;border-radius:999px;border:0;background:transparent;color:#f4efee;display:grid;place-items:center;cursor:pointer;padding:0}
.kbmini .cx button.pp{width:48px;height:48px;background:var(--act);color:#fff}.kbmini .cx svg{width:22px;height:22px}.kbmini .cx button.kbc{width:auto;height:36px;padding:0 16px;background:var(--act);color:#fff;font:inherit;font-weight:600;font-size:14px}
.kbmini .pr{position:absolute;left:10px;right:10px;bottom:5px;height:3px;border-radius:3px;background:rgba(255,255,255,.12)}.kbmini .pr i{display:block;height:100%;border-radius:3px;background:var(--act2);width:0}`;
  const IC = {
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    dev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="12" y="3" width="9" height="18" rx="2"/><circle cx="16.5" cy="14" r="2.5"/><path d="M9 5H4a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h5M6 19h3"/></svg>',
  };
  let devOpen = false;
  const HD = `<div class="kbhd"><img src="/spotify-logo.png" alt="Spotify"><span>Now Playing</span></div>`;
  function miniHTML() {
    const n = sp.now, it = n && n.item;
    if (!it) return HD + `<div class="kbmini"><span class="ph"></span><div class="tt"><b>Nothing playing</b><span>Open Spotify on your phone, then press play</span></div><div class="cx"><button class="pp" data-a="sptoggle" aria-label="Play">${IC.play}</button></div></div>`;
    const imgs = (it.album && it.album.images) || (it.images) || [], img = imgs.length ? (imgs[imgs.length - 1] || imgs[0]).url : "";
    const artist = (it.artists || []).map(a => a.name).join(", ") || (it.show && it.show.name) || "";
    return HD + `<div class="kbmini">${img ? `<img src="${esc(img)}" alt="">` : `<span class="ph"></span>`}<div class="tt"><b>${esc(it.name)}</b><span>${esc(artist)}</span></div>
<div class="cx"><button data-a="spprev" aria-label="Previous">${IC.prev}</button><button class="pp" data-a="sptoggle" aria-label="${n.is_playing ? "Pause" : "Play"}">${n.is_playing ? IC.pause : IC.play}</button><button data-a="spnext" aria-label="Next">${IC.next}</button></div><div class="pr"><i></i></div></div>`;
  }
  function miniCssOn() { if (!document.getElementById("kbminicss")) { const st = document.createElement("style"); st.id = "kbminicss"; st.textContent = miniCss; document.head.appendChild(st); } }
  function paintMini() {
    miniCssOn();
    const el = document.getElementById("npl"); if (!el || !sp.tok) return;
    el.innerHTML = miniHTML(); tickMini(); 
  }
  function tickMini() {
    const n = sp.now, bar = document.querySelector(".kbmini .pr i"); if (!bar || !n || !n.item) return;
    const pos = Math.min(n.item.duration_ms, (n.progress_ms || 0) + (n.is_playing ? Date.now() - sp.nowAt : 0));
    bar.style.width = (100 * pos / n.item.duration_ms).toFixed(2) + "%";
  }
  setInterval(tickMini, 1000);
  domReady().then(miniCssOn);

  // ---- Training history: recovery-style muscle map ----
  const mhCss = `.mhv .mhs{display:flex;justify-content:space-between;gap:12px;margin:12px 4px 12px}
.mhv .mhs>div{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;min-width:0}
.mhv .mhs b{font-size:40px;color:#fff;line-height:1}
.mhv .mhs span{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;line-height:1.35;color:var(--ink)}
.bm.heat .sil{filter:drop-shadow(0 0 .7px #fff) drop-shadow(0 0 .7px rgba(255,255,255,.9)) drop-shadow(0 0 9px rgba(255,255,255,.3))}
.bm.heat .body{height:min(64vh,470px)}
.bm.heat .dc:not(.ht):not(.sel) ellipse{stroke:none}
.bm.heat .sil path,.bm.heat .sil ellipse{fill:#141112}
.bm.heat .mu path{fill:#c9c6c7;stroke:#141112;stroke-width:.75;stroke-linejoin:round;filter:none}
.bm .sil .nx path{fill:#3a3434;stroke:#1d1a1a;stroke-width:.75}
.bm.heat .sil .nx path{fill:#c9c6c7;stroke:#141112}
.bm:not(.heat) .mu path{stroke-width:.75}
.mic .ms .nx path{fill:#4a4242}
.mtb .mic .ms .nx path{fill:#8f8b8c}
.mtb .mic .mo path,.mtb .mic .mt path{stroke:#141112;stroke-width:.8}
.bm.heat .mu.ht path{fill:color-mix(in srgb,#e8605a calc(var(--h)*100%),#f8dcda);filter:none}
.bm.heat .mu.sel path{stroke:#fff;stroke-width:1.8}
.bm.heat .dc ellipse{stroke:#c9c6c7}
.bm.heat .dc.ht ellipse{stroke:#e8605a}
.bm.heat .hk i{background:linear-gradient(90deg,#c9c6c7 0 14%,#f8dcda 14%,#e8605a)}
.mth{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:14px 2px 2px;margin:8px -4px 0;border-top:1px solid var(--line);scroll-snap-type:x proximity}
.mth::-webkit-scrollbar{display:none}
.mtb{flex:none;display:grid;justify-items:center;gap:3px;width:68px;border:0;background:none;color:var(--ink);padding:0;font:inherit;cursor:pointer;scroll-snap-align:start;animation:mtin .5s cubic-bezier(.2,.9,.3,1) both;animation-delay:calc(var(--k,0)*50ms)}
@keyframes mtin{from{opacity:0;transform:translateY(6px)}}
.mtb .mic{width:60px;height:60px;background:#141112;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.75),0 0 10px rgba(255,255,255,.12);transition:transform .2s}
.mtb .mic svg{width:52px;height:52px}
.mtb .mic .ms path,.mtb .mic .ms ellipse{fill:#2a2526}
.mtb .mic .mo path{fill:#bdb9ba}
.mtb .mic .mt path{fill:#e8605a;filter:none}
.mtb:active .mic{transform:scale(.92)}
.mtb b{font-size:13px;font-weight:600;margin-top:3px}
.mtb small{font-size:12px;color:var(--mute);line-height:1.15;text-align:center}
@media (prefers-reduced-motion:reduce){.mtb{animation:none}}`;
  domReady().then(() => { if (!document.getElementById("kbmhcss")) { const st = document.createElement("style"); st.id = "kbmhcss"; st.textContent = mhCss; document.head.appendChild(st); } });
  document.addEventListener("click", ev => {
    const t = ev.target.closest(".mtb[data-mt]"); if (!t) return;
    ev.preventDefault(); ev.stopPropagation();
    const card = t.closest(".card"), m = t.dataset.mt;
    const g = card && [...card.querySelectorAll(".bm .mu,.bm .dc")].find(x => x.dataset.m === m); if (!g) return;
    const pan = card.querySelector(".bpan"), face = g.closest(".bpan>div");
    if (pan && face) { const idx = [...pan.children].indexOf(face); card.querySelectorAll(".bseg button")[idx]?.click(); }
    g.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    setTimeout(() => card.querySelector(".mtp")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
  }, true);

  // ---- Self-contained exercise library cards (tap to expand) ----
  const xcCss = `.xc{--kt:color-mix(in srgb,var(--kc) 13%,var(--xk,#151213));--kt2:color-mix(in srgb,var(--kc) 22%,var(--xk,#151213));--ka:color-mix(in srgb,var(--kc) 55%,var(--xi,#fff));--kb:color-mix(in srgb,var(--kc) 55%,var(--act2));background:var(--kt);border:1px solid color-mix(in srgb,var(--kc) 18%,transparent);border-radius:18px;overflow:hidden;margin-bottom:8px;transition:background .35s ease,transform .25s cubic-bezier(.2,.9,.3,1)}
.xc.open{background:var(--kt2)}
.xc:has(.xh:active){transform:scale(.985)}
.xh{display:flex;gap:12px;align-items:center;padding:10px 10px 10px 10px;color:var(--ink);cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}
.xt{flex:none;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--kc) 26%,var(--xk,#151213))}
.xt svg{max-width:28px;max-height:30px}
.xh .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.xh .t strong{font-weight:600;font-size:15px;line-height:1.2;color:var(--ka);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xh .flag{align-self:flex-start}
.xm{font-size:12.5px;color:color-mix(in srgb,var(--ka) 55%,var(--mute))}
.xp{flex:none;width:34px;height:34px;border-radius:50%;border:0;padding:0;display:grid;place-items:center;background:var(--kb);color:#fff;cursor:pointer;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}
.xp:active{transform:scale(.88)}
.xp svg{grid-area:1/1;transition:opacity .2s ease,transform .3s cubic-bezier(.3,1.6,.5,1)}
.xp .i2,.xc.open .xp .i1{opacity:0;transform:scale(.4) rotate(-90deg)}
.xc.open .xp .i2{opacity:1;transform:none}
.xb{display:grid;grid-template-rows:0fr;transition:grid-template-rows .42s cubic-bezier(.2,.9,.3,1)}
.xc.open .xb{grid-template-rows:1fr}
.xbi{overflow:hidden;min-height:0;padding:0 12px}
.xc.open .xbi{padding-bottom:12px}
.xbi>*{opacity:0;transform:translateY(-8px);transition:opacity .18s ease,transform .25s ease}
.xc.open .xbi>*{opacity:1;transform:none;transition:opacity .35s ease .12s,transform .45s cubic-bezier(.2,.9,.3,1) .12s}
.xc.open .xbi>*:nth-child(2){transition-delay:.18s}.xc.open .xbi>*:nth-child(3){transition-delay:.22s}.xc.open .xbi>*:nth-child(n+4){transition-delay:.26s}
.xs{display:flex;align-items:flex-end;gap:22px;padding:6px 2px 10px}
.xv{display:flex;align-items:baseline;gap:5px;color:var(--ka)}
.xv .dot{font-size:34px}
.xv small{font-size:12px;color:color-mix(in srgb,var(--ka) 60%,var(--mute))}
.xs .xmi{margin-left:auto;display:flex;gap:2px}
.xin{display:flex;align-items:center;justify-content:space-between;gap:10px;background:color-mix(in srgb,var(--kc) 30%,var(--xk,#151213));border-radius:12px;padding:12px 14px;margin-bottom:10px}
.xin span{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ka)}
.xin b{font-size:20px;color:var(--ka)}
.xbi .mus{padding:2px 2px 4px}
.xn h4{margin:12px 0 4px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:color-mix(in srgb,var(--ka) 70%,var(--mute))}
.xn p,.xn li{font-size:14px;line-height:1.45;margin:0}
.xn ul{margin:0;padding-left:18px}.xn li+li{margin-top:3px}
.xa{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}.xa .btn{width:100%;justify-content:center}
.xc.noanim,.xc.noanim .xb,.xc.noanim .xbi>*,.xc.noanim .xp svg{transition:none!important}
@media (prefers-reduced-motion:reduce){.xb,.xbi>*,.xc,.xp svg{transition:none!important}}`;
  const xcOpen = new Set();
  function xcCssOn() { if (!document.getElementById("kbxccss")) { const st = document.createElement("style"); st.id = "kbxccss"; st.textContent = xcCss; document.head.appendChild(st); } }
  domReady().then(() => {
    xcCssOn();
    const reapply = () => document.querySelectorAll(".xc[data-xc]").forEach(c => {
      const want = xcOpen.has(c.dataset.xc);
      if (want !== c.classList.contains("open")) {
        c.classList.add("noanim"); c.classList.toggle("open", want);
        c.querySelector(".xh")?.setAttribute("aria-expanded", String(want));
        setTimeout(() => c.classList.remove("noanim"), 60);
      }
    });
    new MutationObserver(reapply).observe(document.body, { childList: true, subtree: true });
  });
  document.addEventListener("click", ev => {
    const h = ev.target.closest('[data-a="lx"]'); if (!h) return;
    ev.preventDefault(); ev.stopPropagation();
    const c = h.closest(".xc"); if (!c) return;
    const id = c.dataset.xc, open = !c.classList.contains("open");
    c.classList.remove("noanim"); c.classList.toggle("open", open); c.querySelector(".xh")?.setAttribute("aria-expanded", String(open));
    c.querySelector(".xp")?.setAttribute("aria-label", open ? "Close" : "Open");
    open ? xcOpen.add(id) : xcOpen.delete(id);
    if (open) setTimeout(() => { const r = c.getBoundingClientRect(); if (r.bottom > innerHeight - 90) c.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 420);
  }, true);
  document.addEventListener("keydown", ev => { if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches?.(".xh")) { ev.preventDefault(); ev.target.click(); } });
  async function loadDevices() {
    const box = document.getElementById("kbdev"); if (!box) return;
    try {
      const d = await spApi("GET", "/me/player/devices"), list = (d && d.devices) || [];
      box.innerHTML = list.length ? list.map(x => `<button type="button" data-a="spdevpick" data-id="${esc(x.id)}" class="${x.is_active ? "on" : ""}">${esc(x.name)} <span class="mute">· ${esc(x.type)}</span></button>`).join("") : `<span class="mute">No devices. Open Spotify on your phone or speaker.</span>`;
    } catch (e) { box.innerHTML = `<span class="mute">Couldn't load devices</span>`; }
  }
  // keep the mini player in place when the page redraws the music bar
  new MutationObserver(() => { const el = document.getElementById("npl"); if (el && sp.tok && sp.now !== undefined && !el.querySelector(".kbmini")) paintMini(); }).observe(document.documentElement, { childList: true, subtree: true });

  window.KBSP = {
    hd: () => { miniCssOn(); return HD + `<div class="kbmini kbcon"><span class="ph"></span><div class="tt"><b>Not connected</b><span>Control your music here</span></div><div class="cx"><button class="kbc" data-a="spconnect">Connect</button></div></div>`; },
    mini: () => { miniCssOn(); setTimeout(tickMini, 0); return miniHTML(); },
    connected: () => !!sp.tok,
    controls: n => `<span class="spc" style="display:inline-flex;gap:6px;margin-left:8px;vertical-align:middle">
<button class="btn g sm" data-a="spprev" aria-label="Previous track">⏮</button><button class="btn g sm" data-a="sptoggle" aria-label="${n && n.paused ? "Play" : "Pause"}">${n && (n.paused || n.none) ? "▶" : "⏸"}</button><button class="btn g sm" data-a="spnext" aria-label="Next track">⏭</button></span>`,
  };
  document.addEventListener("click", async ev => {
    const b = ev.target.closest && ev.target.closest('[data-a^="sp"],[data-a="npask"]');
    if (!b) return;
    const a = b.dataset.a;
    if (!["spconnect", "npask", "spprev", "spnext", "sptoggle", "spplay", "sppick", "spdev", "spdevpick"].includes(a)) return;
    ev.preventDefault(); ev.stopPropagation();
    if (a === "spconnect" || a === "npask") return spConnect();
    if (a === "sppick") { const u = document.getElementById("spu"), n = document.getElementById("spn"); if (u) u.value = b.dataset.u; if (n) n.value = b.dataset.n; return; }
    if (!sp.tok) return spConnect();
    if (a === "spdev") { devOpen = !devOpen; paintMini(); return; }
    try {
      if (a === "spdevpick") { await spApi("PUT", "/me/player", { device_ids: [b.dataset.id], play: true }); devOpen = false; }
      else if (a === "spplay") await spCmd.play(b.dataset.u);
      else if (a === "sptoggle") await spCmd.toggle();
      else if (a === "spnext") await spCmd.next();
      else if (a === "spprev") await spCmd.prev();
      setTimeout(pollAll, 600); setTimeout(pollAll, 2000);
    } catch (e) {
      if (e.code === "approval_required") return spConnect();
      if (e.noDevice && a === "spplay") { toast(e.message); setTimeout(() => (location.href = b.dataset.u), 1200); return; }
      toast(e.reason === "PREMIUM_REQUIRED" ? "Spotify Premium is needed to control playback" : e.message);
    }
  }, true);
  // Playlist picker: in the session's "Workout playlist" sheet (#spu/#spn) and the routine editor (#rpl/#rpn)
  let plCache = null;
  async function myPlaylists() {
    if (plCache && plCache.at > Date.now() - 5 * 60e3) return plCache.items;
    const items = [];
    for (let off = 0; off < 300; off += 50) {
      const j = await spApi("GET", `/me/playlists?limit=50&offset=${off}`);
      (j.items || []).filter(Boolean).forEach(p => items.push({ id: p.id, name: p.name || "", img: (p.images && p.images.length ? (p.images[p.images.length - 1] || p.images[0]).url : ""), n: (p.items || p.tracks || {}).total }));
      if (!j.next) break;
    }
    plCache = { at: Date.now(), items }; return items;
  }
  const pickCss = `.kbpick{margin-top:12px}.kbpick input[type=search]{width:100%;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.3);color:inherit;font:inherit;margin:6px 0}
.kbpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;max-height:260px;overflow:auto;padding:2px}
.kbpl button{display:grid;gap:4px;text-align:left;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:6px;color:inherit;font:inherit;font-size:12px;line-height:1.25;cursor:pointer}
.kbpl button.on{border-color:var(--act2);background:rgba(var(--actc),.15)}.kbpl img,.kbpl .ph{width:100%;aspect-ratio:1;border-radius:8px;object-fit:cover;background:#2a2222}
.kbpl b{font-weight:500;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.kbauto{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px}`;
  const setVal = (el, v) => { if (!el) return; el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); };
  async function mountPicker(urlEl, nameEl, withAuto) {
    if (!document.getElementById("kbpickcss")) { const st = document.createElement("style"); st.id = "kbpickcss"; st.textContent = pickCss; document.head.appendChild(st); }
    const box = document.createElement("div"); box.className = "kbpick";
    const anchor = urlEl.closest(".grid2") || urlEl.closest("label"); anchor.after(box);
    const auto = withAuto ? `<label class="kbauto"><input type="checkbox" id="kbauto" ${LS.get("kb-sp-auto", true) ? "checked" : ""}> Play automatically when I start a session, pause when I finish</label>` : "";
    if (!sp.tok) { box.innerHTML = `<button class="btn g sm" data-a="spconnect" type="button">Connect Spotify to pick from your playlists</button>${auto}`; return; }
    box.innerHTML = `<small class="mute">Or pick one of your playlists</small><input type="search" placeholder="Search your playlists" aria-label="Search your playlists"><div class="kbpl"><span class="mute">Loading…</span></div>${auto}`;
    const grid = box.querySelector(".kbpl"), q = box.querySelector("input[type=search]");
    let items = [];
    const cur = () => { const m = String(urlEl.value || "").match(/playlist\/([A-Za-z0-9]+)/); return m && m[1]; };
    const paint = () => {
      const t = q.value.trim().toLowerCase(), c = cur();
      const list = items.filter(p => !t || p.name.toLowerCase().includes(t));
      grid.innerHTML = list.map(p => `<button type="button" data-pid="${esc(p.id)}" class="${p.id === c ? "on" : ""}">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : `<span class="ph"></span>`}<b>${esc(p.name)}</b></button>`).join("") || `<span class="mute">${items.length ? "No match" : "No playlists found"}</span>`;
    };
    q.oninput = paint;
    grid.onclick = ev => { const b = ev.target.closest("button[data-pid]"); if (!b) return; const p = items.find(x => x.id === b.dataset.pid); setVal(urlEl, "https://open.spotify.com/playlist/" + p.id); setVal(nameEl, p.name); paint(); };
    try { items = await myPlaylists(); paint(); } catch (e) { grid.innerHTML = `<span class="mute">Couldn't load playlists${e.code === "approval_required" ? ". Reconnect Spotify." : ""}</span>`; }
  }
  document.addEventListener("change", ev => { if (ev.target && ev.target.id === "kbauto") LS.set("kb-sp-auto", ev.target.checked); }, true);
  new MutationObserver(() => {
    [["spu", "spn", true], ["rpl", "rpn", false]].forEach(([u, n, a]) => {
      const el = document.getElementById(u); if (!el || el.dataset.kbPick) return; el.dataset.kbPick = "1";
      mountPicker(el, document.getElementById(n), a);
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  // Auto-play the session's playlist at Start, pause at Finish
  const plFor = act => {
    const r = act && act.routineId && (cache.routines || {})[act.routineId];
    const ok = u => /open\.spotify\.com\/|^spotify:/.test(String(u || ""));
    if (r && ok(r.playlist)) return r.playlist;
    try { const d = JSON.parse(localStorage.getItem("kb-pl") || "null"); if (d && ok(d.url)) return d.url; } catch (e) {}
    return null;
  };
  const toUrl = u => { u = String(u); const m = u.match(/^spotify:(\w+):(\w+)/); return m ? `https://open.spotify.com/${m[1]}/${m[2]}` : u; };
  const _set = localStorage.setItem.bind(localStorage), _rm = localStorage.removeItem.bind(localStorage);
  localStorage.setItem = (k, v) => {
    const was = k === "kb-active" ? localStorage.getItem(k) : "x";
    _set(k, v);
    if (k === "kb-active" && !was && sp.tok && LS.get("kb-sp-auto", true)) {
      let act = null; try { act = JSON.parse(v); } catch (e) {}
      const u = plFor(act);
      if (u) spCmd.play(toUrl(u)).then(() => { toast("Playing your workout playlist"); setTimeout(pollAll, 1500); }).catch(e => toast(e.noDevice ? "Open Spotify on your phone to start the music" : "Couldn't start the music: " + e.message));
    }
  };
  localStorage.removeItem = k => {
    const was = k === "kb-active" && localStorage.getItem(k);
    _rm(k);
    if (was && sp.tok && LS.get("kb-sp-auto", true)) spApi("PUT", "/me/player/pause").catch(() => {});
  };

  const mcp = {
    watchTool(server, tool, args, cb, opts) {
      const w = { cb }; watchers.add(w); pollOne(w);
      const iv = setInterval(() => pollOne(w), Math.min((opts && opts.refetchInterval) || 15000, 10000));
      return () => { clearInterval(iv); watchers.delete(w); };
    },
  };

  /* ---------------- Offline: photos wait on the phone, sync status pill ---------------- */
  const idbP = () => new Promise((res, rej) => { const r = indexedDB.open("kb-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const idbDo = (mode, fn) => idbP().then(d => new Promise((res, rej) => { const t = d.transaction("f", mode), st = t.objectStore("f"); let out; const q = fn(st); if (q) q.onsuccess = () => (out = q.result); t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }));
  let pendingFiles = [];
  const refreshPending = () => idbDo("readonly", st => st.getAllKeys()).then(k => { pendingFiles = k || []; }).catch(() => {});
  refreshPending();
  async function flushFiles() {
    if (!navigator.onLine || !canSync()) return;
    await refreshPending();
    for (const id of pendingFiles.slice()) {
      try {
        const rec = await idbDo("readonly", st => st.get(id)); if (!rec) continue;
        const { error } = await sb.storage.from("kb-media").upload(id, rec.blob, { contentType: rec.type || undefined, upsert: true });
        if (error) break;
        await idbDo("readwrite", st => st.delete(id));
      } catch (e) { break; }
    }
    refreshPending();
  }
  addEventListener("online", () => setTimeout(flushFiles, 1500));
  setInterval(flushFiles, 30000); setTimeout(flushFiles, 4000);
  assets.upload = async blob => {
    blob = await condense(blob);
    const ext = ((blob.type || "").split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "");
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + "." + ext;
    if (navigator.onLine && canSync()) {
      try { const { error } = await sb.storage.from("kb-media").upload(id, blob, { contentType: blob.type || undefined, upsert: false }); if (!error) return { id }; } catch (e) {}
    }
    await idbDo("readwrite", st => st.put({ blob, type: blob.type }, id)); refreshPending();
    return { id };
  };
  const _signed = signedUrl;
  signedUrl = async id => {
    try { const rec = await idbDo("readonly", st => st.get(id)); if (rec) return URL.createObjectURL(rec.blob); } catch (e) {}
    return _signed(id);
  };
  const pillCss = `#kbsync{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translate(-50%,-12px);z-index:9000;display:flex;align-items:center;gap:7px;padding:6px 12px;border-radius:99px;background:rgba(28,24,25,.92);border:1px solid rgba(255,255,255,.1);color:#f4efee;font:500 12.5px/1.2 "Inter Tight",system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
#kbsync.on{opacity:1;transform:translate(-50%,0)}#kbsync i{width:7px;height:7px;border-radius:50%;background:#a6a6a6}#kbsync.off i{background:var(--act2);box-shadow:0 0 8px var(--act2)}`;
  let pillShownAt = 0;
  function paintPill() {
    let el = document.getElementById("kbsync");
    if (!el) { if (!document.body) return; const st = document.createElement("style"); st.textContent = pillCss; document.head.appendChild(st); el = document.createElement("div"); el.id = "kbsync"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    const n = queue.length + pendingFiles.length; let off = !navigator.onLine;
    let txt = off ? (n ? `Offline · ${n} change${n === 1 ? "" : "s"} saved on this phone` : "Offline · everything still works") : n ? `Syncing ${n} change${n === 1 ? "" : "s"}…` : "";
    if (!off && serverDown) { off = true; txt = "Can't reach the server · saving on this phone"; }
    if (!off && !txt && stuck.length) txt = `${stuck.length} change${stuck.length === 1 ? "" : "s"} couldn't sync · kept on this phone`;
    if (!off && !canSync()) txt = ""; // not signed in: the page shows a sign-in card instead
    if (txt) { if (!pillShownAt) pillShownAt = Date.now(); el.innerHTML = `<i></i>${esc(txt)}`; }
    // only show "syncing" if it lasts a few seconds, so normal saves don't flash the pill
    el.classList.toggle("on", !!txt && (off || Date.now() - pillShownAt > 4000));
    el.classList.toggle("off", off);
    if (!txt) pillShownAt = 0;
  }
  setInterval(paintPill, 1500); addEventListener("online", paintPill); addEventListener("offline", paintPill);

  /* ---------------- Haptics: iPhone Safari has no navigator.vibrate, but toggling a hidden switch gives a tap (iOS 18+) ---------------- */
  if (!("vibrate" in navigator)) {
    let lab = null, lastTap = 0;
    const tap = () => {
      if (!lab) { if (!document.body) return; lab = document.createElement("label"); lab.setAttribute("aria-hidden", "true"); lab.style.display = "none"; const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); lab.appendChild(i); document.body.appendChild(lab); }
      const t = Date.now(); if (t - lastTap < 50) return; lastTap = t; try { lab.click(); } catch (e) {}
    };
    try {
      Object.defineProperty(navigator, "vibrate", { configurable: true, value: p => { const a = Array.isArray(p) ? p : [p]; for (let k = 0, at = 0; k < a.length; k += 2) { setTimeout(tap, at); at += (+a[k] || 0) + (+a[k + 1] || 0) + 40; } return true; } });
    } catch (e) {}
  }

  /* ---------------- Swing tempo playlists ---------------- */
  const tempoCache = {};
  async function paintTempo(box) {
    const bpm = +box.dataset.bpm || 128; if (box.dataset.done === String(bpm) + (sp.tok ? "c" : "")) return; box.dataset.done = String(bpm) + (sp.tok ? "c" : "");
    if (!document.getElementById("kbpickcss")) { const st = document.createElement("style"); st.id = "kbpickcss"; st.textContent = pickCss; document.head.appendChild(st); }
    if (!sp.tok) { box.innerHTML = `<button class="btn g sm" data-a="spconnect" type="button" style="width:100%">Connect Spotify to find ${bpm} BPM playlists</button>`; return; }
    box.innerHTML = `<span class="mute sm">Finding ${bpm} BPM playlists…</span>`;
    const row = (p, own) => `<button type="button" data-a="kbtpick" data-u="https://open.spotify.com/playlist/${esc(p.id)}" data-n="${esc(p.name)}" class="${own ? "on" : ""}">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : `<span class="ph"></span>`}<b>${esc(p.name)}</b></button>`;
    try {
      let mine = []; try { mine = (await myPlaylists()).filter(p => /bpm|tempo|swing|kettlebell/i.test(p.name)); } catch (e) {}
      const key = String(bpm);
      if (!tempoCache[key]) {
        const j = await spApi("GET", `/search?type=playlist&limit=12&q=${encodeURIComponent(bpm + " bpm workout")}`);
        tempoCache[key] = ((j && j.playlists && j.playlists.items) || []).filter(Boolean).map(p => ({ id: p.id, name: p.name || "", img: p.images && p.images.length ? (p.images[p.images.length - 1] || p.images[0]).url : "" }));
      }
      if (box.dataset.bpm !== key) return;
      box.innerHTML = (mine.length ? `<small class="mute">Your tempo playlists</small><div class="kbpl" style="margin:6px 0 12px">${mine.map(p => row(p, true)).join("")}</div>` : "") +
        `<small class="mute">Around ${bpm} BPM on Spotify. Tap one to play it and make it your workout playlist.</small><div class="kbpl" style="margin-top:6px">${tempoCache[key].map(p => row(p)).join("") || `<span class="mute">Nothing found. Try a different tempo.</span>`}</div>`;
    } catch (e) { box.innerHTML = `<span class="mute">Couldn't search Spotify${e.code === "approval_required" ? ". Reconnect Spotify." : ""}</span>`; box.dataset.done = ""; }
  }
  new MutationObserver(() => { const b = document.getElementById("kbtempo"); if (b) paintTempo(b); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("click", async ev => {
    const b = ev.target.closest && ev.target.closest('[data-a="kbtpick"]'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    LS.set("kb-pl", { url: b.dataset.u, name: b.dataset.n });
    b.closest(".kbpl")?.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    try { await spCmd.play(b.dataset.u); toast(`Playing ${b.dataset.n}. It's now your default workout playlist.`); setTimeout(pollAll, 1500); }
    catch (e) { toast(e.noDevice ? "Saved as your workout playlist. Open Spotify on your phone to play it." : "Saved as your workout playlist"); }
  }, true);

  /* ---------------- Keep the screen awake during workouts ---------------- */
  let lock = null;
  async function wake() { try { if ("wakeLock" in navigator && !lock && localStorage.getItem("kb-active")) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => (lock = null)); } } catch (e) {} }
  document.addEventListener("click", wake, true);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });

  /* ---------------- AI fallback for scale photos (api/scale; only used when KB_CONFIG.aiScale is true) ---------------- */
  window.kbScale = async blob => {
    try {
      if (!navigator.onLine) return null;
      const { data } = await sb.auth.getSession(); const tok = data.session?.access_token; if (!tok) return null;
      const image = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 45000);
      const r = await fetch("/api/scale", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ image }), signal: ctl.signal }).finally(() => clearTimeout(t));
      if (!r.ok) return null;
      const j = await r.json(); return j.kg || null;
    } catch (e) { return null; }
  };

  /* ---------------- Gym gear: details from a product link (api/product) ---------------- */
  // Always answers: the details, or {error} with a reason src/account.js can explain.
  window.KB_PRODUCT = async url => {
    try {
      if (!navigator.onLine) return { error: "offline" };
      const { data } = await sb.auth.getSession(); const tok = data.session?.access_token; if (!tok) return { error: "signin" };
      const r = await fetch("/api/product", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ url }), signal: AbortSignal.timeout(30000) });
      const j = await r.json().catch(() => null);
      return j && (r.ok || j.error) ? j : { error: "unreachable" };
    } catch (e) { return { error: "unreachable" }; }
  };

  /* ---------------- The window.claude interface the page expects ---------------- */
  window.claude = {
    async use(name) {
      await readyP;
      if (name === "db") return db;
      if (name === "assets") return assets;
      if (name === "mcp") return mcp;
      return null; // "sample" (AI reading of scale photos) isn't available outside claude.ai: weight is typed in
    },
  };

  if ("serviceWorker" in navigator) {
    // The app opens from its saved copy; a new release is picked up here, but never under a workout, a form or typing.
    const had = !!navigator.serviceWorker.controller; let fresh = false;
    const idle = () => !localStorage.getItem("kb-active") && !document.querySelector(".sheet,#kbgate,#rn") && !(document.activeElement && document.activeElement.matches("input,textarea,select"));
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (!had) return; fresh = true; if (performance.now() < 20000 && idle()) location.reload(); });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      if (fresh && idle()) { location.reload(); return; }
      navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
    });
    addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  }
})();
