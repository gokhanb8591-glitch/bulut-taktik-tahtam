/* Bulut Taktik Tahtam: oyuncu komutları. DOM'a bağlı değildir; bttCore'a eklenir.
 *
 * Bir komut, bir adımda (kareden kareye geçişte) bir oyuncunun yapacağı iştir ve varılan karede durur:
 *   doc.frames[k].c = [{ id: oyuncu, k: tür, to: [x, y], m: yolun geçtiği nokta, tg: hedef oyuncu, of: [dx, dy] elle kaydırma, n: not }]
 *   doc.frames[k].a = 1: adımın süresi mesafeye göre kendiliğinden ayarlanır.
 * Yerler komuttan hesaplanır ve karelere (tr) yazılır; böylece oynatma, video ve geri al komutu olmayan tahtalarla aynı yoldan çalışır. */
(function (root) {
  'use strict';
  const T = root.bttCore || require('./core.js'), { round, clamp } = T;
  /** ball: topla yapılır. tg: hedef — any oyuncu ya da yer, opp rakip, spot yer, goal kale ya da yer; yoksa hedefsiz. v: hız (m/sn). */
  const ORDERS = {
    pass: { label: tr("km_pas"), color: '#FFFFFF', ball: 1, tg: 'any', v: 13 },
    cross: { label: tr("km_orta"), color: '#8BE9FF', ball: 1, tg: 'any', v: 14 },
    dribble: { label: tr("km_sur"), color: '#FFD43B', ball: 1, tg: 'spot', v: 4.6 },
    shoot: { label: tr("km_sut"), color: '#FF5A4F', ball: 1, tg: 'goal', v: 22 },
    header: { label: tr("km_kafa"), color: '#FF9F43', ball: 1, tg: 'goal', v: 15 },
    run: { label: tr("km_kos"), color: '#7CF29A', tg: 'spot', v: 5.4 },
    sprint: { label: tr("km_depar"), color: '#2EE6A6', tg: 'spot', v: 7.6 },
    press: { label: tr("km_pres"), color: '#FF5A4F', tg: 'opp', v: 6.2 },
    mark: { label: tr("km_adam"), color: '#C9A2FF', tg: 'opp', v: 5.4 },
    tackle: { label: tr("km_mudahale"), color: '#FF9F43', tg: 'opp', v: 6.2 },
    save: { label: tr("km_kurtar"), color: '#FFD43B', v: 5 },
    back: { label: tr("km_don"), color: '#DDE7E9', v: 4.8 },
    hold: { label: tr("km_bekle"), color: '#DDE7E9', v: 1 },
  };
  const MOVES = ['run', 'sprint', 'dribble'], KICKS = ['pass', 'cross', 'shoot', 'header'], hyp = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const unitTo = (a, b) => { const l = hyp(a, b); return l < .01 ? [1, 0] : [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const dist = (a, b, m) => m ? hyp(a, m) + hyp(m, b) : hyp(a, b), deg = u => Math.round(Math.atan2(u[1], u[0]) * 180 / Math.PI);
  const isBall = i => i.t === 'e' && i.k === 'ball', byId = doc => new Map(doc.items.map(i => [i.id, i]));
  /** Öğenin k. karedeki yeri. */
  const at = (i, k) => i.tr && i.tr[k] ? [i.tr[k][0], i.tr[k][1]] : [i.x, i.y];
  const own = team => team === 'b' ? 1 : 0;

  // ---------- Kale ve top ----------
  /** Takımın hücum ettiği kalenin ağız ortası ve yarı genişliği. Boş alanda yönü tutan büyük ya da mini kale; hiçbiri yoksa null. */
  function goalFor(doc, team, from) {
    const w = T.PITCH[doc.pitch.type].world, right = !own(team);
    if (w === 'foot') return { p: [right ? 105 : 0, 34], w: 3.3, out: right ? 1 : -1 }; if (w === 'futsal') return { p: [right ? 40 : 0, 10], w: 1.3, out: right ? 1 : -1 };
    const g = doc.items.filter(i => i.t === 'e' && (i.k === 'goal' || i.k === 'mini')); if (!g.length) return null; const U = T.unit(doc);
    const s = g.map(i => { const dx = i.x - (from ? from[0] : 0); return [(right ? dx : -dx) < 0 ? 1e4 - dx : hyp(from || [0, 0], [i.x, i.y]), i]; }).sort((a, b) => a[0] - b[0])[0][1];
    return { p: [s.x, s.y], w: (s.k === 'goal' ? 1.2 : .5) * U * (s.sc || 1), out: s.x < (from ? from[0] : s.x) ? -1 : 1 };
  }
  /** k. karede ayağında bu oyuncunun olduğu top; yoksa null. */
  function ballOf(doc, id, k) {
    const R = T.radius(doc) * 2.4, ps = doc.items.filter(i => i.t === 'p'); let best = null, bd = R;
    for (const b of doc.items) if (isBall(b)) { const q = at(b, k); let near = null, nd = R; for (const p of ps) { const d = hyp(q, at(p, k)); if (d < nd) { nd = d; near = p; } } if (near && near.id === id && nd < bd) { bd = nd; best = b; } }
    return best;
  }
  function holderOf(doc, k) { for (const b of doc.items) if (isBall(b)) { const h = doc.items.find(p => p.t === 'p' && ballOf(doc, p.id, k) === b); if (h) return h; } return null; }
  /** Topu oyuncunun ayağına koyar; tahtada top yoksa yenisini ekler. Yalnız k. kareyi ve ondan sonra kımıldamamış kareleri değiştirir. */
  function giveBall(doc, id, k) {
    const p = doc.items.find(i => i.id === id), q = at(p, k), R = T.radius(doc), a = T.dirOf(p) * Math.PI / 180, to = [round(q[0] + Math.cos(a) * R * 1.1), round(q[1] + Math.sin(a) * R * 1.1)];
    const near = doc.items.filter(isBall).sort((x, y) => hyp(at(x, k), q) - hyp(at(y, k), q))[0]; if (!near) { const b = { id: T.iid(), t: 'e', k: 'ball', x: to[0], y: to[1], dir: 0, sc: 1, color: '#FFFFFF' }; doc.items.push(b); if (doc.frames) T.syncFrames(doc); return b; }
    if (doc.frames) { put(near, k, to, near.tr[k][2]); near.x = near.tr[doc.fi][0]; near.y = near.tr[doc.fi][1]; } else [near.x, near.y] = to; return near;
  }

  // ---------- Kayıt ----------
  const ordersOf = (doc, k) => (doc.frames && doc.frames[k] && doc.frames[k].c) || [];
  const orderAt = (doc, k, id) => ordersOf(doc, k).find(o => o.id === id) || null;
  const pt = q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]) ? [round(q[0]), round(q[1])] : null;
  /** Bozuk, sahibi ya da hedefi silinmiş komutları atar; oyuncu başına adımda bir komut kalır. */
  function cleanOrders(list, doc) {
    const ids = byId(doc), seen = new Set(), out = [];
    for (const o of Array.isArray(list) ? list : []) {
      const p = o && ids.get(o.id), K = o && Object.hasOwn(ORDERS, o.k) && ORDERS[o.k]; if (!p || p.t !== 'p' || !K || seen.has(o.id)) continue; const q = { id: o.id, k: o.k }, to = pt(o.to), m = pt(o.m), of = pt(o.of), g = o.tg && ids.get(o.tg);
      if (g && g.t === 'p' && g !== p) q.tg = o.tg; if (to) q.to = to; if (m) q.m = m; if (of && (of[0] || of[1])) q.of = of; const n = String(o.n || '').trim().slice(0, 60); if (n) q.n = n;
      if (K.tg && !q.tg && !q.to && K.tg !== 'goal') continue; if (K.tg === 'opp' && !q.tg) continue; seen.add(o.id); out.push(q);
    }
    return out;
  }

  // ---------- Hesap ----------
  /** Öğenin k. karedeki yerini değiştirir; sonraki karelerde kımıldamamışsa birlikte kayar (core.syncFrames ile aynı kural). */
  function put(i, k, q, dir, m) {
    const tr = i.tr, [ox, oy, od] = tr[k], x = round(q[0]), y = round(q[1]), d = dir === undefined ? od : dir; tr[k] = m ? [x, y, d, round(m[0]), round(m[1])] : [x, y, d];
    if (x !== ox || y !== oy) for (let j = k + 1; j < tr.length && tr[j].length < 4 && tr[j][0] === ox && tr[j][1] === oy; j++) { tr[j][0] = x; tr[j][1] = y; }
    if (d !== od) for (let j = k + 1; j < tr.length && tr[j][2] === od; j++) tr[j][2] = d;
  }
  /** k. adımın bütün sonuçları: oyuncu → yer, top → yer. Hedefin varacağı yere göre hesaplanır (birlikte koşan ikili de doğru buluşur). */
  function solve(doc, k) {
    const os = ordersOf(doc, k), by = new Map(os.map(o => [o.id, o])), ids = byId(doc), R = T.radius(doc), [ax, ay, aw, ah] = T.area(doc), ends = new Map(), busy = new Set(), res = [], p0 = id => at(ids.get(id), k - 1);
    const inside = q => [clamp(q[0], ax - 1, ax + aw + 1), clamp(q[1], ay - 1, ay + ah + 1)], shot = os.find(o => o.k === 'shoot' || o.k === 'header'), balls = new Map(os.filter(o => ORDERS[o.k].ball || o.k === 'tackle').map(o => [o.id, ballOf(doc, o.k === 'tackle' ? o.tg : o.id, k - 1)]));
    const ownGoal = team => { const g = goalFor(doc, own(team) ? 'a' : 'b', null); return g ? g.p : [own(team) ? ax + aw : ax, ay + ah / 2]; };
    const aim = o => { if (o.to) return o.to; const a = p0(o.id), g = goalFor(doc, ids.get(o.id).team, a); if (!g) return [clamp(a[0] + (own(ids.get(o.id).team) ? -1 : 1) * aw * .25, ax, ax + aw), a[1]]; return [g.p[0] + g.out * .8, g.p[1] + (a[1] > g.p[1] ? -1 : 1) * g.w * .62]; };
    const end = id => {
      if (ends.has(id)) return ends.get(id); const o = by.get(id), a = p0(id), me = ids.get(id); if (!o) return at(me, k); if (busy.has(id)) return a; /* birbirini tutan ikili */ busy.add(id); let q = a;
      if (MOVES.includes(o.k)) q = o.to; else if (o.k === 'back') q = at(me, 0);
      else if (o.k === 'press' || o.k === 'tackle') { const g = end(o.tg), u = unitTo(a, g), n = R * (o.k === 'press' ? 2.7 : 1.9); q = hyp(a, g) < R ? a : [g[0] - u[0] * n, g[1] - u[1] * n]; }
      else if (o.k === 'mark') { const g = end(o.tg), u = unitTo(g, ownGoal(me.team)); q = [g[0] + u[0] * R * 2.4, g[1] + u[1] * R * 2.4]; }
      else if (o.k === 'save') { const g = ownGoal(me.team), src = shot && ids.get(shot.id).team !== me.team ? shot : null, lim = R * 2.4; if (src) { const s = p0(src.id), z = aim(src), f = clamp((a[0] - s[0]) / ((z[0] - s[0]) || 1), 0, 1), y = s[1] + (z[1] - s[1]) * f; q = [a[0], clamp(y, a[1] - lim, a[1] + lim)]; } else { const h = holderOf(doc, k - 1), s = h ? end(h.id) : [ax + aw / 2, ay + ah / 2], u = unitTo(g, s); q = [g[0] + u[0] * ah * .07, g[1] + u[1] * ah * .07]; } }
      busy.delete(id); if (o.of && !MOVES.includes(o.k)) q = [q[0] + o.of[0], q[1] + o.of[1]]; q = inside(q).map(round); ends.set(id, q); return q;
    };
    for (const o of os) {
      const me = ids.get(o.id), a = p0(o.id), z = end(o.id), prev = me.tr[k - 1][2], r = { o, it: me, q: z, m: MOVES.includes(o.k) ? o.m : null, dir: undefined }; let look = null;
      if (MOVES.includes(o.k) || o.k === 'back') look = hyp(a, z) > .3 ? (r.m ? [r.m, z] : [a, z]) : null; else if (o.tg) look = [z, end(o.tg)]; else if (KICKS.includes(o.k)) look = [z, aim(o)];
      if (o.k === 'back') r.dir = me.tr[0][2]; else r.dir = look && hyp(look[0], look[1]) > .05 ? deg(unitTo(look[0], look[1])) : prev; res.push(r);
      const b = balls.get(o.id); if (!b) continue; const u = r.dir === null ? [own(me.team) ? -1 : 1, 0] : [Math.cos(r.dir * Math.PI / 180), Math.sin(r.dir * Math.PI / 180)], foot = [z[0] + u[0] * R * 1.1, z[1] + u[1] * R * 1.1];
      if (o.k === 'dribble') res.push({ it: b, q: foot, m: r.m ? [r.m[0] + u[0] * R * .6, r.m[1] + u[1] * R * .6] : null }); else if (o.k === 'tackle') res.push({ it: b, q: [z[0] + u[1] * R * 1.1, z[1] - u[0] * R * 1.1] }); // rakipten uzağa, yanına alır
     
      else if (o.tg) { const g = end(o.tg), w = unitTo(g, z); res.push({ it: b, q: [g[0] + w[0] * R * 1.1, g[1] + w[1] * R * 1.1] }); }
      else { let q = aim(o); const gk = (o.k === 'shoot' || o.k === 'header') && os.find(s => s.k === 'save' && ids.get(s.id).team !== me.team); if (gk) { const h = end(gk.id), w = unitTo(h, z); if (hyp(h, [h[0], q[1]]) < R * 1.4) q = [h[0] + w[0] * R * .9, h[1] + w[1] * R * .9]; } res.push({ it: b, q }); }
    }
    return res;
  }
  /** Adımın doğal süresi: en uzun iş ne kadar sürerse. */
  function timeOf(doc, k) {
    let s = .8; const ids = byId(doc);
    for (const o of ordersOf(doc, k)) { const p = ids.get(o.id), a = at(p, k - 1), z = at(p, k), K = ORDERS[o.k]; let t = dist(a, z, o.m) / K.v + .25; if (KICKS.includes(o.k)) { const b = o.tg ? at(ids.get(o.tg), k) : o.to || (goalFor(doc, p.team, a) || { p: [a[0] + 15, a[1]] }).p; t = hyp(z, b) / K.v + (o.k === 'cross' ? .9 : .7); } else if (o.k === 'tackle' || o.k === 'save') t += .5; s = Math.max(s, t); }
    return Math.round(clamp(s, .8, 8) * 10) / 10;
  }
  /** Bütün komutları baştan sona işler. Öncesinde elle yapılan değişiklikler karelere yazılmış olmalıdır. */
  function runOrders(doc) {
    if (!doc.frames) return;
    doc.frames.forEach((f, k) => {
      if (!f.c) return; f.c = k ? cleanOrders(f.c, doc) : []; if (!f.c.length) { delete f.c; delete f.a; return; }
      for (const r of solve(doc, k)) put(r.it, k, r.q, r.dir, r.m); if (f.a) f.s = timeOf(doc, k);
    });
    for (const i of doc.items) if (i.tr) { const q = i.tr[doc.fi]; i.x = q[0]; i.y = q[1]; if (q[2] !== null || i.dir !== undefined) i.dir = q[2]; }
  }
  /** Komutlu oyuncu ya da top varış karesinde elle taşındıysa komut da o yere uyar. */
  function adapt(doc, k, i, dx, dy) {
    if (isBall(i)) { for (const o of ordersOf(doc, k)) if (KICKS.includes(o.k) && ballOf(doc, o.id, k - 1) === i) { delete o.tg; o.to = [i.x, i.y]; } return; }
    const o = orderAt(doc, k, i.id); if (!o) return; if (MOVES.includes(o.k)) { o.to = [i.x, i.y]; if (o.m) o.m = [round(o.m[0] + dx / 2), round(o.m[1] + dy / 2)]; } else { const f = o.of || [0, 0]; o.of = [round(f[0] + dx), round(f[1] + dy)]; }
  }

  // ---------- Komut ver, kaldır ----------
  /** Komutu açık kareden sonraki adıma yazar; gerekiyorsa adım ekler. false: adım sınırı doldu. */
  function give(doc, list) {
    const n = (doc.frames || []).length, f0 = doc.fi || 0; let k = f0 + 1;
    if (k >= n) { if (!T.addFrame(doc)) return false; T.setFrame(doc, f0); }
    const f = doc.frames[k], ids = new Set(list.map(o => o.id)); if (!f.c && !doc.items.some(i => i.tr && (i.tr[k][0] !== i.tr[k - 1][0] || i.tr[k][1] !== i.tr[k - 1][1]))) f.a = 1;
    drop(doc, k, o => ids.has(o.id)); f.c = [...(f.c || []), ...list]; runOrders(doc); return true;
  }
  /** Seçilen komutları kaldırır; oyuncu ve topu o adımda yerinde kalır. */
  function drop(doc, k, test) {
    const f = doc.frames && doc.frames[k]; if (!f || !f.c) return; const gone = f.c.filter(test); if (!gone.length) return; const ids = byId(doc);
    for (const o of gone) { const stay = i => i && put(i, k, at(i, k - 1), i.tr[k - 1][2]); if (ORDERS[o.k].ball) stay(ballOf(doc, o.id, k - 1)); else if (o.k === 'tackle') stay(ballOf(doc, o.tg, k - 1)); stay(ids.get(o.id)); }
    f.c = f.c.filter(o => !gone.includes(o)); if (!f.c.length) { delete f.c; if (f.a) f.s = .8; }
  }
  const cancel = (doc, k, id) => { drop(doc, k, o => o.id === id); runOrders(doc); };

  // ---------- Takım komutları ----------
  const TEAMS = { up: tr("km_one_cik"), down: tr("km_geri_cekil"), left: tr("km_sola"), right: tr("km_saga"), narrow: tr("km_daral"), wide: tr("km_genisle"), press: tr("km_takim_pres"), mark: tr("km_adam_adama"), home: tr("km_yerine") };
  /** Takımın tek komutla yapacağı iş, oyuncu komutlarına dönüşür. Kaleci ve kilitli oyuncu yerinde kalır. */
  function teamOrders(doc, team, kind) {
    const k = doc.fi || 0, all = doc.items.filter(i => i.t === 'p' && !i.gk), us = all.filter(i => i.team === team && !i.lock), them = all.filter(i => i.team !== team), fw = own(team) ? -1 : 1, [ax, ay, aw, ah] = T.area(doc), P = i => at(i, k); if (!us.length) return [];
    const go = (i, x, y) => ({ id: i.id, k: 'run', to: [round(clamp(x, ax + aw * .02, ax + aw * .98)), round(clamp(y, ay + ah * .03, ay + ah * .97))] }), mean = n => us.reduce((s, i) => s + P(i)[n], 0) / us.length;
    if (kind === 'home') return us.map(i => ({ id: i.id, k: 'back' }));
    if (kind === 'up' || kind === 'down') { const d = aw * .1 * fw * (kind === 'up' ? 1 : -1); return us.map(i => go(i, P(i)[0] + d, P(i)[1])); }
    if (kind === 'left' || kind === 'right') { const d = ah * .13 * fw * (kind === 'right' ? 1 : -1); return us.map(i => go(i, P(i)[0], P(i)[1] + d)); }
    if (kind === 'narrow' || kind === 'wide') { const f = kind === 'narrow' ? [.85, .66] : [1.1, 1.4], cx = mean(0), cy = mean(1); return us.map(i => go(i, cx + (P(i)[0] - cx) * f[0], cy + (P(i)[1] - cy) * f[1])); }
    if (!them.length) return []; const foes = doc.items.filter(i => i.t === 'p' && i.team !== team), pairs = (ps, gs, kd) => { const l = [], a = new Set(), b = new Set(); for (const [, p, g] of ps.flatMap(p => gs.map(g => [hyp(P(p), P(g)), p, g])).sort((x, y) => x[0] - y[0])) if (!a.has(p) && !b.has(g)) { a.add(p); b.add(g); l.push({ id: p.id, k: kd, tg: g.id }); } return l; };
    if (kind === 'mark') return pairs(us, them, 'mark');
    // Takım presi: en yakın oyuncu topa basar, sıradaki üçü yakın pas yollarını kapatır, kalanlar top tarafına kayar.
    const h = holderOf(doc, k), ball = h && h.team !== team ? h : null; if (!ball) return null; const q = P(ball), near = us.slice().sort((a, b) => hyp(P(a), q) - hyp(P(b), q)), first = near[0], opts = foes.filter(g => g !== ball && !g.gk).sort((a, b) => hyp(P(a), q) - hyp(P(b), q)).slice(0, 3), mk = pairs(near.slice(1, 6), opts, 'mark'), used = new Set([first.id, ...mk.map(o => o.id)]);
    return [{ id: first.id, k: 'press', tg: ball.id }, ...mk, ...us.filter(i => !used.has(i.id)).map(i => { const p = P(i), u = unitTo(p, q), d = Math.min(ah * .1, hyp(p, q) * .4); return go(i, p[0] + u[0] * d, p[1] + u[1] * d); })];
  }

  // ---------- Oynatma ----------
  const smooth = u => u * u * (3 - 2 * u), quadAt = (a, m, b, u) => m ? T.quad(a, T.ctrl(a, m, b), b, u) : [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  /** Vuruşun adım içindeki anı (0–1). */
  const kickAt = (o, s) => Math.min(.42, (o.k === 'shoot' || o.k === 'header' ? .5 : .35) / s);
  /** Oynatıcı her karede çağırır: top vuruşla çıkar, havadan gider; oyuncunun ne yaptığı 3D için i.act içine yazılır. */
  function live(pd, k, u) {
    const f = pd.frames[k + 1], s = f.s, R = T.radius(pd), S = T.figure(pd), HEAD = 2.02 * S, headed = (n, id) => ((pd.frames[n] || {}).c || []).some(o => o.k === 'header' && o.id === id), ids = byId(pd); for (const i of pd.items) { if (i.act) i.act = null; if (i.h) i.h = 0; } if (!f.c) return;
    for (const o of f.c) {
      const p = ids.get(o.id), K = ORDERS[o.k]; if (!p) continue; const ku = kickAt(o, s); p.act = { k: o.k, u, s, ku };
      const b = K.ball ? ballOf(pd, o.id, k) : o.k === 'tackle' ? ballOf(pd, o.tg, k) : null; if (!b) continue; const a = at(b, k), z = at(b, k + 1);
      if (KICKS.includes(o.k)) {
        const len = hyp(a, z), v = o.k === 'shoot' ? 26 : o.k === 'header' ? 17 : 0, end = v ? Math.min(.97, ku + Math.max(.25, len / v) / s) : .96, w = clamp((u - ku) / (end - ku), 0, 1), e = v ? w : 1 - Math.pow(1 - w, 1.5), n = unitTo([p.x, p.y], z), a1 = o.k === 'header' ? a : [p.x + n[0] * R * .8, p.y + n[1] * R * .8], q = u < ku ? quadAt(a, null, a1, smooth(u / ku)) : quadAt(a1, null, z, e); b.x = q[0]; b.y = q[1]; // vuruştan önce top ayağın önüne gelir
       
        if (o.k === 'cross') b.h = 4 * w * (1 - w) * clamp(len * .22, 2, 11) + (o.tg && headed(k + 2, o.tg) ? HEAD * smooth(w) : 0); else if (o.k === 'shoot') b.h = Math.sin(Math.min(1, w * 1.1) * Math.PI * .62) * 1.5 * S * .8; else if (o.k === 'header') b.h = u < ku ? HEAD * (((pd.frames[k] || {}).c || []).some(x => x.k === 'cross' && x.tg === o.id) ? 1 : smooth(u / ku)) : HEAD - 1.5 * S * w;
      } else if (o.k === 'dribble') { const q = quadAt(a, b.tr[k + 1].length > 3 ? [b.tr[k + 1][3], b.tr[k + 1][4]] : null, z, p.pe), t = Math.abs(Math.sin(u * s * 5)) * R * .3 * Math.sin(Math.PI * u), w = unitTo(a, z); b.x = q[0] + w[0] * t; b.y = q[1] + w[1] * t; }
      else { // Müdahale: top son ana kadar rakiptedir.
        const g = ids.get(o.tg), g0 = at(g, k), e = smooth(clamp((u - .72) / .22, 0, 1)), x = g.x + a[0] - g0[0], y = g.y + a[1] - g0[1]; b.x = x + (z[0] - x) * e; b.y = y + (z[1] - y) * e; }
    }
    // Kaleci: şut gelene kadar bekler, sonra uzanır.
    for (const o of f.c) if (o.k === 'save') { const sh = f.c.find(x => x.k === 'shoot' || x.k === 'header'); if (!sh) continue; const p = ids.get(o.id), a = at(p, k), z = at(p, k + 1), t0 = kickAt(sh, s) * .9, e = smooth(clamp((u - t0) / .32, 0, 1)); p.x = a[0] + (z[0] - a[0]) * e; p.y = a[1] + (z[1] - a[1]) * e; p.act.ku = t0; p.act.side = z[1] - a[1]; p.act.shot = 1; }
  }

  // ---------- Çizim ----------
  /** Açık kareden sonraki adımın komutları, çizilmeye hazır: { o, it, color, label, pts, arc, dash, head }. */
  function orderPaths(doc) {
    const k = (doc.fi || 0) + 1, os = ordersOf(doc, k); if (!os.length || (doc.show && doc.show.cmds === false)) return []; const ids = byId(doc), R = T.radius(doc), out = [], many = os.length > 4; // kalabalıkta koşunun yazısı değil yalnız oku görünür
    for (const o of os) {
      const it = ids.get(o.id); if (!it || !it.tr || !it.tr[k]) continue; const K = ORDERS[o.k], a = at(it, k - 1), z = at(it, k), b = KICKS.includes(o.k) && ballOf(doc, o.id, k - 1), t = b ? at(b, k) : z, m = MOVES.includes(o.k) ? o.m : null, l = dist(a, t, m), r = { o, it, color: K.color, label: many && MOVES.includes(o.k) && !o.n ? '' : K.label + (o.n ? ': ' + o.n : ''), pts: [], at: a, arc: o.k === 'cross' ? clamp(l * .22, 2, 11) : 0, dash: !K.ball, wave: o.k === 'dribble' };
      if (l > R * 1.2) { const u0 = R * 1.05 / l, u1 = 1 - (o.tg && KICKS.includes(o.k) ? R * .3 / l : 0); for (let i = 0; i <= 24; i++) r.pts.push(quadAt(a, m, t, u0 + (u1 - u0) * i / 24)); } out.push(r);
    }
    return out;
  }
  const pill = (g, text, x, y, px, color) => { g.font = `800 ${px}px ${T.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + px * 1.1, h = px * 1.6; g.fillStyle = 'rgba(12,24,34,.86)'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - h / 2, w, h, h / 2) : g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.strokeStyle = color; g.lineWidth = Math.max(1, px * .12); g.stroke(); g.fillStyle = '#fff'; g.fillText(text, x, y + px * .05); };
  /** Düz tahtada komut okları; part: 'text' yalnız yazılar (oyuncuların üstünde), değilse yalnız oklar. */
  function drawOrders(g, doc, w, part) {
    const l = orderPaths(doc), play = doc.at % 1 > 0; if (!l.length || (play && part === 'text')) return; const R = T.radius(doc) * w.s, px = clamp(R * .62, 8, 15);
    if (part !== 'text') for (const r of l) {
      const c = r.pts.map(q => T.toV(w, q[0], q[1])); if (c.length) {
        const e = c[c.length - 1], d = c[c.length - 3], a = Math.atan2(e[1] - d[1], e[0] - d[0]), H = Math.max(8, R * .62), stop = [e[0] - Math.cos(a) * H * .8, e[1] - Math.sin(a) * H * .8]; g.save(); if (play) g.globalAlpha = .45; g.lineCap = 'round'; g.lineJoin = 'round';
        for (const [col, lw] of [['rgba(8,22,30,.55)', R * .3 + 2], [r.color, R * .2]]) { g.strokeStyle = g.fillStyle = col; g.lineWidth = Math.max(col === r.color ? 2 : 4, lw); if (r.dash) g.setLineDash([R * .42, R * .46]); g.beginPath(); c.slice(0, -2).forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.lineTo(stop[0], stop[1]); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(e[0], e[1]); for (const s of [-1, 1]) g.lineTo(e[0] - H * Math.cos(a + s * .5), e[1] - H * Math.sin(a + s * .5)); g.closePath(); col === r.color ? g.fill() : g.stroke(); }
        g.restore();
      }
    }
    else if (R > 7) for (const r of l) if (r.label) { const q = T.toV(w, r.at[0], r.at[1]); pill(g, r.label, q[0], q[1] - R - px * .95, px, r.color); }
  }
  /** Komutun yazıyla hâli: "7 Ali: Pas → 9 Mehmet". */
  function orderText(doc, o) { const ids = byId(doc), n = i => i ? [i.no, i.name].filter(x => x !== null && x !== undefined && x !== '').join(' ') || tr("oyuncu_2") : '', K = ORDERS[o.k]; return `${n(ids.get(o.id))}: ${K.label}${o.tg ? ' → ' + n(ids.get(o.tg)) : (o.k === 'shoot' || o.k === 'header') && !o.to ? ' → ' + tr("km_kale") : ''}${o.n ? ` (${o.n})` : ''}`; }

  Object.assign(T, { ORDERS, TEAMS, ordersOf, orderAt, cleanOrders, runOrders, adapt, giveOrders: give, cancelOrder: cancel, dropOrders: drop, teamOrders, ballOf, holderOf, giveBall, goalFor, live, orderPaths, drawOrders, orderText, pill });
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
