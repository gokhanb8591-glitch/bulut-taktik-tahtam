/* Oyuncu gelişim karnesi: yoklama, maç süresi, gol, asist, kart ve gelişim hedefleri tek sayfada. Bilgiler başka kayıtlardan toplanır, ayrıca saklanmaz.
 * Hocanın kendine yazdığı not yalnız hoca isterse karneye girer. G saf işlevdir (node ile denenir). */
(root => {
  'use strict';
  const T = root.bttCore || require('./core.js');
  /** Bir oyuncunun sezon toplamı. yok: bttYoklama kayıtları (data), maclar: norm edilmiş maçlar, plan: o grubun sezon planı. from/to: YYYY-AA-GG. */
  function collect({ gid, p, yok = [], maclar = [], plan = null, from = '', to = '9999' }) {
    const inn = d => !d || (d >= from && d <= to), M = T.MATCH, id = String(p.id), a = { n: 0, p: 0, l: 0, a: 0, e: 0, i: 0 };
    for (const y of yok) { if (String(y.group) !== String(gid) || !y.d || !inn(y.d)) continue; const c = (y.p || {})[id]; if (!c) continue; a.n++; a[c]++; }
    const m = { n: 0, sec: 0, goal: 0, as: 0, y: 0, red: 0 };
    for (const x of maclar) { if (!x.per.length || !inn(x.date)) continue; const q = x.sq.find(s => s.pid != null && String(s.pid) === id); if (!q) continue; const s = M.stats(x).get(q.id); if (!s) continue; if (s.used) { m.n++; m.sec += s.sec; } for (const k of ['goal', 'as', 'y', 'red']) m[k] += s[k]; }
    const h = (plan && plan.players && plan.players[id]) || { g: [], n: '' }, came = a.p + a.l;
    return { name: p.name, no: p.no ?? null, pos: p.pos || null, photo: p.photo || null, att: { ...a, came, pct: a.n ? Math.round((came / a.n) * 100) : null }, mac: { ...m, min: M.mins(m.sec) }, goals: h.g.map(g => ({ x: g.x, s: g.s })), note: h.n || '' };
  }
  const G = { collect };
  root.bttKarne = u => {
    const { S, ST, OUT, $, esc, ic, toast, sheet, closeSheet, seg, on, fail, recs } = u, Z = root.bttSezon.G, KP = { note: 0, photo: 0 }, W = 1240, H = 1754;
    const STEP = Z.STEP, POS = { goalkeeper: tr("kaleci"), defender: tr("defans"), midfielder: tr("orta_saha"), forward: tr("forvet") };
    function data(g, p) {
      const s = Z.season(), r = recs('plan').find(x => !x.deleted && x.data && String(x.data.group) === String(g.id) && x.data.season === s.name), iso = Z.iso;
      return collect({ gid: g.id, p, yok: [...S.items.values()].filter(x => x.kind === 'yoklama' && !x.deleted).map(x => root.bttYoklama.clean(x.data)), maclar: recs('match').filter(x => !x.deleted).map(x => T.MATCH.norm(x.data)), plan: r ? Z.clean(r.data) : null, from: iso(new Date(s.y, 6, 1)), to: iso(new Date(s.y + 1, 5, 30)) });
    }
    const pic = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    /** Tek A4 sayfa. */
    async function page(g, p) {
      const d = data(g, p), c = OUT.canvas(W, H), q = c.getContext('2d', { alpha: false }), cl = S.club || { name: '', c1: '#0F1728', c2: '#0CAEC8' }, light = T.lum(cl.c1) > 0.62, on1 = light ? '#0F1728' : '#fff', tx = light ? '#0F1728' : cl.c1, F = OUT.font, P = 80, lg = await OUT.logo(), ph = KP.photo ? await pic(d.photo) : null;
      const rr = (x, y, w, h, r) => { q.beginPath(); q.roundRect ? q.roundRect(x, y, w, h, r) : q.rect(x, y, w, h); q.fill(); };
      q.fillStyle = '#fff'; q.fillRect(0, 0, W, H); q.fillStyle = cl.c1; q.fillRect(0, 0, W, 330); q.fillStyle = cl.c2; q.fillRect(0, 330, W, 10); q.textBaseline = 'alphabetic';
      let x = P; if (ph) { q.save(); q.beginPath(); q.arc(P + 95, 165, 95, 0, 7); q.clip(); q.drawImage(ph, P, 70, 190, 190); q.restore(); x += 230; } else if (d.no != null) { q.fillStyle = 'rgba(255,255,255,.16)'; if (light) q.fillStyle = 'rgba(0,0,0,.08)'; rr(P, 80, 170, 170, 36); q.fillStyle = on1; q.textAlign = 'center'; q.font = F(92, 800); q.fillText(String(d.no), P + 85, 198); x += 210; }
      q.fillStyle = on1; q.textAlign = 'left'; let px = 60; q.font = F(px, 800); while (px > 34 && q.measureText(d.name).width > W - x - P - (lg ? 170 : 0)) q.font = F(--px, 800); OUT.clipText(q, d.name, x, 150, W - x - P - (lg ? 170 : 0)); q.font = F(30, 600); OUT.clipText(q, [cl.name, g.name, POS[d.pos]].filter(Boolean).join('  ·  '), x, 200, W - x - P - (lg ? 170 : 0)); q.font = F(26, 600); q.fillText(tr("kr_sezon", Z.season().name), x, 244);
      if (lg) { const k = Math.min(140 / lg.naturalWidth, 140 / lg.naturalHeight); q.drawImage(lg, W - P - lg.naturalWidth * k, 95 + (140 - lg.naturalHeight * k) / 2, lg.naturalWidth * k, lg.naturalHeight * k); }
      const head = (t, y) => { q.fillStyle = tx; q.font = F(34, 800); q.textAlign = 'left'; q.fillText(t, P, y); };
      const tiles = (l, y) => { const w = (W - 2 * P - 20 * (l.length - 1)) / l.length; l.forEach(([v, t], i) => { const X = P + i * (w + 20); q.fillStyle = '#F1F5F8'; rr(X, y, w, 140, 22); q.fillStyle = '#0F1728'; q.textAlign = 'center'; q.font = F(54, 800); q.fillText(String(v), X + w / 2, y + 72); q.fillStyle = '#55636E'; q.font = F(23, 600); OUT.clipText(q, t, X + w / 2, y + 112, w - 16); }); };
      let y = 420; head(tr("kr_idman"), y); const a = d.att;
      if (a.n) { tiles([['%' + a.pct, tr("kr_katilim")], [a.came, tr("kr_geldi")], [a.a, tr("gelmedi")], [a.e + a.i, tr("kr_izin")], [a.n, tr("kr_toplam")]], y + 28); y += 28 + 140 + 28; q.fillStyle = '#E3EAEE'; rr(P, y, W - 2 * P, 18, 9); q.fillStyle = a.pct >= 75 ? '#1B9E5A' : a.pct >= 50 ? '#D98A00' : '#C93A32'; if (a.pct) rr(P, y, Math.max(18, (W - 2 * P) * a.pct / 100), 18, 9); y += 18; } else { q.fillStyle = '#55636E'; q.font = F(26, 600); q.fillText(tr("kr_yoklama_yok"), P, y + 52); y += 60; }
      y += 84; head(tr("kr_mac"), y); const m = d.mac;
      if (m.n) { tiles([[m.n, tr("mg_mac")], [m.min, tr("kr_dakika")], [m.goal, tr("mg_gol")], [m.as, tr("mg_asist")], [m.y + (m.red ? ' / ' + m.red : ''), m.red ? tr("kr_sari_kirmizi") : tr("kr_sari")]], y + 28); y += 168; } else { q.fillStyle = '#55636E'; q.font = F(26, 600); q.fillText(tr("kr_mac_yok"), P, y + 52); y += 60; }
      y += 84; head(tr("kr_hedef"), y); y += 34;
      if (!d.goals.length) { q.fillStyle = '#55636E'; q.font = F(26, 600); q.fillText(tr("hedef_yazilmadi"), P, y + 18); y += 30; }
      const bottom = KP.note && d.note ? H - 480 : H - 200, fit = Math.max(1, Math.floor((bottom - y) / 74)), gl = d.goals.length > fit ? d.goals.slice(0, fit - 1) : d.goals;
      for (const h of gl) { q.fillStyle = '#0F1728'; q.font = F(28, 700); q.textAlign = 'left'; OUT.clipText(q, h.x, P, y + 34, W - 2 * P - 500); for (let i = 0; i < 3; i++) { q.fillStyle = i < h.s ? (h.s === 3 ? '#1B9E5A' : tx) : '#E3EAEE'; rr(W - P - 470 + i * 92, y + 14, 82, 18, 9); } q.fillStyle = '#55636E'; q.font = F(24, 700); q.textAlign = 'right'; q.fillText(STEP[h.s], W - P, y + 34); y += 74; }
      if (gl.length < d.goals.length) { q.fillStyle = '#55636E'; q.font = F(24, 600); q.textAlign = 'left'; q.fillText(tr("kr_hedef_daha", d.goals.length - gl.length), P, y + 30); y += 60; }
      if (KP.note && d.note) { y += 50; head(tr("kr_not"), y); q.fillStyle = '#0F1728'; q.font = F(27, 500); q.textAlign = 'left'; const l = OUT.wrap(q, d.note, W - 2 * P), n = Math.max(1, Math.floor((H - 170 - y - 20) / 40)); l.slice(0, n).forEach((t, i) => q.fillText(i === n - 1 && l.length > n ? t + '…' : t, P, y + 48 + i * 40)); }
      q.fillStyle = '#C9D3DA'; q.fillRect(P, H - 120, W - 2 * P, 2); q.fillStyle = '#55636E'; q.font = F(23, 600); q.textAlign = 'left'; q.fillText(new Date().toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }), P, H - 74); const co = u.coach(); q.textAlign = 'right'; q.fillText([co && tr("kr_hoca", co), tr("bulut_taktik_tahtam")].filter(Boolean).join('  ·  '), W - P, H - 74);
      return c;
    }
    /** Grup ve oyuncu seçimi. pid verilirse yalnız o oyuncu. */
    function open(gid, pid) {
      const g = ((S.roster && S.roster.groups) || []).find(x => String(x.id) === String(gid)); if (!g || !g.players.length) return toast(tr("kr_grup_bos")); const p = pid != null ? g.players.find(x => String(x.id) === String(pid)) : null;
      const d = p && data(g, p), s = sheet(p ? tr("kr_baslik_oyuncu", p.name) : tr("kr_baslik_grup", g.name), `${p ? `<div class="krt"><div><b>${d.att.n ? '%' + d.att.pct : '-'}</b><small>${tr("kr_katilim")}</small></div><div><b>${d.mac.min}</b><small>${tr("kr_dakika")}</small></div><div><b>${d.mac.goal}</b><small>${tr("mg_gol")}</small></div><div><b>${d.goals.filter(x => x.s === 3).length}/${d.goals.length}</b><small>${tr("kr_hedef")}</small></div></div>` : `<p class="note">${tr("kr_grup_notu", g.players.length)}</p>`}<label class="uy-ck"><input type="checkbox" data-nt ${KP.note ? 'checked' : ''}><span>${tr("kr_not_ekle")}</span></label><label class="uy-ck"><input type="checkbox" data-pt ${KP.photo ? 'checked' : ''}><span>${tr("kr_foto_ekle")}</span></label><p class="note">${tr("kr_gizlilik")}</p>`, { footer: `${p ? `<button type="button" class="btn g" data-im>${tr("kr_gorsel")}</button>` : ''}<button type="button" class="btn" data-ok>${tr("kr_pdf")}</button>` });
      $('[data-nt]', s).onchange = e => { KP.note = e.target.checked ? 1 : 0; }; $('[data-pt]', s).onchange = e => { KP.photo = e.target.checked ? 1 : 0; };
      const go = async kind => { OUT.busy(tr("kr_hazirlaniyor")); try { const l = p ? [p] : g.players.slice().sort((a, b) => (a.no ?? 999) - (b.no ?? 999)), pages = []; for (const x of l) pages.push(await page(g, x)); const n = tr("kr_dosya", p ? p.name : g.name), blob = kind === 'pdf' ? await OUT.pdf(pages) : await new Promise(ok => pages[0].toBlob(ok, 'image/png')); OUT.give(blob, OUT.fileName(n, kind === 'pdf' ? 'pdf' : 'png'), () => open(gid, pid)); } catch (e) { closeSheet(); fail(e); } };
      $('[data-ok]', s).onclick = () => go('pdf'); const im = $('[data-im]', s); if (im) im.onclick = () => go('img');
    }
    return { open, data };
  };
  Object.assign(root.bttKarne, G); if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
