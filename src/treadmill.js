// ===== Treadmill console reader (Freemotion-style green 7-segment LEDs), on the phone, no AI =====
// Finds the lit green digits, groups them into numbers, reads each digit's segments and
// assigns the numbers to fields by where they sit on the console:
//   top row:    incline (left) · speed (right)
//   bottom row: time · calories · distance or vertical climb (left to right)
// Returns {incline, speed, time (s), cals, climb (m) | dist (km), raw:[...], conf} or null.
(function () {
  const W = 1400; // working size of the photo's long side
  const SEG = { "1111110": "0", "0110000": "1", "1101101": "2", "1111001": "3", "0110011": "4", "1011011": "5", "1011111": "6", "1110000": "7", "1111111": "8", "1111011": "9", "1110010": "7", "0011111": "6", "1110011": "9" };

  function load(blob) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { URL.revokeObjectURL(u); res(im); };
      im.onerror = e => { URL.revokeObjectURL(u); rej(e); };
      im.src = u;
    });
  }

  // Lit green LED pixels: much greener than red and blue. The cut adapts to the photo's exposure.
  function litMask(d, n) {
    const e = new Uint8Array(n), hist = new Uint32Array(256);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const r = d[p], g = d[p + 1], b = d[p + 2], v = g > 45 ? Math.max(0, g - Math.max(r, b)) : 0;
      e[i] = v; hist[v]++;
    }
    let c = 0, top = 255; const want = n * 0.002;
    for (let v = 255; v > 0; v--) { c += hist[v]; if (c >= want) { top = v; break; } }
    const t = Math.max(16, top * 0.3), m = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (e[i] > t) m[i] = 1;
    return m;
  }

  function dilate(m, w, h, r) {
    const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { let run = -1e9; for (let x = 0; x < w; x++) { if (m[y * w + x]) run = x; if (x - run <= r) t[y * w + x] = 1; } run = 1e9; for (let x = w - 1; x >= 0; x--) { if (m[y * w + x]) run = x; if (run - x <= r) t[y * w + x] = 1; } }
    for (let x = 0; x < w; x++) { let run = -1e9; for (let y = 0; y < h; y++) { if (t[y * w + x]) run = y; if (y - run <= r) o[y * w + x] = 1; } run = 1e9; for (let y = h - 1; y >= 0; y--) { if (t[y * w + x]) run = y; if (run - y <= r) o[y * w + x] = 1; } }
    return o;
  }

  // Connected components (8-way); bounding box and pixel count of the original mask inside.
  function comps(m, orig, w, h) {
    const lab = new Int32Array(w * h), out = [], st = [];
    let n = 0;
    for (let i = 0; i < w * h; i++) {
      if (!m[i] || lab[i]) continue;
      n++; lab[i] = n; st.push(i);
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, c = 0;
      while (st.length) {
        const j = st.pop(), x = j % w, y = (j / w) | 0;
        if (orig[j]) { c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const k = yy * w + xx; if (m[k] && !lab[k]) { lab[k] = n; st.push(k); }
        }
      }
      if (c > 4) out.push({ x0, y0, x1: x1 + 1, y1: y1 + 1, c, w: x1 + 1 - x0, h: y1 + 1 - y0, cx: (x0 + x1 + 1) / 2, cy: (y0 + y1 + 1) / 2 });
    }
    return out;
  }

  // Read one glyph box from the mask: returns a digit, "M" or null.
  function glyph(mk, w, g, H) {
    if (g.w < H * 0.36) return { t: "1", q: 1 };
    const frac = (fx0, fx1, fy0, fy1) => {
      let s = 0, n = 0;
      for (let y = Math.round(g.y0 + fy0 * g.h); y < Math.round(g.y0 + fy1 * g.h); y++) {
        const sh = Math.round(g.sl * (g.cy - y)); // back to photo x from the unslanted frame
        for (let x = Math.round(g.x0 + fx0 * g.w); x < Math.round(g.x0 + fx1 * g.w); x++) { const xx = x + sh; if (xx >= 0 && xx < w) { s += mk[y * w + xx]; n++; } }
      }
      return n ? s / n : 0;
    };
    // a b c d e f g
    const f = [frac(.25, .75, 0, .14), frac(.74, 1, .14, .42), frac(.74, 1, .58, .86), frac(.25, .75, .86, 1), frac(0, .26, .58, .86), frac(0, .26, .14, .42), frac(.25, .75, .43, .57)];
    const mx = Math.max(...f), cut = mx * .4, key = f.map(v => v > cut ? 1 : 0).join("");
    const q = Math.min(1, Math.min(...f.map(v => Math.abs(v - cut))) / (mx || 1) * 4);
    if (SEG[key]) return { t: SEG[key], q };
    // "M": wide, three vertical strokes, nothing in the middle band at the edges' tops only
    const mid = frac(.4, .6, .1, .5);
    if (g.w > H * .55 && f[1] > cut && f[5] > cut && f[2] > cut && f[4] > cut && f[3] < cut && f[6] < cut) return { t: mid > cut * .6 ? "M" : "0", q: .5 };
    return null;
  }

  function slant(mk, w, g) {
    // pick the shear that makes the vertical strokes sharpest
    let best = 0, bs = -1;
    for (let s = -0.05; s <= 0.3; s += 0.025) {
      const cl = {}; let sc = 0;
      for (let y = g.y0; y < g.y1; y++) { const dx = Math.round(s * (g.cy - y)); for (let x = g.x0 - 6; x < g.x1 + 6; x++) if (x >= 0 && x < w && mk[y * w + x]) { const k = x - dx; cl[k] = (cl[k] || 0) + 1; } }
      for (const k in cl) sc += cl[k] * cl[k];
      if (sc > bs) { bs = sc; best = s; }
    }
    return best;
  }

  function readConsole(mk, w, h) {
    const segs = comps(mk, mk, w, h);
    const vert = segs.filter(c => c.h > 6 && c.h > c.w * 1.8).map(c => c.h).sort((a, b) => a - b);
    if (vert.length < 3) return null;
    const H = vert[Math.floor(vert.length * 0.6)] * 2.1; // digit height ≈ two vertical segments
    // whole numbers: merge segments closer than about a third of a digit
    const groups = comps(dilate(mk, w, h, Math.max(2, Math.round(H * 0.3))), mk, w, h)
      .filter(c => c.h > H * 0.6 && c.h < H * 2.4 && c.w < w * 0.4);
    const out = [];
    for (const g0 of groups) {
      // the digit band: only real segments count, so indicator lights next to the number don't stretch it
      const inG = segs.filter(c => c.cx >= g0.x0 && c.cx <= g0.x1 && c.cy >= g0.y0 && c.cy <= g0.y1);
      const big = inG.filter(c => Math.max(c.w, c.h) > H * 0.3);
      const n = { x0: Math.min(...big.map(c => c.x0)), x1: Math.max(...big.map(c => c.x1)), y0: Math.min(...big.map(c => c.y0)), y1: Math.max(...big.map(c => c.y1)) };
      n.cy = (n.y0 + n.y1) / 2;
      if (n.y1 - n.y0 < H * 0.6) continue;
      const box = { x0: n.x0 - Math.round(H * 0.15), x1: n.x1 + Math.round(H * 0.15), y0: n.y0, y1: n.y1, cy: n.cy };
      const sl = slant(mk, w, box), bh = box.y1 - box.y0;
      // column profile after undoing the slant, split on empty columns
      const X0 = box.x0 - Math.ceil(Math.abs(sl) * bh), X1 = box.x1 + Math.ceil(Math.abs(sl) * bh);
      const col = new Map();
      for (let y = box.y0; y < box.y1; y++) { const dx = Math.round(sl * (box.cy - y)); for (let x = box.x0; x < box.x1; x++) if (mk[y * w + x]) { const k = x - dx; let e = col.get(k); if (!e) col.set(k, e = [1e9, -1]); if (y < e[0]) e[0] = y; if (y > e[1]) e[1] = y; } }
      const runs = [];
      for (let x = X0; x <= X1; x++) { const e = col.get(x); if (!e) continue; const r = runs[runs.length - 1]; if (r && x - r.x1 <= 1) { r.x1 = x + 1; r.y0 = Math.min(r.y0, e[0]); r.y1 = Math.max(r.y1, e[1] + 1); } else runs.push({ x0: x, x1: x + 1, y0: e[0], y1: e[1] + 1 }); }
      // a colon or point can touch its neighbours: cut runs wider than one digit into digit, middle, digit
      {
        const ws = runs.map(r => r.x1 - r.x0).filter(v => v > bh * 0.45 && v < bh * 0.95).sort((a, b) => a - b);
        const dw = ws.length ? ws[ws.length >> 1] : bh * 0.68;
        for (let i = 0; i < runs.length; i++) {
          const r = runs[i], rw = r.x1 - r.x0;
          if (rw > dw * 1.6 && rw < dw * 2.8) {
            const L = { x0: r.x0, x1: r.x0 + dw, y0: r.y0, y1: r.y1 }, R = { x0: r.x1 - dw, x1: r.x1, y0: r.y0, y1: r.y1 }, parts = [L];
            if (R.x0 - L.x1 > 2) {
              const M = { x0: L.x1 + 1, x1: R.x0 - 1, y0: 1e9, y1: -1 };
              for (let y = box.y0; y < box.y1; y++) { const dx = Math.round(sl * (box.cy - y)); for (let x = M.x0; x < M.x1; x++) { const xx = x + dx; if (xx >= 0 && xx < w && mk[y * w + xx]) { M.y0 = Math.min(M.y0, y); M.y1 = Math.max(M.y1, y + 1); } } }
              if (M.y1 > 0) { const top = M.y0 < box.y0 + bh * 0.55, low = M.y1 > box.y0 + bh * 0.8; M.sym = top && !low ? ":" : top && low ? ":" : "."; parts.push(M); }
            }
            parts.push(R);
            runs.splice(i, 1, ...parts); i += parts.length - 1;
          }
        }
      }
      // strokes of one wide letter (the "M" after a vertical climb) sit closer together than digits do
      for (let i = runs.length - 1; i > 0; i--) {
        const a = runs[i - 1], b = runs[i];
        if (a.x1 - a.x0 < bh * 0.3 && b.x1 - b.x0 < bh * 0.3 && b.x0 - a.x1 < bh * 0.22 && a.y1 - a.y0 > bh * 0.6 && b.y1 - b.y0 > bh * 0.6) { a.x1 = b.x1; a.y0 = Math.min(a.y0, b.y0); a.y1 = Math.max(a.y1, b.y1); a.m = true; runs.splice(i, 1); }
      }
      let txt = "", q = 1, bad = false;
      for (let i = 0; i < runs.length; i++) {
        if (runs[i].m) { txt += "M"; continue; }
        if (runs[i].sym) { if (!txt.endsWith(runs[i].sym)) txt += runs[i].sym; continue; }
        const r = runs[i], rh = r.y1 - r.y0, rw = r.x1 - r.x0;
        if (rh < bh * 0.45) { // a dot: decimal point (low) or part of a colon (two dots)
          const low = r.y0 > box.y0 + bh * 0.65;
          if (!low && rh > bh * 0.05) { if (!txt.endsWith(":")) txt += ":"; } else if (low) txt += ".";
          continue;
        }
        if (rw < 2) continue;
        if (rw < bh * 0.3) { // narrow: a "1", or a colon whose two dots line up
          let rows = 0; for (let y = r.y0; y < r.y1; y++) { const dx = Math.round(sl * (box.cy - y)); for (let x = r.x0; x < r.x1; x++) { const xx = x + dx; if (xx >= 0 && xx < w && mk[y * w + xx]) { rows++; break; } } }
          if (rows < rh * 0.55) { if (!txt.endsWith(":")) txt += ":"; continue; }
        }
        // a glyph: sample its segments in the unslanted frame (x shifted back per row)
        const g = { x0: r.x0, x1: r.x1, y0: box.y0, y1: box.y1, w: rw, h: bh, cy: box.cy };
        const res = glyph(mk, w, { ...g, sl }, bh);
        if (!res) { bad = true; txt += "?"; } else { txt += res.t; q = Math.min(q, res.q); }
      }
      txt = txt.replace(/^[:.]+|[:.]+$/g, "");
      if (!txt || (bad && txt.replace(/[?:.]/g, "").length < 2)) continue;
      out.push({ txt, q: bad ? 0 : q, x: (n.x0 + n.x1) / 2, y: n.cy, x0: n.x0, x1: n.x1 });
    }
    return { nums: out, H, dbg: groups };
  }

  // Put numbers into fields by position: two rows, top = incline, speed; bottom = time, cals, distance.
  function assign(nums, w) {
    if (!nums.length) return null;
    const ys = nums.map(n => n.y).sort((a, b) => a - b), gap = [];
    for (let i = 1; i < ys.length; i++) gap.push([ys[i] - ys[i - 1], i]);
    const res = { raw: nums.map(n => n.txt), conf: 1 };
    let top = [], bot = nums;
    if (gap.length) {
      const [g, i] = gap.sort((a, b) => b[0] - a[0])[0];
      if (g > 40) { const cut = ys[i]; top = nums.filter(n => n.y < cut); bot = nums.filter(n => n.y >= cut); }
    }
    top.sort((a, b) => a.x - b.x); bot.sort((a, b) => a.x - b.x);
    const fl = t => { if (/\?/.test(t)) return null; const v = parseFloat(t.replace(/[^0-9.]/g, "")); return isFinite(v) ? v : null; };
    const dec1 = t => /\?/.test(t) ? null : /\./.test(t) ? fl(t) : (fl(t) != null ? fl(t) / 10 : null); // 16.0 can lose its point
    const conf = n => { res.conf = Math.min(res.conf, n.q); };
    const mid = bot.length ? (Math.min(...bot.map(n => n.x0)) + Math.max(...bot.map(n => n.x1))) / 2 : w / 2;
    const tl = top.filter(n => n.x < mid), tr = top.filter(n => n.x >= mid);
    if (tl.length) { const a = tl[0]; res.incline = dec1(a.txt); conf(a); }
    if (tr.length) { const b = tr[tr.length - 1]; res.speed = dec1(b.txt); conf(b); }
    for (const n of bot) {
      const t = n.txt;
      if (res.time == null && /:/.test(t)) { const [m, s] = t.split(":"); const v = parseInt(m, 10) * 60 + parseInt(s, 10); if (isFinite(v)) { res.time = v; conf(n); continue; } }
      if (/M$/.test(t)) { res.climb = fl(t); conf(n); continue; }
      if (res.time == null && /^\d{3,4}$/.test(t) && n === bot[0]) { const v = parseInt(t.slice(0, -2), 10) * 60 + parseInt(t.slice(-2), 10); res.time = v; conf(n); continue; }
      if (res.cals == null && /^\d+$/.test(t)) { res.cals = parseInt(t, 10); conf(n); continue; }
      if (/\./.test(t) && res.dist == null) { res.dist = fl(t); conf(n); }
    }
    return res;
  }

  const ok = r => (r.time >= 60 && r.time <= 3600 ? 1 : 0) + (r.incline >= 0 && r.incline <= 20 ? 1 : 0) + (r.cals >= 5 && r.cals <= 1500 ? 1 : 0) + ((r.climb >= 5 && r.climb <= 600) || (r.dist > 0.05 && r.dist < 15) ? 1 : 0) + (r.speed >= 0 && r.speed <= 25 ? .5 : 0);

  async function readTreadmill(blob) {
    const im = await load(blob);
    const k = W / Math.max(im.width, im.height), sw = Math.round(im.width * k), sh = Math.round(im.height * k);
    const cv = document.createElement("canvas"); cv.width = sw; cv.height = sh;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    let best = null;
    // the phone is rarely held square to the console: try a few small turns and keep the best reading
    for (const deg of [0, -3, 3, -6, 6, -9, 9]) {
      cx.save(); cx.fillStyle = "#000"; cx.fillRect(0, 0, sw, sh); cx.translate(sw / 2, sh / 2); cx.rotate(deg * Math.PI / 180); cx.drawImage(im, -sw / 2, -sh / 2, sw, sh); cx.restore();
      const d = cx.getImageData(0, 0, sw, sh).data;
      const mk = litMask(d, sw * sh), r = readConsole(mk, sw, sh);
      const a = r && r.nums.length ? assign(r.nums, sw) : null;
      if (!a) continue;
      a.score = ok(a) + a.conf * 0.4; a.deg = deg;
      if (!best || a.score > best.score) best = a;
      if (window.KB_TM_DEBUG && deg === 0) { const o = cx.createImageData(sw, sh); for (let i = 0; i < sw * sh; i++) { o.data[i * 4 + 1] = mk[i] * 255; o.data[i * 4 + 3] = 255; } cx.putImageData(o, 0, 0); cx.strokeStyle = "red"; (r ? r.dbg || [] : []).forEach(c => cx.strokeRect(c.x0, c.y0, c.w, c.h)); window.KB_TM_DEBUG = cv.toDataURL("image/png"); window.KB_TM_R = JSON.stringify(r && r.nums); }
      if (best.score >= 4.3) break;
    }
    if (!best || best.score < 1) return null;
    for (const k in best) if (best[k] == null) delete best[k];
    // keep only values that make sense for a treadmill warm-up
    if (!(best.time >= 60 && best.time <= 3600)) delete best.time;
    if (!(best.incline >= 0 && best.incline <= 20)) delete best.incline;
    if (!(best.cals >= 5 && best.cals <= 1500)) delete best.cals;
    if (!(best.climb >= 5 && best.climb <= 600)) delete best.climb;
    if (!(best.dist > 0.05 && best.dist < 15)) delete best.dist;
    if (!(best.speed > 0 && best.speed <= 25)) delete best.speed; // 0.0 once the belt stops
    return best;
  }

  window.kbReadTreadmill = readTreadmill;
})();
