// Bulut Taktik Tahtam çekirdeği: node tests/core.test.cjs
require('../www/lang/tr.js'); require('../www/js/i18n.js');
const assert = require('assert'), T = require('../www/js/core.js');
let n = 0; const test = (name, f) => { f(); n++; console.log('PASS ', name); };
const players = (d, t) => d.items.filter(i => i.t === 'p' && i.team === t);
test('Her diziliş doğru sayıda, tekrarsız numarayla ve saha içinde yerleşir', () => {
  for (const [, fs] of T.FORMS) for (const f of fs) for (const type of Object.keys(T.PITCH)) for (const team of ['a', 'b']) for (const sp of ['half', 'full']) {
    const s = T.slots(f, type, team, sp), [x, y, w, h] = T.PITCH[type].crop; assert.equal(s.length, T.sizeOf(f)); assert.equal(new Set(s.map(q => q.no)).size, s.length, f);
    for (const q of s) assert(q.x >= x && q.x <= x + w && q.y >= y && q.y <= y + h, f + type);
    for (let i = 0; i < s.length; i++) for (let j = 0; j < i; j++) assert(Math.hypot(s[i].x - s[j].x, s[i].y - s[j].y) > h * .072, `üst üste ${f} ${type} ${sp}`);
  }
  assert.deepEqual(T.FORMS[0][1].map(T.sizeOf), Array(7).fill(11)); assert(T.FORMS[1][1].every(f => T.sizeOf(f) === 8)); assert(T.FORMS[2][1].every(f => T.sizeOf(f) === 7));
});
test('Diziliş değişince isimler korunur, artanlar yedeğe iner, geri büyüyünce yer açılır', () => {
  const d = T.newDoc(); T.applyFormation(d, 'a', '4-4-2', 'half'); players(d, 'a').forEach((p, i) => { p.name = 'Oyuncu ' + i; p.no = 20 + i; });
  T.applyFormation(d, 'a', '4-3-3', 'half'); assert.equal(new Set(players(d, 'a').map(p => p.name)).size, 11); assert.equal(d.bench.a.length, 0); assert.equal(players(d, 'a').find(p => p.gk).name, 'Oyuncu 0');
  T.applyFormation(d, 'a', '2-3-1', 'half'); assert.equal(players(d, 'a').length, 7); assert.equal(d.bench.a.length, 4);
  T.applyFormation(d, 'a', '4-4-2', 'half'); const p = players(d, 'a'); assert.equal(p.length, 11); assert.equal(new Set(p.map(q => q.no)).size, 11); assert.equal(p.filter(q => q.name).length, 7);
});
test('Kadrodan oyuncu mevkisine uyan boş yere girer', () => {
  const d = T.newDoc(); T.applyFormation(d, 'a', '4-4-2', 'half');
  assert(T.placePlayer(d, 'a', { id: 5, name: 'Kaleci K', no: 12, pos: 'goalkeeper' }).gk); assert.equal(T.placePlayer(d, 'a', { id: 6, name: 'Forvet F', no: null, pos: 'forward' }).role, 'F');
  assert.equal(players(d, 'a').length, 11); T.placePlayer(d, 'a', { id: 7, name: 'İkinci Kaleci', no: 1, pos: 'goalkeeper' }); assert.equal(players(d, 'a').filter(p => p.gk).length, 1);
});
test('Yatay/dikey ve yakınlaştırmada ekran-saha dönüşümü tersinirdir; dikeyde hücum yukarıdır', () => {
  for (const orient of ['h', 'v']) for (const type of Object.keys(T.PITCH)) { const d = T.newDoc({ type, orient }), w = T.makeView(d, 390, 600, { z: 2.2, x: 14, y: -30 }), [cx, cy] = T.PITCH[type].crop, p = T.fromV(w, ...T.toV(w, cx + 7, cy + 5)); assert(Math.abs(p[0] - cx - 7) < 1e-6 && Math.abs(p[1] - cy - 5) < 1e-6); }
  const w = T.makeView(T.newDoc(), 390, 600); assert(T.toV(w, 100, 10)[1] < T.toV(w, 5, 10)[1]); assert(T.toV(w, 50, 10)[0] < T.toV(w, 50, 60)[0]);
});
test('Hizalama ve eşit aralık ekranda görünen yöne göre çalışır', () => {
  for (const o of ['v', 'h']) {
    const mk = () => [[10, 5], [30, 40], [22, 9]].map(([x, y]) => ({ id: T.iid(), t: 'p', x, y })), sx = i => o === 'v' ? i.y : i.x, sy = i => o === 'v' ? -i.x : i.y;
    let a = mk(); const m = Math.min(...a.map(sx)); T.align(a, 'left', o); assert(a.every(i => Math.abs(sx(i) - m) < .02));
    a = mk(); T.align(a, 'cy', o); assert(a.every(i => Math.abs(sy(i) - sy(a[0])) < .02));
    a = mk(); T.align(a, 'dx', o); const s = a.map(sx).sort((p, q) => p - q); assert(Math.abs(s[1] - s[0] - (s[2] - s[1])) < .03);
  }
});
test('Dokunma: oyuncu 22 px yakından seçilir, çizgi ve dolu bölge bulunur', () => {
  const d = T.newDoc(), w = T.makeView(d, 390, 600); d.items = [{ id: 'z', t: 's', k: 'rect', fill: 1, p: [[20, 20], [60, 50]] }, { id: 'l', t: 's', k: 'pass', p: [[30, 30], [50, 30]] }, { id: 'p', t: 'p', team: 'a', x: 40, y: 30 }];
  const at = (x, y, dx = 0) => { const q = T.toV(w, x, y); return T.hit(null, d, w, [q[0] + dx, q[1]])?.id; };
  assert.equal(at(40, 30, 21), 'p'); assert.equal(at(48, 30), 'l'); assert.equal(at(25, 45), 'z'); assert.equal(at(90, 60), undefined);
});
test('Saha değişimi: futsala oranla taşınır, yarı sahaya geçince dışarıda kalan sayılır', () => {
  const d = T.newDoc(); d.items = [{ id: 'p', t: 'p', team: 'a', x: 52.5, y: 34 }]; T.setPitch(d, 'futsal'); assert.deepEqual([d.items[0].x, d.items[0].y], [20, 10]);
  const e = T.newDoc(); e.items = [{ id: 'p', t: 'p', team: 'a', x: 10, y: 34 }]; assert.equal(T.setPitch(e, 'half'), 1); assert.equal(e.items[0].x, 10);
});
test('Bozuk kayıt ekranı kilitlemez', () => { const d = T.normalize({ items: [null, { id: 1, t: 'p' }, { id: 'a', t: 's', k: 'yok', p: [[1, 1]] }, { id: 'b', t: 'p', x: 1, y: 2, team: 'a' }], pitch: { type: 'x' }, bench: [] }); assert.equal(d.items.length, 1); assert.equal(d.pitch.type, 'full'); });
const anim = () => { const d = T.newDoc(); d.items = [{ id: 'a', t: 'p', team: 'a', no: 1, x: 10, y: 10, dir: null }, { id: 'b', t: 'e', k: 'ball', x: 12, y: 10, dir: 0 }, { id: 'c', t: 'e', k: 'cone', x: 30, y: 30, dir: 0 }]; return d; };
test('Kare ekleme: yeni kare öncekini devralır; önceki karedeki taşıma kımıldamamış sonrakileri de taşır; malzeme sabittir', () => {
  const d = anim(); T.addFrame(d); T.addFrame(d); T.syncFrames(d); assert.equal(d.frames.length, 3); assert.equal(d.fi, 2); assert(!d.items[2].tr);
  T.setFrame(d, 1); d.items[0].x = 50; T.syncFrames(d); assert.deepEqual(d.items[0].tr.map(q => q[0]), [10, 50, 50]); T.setFrame(d, 2); d.items[0].x = 70; T.syncFrames(d); T.setFrame(d, 1); d.items[0].x = 40; T.syncFrames(d); assert.deepEqual(d.items[0].tr.map(q => q[0]), [10, 40, 70]);
  T.setFrame(d, 0); T.addFrame(d); assert.deepEqual(d.items[0].tr.map(q => q[0]), [10, 10, 40, 70]); T.delFrame(d, 1); assert.deepEqual(d.items[0].tr.map(q => q[0]), [10, 40, 70]); assert.deepEqual(T.normalize(T.clone(d)), T.clone(d), 'kaydet-aç aynı');
  T.delFrame(d, 0); T.delFrame(d, 0); assert(!d.frames && !d.items[0].tr && d.fi === undefined); assert.equal(d.items[0].x, 70);
});
test('Oynatıcı karelerde tam yerinde, arada yol üstündedir; eğri yol orta noktadan geçer; asıl tahta değişmez', () => {
  const d = anim(); T.addFrame(d); d.items[0].x = 50; T.syncFrames(d); d.items[0].tr[1].push(30, 25); T.addFrame(d); d.items[0].y = 40; d.items[0].dir = 90; T.syncFrames(d); const s = JSON.stringify(d), P = T.player(d), at = t => { const i = P.at(t).items[0]; return [i.x, i.y]; };
  for (const k of [0, 1, 2]) at(k).forEach((v, j) => assert(Math.abs(v - d.items[0].tr[k][j]) < 1e-9)); let near = 1e9, prev = at(0), jump = 0; for (let t = 0; t <= 2; t += .01) { const q = at(t); near = Math.min(near, Math.hypot(q[0] - 30, q[1] - 25)); jump = Math.max(jump, Math.hypot(q[0] - prev[0], q[1] - prev[1])); prev = q; } assert(near < .6, 'orta nokta ' + near); assert(jump < 1.6, 'sıçrama ' + jump); assert.equal(JSON.stringify(d), s);
});
test('Yalnız bir karede gösterilen çizim kare eklenip silinince doğru karede kalır; futsala geçince bütün kareler taşınır', () => {
  const d = anim(); d.items.push({ id: 's', t: 's', k: 'line', p: [[1, 1], [5, 5]] }); T.addFrame(d); d.items[3].fr = 1; T.setFrame(d, 0); T.addFrame(d); assert.equal(d.items[3].fr, 2); assert(!T.visible(d, d.items[3])); T.delFrame(d, 0); assert.equal(d.items[3].fr, 1); T.delFrame(d, 1); assert.equal(d.items.length, 3);
  const e = anim(); T.addFrame(e); e.items[0].x = 100; T.syncFrames(e); T.setPitch(e, 'futsal'); T.syncFrames(e); assert(e.items[0].tr.every(q => q[0] <= 40 && q[1] <= 20)); assert.equal(e.items[0].x, e.items[0].tr[1][0]);
});
test('Çalışma bilgisi temizlenir; boşsa hiç yazılmaz', () => {
  assert.equal(T.cleanMeta({ topics: ['yok'], notes: ' ' }), null); assert.deepEqual(T.cleanMeta({ topics: ['Pas'], pmin: '12', pmax: 8, min: 'x', goal: ' Tek pas ' }), { topics: ['Pas'], pmin: 8, pmax: 12, goal: 'Tek pas' }); assert(!('meta' in T.normalize({ items: [], meta: [] })));
});
test('Bağ: sıra çaprazlaşmaz, oyuncu tek bağda, birlikte hareket yalnız istenince, bozuk kayıt temizlenir', () => {
  const d = T.newDoc(); d.items = [[10, 40], [12, 10], [11, 60], [10, 25], [50, 30]].map(([x, y], i) => ({ id: 'p' + i, t: 'p', team: 'a', x, y })); const l = T.link(d, d.items.slice(0, 4)); assert.deepEqual(l.ids, ['p1', 'p3', 'p0', 'p2']); assert.equal(T.linkSegs(d).length, 3); l.loop = 1; assert.equal(T.linkSegs(d).length, 4);
  assert.equal(T.movers(d, [d.items[0]]).length, 4); l.move = 0; assert.equal(T.movers(d, [d.items[0]]).length, 1); T.link(d, [d.items[2], d.items[4]]); assert.deepEqual(d.links.map(x => x.ids.length), [3, 2]); assert.deepEqual(T.normalize(T.clone(d)).links, d.links); d.items = d.items.filter(i => i.id !== 'p4'); T.syncFrames(d); assert.equal(d.links.length, 1);
  assert(!('links' in T.normalize({ items: d.items, links: [{ id: 'x', ids: ['yok', 'p0'] }, null] })));
});
test('Numarası olmayan ya da 0 olan oyuncu sıradaki numarayı alır; gerçek numara önceliklidir, kimse aynı numarayı taşımaz', () => {
  const d = T.newDoc(); T.applyFormation(d, 'a', '4-3-3', 'full'); const nos = () => [...players(d, 'a'), ...d.bench.a].map(p => p.no), uniq = () => { assert(nos().every(n => n > 0), nos().join()); assert.equal(new Set(nos()).size, nos().length, nos().join()); };
  for (let i = 0; i < 11; i++) T.placePlayer(d, 'a', { id: i + 1, name: 'Çocuk ' + i, no: i % 2 ? 0 : null }); assert.deepEqual(nos().sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  for (let i = 0; i < 3; i++) { const b = T.person({ name: 'Yedek ' + i, no: 0 }); d.bench.a.push(b); T.giveNo(d, 'a', b, 0); } assert.deepEqual(d.bench.a.map(p => p.no), [12, 13, 14]);
  const p = players(d, 'a')[3]; T.giveNo(d, 'a', p, 13); assert.equal(p.no, 13); uniq(); T.applyFormation(d, 'a', '3-5-2', 'full'); uniq();
  const old = T.clone(d); [...old.items, ...old.bench.a].forEach(q => { q.no = 0; delete q.an; }); const fixed = T.normalize(old); assert.deepEqual([...players(fixed, 'a'), ...fixed.bench.a].map(q => q.no), Array.from({ length: 14 }, (_, i) => i + 1));
  const blank = T.normalize({ items: [{ id: 'x', t: 'p', team: 'a', x: 1, y: 1, no: null, name: 'Ali' }] }); assert.equal(blank.items[0].no, null); // hocanın bilerek sildiği numara geri gelmez
});
require('../www/js/orders.js'); require('../www/js/plays.js'); require('../www/js/match.js');
const squad = () => { const d = T.newDoc(); T.applyFormation(d, 'a', '4-3-3', 'full'); T.applyFormation(d, 'b', '4-4-2', 'full'); d.items.push({ id: 'top', t: 'e', k: 'ball', x: 0, y: 0 }); return d; };
test('Komut: pas topu arkadaşa götürür, koşu oyuncuyu hedefe; komut kalkınca oyuncu yerinde kalır', () => {
  const d = squad(), [a, b] = [10, 7].map(n => players(d, 'a').find(p => p.no === n)); T.giveBall(d, a.id, 0); assert(T.ballOf(d, a.id, 0)); T.giveOrders(d, [{ id: a.id, k: 'pass', tg: b.id }, { id: b.id, k: 'run', to: [60, 30] }]); T.syncFrames(d);
  assert.equal(d.frames.length, 2); assert(T.ballOf(d, b.id, 1), 'top pası alanda olmalı'); assert(!T.ballOf(d, a.id, 1)); assert(Math.hypot(b.tr[1][0] - 60, b.tr[1][1] - 30) < .01); assert(d.frames[1].s >= .5);
  T.cancelOrder(d, 1, b.id); T.syncFrames(d); assert(Math.hypot(b.tr[1][0] - b.tr[0][0], b.tr[1][1] - b.tr[0][1]) < .01); assert(T.ballOf(d, b.id, 1));
});
test('Komut: bozuk ve silinmiş oyuncuya ait komutlar temizlenir; komutsuz eski kayıt hiç değişmez; kaydet-aç aynı kalır', () => {
  const d = squad(), a = players(d, 'a')[5]; T.giveOrders(d, [{ id: a.id, k: 'run', to: [40, 20] }]); T.syncFrames(d); const n = T.normalize(T.clone(d)); assert.deepEqual(T.normalize(T.clone(n)), n); assert.equal(T.orderAt(n, 1, a.id).k, 'run');
  const x = T.clone(d); x.frames[1].c.push({ id: 'yok', k: 'run', to: [1, 1] }, { id: a.id, k: 'uçur' }, null); assert.equal(T.normalize(x).frames[1].c.length, 1);
  const old = squad(); T.addFrame(old); T.syncFrames(old); assert(!JSON.stringify(T.normalize(T.clone(old)).frames).includes('"c"'));
});
test('Komut: takım komutu kaleciyi oynatmaz ve kimseyi sahadan çıkarmaz', () => {
  for (const k of Object.keys(T.TEAMS)) for (const t of ['a', 'b']) { const d = squad(); T.giveBall(d, players(d, t === 'a' ? 'b' : 'a')[9].id, 0); const l = T.teamOrders(d, t, k); if (!l || !l.length) continue; T.giveOrders(d, l); T.syncFrames(d); const [x, y, w, h] = T.area(d); for (const p of players(d, t)) { const q = (p.tr || [])[1]; if (q) assert(q[0] >= x - 3 && q[0] <= x + w + 3 && q[1] >= y - 3 && q[1] <= y + h + 3, k + ' ' + p.no + ' ' + q); } if (k === 'up') assert(!l.some(o => players(d, t).find(p => p.id === o.id).gk)); }
});
test('Hazır hareketler: hepsi geçerli tahta, topu oynayan her komutta top gerçekten o oyuncuda', () => {
  assert.equal(T.PLAYS.length, 9); for (const p of T.PLAYS) { const d = p.make(), n = T.normalize(T.clone(d)); assert.deepEqual(T.normalize(T.clone(n)), n, p.k); assert(n.frames.length > 2, p.k); n.frames.forEach((f, k) => (f.c || []).forEach(o => { const K = T.ORDERS[o.k]; assert(K, p.k); if (o.tg) assert(n.items.some(i => i.id === o.tg), p.k); if (K.ball) assert(T.ballOf(n, o.id, k - 1), `${p.k}: adım ${k} ${T.orderText(n, o)}`); })); }
});
const M = T.MATCH, mt = o => M.norm({ opp: 'Rakip', len: 45, n: 2, sq: Array.from({ length: 14 }, (_, i) => ({ id: 's' + (i + 1), pid: i + 1, no: i + 1, name: 'O' + (i + 1), gk: !i, s: i < 11 })), ...o });
test('Maç saati: uygulama kapansa da sürer; duraklatma, düzeltme, devre ve uzatma dakikaları', () => {
  const m = mt(), t0 = 1e12; assert.equal(M.phase(m), 'wait'); M.start(m, t0); assert.equal(M.secs(m, 0, t0 + 600e3), 600); const again = M.norm(JSON.parse(JSON.stringify(m))); assert.equal(M.secs(again, 0, t0 + 600e3), 600);
  M.pause(m, t0 + 600e3); assert.equal(M.secs(m, 0, t0 + 900e3), 600); assert.equal(M.phase(m), 'pause'); M.start(m, t0 + 900e3); M.shift(m, 60, t0 + 900e3); assert.equal(M.secs(m, 0, t0 + 900e3), 660); M.shift(m, -9999, t0 + 900e3); assert.equal(M.secs(m, 0, t0 + 900e3), 0);
  assert.equal(M.minute(m, 0, 0), '1'); assert.equal(M.minute(m, 0, 44 * 60 + 59), '45'); assert.equal(M.minute(m, 0, 46 * 60), '45+2'); assert.equal(M.minute(m, 1, 0), '46'); assert.equal(M.minute(m, 1, 47 * 60), '90+3'); assert.equal(M.minute(m, 2, 0), '91'); assert.equal(M.minute(m, 3, 0), '106');
  M.endHalf(m, t0 + 2e6); M.start(m, t0 + 3e6); for (const [h, s] of [[0, 0], [0, 2640], [0, 2760], [1, 0], [1, 2820]]) assert.deepEqual(M.parse(m, M.minute(m, h, s)), { h, s }); for (const x of ['', 'abc', '0', '44+2']) assert.equal(M.parse(m, x), null);
});
test('Maç: skor, süre, kart ve değişiklik olaylardan hesaplanır; olay silinince düzelir; çıkan yeniden girebilir', () => {
  const m = mt({ per: [{ acc: 2700, end: 1 }, { acc: 2700, end: 1 }], done: true }); m.ev = M.norm({ ...m, ev: [{ k: 'goal', t: 'a', h: 0, s: 60, p: 's9', q: 's10' }, { k: 'own', t: 'b', h: 0, s: 90 }, { k: 'own', t: 'a', h: 0, s: 95, p: 's4' }, { k: 'goal', t: 'b', h: 1, s: 5 }, { k: 'sub', t: 'a', h: 1, s: 0, p: 's9', q: 's12' }, { k: 'sub', t: 'a', h: 1, s: 900, p: 's12', q: 's9' }, { k: 'yellow', t: 'a', h: 0, s: 5, p: 's5' }, { k: 'y2', t: 'a', h: 1, s: 600, p: 's5' }, { k: 'uydurma' }, null] }).ev;
  assert.equal(m.ev.length, 8); assert.deepEqual(M.score(m), { a: 2, b: 2 }); let s = M.stats(m); assert.equal(s.get('s9').sec, 2700 + 1800); assert.equal(s.get('s12').sec, 900); assert.equal(s.get('s1').sec, 5400); assert.equal(s.get('s13').sec, 0); assert.equal(s.get('s5').sec, 3300); assert(!s.get('s5').on && s.get('s5').red); assert.equal(s.get('s10').as, 1);
  m.ev = m.ev.filter(e => e.k !== 'y2'); s = M.stats(m); assert(s.get('s5').on); assert.equal(s.get('s5').sec, 5400); const l = M.season([m, m]); assert.equal(l.find(p => p.name === 'O9').goal, 2); assert.equal(l.find(p => p.name === 'O1').sec, 10800); assert(!l.some(p => p.name === 'O13'));
});
test('Maç tahtası: giren çıkanın yerine geçer, atılan iner; geri alınca eski hâline döner; kimse iki yerde olmaz', () => {
  const d = T.newDoc(); T.applyFormation(d, 'a', '4-3-3', 'half'); for (let i = 1; i <= 11; i++) T.placePlayer(d, 'a', { id: i, name: 'O' + i, no: i, pos: i === 1 ? 'goalkeeper' : null }); for (let i = 12; i <= 14; i++) d.bench.a.push(T.person({ pid: i, no: i, name: 'O' + i }));
  const sq = M.squadOf(d), id = n => sq.find(p => p.no === n).id, m = mt({ sq, per: [{ acc: 600, run: null }] }), on = () => players(d, 'a').map(p => p.no).sort((a, b) => a - b).join(), at = n => { const p = players(d, 'a').find(x => x.no === n); return [p.x, p.y]; }, all = () => assert.equal(new Set([...players(d, 'a'), ...d.bench.a].map(p => p.pid)).size, 14); assert.equal(sq.length, 14); assert.equal(M.lineup(d, m), false);
  const spot = at(9), four = at(4), full = on(); m.ev = [{ id: 'x', k: 'sub', t: 'a', h: 0, s: 60, p: id(9), q: id(12) }]; assert(M.lineup(d, m)); assert.deepEqual(at(12), spot); all(); m.ev.push({ id: 'y', k: 'sub', t: 'a', h: 0, s: 90, p: id(12), q: id(13) }); M.lineup(d, m); assert.deepEqual(at(13), spot); all();
  m.ev.push({ id: 'z', k: 'red', t: 'a', h: 0, s: 99, p: id(4) }); M.lineup(d, m); assert.equal(players(d, 'a').length, 10); all(); while (m.ev.length) { m.ev.pop(); M.lineup(d, m); all(); } assert.equal(on(), full); assert.deepEqual(at(9), spot); assert.deepEqual(at(4), four); assert.equal(M.lineup(d, m), false);
});
console.log(`\nToplam: ${n}  Geçti: ${n}`);
