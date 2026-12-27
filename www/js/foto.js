/* Fotoğraftan tahtaya: kâğıda ya da beyaz tahtaya çizilmiş dizilişin fotoğrafı telefonda okunur, oyuncular tahtaya dizilir.
 * Görüntü telefondan çıkmaz ve kaydedilmez. Yuvarlaklar bizim takım, çarpılar rakip olur; çarpı yoksa iki kalem rengi iki takım sayılır.
 * Okuma kesin değildir: hoca sahanın köşelerini ve bulunanları onaylar. G saf işlevdir (node ile denenir): görüntü { w, h, d: RGBA }. */
(root => {
  'use strict';
  const T = root.bttCore || require('./core.js');
  const PPM = 9; // düzeltilmiş görüntüde metre başına nokta

  /** Dört köşeyi birim kareye taşıyan dönüşüm (u, v 0-1 → fotoğraf noktası). Köşeler: sol üst, sağ üst, sağ alt, sol alt. */
  function quad(c) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = c, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, z = dx1 * dy2 - dx2 * dy1 || 1e-9;
    const g = (sx * dy2 - dx2 * sy) / z, h = (dx1 * sy - sx * dy1) / z, a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
    return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (d * u + e * v + y0) / w]; };
  }
  /** Sahanın düz, kuş bakışı görüntüsü. */
  function warp(im, corners, W, H) {
    const o = new Uint8ClampedArray(W * H * 4), f = quad(corners);
    for (let y = 0, k = 0; y < H; y++)
      for (let x = 0; x < W; x++, k += 4) {
        const [px, py] = f((x + 0.5) / W, (y + 0.5) / H), qx = Math.max(0, Math.min(im.w - 1.001, px - 0.5)), qy = Math.max(0, Math.min(im.h - 1.001, py - 0.5)), ix = qx | 0, iy = qy | 0, ax = qx - ix, ay = qy - iy, i = (iy * im.w + ix) * 4, r = ix + 1 < im.w ? 4 : 0, b = iy + 1 < im.h ? im.w * 4 : 0;
        for (let c = 0; c < 3; c++) o[k + c] = (im.d[i + c] * (1 - ax) + im.d[i + r + c] * ax) * (1 - ay) + (im.d[i + b + c] * (1 - ax) + im.d[i + b + r + c] * ax) * ay;
        o[k + 3] = 255;
      }
    return { w: W, h: H, d: o };
  }
  /** Kalem izi: çevresinin ortalamasından belirgin koyu, açık (yeşil zeminde beyaz) ya da başka renkli noktalar. Işık ve gölge farkı ortalamayla düşer. */
  function ink(im, R) {
    const { w, h, d } = im, S = [0, 1, 2].map(() => new Float64Array((w + 1) * (h + 1))), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { const s = [0, 0, 0]; for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { s[c] += d[(y * w + x) * 4 + c]; S[c][(y + 1) * (w + 1) + x + 1] = S[c][y * (w + 1) + x + 1] + s[c]; } }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1), n = (x1 - x0) * (y1 - y0), i = (y * w + x) * 4, a = [0, 0, 0];
        for (let c = 0; c < 3; c++) { const s = S[c], W1 = w + 1; a[c] = d[i + c] - (s[y1 * W1 + x1] - s[y0 * W1 + x1] - s[y1 * W1 + x0] + s[y0 * W1 + x0]) / n; }
        const l = (a[0] + a[1] + a[2]) / 3, ch = Math.max(Math.abs(a[0] - l), Math.abs(a[1] - l), Math.abs(a[2] - l));
        if (l < -26 || l > 48 || ch > 26) m[y * w + x] = 1;
      }
    return m;
  }
  /** Bağlı parçalar: her parçanın sınırı, alanı ve noktaları. want: hangi değer aranır. */
  function parts(m, w, h, want, eight) {
    const seen = new Uint8Array(w * h), out = [], st = new Int32Array(w * h);
    for (let s = 0; s < w * h; s++) {
      if (seen[s] || m[s] !== want) continue;
      let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; const px = []; st[n++] = s; seen[s] = 1;
      while (n) {
        const p = st[--n], x = p % w, y = (p / w) | 0; px.push(p); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if ((!dx && !dy) || (!eight && dx && dy)) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (!seen[q] && m[q] === want) { seen[q] = 1; st[n++] = q; } }
      }
      out.push({ x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, n: px.length, px });
    }
    return out;
  }
  const mid = p => [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2];
  /** Kalemin rengi: verilen noktaların en doygun yarısının ortalaması. */
  function tone(im, px) {
    const l = px.map(p => { const i = p * 4, r = im.d[i], g = im.d[i + 1], b = im.d[i + 2]; return [Math.max(r, g, b) - Math.min(r, g, b), r, g, b]; }).sort((a, b) => b[0] - a[0]), k = Math.max(1, l.length >> 1), s = [0, 0, 0]; for (let i = 0; i < k; i++) for (let c = 0; c < 3; c++) s[c] += l[i][c + 1] / k; return s;
  }

  /** Düz görüntüdeki işaretler: { x, y (0-1), k: 'o' yuvarlak | 'x' çarpı, c: renk }. m: metre başına nokta. */
  function marks(im, m = PPM) {
    const { w, h } = im, K = ink(im, Math.round(m * 7)), lo = 1.5 * m, hi = 8 * m, out = [];
    const near = (x, y, r) => out.some(o => Math.hypot(o.px - x, o.py - y) < r), add = (x, y, k, c, s) => { if (!near(x, y, Math.max(2.2 * m, s * 0.7))) out.push({ px: x, py: y, x: x / w, y: y / h, k, c, s }); };
    // Küçük kopuklukları kapat: elle çizilen yuvarlağın ucu çoğu zaman birleşmez.
    const thick = r => { const o = K.slice(); for (let y = r; y < h - r; y++) for (let x = r; x < w - r; x++) if (K[y * w + x]) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) o[(y + dy) * w + x + dx] = 1; return o; };
    const round = (p, grow) => { const W = p.w + grow, H = p.h + grow; return W >= lo && H >= lo && W <= hi && H <= hi && W / H > 0.58 && W / H < 1.72; };
    /** Kapalı bölge yuvarlak mı: köşeleri boş, kenar ortaları dolu olur. Ceza sahası gibi dikdörtgenler elenir. */
    const disc = p => {
      const [cx, cy] = mid(p), a = p.w / 2, b = p.h / 2, set = new Set(p.px); let inn = 0, cor = 0, all = 0, edge = 0;
      for (const q of p.px) { const x = (q % w - cx) / a, y = (((q / w) | 0) - cy) / b, r = Math.hypot(x, y); if (r <= 1.06) inn++; else cor++; }
      for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * Math.PI, x = Math.round(cx + Math.cos(t) * a * 0.86), y = Math.round(cy + Math.sin(t) * b * 0.86); all++; if (set.has(y * w + x)) edge++; }
      return cor < inn * 0.07 && edge / all > 0.7;
    };
    // 1) Boş yuvarlak: kalemle çevrilmiş kapalı bölge. İçindeki numara bölgeyi böler ya da deler; dış kenar yine yuvarlaktır.
    for (const r of [0, 1, 2]) {
      const Z = r ? thick(r) : K;
      for (const p of parts(Z, w, h, 0, false)) {
        if (!round(p, 2 * r) || p.x0 < 1 || p.y0 < 1 || p.x1 > w - 2 || p.y1 > h - 2 || !disc(p)) continue;
        const [x, y] = mid(p), s = Math.max(p.w, p.h) + 2 * r, rim = [];
        for (let i = 0; i < 64; i++) { const t = i / 64 * 2 * Math.PI; for (const e of [0.5, 1.5, 2.5]) { const X = Math.round(x + Math.cos(t) * (p.w / 2 + r + e)), Y = Math.round(y + Math.sin(t) * (p.h / 2 + r + e)); if (X >= 0 && Y >= 0 && X < w && Y < h && K[Y * w + X]) rim.push(Y * w + X); } }
        if (rim.length > 40) add(x, y, 'o', tone(im, rim), s);
      }
    }
    // 1b) Üstünden saha çizgisi geçen yuvarlak: çizgi içini böldüğü için kapalı bölge olarak bulunmaz, halka kalıbıyla aranır.
    const hit = (x, y) => { const X = Math.round(x), Y = Math.round(y); return X > 0 && Y > 0 && X < w - 1 && Y < h - 1 && (K[Y * w + X] || K[Y * w + X + 1] || K[Y * w + X - 1] || K[(Y + 1) * w + X] || K[(Y - 1) * w + X]) ? 1 : 0; };
    const N = 24, order = Array.from({ length: N }, (_, i) => (i * 7) % N * 2 * Math.PI / N).map(t => [Math.cos(t), Math.sin(t)]), ring = [];
    for (let R = 1.1 * m; R <= 3 * m; R += Math.max(1.5, 0.2 * m))
      for (let y = Math.ceil(R); y < h - R; y += 2) for (let x = Math.ceil(R); x < w - R; x += 2) {
        let miss = 0; for (let i = 0; i < N && miss < 4; i++) if (!hit(x + order[i][0] * R, y + order[i][1] * R)) miss++; if (miss > 3) continue;
        let inn = 0, out2 = 0; for (const [a, b] of order) { inn += hit(x + a * R * 0.6, y + b * R * 0.6); out2 += hit(x + a * R * 1.45, y + b * R * 1.45); } if (inn < N * 0.5 && out2 < N * 0.4) ring.push([N - miss - inn * 0.3, x, y, R]);
      }
    ring.sort((a, b) => b[0] - a[0]); for (const [, x, y, R] of ring) { const px = []; for (const [a, b] of order) for (const g of [-1, 0, 1]) { const q = Math.round(y + b * (R + g)) * w + Math.round(x + a * (R + g)); if (K[q]) px.push(q); } if (px.length > 20) add(x, y, 'o', tone(im, px), R * 2 + 2); }
    // 2) Dolu yuvarlak (mıknatıs, boyalı daire): ince çizgiler aşındırılınca geriye kalan parça.
    const e = Math.max(2, Math.round(m * 0.42)), F = K.slice();
    for (const p of parts(K, w, h, 0, false)) if (p.n < m * m * 2.2 && p.w < 2.2 * m && p.h < 2.2 * m) for (const q of p.px) F[q] = 1; // üstündeki numara
    const I = new Int32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += F[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    const E = new Uint8Array(w * h), side = (2 * e + 1) ** 2;
    for (let y = e; y < h - e; y++) for (let x = e; x < w - e; x++) if (I[(y + e + 1) * (w + 1) + x + e + 1] - I[(y - e) * (w + 1) + x + e + 1] - I[(y + e + 1) * (w + 1) + x - e] + I[(y - e) * (w + 1) + x - e] === side) E[y * w + x] = 1;
    for (const p of parts(E, w, h, 1, true)) if (round(p, 2 * e) && p.n > p.w * p.h * 0.55) add(...mid(p), 'o', tone(im, p.px), Math.max(p.w, p.h) + 2 * e);
    // 3) Çarpı: yuvarlak olmayan küçük parça; iki köşegeni de dolu, kenar ortaları boş.
    for (const p of parts(K, w, h, 1, true)) {
      if (p.w < 1.3 * m || p.h < 1.3 * m || p.w > hi || p.h > hi || p.w / p.h < 0.5 || p.w / p.h > 2 || p.n > p.w * p.h * 0.6) continue;
      const [cx, cy] = mid(p), on = (x, y, r = 2) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = Math.round(x) + dx, Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && K[Y * w + X]) return 1; } return 0; }, r = Math.max(2, Math.round(Math.min(p.w, p.h) * 0.11));
      let a = 0, b = 0, z = 0; for (let i = 1; i < 10; i++) { const t = i / 10; a += on(p.x0 + p.w * t, p.y0 + p.h * t, r); b += on(p.x1 - p.w * t, p.y0 + p.h * t, r); } for (const [dx, dy] of [[0, -0.4], [0, 0.4], [-0.4, 0], [0.4, 0]]) z += on(cx + dx * p.w, cy + dy * p.h, 1);
      if (a >= 8 && b >= 8 && z <= 1) add(cx, cy, 'x', tone(im, p.px), Math.max(p.w, p.h));
    }
    // 4) Saha çizgisine ya da oka değen çarpı: parça olarak ayrılmaz, kalıpla aranır. Saha çizgileri düz durduğu için köşegen koşulu onları eler.
    const at = hit, cand = [];
    for (const g of [1, 1.35, 1.8]) {
      const z = g * m; for (let y = Math.ceil(z); y < h - z; y += 2) for (let x = Math.ceil(z); x < w - z; x += 2) {
        if (!at(x, y)) continue; let n = 0; for (let i = 1; i <= 6 && n >= i * 4 - 5; i++) { const t = z * i / 6; n += at(x - t, y - t) + at(x + t, y + t) + at(x + t, y - t) + at(x - t, y + t); } if (n < 22) continue;
        let e = 0; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { let q = 0; for (const t of [0.55, 0.75, 0.95]) q += at(x + a * z * t, y + b * z * t); if (q > 1) e++; } if (e <= 2) cand.push([n - e * 1.5 + g * 0.6, x, y, z]);
      }
    }
    cand.sort((a, b) => b[0] - a[0]); for (const [, x, y, z] of cand) { const px = []; for (let i = -6; i <= 6; i++) for (const k of [1, -1]) { const q = Math.round(y + k * z * i / 6) * w + Math.round(x + z * i / 6); if (K[q]) px.push(q); } if (px.length > 6) add(x, y, 'x', tone(im, px), z * 2); }
    // Boyu öbürlerinden çok sapan parça oyuncu değildir (saha çizgisi, harf).
    if (out.length > 4) { const s = out.map(o => o.s).sort((p, q) => p - q)[out.length >> 1]; return out.filter(o => o.s > s * 0.5 && o.s < s * 1.9); }
    return out;
  }
  /** İşaretleri iki takıma ayırır. */
  function teams(l) {
    if (l.some(o => o.k === 'x') && l.some(o => o.k === 'o')) return l.map(o => ({ ...o, team: o.k === 'x' ? 'b' : 'a' }));
    const hue = o => { const s = (o.c[0] + o.c[1] + o.c[2]) / 3; return o.c.map(v => v - s); }, gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), H = l.map(hue); let best = [0, 0, 0];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const d = gap(H[i], H[j]); if (d > best[0]) best = [d, i, j]; }
    if (best[0] < 42) return l.map(o => ({ ...o, team: 'a' }));
    let c = [H[best[1]], H[best[2]]], g = []; for (let n = 0; n < 6; n++) { g = H.map(v => (gap(v, c[0]) <= gap(v, c[1]) ? 0 : 1)); c = c.map((v, k) => { const q = H.filter((_, i) => g[i] === k); return q.length ? [0, 1, 2].map(z => q.reduce((s, x) => s + x[z], 0) / q.length) : v; }); }
    if (gap(c[0], c[1]) < 36) return l.map(o => ({ ...o, team: 'a' }));
    const m = [0, 1].map(k => l.filter((_, i) => g[i] === k)).map(q => q.reduce((s, o) => s + o.y, 0) / (q.length || 1)), us = m[0] >= m[1] ? 0 : 1; // altta duran biziz
    return l.map((o, i) => ({ ...o, team: g[i] === us ? 'a' : 'b' }));
  }
  /** Fotoğrafta sahanın köşeleri: en geniş çizgi kümesinin dört ucu. Bulunamazsa fotoğrafın kenarına yakın bir çerçeve. */
  function corners(im) {
    const { w, h } = im, K = ink(im, Math.round(Math.min(w, h) / 9)), D = K.slice(), def = [[0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94]].map(([x, y]) => [x * w, y * h]);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (K[y * w + x]) D[y * w + x + 1] = D[(y + 1) * w + x] = 1;
    let b = null; for (const p of parts(D, w, h, 1, true)) if (p.w > w * 0.4 && p.h > h * 0.4 && (!b || p.w * p.h > b.w * b.h)) b = p; if (!b) return { c: def, ok: false };
    const f = [(x, y) => x + y, (x, y) => y - x, (x, y) => -x - y, (x, y) => x - y].map(g => { let q = null, v = Infinity; for (const i of b.px) { const s = g(i % w, (i / w) | 0); if (s < v) { v = s; q = [i % w, (i / w) | 0]; } } return q; });
    const c = [f[0], f[1], f[2], f[3]], area = Math.abs(c.reduce((s, p, i) => { const q = c[(i + 1) % 4]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; return area > w * h * 0.2 && area > b.w * b.h * 0.6 ? { c, ok: true } : { c: def, ok: false };
  }
  const size = (type, v) => { const [, , cw, ch] = T.PITCH[type].crop; return v ? [ch, cw] : [cw, ch]; };
  /** Köşeleri onaylanmış fotoğraftan işaretler. v: saha fotoğrafta dik duruyor. */
  function read(im, c, type, v) { const [W, H] = size(type, v), m = PPM * (type === 'futsal' ? 2.4 : 1), f = warp(im, c, Math.round(W * m), Math.round(H * m)); return { im: f, marks: teams(marks(f, type === 'futsal' ? m / 2.4 : m)) }; }
  /** İşaretlerden tahta. Dik sahada hücum yukarı, yatayda sağa doğrudur. */
  function build(l, type, v) {
    const d = T.newDoc({ type, orient: v ? 'v' : 'h' }), [cx, cy, cw, ch] = T.PITCH[type].crop, gap = 0.6;
    for (const t of ['a', 'b']) {
      const ps = l.filter(o => o.team === t).slice(0, 18).map(o => ({ x: v ? cx + (1 - o.y) * cw : cx + o.x * cw, y: v ? cy + o.x * ch : cy + o.y * ch })), own = t === 'a' ? 0 : T.PITCH[type].world === 'futsal' ? 40 : 105, mid = T.PITCH[type].world === 'futsal' ? 10 : 34;
      const g = ps.map(p => Math.hypot(p.x - own, p.y - mid)), k = g.indexOf(Math.min(...g)), gk = ps.length > 1 && g[k] < (T.PITCH[type].world === 'futsal' ? 6 : 14) ? ps[k] : null;
      ps.sort((p, q) => (q === gk) - (p === gk) || (Math.abs(p.x - own) - Math.abs(q.x - own) > 7 || Math.abs(p.x - own) - Math.abs(q.x - own) < -7 ? Math.abs(p.x - own) - Math.abs(q.x - own) : p.y - q.y));
      ps.forEach((p, i) => d.items.push({ id: T.iid(), t: 'p', team: t, gk: p === gk, no: gk ? i + 1 : i + 2, name: '', x: T.round(Math.max(cx + gap, Math.min(cx + cw - gap, p.x))), y: T.round(Math.max(cy + gap, Math.min(cy + ch - gap, p.y))), dir: null }));
    }
    return T.normalize(d);
  }
  const G = { quad, warp, ink, marks, teams, corners, read, build };
  root.bttFoto = u => {
    const { $, $$, ic, esc, toast, sheet, closeSheet, seg, on, fail, club } = u;
    const pick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none'; document.body.append(i); i.onchange = () => { const f = i.files[0]; i.remove(); if (f) load(f).then(edit).catch(fail); }; i.click(); };
    async function load(file) {
      const url = URL.createObjectURL(file); try {
        const im = await new Promise((ok, no) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => no(new Error(tr("bu_dosya_fotograf_olarak_acilamadi"))); x.src = url; }), k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
        const s = document.createElement('canvas'), z = Math.min(1, 700 / Math.max(c.width, c.height)); s.width = Math.round(c.width * z); s.height = Math.round(c.height * z); const q = s.getContext('2d', { willReadFrequently: true }); q.drawImage(c, 0, 0, s.width, s.height);
        const a = corners({ w: s.width, h: s.height, d: q.getImageData(0, 0, s.width, s.height).data });
        return { cv: c, data: { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }, c: a.c.map(p => [p[0] / z, p[1] / z]), ok: a.ok, type: 'full', v: c.height >= c.width };
      } finally { URL.revokeObjectURL(url); }
    }
    /** 1. adım: sahanın dört köşesi. */
    function edit(X) {
      const s = sheet(tr("ft_kose_baslik"), `<p class="note">${tr(X.ok ? "ft_kose_bulundu" : "ft_kose_notu")}</p><div class="ftb"><canvas data-cv></canvas></div><h4>${tr("ft_hangi_saha")}</h4>${seg('ty', [['full', tr("tam_saha")], ['half', tr("yari_saha")], ['futsal', tr("futsal")]], X.type)}`, { footer: `<button type="button" class="btn g" data-x>${tr("uy_vazgec")}</button><button type="button" class="btn" data-ok>${tr("ft_oku")}</button>` });
      const c = $('[data-cv]', s), g = c.getContext('2d'), W = Math.min(s.querySelector('.bd').clientWidth - 32, (innerHeight * 0.5) * X.cv.width / X.cv.height), H = W * X.cv.height / X.cv.width, d = Math.min(2, devicePixelRatio || 1), k = W / X.cv.width; c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px';
      const draw = () => { g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(X.cv, 0, 0, W, H); g.fillStyle = 'rgba(8,20,30,.45)'; g.beginPath(); g.rect(0, 0, W, H); X.c.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * k, p[1] * k)); g.closePath(); g.fill('evenodd'); g.strokeStyle = '#16C7D9'; g.lineWidth = 2.5; g.beginPath(); X.c.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * k, p[1] * k)); g.closePath(); g.stroke(); for (const p of X.c) { g.beginPath(); g.arc(p[0] * k, p[1] * k, 11, 0, 7); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); g.stroke(); g.fillStyle = '#0F1728'; g.beginPath(); g.arc(p[0] * k, p[1] * k, 2.5, 0, 7); g.fill(); } };
      let h = -1; const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
      c.onpointerdown = e => { const p = at(e), l = X.c.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])); h = l.indexOf(Math.min(...l)); if (l[h] * k > 44) return (h = -1); c.setPointerCapture(e.pointerId); e.preventDefault(); };
      c.onpointermove = e => { if (h < 0) return; const p = at(e); X.c[h] = [T.clamp(p[0], 0, X.cv.width), T.clamp(p[1], 0, X.cv.height)]; draw(); }; c.onpointerup = c.onpointercancel = () => { h = -1; };
      on(s, 'ty', (v, b) => { X.type = v; $$('[data-ty]', s).forEach(q => q.classList.toggle('on', q === b)); }); draw();
      $('[data-ok]', s).onclick = e => {
        const q = X.c.map((p, i) => { const a = X.c[(i + 3) % 4], b = X.c[(i + 1) % 4]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]); }); if (!q.every(z => z > 400)) return toast(tr("ft_kose_yanlis"));
        const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), w = len(X.c[0], X.c[1]) + len(X.c[2], X.c[3]), t = len(X.c[1], X.c[2]) + len(X.c[3], X.c[0]); X.v = X.type === 'half' ? w > t : t > w; e.currentTarget.disabled = true; e.currentTarget.textContent = tr("ft_okunuyor");
        setTimeout(() => { try { Object.assign(X, read(X.data, X.c, X.type, X.v)); review(X); } catch (er) { closeSheet(); fail(er); } }, 40);
      };
    }
    /** 2. adım: bulunanlar. Dokununca takım değişir, sonra kalkar; boş yere dokununca eklenir. */
    function review(X) {
      const s = sheet(tr("ft_kontrol"), `<p class="note">${tr("ft_kontrol_notu")}</p><div class="sum" data-sum></div><div class="ftb"><canvas data-cv></canvas></div><div class="cx"><button type="button" class="ch" data-sw>${tr("ft_takas")}</button><button type="button" class="ch" data-tn>${tr("ft_cevir")}</button></div>`, { footer: `<button type="button" class="btn g" data-bk2>${tr("geri")}</button><button type="button" class="btn" data-ok>${tr("ft_tahtaya")}</button>` });
      const c = $('[data-cv]', s), g = c.getContext('2d'), F = document.createElement('canvas'); F.width = X.im.w; F.height = X.im.h; F.getContext('2d').putImageData(new ImageData(X.im.d, X.im.w, X.im.h), 0, 0);
      const W = Math.min(s.querySelector('.bd').clientWidth - 32, innerHeight * 0.52 * X.im.w / X.im.h), H = W * X.im.h / X.im.w, d = Math.min(2, devicePixelRatio || 1), cl = club() || {}, R = Math.max(10, Math.min(15, W * 0.032)); c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px'; const col = { a: cl.c1 || '#1D5FD6', b: '#E5383B' };
      const draw = () => { g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 0.75; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(F, 0, 0, W, H); g.globalAlpha = 1; for (const o of X.marks) { g.beginPath(); g.arc(o.x * W, o.y * H, R, 0, 7); g.fillStyle = col[o.team]; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = T.inkOn(col[o.team]); g.font = `800 ${R}px ${T.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.team === 'a' ? tr("ft_b") : tr("ft_r"), o.x * W, o.y * H + 1); } const n = t => X.marks.filter(o => o.team === t).length; $('[data-sum]', s).innerHTML = `<b>${esc(tr("ft_biz", n('a')))}</b><span>${esc(tr("ft_rakip", n('b')))}</span>`; $('[data-ok]', s).disabled = !X.marks.length; };
      c.onclick = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / W, y = (e.clientY - r.top) / H, o = X.marks.map(q => [Math.hypot((q.x - x) * W, (q.y - y) * H), q]).sort((p, q) => p[0] - q[0])[0]; if (o && o[0] < R * 1.5) { if (o[1].team === 'a') o[1].team = 'b'; else X.marks = X.marks.filter(q => q !== o[1]); } else X.marks.push({ x, y, k: 'o', team: 'a' }); draw(); };
      $('[data-sw]', s).onclick = () => { X.marks.forEach(o => { o.team = o.team === 'a' ? 'b' : 'a'; }); draw(); };
      $('[data-tn]', s).onclick = () => { X.c = [X.c[2], X.c[3], X.c[0], X.c[1]]; const l = X.marks.map(o => ({ ...o, x: 1 - o.x, y: 1 - o.y })), [w, h] = [X.im.w, X.im.h]; Object.assign(X, { im: warp(X.data, X.c, w, h), marks: l }); review(X); };
      $('[data-bk2]', s).onclick = () => edit(X); $('[data-ok]', s).onclick = () => { const l = X.marks; closeSheet(); u.make(build(l, X.type, X.v)); }; draw(); if (!X.marks.length) toast(tr("ft_bulunamadi"));
    }
    return { open: pick, edit, load };
  };
  Object.assign(root.bttFoto, G); if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
