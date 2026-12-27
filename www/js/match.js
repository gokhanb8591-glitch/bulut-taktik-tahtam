/* Bulut Taktik Tahtam: maç kaydının hesapları. DOM'a bağlı değildir; bttCore'a eklenir (T.MATCH).
 *
 * Kayıt (kind 'match'), data:
 *   { opp, away, title, date, time, place, len: devre dakikası, n: devre sayısı, board: maç tahtası, done, gap: değişiklik önerisi aralığı (dk, 0 yok),
 *     sq: [{ id, pid, no, name, gk, s: 1 ilk kadroda, xy: atılınca tahtadaki son yeri }],
 *     per: [{ acc: biriken saniye, run: çalışıyorsa başlangıç anı (ms) ya da null, end: 1 bitti }],
 *     ev: [{ id, k: goal | own | yellow | y2 | red | sub | note, t: 'a' biz / 'b' rakip, h: devre, s: devrenin saniyesi, p: oyuncu, q: asist ya da giren, n: yazı, how / cele: 3D özette golün canlandırması ve sevinci }] }
 * Süre, başlangıç anından hesaplanır: uygulama kapansa, telefon kilitlense de saat doğru kalır. Skor, kimin sahada olduğu ve oynanan süre
 * her zaman olaylardan hesaplanır; bir olay silinince ya da düzeltilince hepsi kendiliğinden düzelir. */
