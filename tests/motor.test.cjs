// Komut motoru, kadro, ölçü ve hazır çalışma denemeleri: node tests/motor.test.cjs
require('../www/lang/tr.js');
require('../www/js/i18n.js');
const assert = require('assert'), T = require('../www/js/core.js');
require('../www/js/orders.js');
const [KD, OL, HZ] = ['kadro', 'olcu', 'hazir'].map(f => require(`../www/js/${f}.js`));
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
test('Komut: pas sonraki kareyi açar, topu götürür; açık kare ve başka oyuncular değişmez; kaldırınca iz kalmaz', () => {
  const d = T.newDoc(); T.applyFormation(d, 'a', '4-3-3', 'full'); const by = n => players(d, 'a').find(p => p.no === n), m = by(8), f = by(9), o = T.clone(by(4)); assert.deepEqual(T.command(d, m.id, 'pas'), { err: 'to' }); assert(!d.frames, 'hedefsiz komut tahtayı değiştirmez');
  const r = T.command(d, m.id, 'pas', { id: f.id }); assert(r.ok && r.added); assert.equal(d.frames.length, 2); assert.equal(d.fi, 0); assert.deepEqual(m.ac, ['pas', null]); assert.deepEqual([by(4).x, by(4).y], [o.x, o.y]);
  const b = d.items.find(i => i.k === 'ball'), R = T.radius(d), g = (q, p) => Math.hypot(q[0] - p.x, q[1] - p.y); assert(g(b.tr[0], m) < R * 1.3 && g(b.tr[1], f) < R * 1.3); const back = T.normalize(T.clone(d)); assert.deepEqual(back, d, 'kayıt aynı döner');
  T.command(d, m.id, null); assert(!('ac' in m)); T.command(d, m.id, 'zipla'); T.delFrame(d, 1); assert(!d.frames && !('ac' in m) && !('tr' in m));
});
test('Komut: şut, uçan kaleci ve degaj zinciri; top eldeyken kaleciyle kalır; kare ekleyip silince komut doğru karede', () => {
  const d = T.newDoc(); T.applyFormation(d, 'a', '4-3-3', 'full'); T.applyFormation(d, 'b', '4-4-2', 'half'); const f = players(d, 'a').find(p => p.no === 9), gk = players(d, 'b').find(p => p.gk), t = players(d, 'b').find(p => p.no === 10); T.command(d, f.id, 'sut'); const b = d.items.find(i => i.k === 'ball'); assert(b.tr[1][0] > 105 && Math.abs(b.tr[1][1] - 34) < 3.66, 'top kaleye');
  T.command(d, gk.id, 'uc'); assert(b.tr[1][0] < 105, 'kaleci çizgiden önce keser'); T.setFrame(d, 1); const at = b.tr[1].slice(); T.command(d, gk.id, 'degaj', { id: t.id }); assert.deepEqual(b.tr[1], at, 'eldeki top oynamaz'); const P = T.plan(d).balls.get(b.id); assert.equal(P.take[0], gk); assert.equal(P.hold[1], gk); assert.equal(P.kick[1], gk); assert.equal(P.hold[2], null);
  T.setFrame(d, 0); T.addFrame(d); assert.deepEqual(gk.ac, ['uc', null, 'degaj', null]); T.delFrame(d, 1); assert.deepEqual(gk.ac, ['uc', 'degaj', null]);
  const pl = T.player(d); for (let k = 0; k < 3; k++) { pl.at(k); const q = pl.doc.items.find(i => i.id === b.id); assert.deepEqual([q.x, q.y], b.tr[k].slice(0, 2)); } while (T.addFrame(d)); T.setFrame(d, T.MAX_FRAMES - 1); assert.deepEqual(T.command(d, t.id, 'zipla'), { err: 'max' });
});
test('Bütün komutlar her saha türünde çalışır; hazır oyunlar kurulur ve kayıttan aynı döner', () => {
  for (const type of ['full', 'half', 'box', 'blank', 'futsal']) for (const [key, a] of Object.entries(T.ACTS)) { const d = T.newDoc({ type }); T.applyFormation(d, 'a', '2-3-1', 'half'); T.applyFormation(d, 'b', '2-3-1', 'half'); const p = players(d, 'a').pop(), foe = players(d, 'b').pop(), [x, y, w, h] = T.area(d), to = a.to === 'opp' ? { id: foe.id } : a.to === 'any' || (a.to && !T.goalFor(d, p)) ? [x + w * .7, y + h * .4] : null, r = T.command(d, p.id, key, to); assert(r.ok, type + ' ' + key); assert(d.items.every(i => !i.tr || i.tr.flat().every(v => v === null || Number.isFinite(v))), key); const P = T.player(d); for (const t of [0, .3, .7, 1]) assert(P.at(t).items.every(i => Number.isFinite(i.x) && Number.isFinite(i.y)), key); }
  for (const p of T.PLAYS) { const d = T.buildPlay(p, 'v'); assert.equal(d.frames.length, p.steps.length + 1, p.n); assert.equal(d.items.filter(i => i.k === 'ball').length, 1); assert.deepEqual(T.normalize(T.clone(d)), d); }
});
test('Duran top bölümü ve görev kayıttan aynı döner; gol, şut ve kurtarış anları bulunur', () => {
  const d = T.buildPlay(T.PLAYS.find(p => p.sp === 'korner'), 'v'); d.sp = 'korner'; d.show.jobs = true; d.items.find(i => i.t === 'p').job = 'Ön direk'; assert.deepEqual(T.normalize(T.clone(d)), d); assert.equal(T.normalize({ ...T.clone(d), sp: 'yok' }).sp, undefined);
  const c = p => T.cues(T.buildPlay(p, 'h')).map(x => x.k); assert.equal(c(T.PLAYS[2]).pop(), 'goal'); assert.equal(c(T.PLAYS[0]).pop(), 'catch'); assert(!c(T.PLAYS[3]).includes('goal')); assert.deepEqual(T.cues(T.newDoc()), []);
});
test('Ödev soruları ve anlatım: kayıttan aynı döner, kare eklenip silinince aynı ana bağlı kalır, bozuk soru atılır', () => {
  const d = T.buildPlay(T.PLAYS[0], 'v'), u = 'a'.repeat(32); d.quiz = T.cleanQuiz([{ id: 'q1', k: 1, t: 'mc', q: ' Nereye? ', o: ['Geri', 'Araya', ''], a: 1 }, { id: 'q2', k: 2, t: 'spot', q: 'Göster', at: [90, 30] }, { id: 'x', q: 'tek şık', o: ['a'] }, { id: '<b>', q: 'y', o: ['a', 'b'] }], 5); d.voice = { a: u, d: 5, tl: [[0, 0], [1, 0], [3, 2, 'top'], [5, 2]] }; assert.equal(d.quiz.length, 2); assert.equal(d.quiz[1].r, 6); assert.deepEqual(T.normalize(T.clone(d)), d);
  assert.deepEqual(T.voiceAt(d.voice.tl, 2), { t: 1, view: null }); assert.deepEqual(T.voiceAt(d.voice.tl, 4), { t: 2, view: 'top' }); T.setFrame(d, 0); T.addFrame(d); assert.deepEqual(d.quiz.map(q => q.k), [2, 3]); assert.deepEqual(d.voice.tl.map(p => p[1]), [0, 0, 3, 3]); T.delFrame(d, 1); assert.deepEqual(d.quiz.map(q => q.k), [1, 2]); assert.equal(T.normalize({ ...T.clone(d), voice: { a: 'x', d: 1, tl: [] } }).voice, undefined);
});
test('Sahadaki yazıda ad ve soyad birlikte; kısaltılmış soyad tek satır', () => {
  const l = T.labels({ items: [] }), f = n => l({ name: n }); assert.equal(f('Ali Yılmaz'), 'Ali\nYılmaz'); assert.equal(f('Mehmet Ali Öztürk'), 'Mehmet Ali\nÖztürk'); assert.equal(f('Ali Y.'), 'Ali Y.'); assert.equal(f('Ali'), 'Ali'); assert.equal(f(''), '');
});
test('Arma orta yuvarlağa sığar; yarı saha ve ceza sahasında çizgilere değmez', () => {
  const at = type => T.ringAt({ pitch: { type } }), full = at('full'), fut = at('futsal'); assert.deepEqual(full.slice(0, 2), [52.5, 34]); assert.ok(full[2] < 18.3 && fut[2] < 6);
  for (const [k, lo] of [['half', 61.65], ['box', 68]]) { const [x, , z] = at(k); assert.ok(x - z / 2 > lo && x + z / 2 < 84.85, k); }
});
test('Gol sevinci: golle biten oyun ve golcü bulunur; kurtarışta ve oyun sürerken yok', () => {
  const F = p => { const d = T.buildPlay(p, 'h'), f = T.finale(d); return f && d.items.find(i => i.id === f.p); }; assert.equal(F(T.PLAYS[1]).no, 9); assert.equal(F(T.PLAYS[1]).team, 'a'); assert.equal(F(T.PLAYS[0]), null); assert.equal(F(T.PLAYS[3]), null);
  const d = T.buildPlay(T.PLAYS[1], 'h'); d.frames.length; T.setFrame(d, 3); T.command(d, d.items.find(i => i.team === 'a' && i.no === 10).id, 'kos', [70, 40]); assert.equal(T.finale(d), null, 'golden sonra oyun sürüyor'); const P = T.player(d); assert.equal(P.at(1, 2).cel, 2); assert.equal(P.at(1).cel, 0);
});
test('Gol sevinci seçimi: kayıttan ve paylaşılan kopyadan aynı döner, bilinmeyen değer atılır, kapatılınca oynamaz', () => {
  const d = T.buildPlay(T.PLAYS[1], 'h'); assert.equal(T.celeOf(d), 'kucak'); for (const k of Object.keys(T.CELES)) { d.cele = k; const n = T.normalize(T.clone(d)); assert.equal(n.cele, k); assert.equal(T.cover(n).cele, k); assert.equal(!!T.finale(n), k !== 'yok'); } for (const k of ['x', 'constructor', 5]) { d.cele = k; assert.equal(T.normalize(T.clone(d)).cele, undefined); }
});
test('Alınan top adım bitmeden gelir ve oyuncu toparlanır; kurtarış anı buna göre', () => {
  const D = T.buildPlay(T.PLAYS[0], 'h'), c = T.cues(D).filter(x => x.k === 'catch').pop(), k = Math.ceil(c.t), pl = T.player(D), b = D.items.find(i => i.k === 'ball'); assert(c.t < k && c.t > k - .4); pl.at(c.t); const q = pl.doc.items.find(i => i.id === b.id); assert(Math.hypot(q.x - b.tr[k][0], q.y - b.tr[k][1]) < .01);
});
test('Komut iptali: oyuncu ve top yerine döner, eklenen kare kalkar; başkasının komutu ve sonraki hareket bozulmaz', () => {
  const mk = () => { const d = T.newDoc(); T.applyFormation(d, 'a', '4-3-3', 'half'); return [d, ...[9, 8, 7].map(n => players(d, 'a').find(p => p.no === n))]; };
  for (const [key, a] of Object.entries(T.ACTS)) { const [d, p] = mk(), at = players(d, 'a').map(i => [i.x, i.y]); T.applyFormation(d, 'b', '4-3-3', 'half'); T.command(d, p.id, key, a.to === 'opp' ? { id: players(d, 'b')[5].id } : a.to ? [60, 30] : null); assert.equal(p.ac[0], key); T.command(d, p.id, null); assert(!p.ac && !d.frames, key); assert.deepEqual(players(d, 'a').map(i => [i.x, i.y]), at, key); assert.deepEqual(T.normalize(T.clone(d)), d, key); }
  const [d, p, q] = mk(); T.command(d, p.id, 'pas', { id: q.id }); T.command(d, q.id, 'kos', [40, 10]); const b = d.items.find(i => i.k === 'ball'); T.command(d, p.id, null); assert.equal(d.frames.length, 2); assert.equal(q.ac[0], 'kos'); assert.deepEqual(q.tr[1].slice(0, 2), [40, 10]); assert.deepEqual(b.tr[1].slice(0, 2), b.tr[0].slice(0, 2));
  const [e, r, s] = mk(); T.command(e, r.id, 'kos', [50, 20]); T.setFrame(e, 1); T.command(e, s.id, 'kos', [45, 50]); T.setFrame(e, 0); T.command(e, r.id, null); assert.equal(e.frames.length, 3); assert.deepEqual(r.tr[2].slice(0, 2), r.tr[0].slice(0, 2)); assert.deepEqual(s.tr[2].slice(0, 2), [45, 50]);
});
test('Çalım: yol aldatıp öbür yana keser, uçları değişmez, top oyuncunun yanında kalır', () => {
  const d = T.newDoc(); T.applyFormation(d, 'a', '4-3-3', 'half'); const p = players(d, 'a').find(i => i.no === 9); T.command(d, p.id, 'calim', [p.x + 20, p.y]); const P = T.player(d), b = d.items.find(i => i.k === 'ball'), y = [], r = T.radius(d); for (let t = 0; t <= 1.0001; t += .02) { const its = P.at(t).items, q = its.find(i => i.id === p.id), c = its.find(i => i.id === b.id); y.push(q.y - p.y); assert(Math.hypot(c.x - q.x, c.y - q.y) < r * 2.4, 'top uzaklaştı ' + t); }
  assert(Math.max(...y) > r && Math.min(...y) < -r, 'iki yana'); assert(Math.abs(y[0]) < .01 && Math.abs(y.at(-1)) < .01);
});
test('Yalnız bir oyuncunun karedeki hareketi silinir: kare, öteki oyuncular ve sonraki hareketler kalır', () => {
  const d = T.newDoc(); T.applyFormation(d, 'a', '4-3-3', 'half'); const [p, q] = [9, 8].map(n => players(d, 'a').find(i => i.no === n)), go = (i, x, y) => { i.x = x; i.y = y; T.syncFrames(d); }, x0 = p.x, y0 = p.y; assert.equal(T.stepOf(d, p), 0);
  T.addFrame(d); go(p, 60, 20); go(q, 50, 50); T.addFrame(d); go(p, x0, y0); T.addFrame(d); go(p, 70, 30); T.setFrame(d, 1); assert.equal(T.stepOf(d, p), 1); T.still(d, [p], 1); assert.equal(d.frames.length, 4); assert.equal(d.fi, 1); assert.deepEqual(p.tr.map(t => [t[0], t[1]]), [[x0, y0], [x0, y0], [x0, y0], [70, 30]]); assert.deepEqual([p.x, p.y], [x0, y0]); assert.deepEqual(q.tr[1].slice(0, 2), [50, 50]);
  T.setFrame(d, 0); assert.equal(T.stepOf(d, p), 0); assert.equal(T.stepOf(d, q), 1); T.command(d, p.id, 'pas', { id: q.id }); T.still(d, [p], 1); const b = d.items.find(i => i.k === 'ball'); assert(!p.ac); assert.deepEqual(b.tr[1].slice(0, 2), b.tr[0].slice(0, 2)); assert.equal(d.frames.length, 4); assert.deepEqual(T.normalize(T.clone(d)), d);
});
test('İdmandan kadro: yalnız gelenler dizilir, gelmeyen sahadan ve yedekten çıkar, durum tahtaya yazılmaz', () => {
  const g = { id: 1, ses: [{ d: '2026-12-24', s: '18:00' }, { d: '2026-12-22', s: '18:00' }], players: Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: 'Oyuncu ' + i, no: i + 1, pos: i ? 'midfielder' : 'goalkeeper', tr: [i < 8 ? (i % 2 ? 'p' : 'l') : 'a', 'p'] })) };
  assert.equal(KD.stat(g, g.players[9]).warn, true); assert.equal(KD.stat(g, g.players[0]).warn, false); assert.equal(KD.stat({ players: [] }, g.players[0]), null);
  const d = T.newDoc(); KD.fill(d, g, -1); const ids = () => [...players(d, 'a'), ...d.bench.a].map(p => p.pid).filter(Boolean).sort((a, b) => a - b); assert.equal(ids().length, 10); const r = KD.fill(d, g, 0); assert.equal(r.came, 8); assert.deepEqual(ids(), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert(!/"tr":\["|Gelmedi|"ses"/.test(JSON.stringify(T.normalize(T.clone(d))))); assert.equal(players(d, 'a').find(p => p.gk).pid, 1);
});
test('Ofsayt çizgisi, pas durumu ve mesafe', () => {
  const d = T.newDoc(), P = (id, team, x, y, gk) => d.items.push({ id, t: 'p', team, x, y, gk: !!gk, no: 1, name: '' }); d.items = []; P('g', 'b', 103, 34, 1); P('s1', 'b', 85, 20); P('s2', 'b', 80, 45); P('a', 'a', 70, 34); P('u', 'a', 90, 30); P('v', 'a', 78, 60); d.items.push({ id: 't', t: 'e', k: 'ball', x: 71, y: 34, sc: 1 });
  const o = OL.offside(d); assert.equal(o.x, 85); assert.deepEqual(o.out.map(p => p.id), ['u']); assert.equal(OL.carrier(d).id, 'a');
  const k = Object.fromEntries(OL.passes(d, d.items.find(i => i.id === 'a'), 25).map(x => [x.p.id, x.k])); assert.equal(k.v, 'uzak'); assert.equal(OL.lane({ x: 0, y: 0 }, { x: 20, y: 0 }, [{ x: 10, y: .2 }]).k, 'yok'); assert.equal(OL.lane({ x: 0, y: 0 }, { x: 10, y: 0 }, [{ x: 5, y: 20 }]).k, 'ok'); assert.equal(OL.metre(8.24), '8,2 m');
});
test('Oyuncunun koşuları: kısa yer değiştirme sayılmaz, kabul mesafesi koşuya göre', () => {
  const d = T.normalize(T.buildPlay(T.PLAYS[0], 'h')), id = no => d.items.find(i => i.t === 'p' && i.team === 'a' && i.no === no).id, l = T.runsOf(d, id(8)); assert.equal(l.length, 1); assert.equal(l[0].k, 1); assert.deepEqual(l[0].at, [90, 17]); assert(l[0].d > 15 && l[0].r >= 2 && !l[0].ball); assert.deepEqual(T.runsOf(d, id(9)), []); assert.deepEqual(T.runsOf(T.newDoc(), 'yok'), []);
  const k = T.normalize(T.buildPlay(T.PLAYS[1], 'h')); assert(T.runsOf(k, k.items.find(i => i.team === 'a' && i.no === 7).id)[0].ball);
});
console.log(`\nToplam: ${n}  Geçti: ${n}`);
