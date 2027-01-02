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

  // ---- Kevin's scale: the digits always sit in the same places on the display, so straighten the display
  // (four fitted edges, so a tilted phone is fine) and look at each segment where it should be. ----
  const PW = 320, PH = 155; // straightened display, 2:1

  // Fit a line to each edge of a display blob and return its four corners (works for a tilted, not just turned, display).
  function corners(px, w, b) {
    const ca = Math.cos(b.a), sa = Math.sin(b.a), L = b.u1 - b.u0, S = b.v1 - b.v0, n = 40;
    const top = new Array(n).fill(1e9), bot = new Array(n).fill(-1e9), lef = new Array(n).fill(1e9), rig = new Array(n).fill(-1e9);
    for (const j of px) {
      const dx = j % w - b.cx, dy = ((j / w) | 0) - b.cy, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
      const i = Math.floor((u - b.u0) / L * n), k = Math.floor((v - b.v0) / S * n);
      if (i >= 0 && i < n) { if (v < top[i]) top[i] = v; if (v > bot[i]) bot[i] = v; }
      if (k >= 0 && k < n) { if (u < lef[k]) lef[k] = u; if (u > rig[k]) rig[k] = u; }
    }
    // Median-of-slopes line through the middle 70% of an edge: rounded corners and a stray reflection don't pull it.
    const line = (arr, lo, len) => {
      const P = []; for (let i = Math.round(n * 0.15); i < n * 0.85; i++) if (Math.abs(arr[i]) < 1e8) P.push([lo + (i + 0.5) / n * len, arr[i]]);
      if (P.length < 8) return null;
      const med = q => q.sort((x, y) => x - y)[q.length >> 1], sl = [];
      for (let i = 0; i < P.length; i++) for (let j = i + 5; j < P.length; j++) sl.push((P[j][1] - P[i][1]) / (P[j][0] - P[i][0]));
      const m = med(sl); return [m, med(P.map(q => q[1] - m * q[0]))];
    };
    const T = line(top, b.u0, L), B = line(bot, b.u0, L), E = line(lef, b.v0, S), R = line(rig, b.v0, S);
    if (!T || !B || !E || !R) return null;
    const x = (h, v) => { const V = (h[0] * v[1] + h[1]) / (1 - h[0] * v[0]), U = v[0] * V + v[1]; return [b.cx + U * ca - V * sa, b.cy + U * sa + V * ca]; };
    return [x(T, E), x(T, R), x(B, R), x(B, E)];
  }

  // Straighten the display to PW x PH through a perspective map; k scales mask pixels up to photo pixels.
  function rectify(src, sw, sh, q, k) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q.map(p => [(p[0] + 0.5) * k, (p[1] + 0.5) * k]);
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1; if (!den) return null;
    const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
    const out = new Float32Array(PW * PH);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      let s = 0; // 2x2 samples per pixel: large displays don't alias
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const u = (x + ox) / PW, v = (y + oy) / PH, z = g * u + h * v + 1;
        const X = Math.min(sw - 1, Math.max(0, ((a * u + b * v + x0) / z) | 0)), Y = Math.min(sh - 1, Math.max(0, ((d * u + e * v + y0) / z) | 0)), p = (Y * sw + X) * 4;
        s += src[p] * 0.15 + src[p + 1] * 0.35 + src[p + 2] * 0.5;
      }
      out[y * PW + x] = s / 4;
    }
    return out;
  }

  const integral = im => {
    const I = new Float64Array((PW + 1) * (PH + 1));
    for (let y = 0; y < PH; y++) { let r = 0; for (let x = 0; x < PW; x++) { r += im[y * PW + x]; I[(y + 1) * (PW + 1) + x + 1] = I[y * (PW + 1) + x + 1] + r; } }
    return (xa, ya, xb, yb) => {
      xa = Math.max(0, Math.min(PW - 1, Math.round(xa))); xb = Math.max(xa + 1, Math.min(PW, Math.round(xb)));
      ya = Math.max(0, Math.min(PH - 1, Math.round(ya))); yb = Math.max(ya + 1, Math.min(PH, Math.round(yb)));
      const W1 = PW + 1; return (I[yb * W1 + xb] - I[ya * W1 + xb] - I[yb * W1 + xa] + I[ya * W1 + xa]) / ((xb - xa) * (yb - ya));
    };
  };
  // How much darker each pixel is than the backlight around it, so shading and glare across the display cancel out.
  function darkness(im) {
    const m1 = integral(im), up = new Float32Array(PW * PH), R = 22;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const m = m1(x - R, y - R, x + R, y + R), v = im[y * PW + x]; up[y * PW + x] = v > m ? v : m; }
    const m2 = integral(up), d = new Float32Array(PW * PH);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) d[y * PW + x] = Math.max(0, m2(x - R, y - R, x + R, y + R) - im[y * PW + x]);
    return d;
  }

  // Boxes [x0,y0,x1,y1] on the straightened display, x measured from the digit's right-hand stroke. Order a b c d e f g, then the two holes.
  const BOX = [[-20, 22, -5, 29], [-3.5, 34, 3.5, 68], [-7.5, 92, -0.5, 126], [-25, 133, -10, 140], [-36.5, 92, -29.5, 126], [-33.5, 34, -26.5, 68], [-23, 78, -9, 85],
    [-20, 40, -10, 66], [-23, 96, -13, 122]];
  const DX = 106.5, PITCH = 59.8; // first digit's right-hand stroke, and the step to the next digit
  const GLY = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110010", "1111111", "1111011"].map(k => [...k].map(Number));
  const GLX = [...GLY.map((g, n) => [g, n]), [[1, 1, 1, 0, 0, 0, 0], 7]];

  function readLayout(im) {
    const box = integral(darkness(im)), cx = PW / 2, cy = PH / 2;
    let best = null;
    const segs = (k, dx, dy, zx, zy) => BOX.map(b => box(cx + (DX + k * PITCH + b[0] - cx) * zx + dx, cy + (b[1] - cy) * zy + dy, cx + (DX + k * PITCH + b[2] - cx) * zx + dx, cy + (b[3] - cy) * zy + dy));
    const score = f => { let b = -1e9; for (const [g] of GLX) { let on = 0, off = f[7] + f[8], n = 0; for (let i = 0; i < 7; i++) if (g[i]) { on += f[i]; n++; } else off += f[i]; const s = on / n - off / (9 - n) + on * 0.04; if (s > b) b = s; } return b; };
    const tryAt = (dx, dy, zx, zy) => { let s = 0; for (let k = 0; k < 3; k++) s += score(segs(k, dx, dy, zx, zy)); s -= (Math.abs(dx) + Math.abs(dy)) * 0.05; if (!best || s > best.s) best = { s, dx, dy, zx, zy }; };
    for (const zx of [0.93, 1, 1.07]) for (const zy of [0.92, 1, 1.08]) for (let dx = -16; dx <= 16; dx += 2) for (let dy = -12; dy <= 12; dy += 2) tryAt(dx, dy, zx, zy);
    const c = best;
    for (const zx of [-0.03, 0, 0.03]) for (const zy of [-0.03, 0, 0.03]) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) tryAt(c.dx + dx, c.dy + dy, c.zx + zx, c.zy + zy);
    const { dx, dy, zx, zy } = best, F = [0, 1, 2].map(k => segs(k, dx, dy, zx, zy));
    // Full segment darkness = the typical value of the darker segments; below that the display is too faint to trust.
    const all = F.flatMap(f => f.slice(0, 7)).sort((a, b) => b - a), C = all[4];
    if (C < 12) return null;
    let conf = 1, txt = "";
    for (const f of F) {
      if (Math.max(f[7], f[8]) > C * 0.5) return null; // the middle of a digit must be clear
      const key = f.slice(0, 7).map(v => (v > C * 0.5 ? 1 : 0)), hit = GLX.find(([g]) => g.every((v, i) => v === key[i]));
      if (!hit) return null;
      txt += hit[1]; conf = Math.min(conf, ...f.slice(0, 7).map(v => Math.abs(v / C - 0.5) * 2));
    }
    const lead = segs(-1, dx, dy, zx, zy); if (Math.min(lead[1], lead[2]) > C * 0.5) txt = "1" + txt;
    // Which way up: the "kg" sits bottom right and the decimal point low before the last digit. Upside down they'd be top left.
    const at = (x0, y0, x1, y1) => box(cx + (x0 - cx) * zx + dx, cy + (y0 - cy) * zy + dy, cx + (x1 - cx) * zx + dx, cy + (y1 - cy) * zy + dy);
    const up = (at(284, 112, 308, 138) - at(PW - 308, PH - 138, PW - 284, PH - 112)) * 2 + at(175, 128, 182, 136) - at(PW - 182, PH - 136, PW - 175, PH - 128);
    const v = parseInt(txt, 10) / 10;
    if (!(v >= 25 && v <= 300)) return null;
    return { kg: v, conf, txt, up: up / C };
  }

  // Bright pixels, whatever their colour: finds the display when the photo's white balance washes the blue out.
  function brightMask(d, w, h, t) {
    const m = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < w * h; i++, p += 4) if (d[p] * 0.2 + d[p + 1] * 0.5 + d[p + 2] * 0.3 > t) m[i] = 1;
    return m;
  }

  async function readScaleDigits(blob) {
    const im = await load(blob);
    const k = Math.min(1, W / Math.max(im.width, im.height)), sw = Math.round(im.width * k), sh = Math.round(im.height * k);
    const cv = document.createElement("canvas"); cv.width = sw; cv.height = sh;
    const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(im, 0, 0, sw, sh);
    const src = cx.getImageData(0, 0, sw, sh).data;
    // The display is looked for on a half-size copy, then read from the full one.
    const hk = Math.min(1, 1000 / Math.max(sw, sh)), hw = Math.round(sw * hk), hh = Math.round(sh * hk);
    const hc = document.createElement("canvas"); hc.width = hw; hc.height = hh;
    const hx = hc.getContext("2d", { willReadFrequently: true }); hx.drawImage(cv, 0, 0, hw, hh);
    const half = hx.getImageData(0, 0, hw, hh).data;
    const reads = [];
    for (const mask of [() => litMask(half, hw, hh), ...[110, 85, 140, 170].map(t => () => brightMask(half, hw, hh, t))]) {
      const found = blobs(mask(), hw, hh, hw * hh * 0.0008).filter(px => px.length < hw * hh * 0.25)
        .map(px => ({ px, b: orientedBox(px, hw) }))
        .filter(({ b }) => { const L = b.u1 - b.u0, S = b.v1 - b.v0; return S > 10 && L / S > 1.5 && L / S < 3 && b.fill > 0.6; })
        .sort((p, q) => q.px.length - p.px.length).slice(0, 4);
      for (const { px, b } of found) {
        const q = corners(px, hw, b); if (!q) continue;
        for (const c of [q, [q[2], q[3], q[0], q[1]]]) { const f = rectify(src, sw, sh, c, 1 / hk), r = f && readLayout(f); if (r && r.up > 0) reads.push(r); }
      }
      if (reads.some(r => r.conf >= 0.3)) break;
    }
    reads.sort((a, b) => b.conf - a.conf);
    if (reads.length && reads[0].conf >= 0.15) return reads[0];
    // Any other lit seven-segment scale: the general reader.
    const cands = blobs(litMask(src, sw, sh), sw, sh, sw * sh * 0.0008)
      .map(px => orientedBox(px, sw))
      .filter(b => { const L = b.u1 - b.u0, S = b.v1 - b.v0; return S > 8 && L / S > 1.3 && L / S < 4.5 && b.fill > 0.5; })
      .sort((p, q) => (q.u1 - q.u0) * (q.v1 - q.v0) - (p.u1 - p.u0) * (p.v1 - p.v0))
      .slice(0, 3);
    const gen = [];
    for (const b of cands) for (const flip of [false, true]) {
      const r = readDisplay(crop(src, sw, sh, b, flip, 90));
      if (r) gen.push(r);
    }
    gen.sort((a, b) => b.conf - a.conf);
    return gen[0] || null;
  }

  window.kbReadDigits = readScaleDigits;
})();