(function (root) {
  'use strict';
  const T = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.bttCore;
  const KINDS = ['goal', 'own', 'yellow', 'y2', 'red', 'sub', 'note'], MAX = 6 * 3600;
  const int = (v, a, b, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; }, str = (v, n) => String(v ?? '').trim().slice(0, n);

  /** Bozuk ya da eksik kayıt ekranı kilitlemez. */
  function norm(d) {
    d = d && typeof d === 'object' ? d : {}; const o = { opp: str(d.opp, 60), away: !!d.away, title: str(d.title, 60), date: str(d.date, 10), time: str(d.time, 5), place: str(d.place, 80), len: int(d.len, 1, 60, 45), n: int(d.n, 1, 4, 2), board: d.board || null, done: !!d.done, ...(int(d.gap, 0, 45, 0) ? { gap: int(d.gap, 0, 45, 0) } : {}) };
    const arr = x => (Array.isArray(x) ? x : []).filter(y => y && typeof y === 'object');
    o.sq = arr(d.sq).filter(p => p.id).map(p => ({ id: String(p.id), pid: p.pid || null, no: T.num(p.no), name: str(p.name, 60), ...(p.gk ? { gk: 1 } : {}), ...(p.s ? { s: 1 } : {}), ...(Array.isArray(p.xy) && p.xy.every(Number.isFinite) ? { xy: p.xy.slice(0, 2) } : {}) })); const ids = new Set(o.sq.map(p => p.id));
    o.per = arr(d.per).slice(0, 8).map(p => ({ acc: int(p.acc, 0, MAX, 0), run: !p.end && Number(p.run) > 0 ? Number(p.run) : null, ...(p.end ? { end: 1 } : {}) }));
    o.ev = arr(d.ev).filter(e => KINDS.includes(e.k)).map(e => ({ id: e.id || T.iid(), k: e.k, t: e.t === 'b' ? 'b' : 'a', h: int(e.h, 0, 7, 0), s: int(e.s, 0, MAX, 0), ...(ids.has(e.p) ? { p: e.p } : {}), ...(ids.has(e.q) ? { q: e.q } : {}), ...(str(e.n, 200) ? { n: str(e.n, 200) } : {}), ...(str(e.how, 60) ? { how: str(e.how, 60) } : {}), ...(str(e.cele, 20) ? { cele: str(e.cele, 20) } : {}) })).filter(e => e.k !== 'sub' || (e.p && e.q && e.p !== e.q));
    return o;
  }

  // ---------- Saat ----------
  const cur = m => m.per.length - 1, live = m => !!(m.per.length && m.per[cur(m)].run);
  const phase = m => m.done ? 'done' : !m.per.length ? 'wait' : m.per[cur(m)].end ? 'break' : live(m) ? 'live' : 'pause';
  const secs = (m, h, now = Date.now()) => { const p = m.per[h]; return p ? Math.min(MAX, p.acc + (p.run ? Math.max(0, Math.floor((now - p.run) / 1000)) : 0)) : 0; };
  const start = (m, now = Date.now()) => { if (m.done) return; const p = m.per[cur(m)]; if (!p || p.end) { if (m.per.length < 8) m.per.push({ acc: 0, run: now }); } else if (!p.run) p.run = now; };
  const pause = (m, now = Date.now()) => { const p = m.per[cur(m)]; if (p && p.run) { p.acc = secs(m, cur(m), now); p.run = null; } };
  const endHalf = (m, now = Date.now()) => { pause(m, now); const p = m.per[cur(m)]; if (p) p.end = 1; };
  const finish = (m, now = Date.now()) => { if (m.per.length) endHalf(m, now); m.done = true; };
  const reopen = m => { m.done = false; const p = m.per[cur(m)]; if (p) delete p.end; };
  /** Saati düzeltir: düdüğe geç basıldıysa. */
  const shift = (m, by, now = Date.now()) => { const p = m.per[cur(m)]; if (!p || p.end) return; const r = !!p.run; pause(m, now); p.acc = Math.min(MAX, Math.max(0, p.acc + by)); if (r) p.run = now; };
  const clock = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  /** Maç dakikası: 45 dakikalık ilk devrenin 47. dakikası "45+2". */
  const EXTRA = 15, span = (m, h) => h < m.n ? m.len : EXTRA, base = (m, h) => h <= m.n ? h * m.len : m.n * m.len + (h - m.n) * EXTRA;      // uzatma devreleri 15 dakikadır
  const minute = (m, h, s) => { const k = Math.floor(s / 60) + 1, L = span(m, h); return k > L ? `${base(m, h) + L}+${k - L}` : String(base(m, h) + k); };
  const at = (m, now) => ({ h: Math.max(0, cur(m)), s: secs(m, Math.max(0, cur(m)), now) });
  /** Yazılan dakika ("67", "45+2") → devre ve saniye; anlaşılmazsa null. */
  function parse(m, v) {
    const x = /^\s*(\d{1,3})\s*(?:\+\s*(\d{1,2}))?\s*['.]?\s*$/.exec(v || ''); if (!x) return null; const a = +x[1], b = +(x[2] || 0); if (!a) return null; const last = Math.max(0, cur(m));
    for (let h = 0; h <= last; h++) { const z = base(m, h), L = span(m, h); if (b ? a === z + L : a <= z + L) return { h, s: (a - z + b - 1) * 60 }; }
    return b ? null : { h: last, s: (a - base(m, last) - 1) * 60 };
  }

  // ---------- Olaylardan hesaplananlar ----------
  const sorted = m => m.ev.map((e, i) => [e, i]).sort((a, b) => a[0].h - b[0].h || a[0].s - b[0].s || a[1] - b[1]).map(x => x[0]);
  const score = m => { const o = { a: 0, b: 0 }; for (const e of m.ev) if (e.k === 'goal') o[e.t]++; else if (e.k === 'own') o[e.t === 'a' ? 'b' : 'a']++; return o; };      // own: kendi kalesine; t, topu kendi kalesine atan takım
  /** Oyuncu başına: sahada mı, oynadığı saniye, gol, asist, kart. */
  function stats(m, now = Date.now()) {
    const base = [0]; for (let h = 0; h < m.per.length; h++) base.push(base[h] + secs(m, h, now)); const total = base[m.per.length], out = new Map();
    for (const p of m.sq) out.set(p.id, { on: !!p.s, from: p.s ? 0 : null, sec: 0, goal: 0, own: 0, as: 0, y: 0, red: 0, used: !!p.s });
    const off = (o, t) => { if (o && o.on) { o.sec += Math.max(0, t - o.from); o.on = false; } };
    for (const e of sorted(m)) {
      const t = Math.min(total, (base[e.h] ?? total) + e.s), p = out.get(e.p), q = out.get(e.q); if (e.t === 'b') continue;
      if (e.k === 'goal') { if (p) p.goal++; if (q) q.as++; } else if (e.k === 'own') { if (p) p.own++; } else if (e.k === 'yellow') { if (p) p.y++; }
      else if (e.k === 'red' || e.k === 'y2') { if (p) { if (e.k === 'y2') p.y++; p.red = 1; off(p, t); } }
      else if (e.k === 'sub') { off(p, t); if (q && !q.on && !q.red) { q.on = true; q.from = t; q.used = true; } }
    }
    for (const o of out.values()) if (o.on) o.sec += Math.max(0, total - o.from); return out;
  }
  /** Süreyi paylaştırma önerisi: en çok oynayan çıksın, en az oynayan girsin (fark en az bir dakika). due: hoca seçtiği aralık doldu. */
  function suggest(m, now = Date.now()) {
    if (!m.gap || m.done || !m.per.length) return null; const st = stats(m, now), l = m.sq.filter(p => !p.gk && !st.get(p.id).red), S = p => st.get(p.id).sec, out = l.filter(p => st.get(p.id).on).sort((a, b) => S(b) - S(a))[0], inn = l.filter(p => !st.get(p.id).on).sort((a, b) => S(a) - S(b))[0]; if (!out || !inn || S(out) - S(inn) < 60) return null;
    const abs = (h, s) => m.per.slice(0, h).reduce((t, _, i) => t + secs(m, i, now), 0) + s, last = m.ev.filter(e => e.k === 'sub').reduce((t, e) => Math.max(t, abs(e.h, e.s)), 0); return { out: out.id, in: inn.id, due: live(m) && abs(cur(m), secs(m, cur(m), now)) - last >= m.gap * 60 };
  }
  const mins = s => Math.round(s / 60);

  // ---------- Tahta ----------
  const key = p => p.pid ? 'p' + p.pid : `n${p.no ?? ''}|${p.name || ''}`;
  /** Tahtadaki takımdan maç kadrosu. */
  const squadOf = doc => [...doc.items.filter(i => i.t === 'p' && i.team === 'a').sort((a, b) => (b.gk ? 1 : 0) - (a.gk ? 1 : 0) || (a.no ?? 99) - (b.no ?? 99)).map(p => ({ id: T.iid(), pid: p.pid || null, no: T.num(p.no), name: p.name || '', ...(p.gk ? { gk: 1 } : {}), s: 1 })), ...doc.bench.a.map(p => ({ id: T.iid(), pid: p.pid || null, no: T.num(p.no), name: p.name || '' }))];
  /** Maç tahtasını o anki kadroya getirir: giren, çıkanın yerine geçer; atılan sahadan iner. Dönen: değişti mi. */
  function lineup(doc, m) {
    const st = stats(m), by = new Map(m.sq.map(p => [key(p), p])), subs = sorted(m).filter(e => e.k === 'sub'), items = doc.items.filter(i => i.t === 'p' && i.team === 'a'), known = items.filter(i => by.has(key(i))), here = new Set(known.map(i => by.get(key(i)).id)), wait = new Set(m.sq.filter(p => st.get(p.id).on && !here.has(p.id)).map(p => p.id)); let ch = false;
    const find = id => m.sq.find(p => p.id === id), unbench = p => { doc.bench.a = doc.bench.a.filter(x => key(x) !== key(p)); }, benched = i => { const o = T.person(i); if (!doc.bench.a.some(x => key(x) === key(o))) doc.bench.a.push(o); }, wear = (i, p) => { const o = doc.bench.a.find(x => key(x) === key(p)); Object.assign(i, { no: p.no, name: p.name, pid: p.pid, photo: (o && o.photo) || null }); delete i.an; unbench(p); };
    const next = id => { const seen = new Set(); let x = id; while (!seen.has(x)) { seen.add(x); const e = [...subs].reverse().find(s => s.p === x && !seen.has(s.q)) || [...subs].reverse().find(s => s.q === x && !seen.has(s.p)); if (!e) return null; x = e.p === x ? e.q : e.p; if (wait.has(x)) return x; } return null; };
    for (const i of known) { const p = by.get(key(i)); if (st.get(p.id).on) continue; ch = true; const n = st.get(p.id).red ? null : next(p.id) || [...wait][0]; benched(i); if (n) { wait.delete(n); wear(i, find(n)); } else { p.xy = [i.x, i.y]; doc.items = doc.items.filter(x => x !== i); } }
    for (const id of wait) { ch = true; const p = find(id), o = doc.bench.a.find(x => key(x) === key(p)) || p, no = doc.items.filter(i => i.t === 'p' && i.team === 'a' && !i.name); unbench(p); no.forEach(i => { i.name = ' '; }); T.placePlayer(doc, 'a', { id: p.pid, name: p.name, no: p.no, photo: o.photo || null, pos: p.gk ? 'goalkeeper' : null }); no.forEach(i => { i.name = ''; }); const i = doc.items.find(x => x.t === 'p' && x.team === 'a' && key(x) === key(p)); if (i && p.xy) [i.x, i.y] = p.xy; delete p.xy; }
    return ch;
  }

  /** Bütün maçlardan oyuncu toplamları, çok oynayandan aza. Kadrodaki oyuncu kimliğiyle, elle yazılan adıyla eşleşir. */
  function season(list) {
    const o = new Map(); for (const m of list) { if (!m.per.length) continue; const st = stats(m); for (const p of m.sq) { const s = st.get(p.id); if (!p.name || !(s.used || s.y || s.red)) continue; const k = p.pid ? 'p' + p.pid : 'n' + p.name, x = o.get(k) || { name: p.name, no: p.no, m: 0, sec: 0, goal: 0, as: 0, y: 0, red: 0 }; if (s.used) x.m++; x.sec += s.sec; for (const f of ['goal', 'as', 'y', 'red']) x[f] += s[f]; o.set(k, x); } }
    return [...o.values()].sort((a, b) => b.sec - a.sec || a.name.localeCompare(b.name));
  }

  T.MATCH = { norm, phase, live, cur, secs, start, pause, endHalf, finish, reopen, shift, clock, minute, at, parse, span, sorted, score, stats, suggest, mins, key, squadOf, lineup, season };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
