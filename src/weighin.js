// ===== Weigh-in helpers: on-phone scale display reader + beam-scale picker =====
// --- Reader for a backlit seven-segment scale display (no AI, works offline) ---
// Finds the lit (blue/white) display, turns it upright, splits it into digits and reads the
// segments. Returns {kg, conf} or null when it isn't sure, so the weight is typed in instead.
(function () {
  const W = 2000; // working size of the photo's long side

  function load(blob) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { URL.revokeObjectURL(u); res(im); };
      im.onerror = e => { URL.revokeObjectURL(u); rej(e); };
      im.src = u;
    });
  }

  // Pixels of a lit LCD: bright and blue-ish or near-white, brighter than the dark scale glass.
  function litMask(d, w, h) {
    const m = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < w * h; i++, p += 4) {
      const r = d[p], g = d[p + 1], b = d[p + 2];
      const mx = Math.max(r, g, b);
      if (mx > 120 && b >= r + 25 && b >= g - 10 && g > 80) m[i] = 1;
    }
    return m;
  }

  // Connected components (4-way) of a mask; returns blobs with pixel lists.
  function blobs(m, w, h, minPx) {
    const lab = new Int32Array(w * h), out = [], st = [];
    let n = 0;
    for (let i = 0; i < w * h; i++) {
      if (!m[i] || lab[i]) continue;
      n++; lab[i] = n; st.push(i); const px = [];
      while (st.length) {
        const j = st.pop(); px.push(j);
        const x = j % w, y = (j / w) | 0;
        if (x > 0 && m[j - 1] && !lab[j - 1]) { lab[j - 1] = n; st.push(j - 1); }
        if (x < w - 1 && m[j + 1] && !lab[j + 1]) { lab[j + 1] = n; st.push(j + 1); }
        if (y > 0 && m[j - w] && !lab[j - w]) { lab[j - w] = n; st.push(j - w); }
        if (y < h - 1 && m[j + w] && !lab[j + w]) { lab[j + w] = n; st.push(j + w); }
      }
      if (px.length >= minPx) out.push(px);
    }
    return out;
  }

  // Principal axis and extent of a blob: an oriented box around the display.
  function orientedBox(px, w) {
    let sx = 0, sy = 0;
    for (const j of px) { sx += j % w; sy += (j / w) | 0; }
    const cx = sx / px.length, cy = sy / px.length;
    let xx = 0, yy = 0, xy = 0;
    for (const j of px) { const dx = j % w - cx, dy = ((j / w) | 0) - cy; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
    const a = 0.5 * Math.atan2(2 * xy, xx - yy), ca = Math.cos(a), sa = Math.sin(a);
    const us = [], vs = [];
    for (const j of px) { const dx = j % w - cx, dy = ((j / w) | 0) - cy; us.push(dx * ca + dy * sa); vs.push(-dx * sa + dy * ca); }
    us.sort((p, q) => p - q); vs.sort((p, q) => p - q);
    const q = (arr, f) => arr[Math.min(arr.length - 1, Math.max(0, Math.round(f * (arr.length - 1))))];
    const u0 = q(us, 0.01), u1 = q(us, 0.99), v0 = q(vs, 0.01), v1 = q(vs, 0.99);
    return { cx, cy, a, u0, u1, v0, v1, fill: px.length / ((u1 - u0) * (v1 - v0) || 1) };
  }

  // Copy the display out of the photo, rotated so its long side is horizontal; flip turns it 180°.
  function crop(src, sw, sh, b, flip, H) {
    const L = b.u1 - b.u0, S = b.v1 - b.v0, k = H / S, Wd = Math.round(L * k);
    const out = new Float32Array(Wd * H), ca = Math.cos(b.a), sa = Math.sin(b.a);
    for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) {
      let u = b.u0 + x / k, v = b.v0 + y / k;
      if (flip) { u = b.u1 - x / k; v = b.v1 - y / k; }
      const px = b.cx + u * ca - v * sa, py = b.cy + u * sa + v * ca;
      const ix = Math.min(sw - 1, Math.max(0, Math.round(px))), iy = Math.min(sh - 1, Math.max(0, Math.round(py)));
      const p = (iy * sw + ix) * 4;
      out[y * Wd + x] = src[p + 2] * 0.5 + src[p + 1] * 0.35 + src[p] * 0.15; // digits are dark on a blue backlight
    }
    return { g: out, w: Wd, h: H };
  }

  function otsu(vals) {
    const hist = new Array(256).fill(0); for (const v of vals) hist[Math.max(0, Math.min(255, v | 0))]++;
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0, wB = 0, best = 0, t = 128; const n = vals.length;
    for (let i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB) continue; const wF = n - wB; if (!wF) break;
      sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2;
      if (v > best) { best = v; t = i; }
    }
    return t;
  }

  // Segments a..g as on/off -> digit
  const SEG = { "1111110": 0, "0110000": 1, "1101101": 2, "1111001": 3, "0110011": 4, "1011011": 5, "1011111": 6, "1110000": 7, "1110010": 7, "1111111": 8, "1111011": 9, "1110011": 9, "0011111": 6 };

  function readDisplay(c) {
    const why = m => { window.__kbwhy = m; return null; };
    const { g, w, h } = c;
    // Local threshold: compare each pixel with the backlight brightness in its column band.
    const t = otsu(g);
    const dark = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) dark[i] = g[i] < t ? 1 : 0;
    // ignore a thin border (edge of the display window)
    const bx = Math.round(w * 0.03), by = Math.round(h * 0.06);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < bx || x >= w - bx || y < by || y >= h - by) dark[y * w + x] = 0;
    // Undo the italic slant of the digits: pick the shear that makes the vertical strokes sharpest.
    let bs = 0, bsc = -1;
    for (let s = -0.15; s <= 0.35; s += 0.025) {
      const cl = new Array(w).fill(0);
      for (let y = 0; y < h; y++) { const dx = Math.round(s * (y - h / 2)); for (let x = 0; x < w; x++) if (dark[y * w + x]) { const xx = x + dx; if (xx >= 0 && xx < w) cl[xx]++; } }
      let sc = 0; for (const v of cl) sc += v * v;
      if (sc > bsc) { bsc = sc; bs = s; }
    }
    if (bs) {
      const sh = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) { const dx = Math.round(bs * (y - h / 2)); for (let x = 0; x < w; x++) { const xs = x - dx; if (xs >= 0 && xs < w) sh[y * w + x] = dark[y * w + xs]; } }
      dark.set(sh);
    }
    // Row profile: the digit band is the run of rows with the most dark pixels.
    const rows = new Array(h).fill(0);
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) s += dark[y * w + x]; rows[y] = s; }
    const rmax = Math.max(...rows); if (rmax < 3) return why('nodark');
    let best = null;
    for (let y = 0; y < h;) {
      if (rows[y] > rmax * 0.08) { let e = y; while (e < h && rows[e] > rmax * 0.08) e++; if (!best || e - y > best[1] - best[0]) best = [y, e]; y = e; } else y++;
    }
    const [t0, t1] = best, bh = t1 - t0;
    if (bh < h * 0.35) return why('band '+bh);
    // Column profile inside the band splits the digits.
    const cols = new Array(w).fill(0);
    for (let x = 0; x < w; x++) { let s = 0; for (let y = t0; y < t1; y++) s += dark[y * w + x]; cols[x] = s; }
    const groups = [];
    for (let x = 0; x < w;) {
      if (cols[x] > 0) { let e = x; while (e < w && cols[e] > 0) e++; groups.push([x, e]); x = e; } else x++;
    }
    // A group's vertical extent: digits span the band, the decimal point and "kg" don't.
    const ext = ([x0, x1]) => { let a = t1, b = t0; for (let x = x0; x < x1; x++) for (let y = t0; y < t1; y++) if (dark[y * w + x]) { if (y < a) a = y; if (y > b) b = y; } return [a, b + 1]; };
    let digs = groups.map(gp => ({ x0: gp[0], x1: gp[1], e: ext(gp) })).filter(o => o.e[1] - o.e[0] > bh * 0.6);
    // Merge splits within one digit (gaps between segments) when the gap is small.
    const merged = [];
    for (const d of digs) {
      const p = merged[merged.length - 1];
      if (p && d.x0 - p.x1 < bh * 0.12 && d.x1 - p.x0 < bh * 0.75) { p.x1 = d.x1; p.e = [Math.min(p.e[0], d.e[0]), Math.max(p.e[1], d.e[1])]; }
      else merged.push({ ...d });
    }
    digs = merged;
    if (digs.length < 2 || digs.length > 4) return why('ndig '+digs.length+' '+JSON.stringify(digs.map(d=>[d.x0,d.x1])));
    const wide = digs.map(d => d.x1 - d.x0).filter(v => v > bh * 0.3).sort((a, b) => a - b);
    const dw = wide.length ? wide[wide.length >> 1] : bh * 0.55;
    let conf = 1, txt = "";
    for (const d of digs) {
      const ww = d.x1 - d.x0;
      if (ww < dw * 0.45) { txt += "1"; continue; } // narrow: only the right-hand segments
      const x0 = d.x1 - dw, y0 = t0, H = bh;
      const frac = (fx0, fx1, fy0, fy1) => {
        let s = 0, n = 0;
        for (let y = Math.round(y0 + fy0 * H); y < Math.round(y0 + fy1 * H); y++)
          for (let x = Math.round(x0 + fx0 * dw); x < Math.round(x0 + fx1 * dw); x++) { if (x < 0 || x >= w) continue; s += dark[y * w + x]; n++; }
        return n ? s / n : 0;
      };
      // a b c d e f g sample windows (fractions of the digit box)
      const f = [
        frac(0.3, 0.7, 0.0, 0.14), frac(0.72, 1.0, 0.18, 0.4), frac(0.72, 1.0, 0.6, 0.82),
        frac(0.3, 0.7, 0.86, 1.0), frac(0.0, 0.28, 0.6, 0.82), frac(0.0, 0.28, 0.18, 0.4), frac(0.3, 0.7, 0.43, 0.57),
      ];
      const fmax = Math.max(...f), cut = fmax * 0.45;
      const key = f.map(v => (v > cut ? 1 : 0)).join("");
      const near = Math.min(...f.map(v => Math.abs(v - cut))) / (fmax || 1);
      conf = Math.min(conf, near * 4);
      if (!(key in SEG)) return why('seg '+key+' '+f.map(v=>v.toFixed(2)));
      txt += SEG[key];
    }
    // Body-weight displays show one decimal: 89.7, 103.4
    const v = parseInt(txt, 10) / 10;
    if (!(v >= 25 && v <= 300)) return why('range '+txt);
    return { kg: v, conf: Math.min(1, conf), txt };
  }

  async function readScaleDigits(blob) {
    const im = await load(blob);
    const k = Math.min(1, W / Math.max(im.width, im.height)), sw = Math.round(im.width * k), sh = Math.round(im.height * k);
    const cv = document.createElement("canvas"); cv.width = sw; cv.height = sh;
    const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(im, 0, 0, sw, sh);
    const src = cx.getImageData(0, 0, sw, sh).data;
    const cands = blobs(litMask(src, sw, sh), sw, sh, sw * sh * 0.0008)
      .map(px => orientedBox(px, sw))
      .filter(b => { const L = b.u1 - b.u0, S = b.v1 - b.v0; return S > 8 && L / S > 1.3 && L / S < 4.5 && b.fill > 0.5; })
      .sort((p, q) => (q.u1 - q.u0) * (q.v1 - q.v0) - (p.u1 - p.u0) * (p.v1 - p.v0))
      .slice(0, 3);
    const reads = [];
    for (const b of cands) for (const flip of [false, true]) {
      const c = crop(src, sw, sh, b, flip, 90), r = readDisplay(c);
      if (r) reads.push(r);
    }
    if (!reads.length) return null;
    reads.sort((a, b) => b.conf - a.conf);
    return reads[0];
  }

  window.kbReadDigits = readScaleDigits;
})();

