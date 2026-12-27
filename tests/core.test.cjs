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
  const d = squad(), [a, b] = [10, 7].map(n => players(d, 'a').find(p => p.no === n)); T.giveBall(d, a.id); assert(T.ballOf(d, a.id, 0)); assert(T.giveOrders(d, [{ id: a.id, k: 'pas', tg: b.id }, { id: b.id, k: 'kos', to: [60, 30] }]).ok);
  assert.equal(d.frames.length, 2); assert(T.ballOf(d, b.id, 1), 'top pası alanda olmalı'); assert(!T.ballOf(d, a.id, 1)); assert(Math.hypot(b.tr[1][0] - 60, b.tr[1][1] - 30) < .01); assert(d.frames[1].s >= .5);
  T.setNote(d, 0, b.id, ' hızlı '); assert.equal(T.orderAt(d, 0, b.id).n, 'hızlı'); T.cancelOrder(d, 0, b.id); assert.equal(T.orderAt(d, 0, b.id), null); assert(Math.hypot(b.tr[1][0] - b.tr[0][0], b.tr[1][1] - b.tr[0][1]) < .01);
});
test('Komut: her komut her oyuncuya verilebilir ve tahta geçerli kalır; en çok kare aşılmaz', () => {
  assert.equal(Object.keys(T.ACTS).length, 41);
  for (const [k, A] of Object.entries(T.ACTS)) { const d = squad(), me = players(d, 'a')[A.g === 'el' ? 0 : 8], foe = players(d, 'b')[8]; T.giveBall(d, me.id); const r = T.giveOrders(d, [{ id: me.id, k, ...(A.to === 'opp' ? { tg: foe.id } : { to: A.to ? [60, 30] : undefined }) }]); assert(r.ok, k + ' ' + JSON.stringify(r)); assert.equal(T.orderAt(d, 0, me.id).k, k); const n = T.normalize(T.clone(d)); assert.deepEqual(T.normalize(T.clone(n)), n, k); assert(T.orderText(d, T.orderAt(d, 0, me.id), 0).includes(A.l)); }
  const d = squad(), p = players(d, 'a')[4]; let r; for (let i = 0; i < T.MAX_FRAMES + 2; i++) { r = T.giveOrders(d, [{ id: p.id, k: 'bekle' }]); if (r.err) break; T.setFrame(d, d.frames.length - 1); } assert.equal(r.err, 'max'); assert.equal(d.frames.length, T.MAX_FRAMES);
});
test('Komut: 1.5 sürümünün komutları yeni komutlara çevrilir, yerler ve notlar korunur; komutsuz eski kayıt değişmez; kaydet-aç aynı kalır', () => {
  const d = squad(), a = players(d, 'a')[5], b = players(d, 'a')[8], g = players(d, 'b')[6]; T.addFrame(d); T.syncFrames(d); a.tr[1] = [40, 20, null]; const x = T.clone(d);
  x.frames[1].c = [{ id: a.id, k: 'run', to: [40, 20], n: 'arkaya' }, { id: b.id, k: 'mark', tg: g.id }, { id: 'yok', k: 'run', to: [1, 1] }, { id: b.id, k: 'uçur' }, null];
  const n = T.normalize(T.clone(x)); assert.equal(T.orderAt(n, 0, a.id).k, 'kos'); assert.equal(T.orderAt(n, 0, a.id).n, 'arkaya'); assert.equal(T.orderAt(n, 0, b.id).k, 'tut'); assert.equal(T.ordersOf(n, 0).length, 2); assert.deepEqual(n.items.find(i => i.id === a.id).tr[1].slice(0, 2), [40, 20]); assert(!n.frames.some(f => f.c)); assert.deepEqual(T.normalize(T.clone(n)), n);
  for (const [old, now] of Object.entries({ pass: 'pas', cross: 'orta', shoot: 'sut', header: 'kafa', dribble: 'sur', run: 'kos', sprint: 'depar', press: 'pres', mark: 'tut', save: null })) { const y = T.clone(d); y.frames[1].c = [{ id: b.id, k: old, to: [50, 20], tg: old === 'mark' ? g.id : undefined }]; const o = T.orderAt(T.normalize(y), 0, b.id); assert(o, old); if (now) assert.equal(o.k, now); }
  const old = squad(); T.addFrame(old); T.syncFrames(old); assert.deepEqual(T.normalize(T.clone(T.normalize(T.clone(old)))), T.normalize(T.clone(old))); assert.equal(T.ordersOf(T.normalize(T.clone(old)), 0).length, 0);
});
test('Komut: takım komutu kaleciyi oynatmaz ve kimseyi sahadan çıkarmaz', () => {
  for (const k of Object.keys(T.TEAMS)) for (const t of ['a', 'b']) { const d = squad(); T.giveBall(d, players(d, t === 'a' ? 'b' : 'a')[9].id); const l = T.teamOrders(d, t, k); assert(l && l.length, k); assert(T.giveOrders(d, l).ok, k); const [x, y, w, h] = T.area(d); for (const p of players(d, t)) { const q = (p.tr || [])[1]; if (q) assert(q[0] >= x - 3 && q[0] <= x + w + 3 && q[1] >= y - 3 && q[1] <= y + h + 3, k + ' ' + p.no + ' ' + q); } assert(!l.some(o => players(d, t).find(p => p.id === o.id).gk), k); }
});
test('Hazır hareketler: hepsi geçerli tahta, topu oynayan her komutta top gerçekten o oyuncuda', () => {
  assert.equal(T.READY.length, 15); for (const p of T.READY) { const d = p.make(), n = T.normalize(T.clone(d)); assert.deepEqual(T.normalize(T.clone(n)), n, p.k); assert(n.frames.length > 2, p.k); n.frames.forEach((f, k) => T.ordersOf(n, k).forEach(o => { if (T.needsBall(o.k)) assert(T.ballOf(n, o.id, k), `${p.k}: adım ${k} ${T.orderText(n, o, k)}`); })); }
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
test('Maç: süreyi paylaştırma önerisi; aralık dolunca uyarır, kapalıyken susar', () => {
  const t0 = 1e12, m = mt({ gap: 5, per: [{ acc: 240, run: t0 }] }), x = M.suggest(m, t0); assert.equal(x.in, 's12'); assert.notEqual(x.out, 's1'); assert.equal(x.due, false); assert.equal(M.suggest(m, t0 + 90e3).due, true); m.ev.push({ id: 'k', k: 'sub', t: 'a', h: 0, s: 300, p: x.out, q: 's12' }); const y = M.suggest(m, t0 + 90e3); assert.equal(y.in, 's13'); assert.equal(y.due, false); m.gap = 0; assert.equal(M.suggest(m, t0), null); assert(!('gap' in M.norm(m)));
});
test('3D maç özeti: goller, skor ve golcü; rakibin kendi kalesine attığı da sayılır; her canlandırma golle biter', () => {
  const O = require('../www/js/ozet.js'), m = mt({ per: [{ acc: 2700, end: 1 }] }); m.ev = M.norm({ ...m, ev: [{ k: 'goal', t: 'a', h: 0, s: 60, p: 's9', how: 'kafa', cele: 'kalp' }, { k: 'goal', t: 'b', h: 0, s: 90 }, { k: 'own', t: 'b', h: 0, s: 125 }] }).ev; assert.equal(m.ev[0].how, 'kafa');
  const l = O.goalsOf(m); assert.deepEqual(l.map(q => [q.min, q.sc, q.p && q.p.no, q.own]), [['2', [1, 0], 9, false], ['3', [2, 1], null, true]]); assert.equal(O.short('Ali Can Yılmaz'), 'Ali Can Y.');
  for (const k of Object.keys(O.GOALS)) { const d = O.goalDoc({ how: k, p: { no: 9, name: 'Ali Demir' }, mates: [2, 3], names: true }), f = T.finale(d), i = f && d.items.find(q => q.id === f.p); assert(i && i.no === 9 && i.name === 'Ali D.', k); }
});
test('Yoklama: son beş idman kadroya eklenir, bozuk kod girmez; yalnız gelenler dizilir', () => {
  const Y = require('../www/js/yoklama.js'), K = require('../www/js/kadro.js'), g = { id: 'g1', name: 'U13', players: Array.from({ length: 10 }, (_, i) => ({ id: 'p' + i, name: 'O' + i, no: i + 1, pos: i ? null : 'goalkeeper' })) }, it = Array.from({ length: 7 }, (_, i) => ({ uid: 'y' + i, kind: 'yoklama', data: { group: 'g1', d: '2026-12-0' + (i + 1), s: '18:00', p: { p0: 'p', p1: i === 6 ? 'a' : 'p', p2: 'x', p3: 'l' } } }));
  const e = Y.enrich([g], [...it, { kind: 'board' }])[0]; assert.equal(e.ses.length, 5); assert.equal(e.ses[0].d, '2026-12-07'); assert.deepEqual(e.players[1].tr, ['a', 'p', 'p', 'p', 'p']); assert.equal(e.players[2].tr[0], null); assert(!g.ses); assert.equal(K.stat(e, e.players[1]).warn, true); assert.deepEqual(Y.enrich([g], []), [g]);
  const d = T.newDoc(), r = K.fill(d, e, 0); assert.equal(r.came, 2); assert.deepEqual(players(d, 'a').filter(p => p.name).map(p => p.pid).sort(), ['p0', 'p3']);
});
test('Sezon planı: haftalar eylülden hazirana, öneri dolu haftaya dokunmaz, harfli oyuncu ve grup kimliği korunur', () => {
  const Z = require('../www/js/sezon.js'), s = Z.season(new Date(2026, 11, 27)), w = Z.weeksOf(s); assert.equal(s.name, '2026-2027'); assert(w.length > 40); const d = Z.clean({ group: 'gab12', weeks: { [w[0]]: { t: [T.TOPICS[1]] } }, players: { pa1b: { n: 'not', g: [{ x: 'Sol ayak', s: 9 }] } } }); assert.equal(d.group, 'gab12'); assert.equal(d.players.pa1b.g[0].s, 3); const was = JSON.stringify(d.weeks[w[0]]); assert.equal(Z.suggest(d, w, 'U13'), w.length - 1); assert.equal(JSON.stringify(d.weeks[w[0]]), was); assert.deepEqual(Z.clean(Z.clean(d)), Z.clean(d));
});
test('Hazır çalışmalar ve yazarak hazırlama: 54 çalışma ve her konu geçerli tahta kurar', () => {
  const H = require('../www/js/hazir.js'), A = require('../www/js/ai.js'); assert.equal(H.recs.length, 54); for (const r of H.recs) for (const o of ['h', 'v']) { const d = H.build(r.uid, o); assert(d && d.items.length > 1, r.name); assert.deepEqual(T.normalize(T.clone(d)), d, r.name); }
  const q = A.parse('U13, 14 oyuncu, pas çalışması, 20 dakika'); assert.deepEqual([q.age, q.n, q.min, q.topic], ['U13', 14, 20, 'Pas']); for (const topic of A.topics) for (const n of [2, 7, 14, 24]) for (const k of [0, 1]) { const d = A.build(A.make({ ...q, topic, n }, k), { ...q, topic, n }, 'v'); assert(players(d, 'a').length + players(d, 'b').length >= 2, topic + n); assert.deepEqual(T.normalize(T.clone(d)), d); }
});
test('Karne: yoklama, maç ve hedefler sezon içinden toplanır; başka grubun ve sezonun kaydı girmez', () => {
  const Kr = require('../www/js/karne.js'), y = (d, c, group = 'g') => ({ group, d, p: { 7: c } }), m = M.norm({ ...mt({ per: [{ acc: 1800, end: 1 }], ev: [{ id: 'e', k: 'goal', t: 'a', h: 0, s: 60, p: 's7' }] }), date: '2026-10-01' });
  const r = Kr.collect({ gid: 'g', p: { id: 7, name: 'Ali' }, yok: [y('2026-10-01', 'p'), y('2026-10-02', 'l'), y('2026-10-03', 'a'), y('2026-10-04', 'e'), y('2025-10-04', 'a'), y('2026-10-05', 'a', 'h')], maclar: [m], plan: { players: { 7: { n: 'not', g: [{ x: 'pas', s: 3 }] } } }, from: '2026-07-01', to: '2027-06-30' }); assert.deepEqual([r.att.n, r.att.came, r.att.pct], [4, 2, 50]); assert.deepEqual([r.mac.n, r.mac.min, r.mac.goal], [1, 30, 1]); assert.equal(r.goals.length, 1); assert.equal(Kr.collect({ gid: 'g', p: { id: 1, name: 'B' } }).att.pct, null);
});
test('Fotoğraftan tahta: daire, çarpı, iki renk, dolu mıknatıs ve yarı saha okunur; köşeler bulunur; kaleciler doğru', () => {
  const { make, F } = require('./yardim/kagit.cjs'), B = [30, 50, 160], R = [190, 30, 40], f = [[.5, .955], [.15, .8], [.38, .82], [.62, .82], [.85, .8], [.15, .64], [.38, .66], [.62, .66], [.85, .64], [.38, .53], [.64, .54]], g = f.map(([u, v]) => [1 - u, 1 - v - (v > .9 ? 0 : .02)]);
  for (const [n, o] of Object.entries({ carpi: { ps: [...f.map(([u, v], i) => ({ u, v, k: 'o', c: B, r: 1.9, n: i % 3 })), ...g.map(([u, v]) => ({ u, v, k: 'x', c: R, r: 1.5 }))] }, renk: { ps: [...f.map(([u, v]) => ({ u, v, k: 'o', c: B, r: 1.8 })), ...g.map(([u, v]) => ({ u, v, k: 'o', c: R, r: 1.8 }))] }, dolu: { bg: [40, 120, 70], line: [235, 240, 235], ps: [...f.map(([u, v]) => ({ u, v, k: 'd', c: [30, 60, 200], r: 1.8 })), ...g.map(([u, v]) => ({ u, v, k: 'd', c: [210, 40, 40], r: 1.8 }))] } })) { const { im, c } = make(o), k = F.corners(im); assert(k.ok && k.c.every((q, i) => Math.hypot(q[0] - c[i][0], q[1] - c[i][1]) < 12), n); const l = F.read(im, k.c, 'full', true).marks, d = F.build(l, 'full', true); assert.equal(l.length, 22, n); assert.equal(players(d, 'a').length, 11, n); for (const [t, w] of [['a', f], ['b', g]]) for (const [u, v] of w) assert(players(d, t).some(p => Math.hypot(p.x - (1 - v) * 105, p.y - u * 68) < 2.2), n + t + u + ',' + v); assert(players(d, 'a').find(p => p.gk).x < 8 && players(d, 'b').find(p => p.gk).x > 97); }
  const e = make({ ps: [] }); assert.equal(F.read(e.im, e.c, 'full', true).marks.length, 0, 'boş sahada oyuncu uydurulmaz');
});
test('Canlı tahta: iki telefon rastgele düzenler, sırayla eşitlenince ikisi de aynı tahtayı görür; kimsenin değişikliği kaybolmaz', () => {
  const C = require('../www/js/canli.js'), J = x => JSON.parse(JSON.stringify(x)), d0 = T.newDoc({}); T.applyFormation(d0, 'a', '4-4-2', 'full'); T.applyFormation(d0, 'b', '4-3-3', 'full'); d0.voice = { a: 'x' }; const a = { d: T.normalize(J(d0)), seq: 0 }, b = { d: C.apply(C.empty(), J(C.diff(new Map(), C.split(d0)))), seq: 0 }; a.base = C.split(a.d); b.base = C.split(b.d); assert(!C.split(a.d).has('f:voice')); assert.deepEqual([...C.split(b.d)].sort(), [...a.base].sort());
  let R = 7; const rnd = n => (R = (R * 16807) % 2147483647) % n, log = [], sync = (x, id) => { const now = C.split(x.d), out = J(C.diff(x.base, now)); const inn = log.filter(l => l.n > x.seq && l.id !== id).flatMap(l => l.ops); if (out.length) log.push({ n: log.length + 1, id, ops: out }); x.seq = log.length; for (const [k, v] of out) v === null ? x.base.delete(k) : x.base.set(k, now.get(k)); if (!inn.length) return; for (const [k, v] of inn) if (v === null) x.base.delete(k); x.d = C.apply(x.d, inn); const s = C.split(x.d); for (const [k] of inn) s.has(k) ? x.base.set(k, s.get(k)) : x.base.delete(k); };
  const edit = (x, side) => { const l = x.d.items.filter(i => i.team === side), i = l[rnd(l.length)]; if (rnd(9) === 0 && l.length > 5) x.d.items.splice(x.d.items.indexOf(i), 1); else { i.x = rnd(100); i.y = rnd(60); i.name = 'N' + rnd(99); } T.syncFrames(x.d); }; for (let k = 0; k < 120; k++) { edit(a, 'a'); if (k % 2) edit(b, 'b'); if (k === 40) { T.addFrame ? T.addFrame(a.d) : 0; } if (k % 3) sync(a, 1); if (k % 4) sync(b, 2); } sync(a, 1); sync(b, 2); sync(a, 1);
  assert.deepEqual([...C.split(b.d)].sort(), [...C.split(a.d)].sort());
  const f = T.normalize({ ...J(d0), frames: [{ s: 1 }, { s: 1 }, { s: 1 }] }), it = f.items[0], n = C.apply(f, [['i:' + it.id, { ...it, tr: [[1, 1, null], [20, 20, null]] }]]).items.find(i => i.id === it.id); assert.deepEqual(n.tr.map(t => t[0]), [1, 20, 20], 'kare sayısı tutmayınca hareket silinmez');
});
test('Canlı tahta: karşıdan gelen yazı ekranda komut olarak çalışamaz', () => {
  const C = require('../www/js/canli.js'), kotu = '"><img src=x onerror=alert(1)>', d = C.apply(C.empty(), [['i:a1', { id: 'x"onclick="y', t: 'p', team: 'a', name: kotu, x: 1, y: 1, c: kotu }], ['i:b"b', { id: 'q', t: 'p', x: 1, y: 1 }], ['f:teams', { a: { name: kotu, color: kotu } }], ['f:links', [{ id: kotu, ids: ['a1'] }]], ['f:__proto__', { k: 1 }]]); assert(!/[<>]/.test(JSON.stringify(d))); assert.deepEqual(d.items.map(i => i.id), ['a1']); assert.equal({}.k, undefined);
});
test('Ödev: kısa adlar ayırt edilir; oyuncuya giden tahtada soyadı, kimlik, fotoğraf, ses, soru ve not kalmaz', () => {
  const O = require('../www/js/odev.js'), n = O.shortNames([{ id: 1, name: 'Ali Yılmaz', no: 7 }, { id: 2, name: 'Ali Yıldız', no: 9 }, { id: 3, name: 'Can', no: 1 }, { id: 4, name: 'Mehmet Can Işık' }, { id: 5, name: 'Ece Ak' }, { id: 6, name: 'Ece Alp' }]); assert.deepEqual([...n.values()], ['Ali Y. (7)', 'Ali Y. (9)', 'Can', 'Mehmet Can I.', 'Ece A. (1.)', 'Ece A. (2.)']);
  const d = T.newDoc({}); T.applyFormation(d, 'a', '4-4-2', 'full'); Object.assign(d.items[0], { name: 'Ali Yılmaz', pid: 1, photo: 'data:x' }); Object.assign(d.items[1], { name: 'Veli Gizlisoyad', pid: 99 }); d.bench.a = [{ id: 'z', t: 'p', name: 'Can Saklısoyad', pid: 'k' }]; Object.assign(d, { quiz: [{ id: 'q' }], voice: { a: 's' }, meta: { notes: 'özel' }, coach: 'X' }); const s = JSON.stringify(O.board(d, n)); assert(!/Yılmaz|Gizlisoyad|Saklısoyad|"pid"|data:x|özel|quiz|voice/.test(s), s.slice(0, 300)); assert.match(s, /Ali Y\. \(7\)/); assert.match(s, /Veli G\./); assert.equal(d.items[0].name, 'Ali Yılmaz', 'hocanın tahtası değişmez');
});
console.log(`\nToplam: ${n}  Geçti: ${n}`);
