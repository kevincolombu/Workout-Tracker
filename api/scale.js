// Reads the body weight from a photo of a scale (digital display, beam/balance, or dial).
// POST { image: "data:image/jpeg;base64,..." } with the Supabase session as a Bearer token.
// The model is called through Vercel AI Gateway, authenticated with the deployment's OIDC token.

const SB_URL = "https://gjcprtcstuewzwjujttu.supabase.co";
const SB_KEY = "sb_publishable__xZ0-Sgzic8V7yuKSFJy9Q_0LHqE2k0";
const MODEL = process.env.SCALE_MODEL || "anthropic/claude-opus-5.5";

const PROMPT = `This photo was taken to log someone's body weight. Read the weight the scale shows.

The photo may be rotated or upside down, so turn it in your head until the numbers read normally.

Scales you may see:
- Digital display (LCD/LED): read the number exactly as shown, with its decimal. Seven-segment digits are easy to confuse (1/7, 5/6/8, 0/8, 3/8); look at which segments are lit.
- Beam (balance) scale with sliding weights: there is a coarse bar (often in 10 kg or 50 kg notches) and a fine bar (0 to 10 kg, marked in 0.1 kg). The weight is the coarse poise reading PLUS the fine poise reading. Read each poise where its pointer or window mark sits, and add them.
- Dial scale: read where the needle points.

If the scale shows lb or st, convert to kg. If no weight can be read, use null.

Think briefly, then end your reply with one line of JSON only, like:
{"kg": 84.3, "type": "digital", "detail": "display shows 84.3 kg"}
For a beam scale, put the two readings in detail, like "90 + 0.4".`;

async function isOwner(token) {
  if (!token) return false;
  // claim_app() returns true only for the account that owns the tracker (it is already claimed).
  const r = await fetch(`${SB_URL}/rest/v1/rpc/claim_app`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!r.ok) return false;
  return (await r.json()) === true;
}

async function readScale(image, oidc, model) {
  const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${oidc}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: model || MODEL,
      max_tokens: 1500,
      messages: [{ role: "user", content: [{ type: "image_url", image_url: { url: image } }, { type: "text", text: PROMPT }] }],
    }),
  });
  if (!r.ok) throw new Error(`gateway ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  const text = j.choices?.[0]?.message?.content || "";
  const m = [...text.matchAll(/\{[^{}]*"kg"[^{}]*\}/g)].pop();
  let out = { kg: null };
  if (m) try { out = JSON.parse(m[0]); } catch (e) {}
  const kg = Number(out.kg);
  return { kg: kg >= 25 && kg <= 300 ? Math.round(kg * 10) / 10 : null, type: out.type || null, detail: out.detail || null, raw: text };
}

async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch (e) { return {}; }
}

module.exports = async (req, res) => {
  const oidc = req.headers["x-vercel-oidc-token"] || process.env.VERCEL_OIDC_TOKEN;

  // Preview-only self test: decrypts sample photos bundled with a test branch and reads them.
  if (req.method === "GET" && req.query?.selftest && process.env.VERCEL_ENV === "preview") {
    try { return res.status(200).json(await require("./_selftest.js")(req.query, (img, m) => readScale(img, oidc, m))); }
    catch (e) { return res.status(500).json({ error: String(e.message || e) }); }
  }

  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!(await isOwner(token).catch(() => false))) return res.status(401).json({ error: "Sign in first" });
  if (!oidc) return res.status(500).json({ error: "AI Gateway isn't available on this deployment" });

  const { image } = await body(req);
  if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(image)) return res.status(400).json({ error: "Send a JPEG, PNG or WebP photo" });
  if (image.length > 6e6) return res.status(413).json({ error: "Photo too large" });

  try {
    const { kg, type, detail } = await readScale(image, oidc);
    res.status(200).json({ kg, type, detail });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e).slice(0, 300) });
  }
};
