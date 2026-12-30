// Reads the name, material and weight of a piece of gym gear from its shop page.
// POST { url } with the Supabase session as a Bearer token. Owner only, so this can't be used as an open proxy.
// Only what the page itself states is returned: anything missing stays null and is typed in by hand.

const https = require("https");
const dns = require("dns");
const net = require("net");
const zlib = require("zlib");

const SB_URL = "https://zhjloknhvohklfnouefy.supabase.co";
const SB_KEY = "sb_publishable_MZYZVsiU8V_QqE4vkg__vw_jMC3kQ-X";
const MAX = 6e6, TIMEOUT = 12000;

async function isOwner(token) {
  if (!token) return false;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/kb_claim_app`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: "{}",
  });
  return r.ok && (await r.json()) === true;
}

class Problem extends Error { constructor(code, status) { super(code); this.code = code; this.status = status || 422; } }

// ---- Fetching: public https addresses only, checked again on every redirect ----
const blocked = new net.BlockList();
[["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]]
  .forEach(([a, p]) => blocked.addSubnet(a, p, "ipv4"));
// Only global unicast IPv6 (2000::/3) counts as public, minus the ranges that wrap an IPv4 address.
const v6ok = new net.BlockList(); v6ok.addSubnet("2000::", 3, "ipv6");
const v6no = new net.BlockList(); v6no.addSubnet("2002::", 16, "ipv6"); v6no.addSubnet("2001::", 32, "ipv6");
const isPublic = (ip, fam) => fam === 6 ? v6ok.check(ip, "ipv6") && !v6no.check(ip, "ipv6") : !blocked.check(ip, "ipv4");
// The address that is checked is the address that is used, so a name can't change its answer in between.
const lookup = (host, opt, cb) => dns.lookup(host, { all: true }, (e, l) => {
  if (e) return cb(e);
  const ok = l.filter(a => isPublic(a.address, a.family));
  if (!ok.length) return cb(new Problem("badlink", 400));
  opt.all ? cb(null, ok) : cb(null, ok[0].address, ok[0].family);
});

function cleanUrl(raw) {
  let s = String(raw || "").trim();
  if (s && !/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s;
  let u; try { u = new URL(s); } catch (e) { throw new Problem("badlink", 400); }
  if (u.protocol === "http:") u.protocol = "https:";
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (u.protocol !== "https:" || u.port || u.username || u.password || net.isIP(host) || !host.includes(".")) throw new Problem("badlink", 400);
  [...u.searchParams.keys()].forEach(k => { if (/^(utm_|mc_|fbclid|gclid|gbraid|wbraid|msclkid|srsltid|_pos|_sid|_ss)/i.test(k)) u.searchParams.delete(k); });
  u.hash = "";
  return u;
}

function get(u) {
  return new Promise((res, rej) => {
    const rq = https.get(u, { lookup, signal: AbortSignal.timeout(TIMEOUT), headers: {
      "User-Agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)", Accept: "text/html,application/xhtml+xml", "Accept-Language": "en-AU,en;q=0.9", "Accept-Encoding": "gzip, br",
    } }, r => {
      const loc = r.headers.location;
      if (r.statusCode >= 300 && r.statusCode < 400 && loc) { r.destroy(); return res({ to: loc }); }
      if (r.statusCode === 404 || r.statusCode === 410) { r.destroy(); return rej(new Problem("gone")); }
      if (r.statusCode !== 200) { r.destroy(); return rej(new Problem("blocked")); }
      if (!/html/i.test(r.headers["content-type"] || "")) { r.destroy(); return rej(new Problem("notpage")); }
      const enc = r.headers["content-encoding"];
      const s = enc === "gzip" ? r.pipe(zlib.createGunzip()) : enc === "br" ? r.pipe(zlib.createBrotliDecompress()) : r;
      const parts = []; let n = 0;
      s.on("data", c => { n += c.length; if (n > MAX) { r.destroy(); return rej(new Problem("toobig")); } parts.push(c); });
      s.on("end", () => res({ html: Buffer.concat(parts).toString("utf8") }));
      s.on("error", rej); r.on("error", rej);
    });
    rq.on("error", rej);
  });
}

async function page(u) {
  for (let i = 0, at = u; i < 6; i++) {
    const r = await get(at);
    if (r.html != null) return r.html;
    at = cleanUrl(new URL(r.to, at).href);
  }
  throw new Problem("blocked");
}

// ---- Reading the page ----
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", reg: "®", trade: "™", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", frac12: "½", eacute: "é" };
const cp = n => { try { return String.fromCodePoint(n); } catch (e) { return ""; } };
const unent = s => String(s).replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z0-9]+));/gi, (m, h, d, n) => h ? cp(parseInt(h, 16)) : d ? cp(+d) : ENT[n.toLowerCase()] ?? m);
const tidy = s => unent(s).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const textOf = h => unent(h.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ")
  .replace(/<\/(th|td|dt)>/gi, ": ").replace(/<\/?(p|div|li|ul|ol|br|h\d|tr|dd|dt|dl|section|summary|details|table)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, " ")).replace(/[ \t\r\f\u00a0]+/g, " ").replace(/ ?\n[\s]*/g, "\n")
  .replace(/:\s*:/g, ":").replace(/(\d+)\s?lbs?\.?\s(\d+(?:\.\d+)?)\s?oz\b/gi, (m, a, b) => Math.round(a * 453.592 + b * 28.3495) + " g");
// Many shops send the details inside their scripts and draw them later, so read the text in there too.
const scriptText = h => {
  const raw = [...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(s => /weigh|material|%/i.test(s)).join("\n");
  return textOf(raw.replace(/\\u([0-9a-f]{4})/gi, (m, x) => cp(parseInt(x, 16))).replace(/\\[nrt]/g, "\n").replace(/\\(["\/])/g, "$1"));
};
const attrs = t => Object.fromEntries([...t.matchAll(/([a-z:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map(m => [m[1].toLowerCase(), unent(m[2] ?? m[3])]));
const metas = h => { const o = {}; for (const m of h.matchAll(/<meta\b[^>]*>/gi)) { const a = attrs(m[0]), k = (a.property || a.name || "").toLowerCase(); if (k && a.content && !(k in o)) o[k] = a.content.trim(); } return o; };
const isType = (x, re) => [].concat(x?.["@type"] || []).some(t => re.test(t));
function ldProduct(h) {
  const all = [];
  const walk = (x, d) => { if (!x || typeof x !== "object" || d > 6) return; if (Array.isArray(x)) return x.forEach(y => walk(y, d + 1)); if (isType(x, /^(https?:\/\/schema\.org\/)?(Product|ProductGroup|IndividualProduct|ProductModel)$/)) all.push(x); if (x["@graph"]) walk(x["@graph"], d + 1); if (x.mainEntity) walk(x.mainEntity, d + 1); };
  for (const m of h.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) { try { walk(JSON.parse(m[1].trim().replace(/[\u0000-\u001f]+/g, " ")), 0); } catch (e) {} }
  const p = all[0]; if (!p) return {};
  const v = [].concat(p.hasVariant || [])[0] || {};
  return { ...v, ...Object.fromEntries(Object.entries(p).filter(([, x]) => x != null && x !== "")) };
}
const str = x => { const y = Array.isArray(x) ? x[0] : x; return typeof y === "string" ? tidy(y) : y && typeof y === "object" ? str(y.name || y.url || y.contentUrl || "") : ""; };

const G = { g: 1, gm: 1, gr: 1, gram: 1, grams: 1, kg: 1000, oz: 28.3495, ounce: 28.3495, ounces: 28.3495, lb: 453.592, lbs: 453.592 };
const sane = g => g >= 30 && g <= 2500 ? Math.round(g) : null;
const num = s => parseFloat(String(s).replace(",", "."));
function ldWeight(w) {
  if (!w) return null;
  if (typeof w === "string") { const m = w.match(/([\d.,]+)\s*([a-z]+)/i); return m && G[m[2].toLowerCase()] ? sane(num(m[1]) * G[m[2].toLowerCase()]) : null; }
  const c = String(w.unitCode || w.unitText || "").toLowerCase(), k = { grm: 1, kgm: 1000, onz: 28.3495, lbr: 453.592 }[c] || G[c];
  return k ? sane(num(w.value) * k) : null;
}
// "Weight: 261 g", "Weighs just 9.2 oz". Not the weight of the cloth (g/m²), the parcel, or the person in the photo.
function findWeight(t) {
  const re = /([^\n]{0,40})\bweigh(?:t|s|ing)?\b([^\n\d]{0,60}\n?[^\n\d]{0,30})(\d+(?:[.,]\d+)?)\s?(grams?|gm|gr|g|kg|ounces?|oz|lbs?)\b(?!\s?(?:\/|per)\s?(?:m|sq|yd|y))([^\n]{0,60})/gi;
  for (const m of t.matchAll(re)) {
    const [, pre, mid, n, u, post] = m;
    if (/fabric|cloth|gsm|shipping|parcel|package|packed|model|body|lift|max|capacity|support|kettlebell|dumbbell/i.test(pre + mid)) continue;
    // both units given ("9.2 oz (261 g)"): grams need no conversion
    const alt = !/^(g|gm|gr|grams?)$/i.test(u) && post.match(/^[^\d]{0,6}(\d{2,4})\s?(?:g|grams?)\b(?!\s?\/)/i);
    const g = sane(alt ? +alt[1] : num(n) * G[u.toLowerCase()]);
    if (g) return { g, per: /\bpair\b/i.test(pre + mid + post) ? "pair" : "each" };
  }
  return null;
}
const FIB = "polyester|polyamide|nylon|elastane|spandex|lycra|cotton|viscose|rayon|modal|lyocell|tencel|merino(?: wool)?|wool|bamboo|polypropylene|elastomultiester|elasterell(?:-p)?|linen|hemp|acrylic|polyurethane|rubber|leather|suede|eva|tpu|mesh|silk|cashmere";
const MIX = `(?:(?:recycled|organic|regenerated|pima|supima|combed|ringspun|ring-spun|post-consumer|sorona|repreve|certified|bci)[®™]? ){0,3}(?:${FIB})`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
function findMaterial(t) {
  // The main cloth, not the waistband or pocket bag, unless that's all there is
  const hits = [], TRIM = /\b(waistband|pocket|lining|liner|trim|side panels?|panels?|inserts?|gusset|cuffs?|collar|rib|mesh|back|embroidery)\b[^\n%\d]{0,20}$/i; let spare = null;
  for (const m of t.matchAll(new RegExp(`(\\d{1,3}(?:\\.\\d+)?)\\s?% ?(${MIX})\\b|\\b(${MIX})[®™]?[ :(]{1,3}(\\d{1,3}(?:\\.\\d+)?)\\s?%`, "gi"))) hits.push({ i: m.index, e: m.index + m[0].length, p: +(m[1] || m[4]), f: m[2] || m[3] });
  for (let a = 0; a < hits.length; a++) {
    let sum = 0, out = [];
    for (let b = a; b < hits.length && (b === a || hits[b].i - hits[b - 1].e < 25); b++) {
      sum += hits[b].p; out.push(`${hits[b].p}% ${hits[b].f.toLowerCase()}`);
      if (Math.abs(sum - 100) < .6) { if (!TRIM.test(t.slice(Math.max(0, hits[a].i - 45), hits[a].i))) return out.join(", "); spare ??= out.join(", "); a = b; break; }
      if (sum > 101) break;
    }
  }
  if (spare) return spare;
  // Shoes are described by part instead
  const parts = [];
  for (const k of ["Upper", "Midsole", "Outsole", "Sole", "Lining"]) { const m = t.match(new RegExp(`(?:^|\\n) ?${k}(?: material)?s? ?:\\s*([^\\n]{3,60}?):? ?(?=\\n|$)`, "i")); if (m && !/[{}<>\\]|https?:/.test(m[1])) parts.push(`${k}: ${m[1].trim().replace(/[.,;]$/, "")}`); }
  if (parts.length) return parts.slice(0, 3).join(", ");
  const m = t.match(new RegExp(`(?:^|\\n) ?(?:materials?|fabric|composition) ?:\\s*([^\\n{}<>]{3,80})(?=\\n|$)`, "i"));
  return m && new RegExp(FIB, "i").test(m[1]) ? cap(m[1].trim().replace(/[.,;]$/, "")) : null;
}

function parse(html, url) {
  const ld = ldProduct(html), mt = metas(html), host = new URL(url).hostname.replace(/^www\./, "");
  const own = textOf(String(ld.description || "")), body = textOf(html); let more = null;
  const first = fn => fn(own) || fn(body) || fn(more ??= scriptText(html));
  const title = tidy((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const name = str(ld.name) || mt["og:title"] || title.split(/\s[|–—]\s/)[0];
  // A robot check is a page too, and has nothing on it worth filling in
  if (!ld.name && (!name || /^(access denied|just a moment|attention required|robot|are you (a )?human|pardon our|verify|captcha|error|page not found|403|404)/i.test(name))) throw new Problem("blocked");
  const lw = ldWeight(ld.weight), w = lw ? { g: lw, per: "each" } : first(findWeight);
  let img = str(ld.image) || mt["og:image:secure_url"] || mt["og:image"] || "";
  try { img = img ? new URL(img, url).href.replace(/^http:/, "https:") : ""; } catch (e) { img = ""; }
  if (!/^https:/.test(img)) img = "";
  const ldm = str(ld.material);
  const material = ((/%/.test(ldm) && ldm) || first(findMaterial) || ldm || "").slice(0, 200) || null;
  // A discontinued item often forwards to a category or home page: don't fill in that page's title as the product
  if (!ld.name && !/product/i.test(mt["og:type"] || "") && !material && !w) throw new Problem("notproduct");
  const brand = (str(ld.brand) || tidy(mt["product:brand"] || mt["og:site_name"] || "") || host).split(/\s[|–—]\s/)[0];
  return { url, name: tidy(name).slice(0, 120), brand: brand.slice(0, 60),
    material, weight: w ? w.g : null, per: w ? w.per : null, img: img.slice(0, 600) || null };
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!(await isOwner(token).catch(() => false))) return res.status(401).json({ error: "signin" });
  try {
    const u = cleanUrl(req.body && req.body.url);
    res.status(200).json(parse(await page(u), u.href));
  } catch (e) {
    if (e instanceof Problem) return res.status(e.status).json({ error: e.code });
    res.status(502).json({ error: e.name === "AbortError" || e.name === "TimeoutError" ? "slow" : "unreachable" });
  }
};
module.exports.parse = parse;
module.exports.cleanUrl = cleanUrl;
module.exports.isPublic = isPublic;
