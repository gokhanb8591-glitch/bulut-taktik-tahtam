/* Kadro ve idman durumu: yoklamadan (yoklama.js) gelen son idmanlar oyuncu listesinde görünür, tek dokunuşla yalnız gelenler dizilir.
 * Durum tahtaya ve paylaşılan görüntülere hiç yazılmaz. */
(root => {
  'use strict';
  const T = root.bttCore || require('./core.js');
  const ST = { p: [tr("geldi"), '✓'], l: [tr("gec_geldi"), '✓'], a: [tr("gelmedi"), '✕'], e: [tr("izinli"), tr("i")], i: [tr("hasta"), 'H'] }, came = c => c === 'p' || c === 'l';
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  /** İdmanın kısa adı: Bugün 18:00, Dün, 24 Aralık. */
  function dayName(s, now = new Date()) { const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1); return s.d === iso(now) ? tr("bugun", s.s) : s.d === iso(y) ? tr("dun") : new Date(s.d + 'T12:00:00').toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long' }); }
  /** Oyuncunun durumu: son idmandaki harf, okunur cümle, uyarı rengi gerekir mi. Yoklama yoksa null. */
  function stat(g, p, k = 0) {
    if (!g || !g.ses || !g.ses.length) return null; const yk = p.tr || [], c = yk[k] || null, known = yk.filter(Boolean), n = known.filter(came).length;
    return { c, tr: g.ses.map((_, i) => yk[i] || null), warn: c === 'a' || c === 'e' || c === 'i', text: c ? ST[c][0] : tr("yoklamada_yok"), full: `${c ? ST[c][0] : tr("yoklamada_yok")}${known.length > 1 ? ` ${tr("son_idmanda", known.length, n)}` : ''}` };
  }
  /** k: hangi idman (-1 bütün grup), both: kalan oyuncular karşı takımın boş yerlerine de girer.
   *  Tahtayı yalnız gelenlerle kurar. Seçili gruptan gelmeyenler sahadan ve yedekten çıkar, başka gruptan alınanlar kalır. */
  function fill(doc, g, k, both) {
    const inG = new Set(g.players.map(p => p.id)), here = g.players.filter(p => k < 0 || came((p.tr || [])[k])), ok = new Set(here.map(p => p.id)), mine = () => doc.items.filter(i => i.t === 'p' && i.team === 'a');
    if (!here.length) return null;
    if (!mine().length) { const z = doc.pitch.type === 'futsal' ? ['1-2-1', '2-2'] : ['4-4-2', '3-3-1', '2-3-1', '1-2-1']; T.applyFormation(doc, 'a', z.find(f => 1 + f.split('-').reduce((a, b) => a + +b, 0) <= here.length) || '1-2-1', 'half'); }
    let gone = 0; for (const i of mine()) if (inG.has(i.pid) && !ok.has(i.pid)) { Object.assign(i, { name: '', pid: null, photo: null }); gone++; }
    doc.bench.a = doc.bench.a.filter(p => { const out = inG.has(p.pid) && !ok.has(p.pid); if (out) gone++; return !out; });
    const on = new Set([...mine(), ...doc.bench.a].map(p => p.pid).filter(Boolean)), wait = here.filter(p => !on.has(p.id)), role = p => T.POS_ROLE[p.pos] || null, free = () => mine().filter(i => !i.name);
    for (const pass of [0, 1]) for (const p of [...wait]) if (free().some(i => pass ? !i.gk && role(p) !== 'GK' : role(p) && i.role === role(p))) { T.placePlayer(doc, 'a', p); wait.splice(wait.indexOf(p), 1); }
    // Çalışmada karşı takım da bizim oyuncularımızdan kurulur.
    if (both) for (const p of [...wait]) { const l = doc.items.filter(i => i.t === 'p' && i.team === 'b' && !i.name), gk = role(p) === 'GK', x = l.find(i => !!i.gk === gk) || l.find(i => !i.gk); if (x) { Object.assign(x, { name: p.name, pid: p.id, photo: p.photo || null }); T.giveNo(doc, 'b', x, p.no); wait.splice(wait.indexOf(p), 1); } }
    for (const p of wait) { const b = T.person({ ...p, pid: p.id, role: role(p) }); doc.bench.a.push(b); T.giveNo(doc, 'a', b, p.no); }
    return { came: here.length, field: mine().filter(i => i.name).length, bench: doc.bench.a.length, gone, empty: free().length };
  }
  const dots = (g, st) => `<span class="ys" aria-hidden="true">${st.tr.map((c, i) => `<i class="y${c || '0'}${i ? '' : ' f'}">${c ? ST[c][1] : '·'}</i>`).reverse().join('')}</span>`;
  const G = { stat, fill, dots, dayName, came, ST };
  root.bttKadro = G; if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