// --- Beam (balance) scale picker: tap the big weight (tens), slide the fine weight (0-9.9) ---
const beamUI=(w,x)=>{const open=S.wbeam===w;if(!open)return `<button class="btn g sm wbt" data-a="wbeam" data-w="${w}">Gym beam scale</button>`;
  const kg=+x.kg||+wBase(w)||90,co=Math.min(180,Math.max(0,Math.floor(kg/10)*10)),fi=Math.round((kg-co)*10)/10;
  const cs=[];for(let c=Math.max(0,co-30);c<=Math.min(180,co+30);c+=10)cs.push(c);
  return `<div class="wbm"><div class="wbh"><small>Big weight</small><button class="btn g sm" data-a="wbeam" data-w="${w}">Done</button></div>
  <div class="wbc">${cs.map(c=>`<button class="nch ${c===co&&x.kg?"on":""}" data-a="wbco" data-w="${w}" data-c="${c}">${c}</button>`).join("")}</div>
  <small>Small weight <b class="dot" data-wfv="${w}">+${fi.toFixed(1)}</b></small>
  <input type="range" min="0" max="9.9" step="0.1" value="${fi}" data-wf="${w}" data-c="${co}" aria-label="Small weight, kg"></div>`};
Object.assign(acts,{
  wbeam:d=>{S.wbeam=S.wbeam===d.w?null:d.w;redraw()},
  wbco:d=>{const x=S.act.weigh[d.w],kg=+x.kg||0,fi=x.kg?Math.round((kg-Math.floor(kg/10)*10)*10)/10:0;x.kg=Math.round((+d.c+fi)*10)/10;x.read=false;saveDraft();redraw()},
});
document.addEventListener("input",e=>{const r=e.target.closest?.("[data-wf]");if(!r||!S.act)return;const w=r.dataset.wf,x=S.act.weigh[w],v=Math.round((+r.dataset.c+ +r.value)*10)/10;
  x.kg=v;x.read=false;const l=document.querySelector(`[data-wfv="${w}"]`);if(l)l.textContent="+"+(+r.value).toFixed(1);const i=document.querySelector(`[data-wk="${w}"]`);if(i)i.value=v});
document.addEventListener("change",e=>{if(e.target.closest?.("[data-wf]")&&S.act){saveDraft();redraw()}});
(()=>{const st=document.createElement("style");st.textContent=`
.wbt{margin-top:10px}
.wbm{margin-top:12px;display:flex;flex-direction:column;gap:8px}
.wbh{display:flex;align-items:center;justify-content:space-between}
.wbc{display:flex;gap:6px;flex-wrap:wrap}.wbc .nch{min-width:52px}
.wbm input[type=range]{width:100%;accent-color:var(--act)}
.wbm b.dot{font-size:16px;margin-left:6px;color:var(--ink)}`;document.head.appendChild(st)})();