// --- Beam (balance) scale picker: tap the big weight (tens), slide the fine weight (0-9.9) ---
const beamUI=(w,x)=>{const open=S.wbeam===w;if(!open)return `<button class="btn g sm wbt" data-a="wbeam" data-w="${w}">Gym beam scale</button>`;
  const kg=+x.kg||+wLast()||90,co=Math.min(180,Math.max(0,Math.floor(kg/10)*10)),fi=Math.round((kg-co)*10)/10;
  const cs=[];for(let c=Math.max(0,co-30);c<=Math.min(180,co+30);c+=10)cs.push(c);
  return `<div class="wbm"><div class="wbh"><small>Big weight</small><button class="btn g sm" data-a="wbeam" data-w="${w}">Done</button></div>
  <div class="wbc">${cs.map(c=>`<button class="nch ${c===co&&x.kg?"on":""}" data-a="wbco" data-w="${w}" data-c="${c}">${c}</button>`).join("")}</div>
  <small>Small weight <b class="dot" data-wfv="${w}">+${fi.toFixed(1)}</b></small>
  <input type="range" min="0" max="9.9" step="0.1" value="${fi}" data-wf="${w}" data-c="${co}" aria-label="Small weight, kg"></div>`};
Object.assign(acts,{
  wbeam:d=>{S.wbeam=S.wbeam===d.w?null:d.w;draw()},
  wbco:d=>{const x=S.act.weigh[d.w],kg=+x.kg||0,fi=x.kg?Math.round((kg-Math.floor(kg/10)*10)*10)/10:0;x.kg=Math.round((+d.c+fi)*10)/10;x.read=false;saveDraft();draw()},
});
document.addEventListener("input",e=>{const r=e.target.closest?.("[data-wf]");if(!r||!S.act)return;const w=r.dataset.wf,x=S.act.weigh[w],v=Math.round((+r.dataset.c+ +r.value)*10)/10;
  x.kg=v;x.read=false;const l=document.querySelector(`[data-wfv="${w}"]`);if(l)l.textContent="+"+(+r.value).toFixed(1);const i=document.querySelector(`[data-wk="${w}"]`);if(i)i.value=v});
document.addEventListener("change",e=>{if(e.target.closest?.("[data-wf]")&&S.act){saveDraft();draw()}});
(()=>{const st=document.createElement("style");st.textContent=`
.wbt{margin-top:10px}
.wbm{margin-top:12px;display:flex;flex-direction:column;gap:8px}
.wbh{display:flex;align-items:center;justify-content:space-between}
.wbc{display:flex;gap:6px;flex-wrap:wrap}.wbc .nch{min-width:52px}
.wbm input[type=range]{width:100%;accent-color:#d83036}
.wbm b.dot{font-size:16px;margin-left:6px;color:var(--ink)}`;document.head.appendChild(st)})();
