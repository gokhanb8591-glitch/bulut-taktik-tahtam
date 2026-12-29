/* Hesaba yedekleme testi: iki ayrı telefon (tarayıcı oturumu), gerçek WebFabrik API'si.
 * Gerekenler tests/uyelik.cjs ile aynıdır; ek olarak sunucunun ayarında btt_db (ayrı yedek veritabanı, tabloları kurulu) ve BTT_SQL (ör. "mariadb btt_test -N -e").
 * Boş merkez veritabanıyla çalışır.
 * BTT_BASE=http://127.0.0.1:8772 WF_API=http://127.0.0.1:8770/api WF_MAIL=/yol/posta WF_SQL="..." BTT_SQL="..." node tests/yedek.cjs [süzgeç] */
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path'), { execSync } = require('child_process'), B = process.env.BTT_BASE, API = process.env.WF_API, MAIL = process.env.WF_MAIL, SQL = process.env.BTT_SQL, SHOT = process.env.BTT_SHOTS, SLUG = 'bulut-taktik-tahtam';
const raw = async (method, p, body, token) => { const r = await fetch(API + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; };
const call = async (...a) => { const r = await raw(...a); assert(r.j && r.j.ok, `${a[0]} ${a[1]} → ${r.s} ${JSON.stringify(r.j)}`); return r.j; };
const code = to => /(\d{6})/.exec(fs.readdirSync(MAIL).sort().map(f => JSON.parse(fs.readFileSync(path.join(MAIL, f), 'utf8'))).filter(x => x.kime === to).pop().konu)[1];
const sql = q => execSync(`${SQL} "${q}"`).toString().trim(), PW = 'hoca-sifre-12';
let admin, appId, br; const errs = [];
async function member(email) {
  execSync(`${process.env.WF_SQL} "DELETE FROM rate_limits"`);      // test sunucusunda bir saatte 10'dan çok üyelik açılıyor
  const r = await call('POST', '/v1/auth/register', { email, password: PW }); await call('POST', '/v1/auth/verify', { code: code(email) }, r.token); await call('PUT', '/v1/me', { name: 'Deneme Hoca', club: 'Örnek Spor', city: 'İzmir', kvkk: true }, r.token);
  await call('POST', `/v1/admin/members/${r.user.id}/grant`, { appId, plan: 'y' }, admin); return { email, id: r.user.id, token: r.token };
}
/** Yeni telefon: kendi deposu olan ayrı tarayıcı oturumu. */
async function phone(who) {
  const cx = await br.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, bypassCSP: true }), p = await cx.newPage(); p.setDefaultTimeout(9000);
  await p.addInitScript(a => { try { localStorage.btt_tanitim = '1'; } catch (_) {} window.BTT_API = a; window.BTT_SYNC_MS = 150; }, API); p.on('pageerror', e => errs.push(e.message)); await p.goto(B + '/index.html');
  p.tap1 = async q => { const l = p.locator(q).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); await p.waitForTimeout(120); };
  p.login = async m => { await p.fill('.uy [data-k=email]', m.email); await p.fill('.uy [data-k=password]', PW); await p.tap1('.uy [type=submit]'); };
  p.offline = async on => on ? p.route(API + '/**', r => r.abort()) : p.unroute(API + '/**');
  /** Bekleyen her şey gidene ve gelene kadar eşitle. */
  p.sync = () => p.evaluate(async () => { for (let i = 0; i < 3; i++) await bttSync.run(true); return [bttSync.left(), bttSync.text()]; }).then(r => assert.equal(r[0], 0, r[1]));
  p.recs = () => p.evaluate(() => [...bttStore.S.items.values()]); p.rec = async n => (await p.recs()).filter(r => r.name === n);
  p.make = (name, o = {}) => p.evaluate(([name, o]) => bttStore.create({ name, data: bttCore.newDoc({}), ...o }).then(r => r.uid), [name, o]);
  /** Tahtaya bir yazı ekler; tahtanın içeriği değişmiş olur. */
  p.draw = (uid, t) => p.evaluate(([u, t]) => { const r = bttStore.S.items.get(u), d = bttCore.clone(r.data); (d.log = d.log || []).push(t); return bttStore.put(u, { data: d }).then(() => 0); }, [uid, t]);
  p.put = (uid, ch) => p.evaluate(([u, c]) => bttStore.put(u, c).then(() => 0), [uid, ch]); p.groups = () => p.evaluate(() => bttStore.groups()); p.setGroups = g => p.evaluate(g => bttStore.setGroups(g), g);
  p.shot = async n => { if (SHOT) await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  if (who) await p.login(who); return p;
}
const PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', P = (id, name, o) => ({ id, name, no: null, pos: null, photo: null, ...o });
const state = async p => { const o = await p.evaluate(() => ({ i: [...bttStore.S.items.values()].map(r => ({ ...r })).sort((a, b) => a.uid < b.uid ? -1 : 1), g: bttStore.groups(), c: bttStore.S.club })); return JSON.stringify(o); };
const same = async (a, b, m) => assert.equal(await state(a), await state(b), m || 'iki telefon aynı');
const only = process.argv[2] || '', T = [], test = (n, f) => T.push([n, f]); let seq = 0; const user = () => member(`uye${process.pid}x${++seq}@example.com`);
/** İki telefon aynı hesapta, bir tahta ve bir grupla eşitlenmiş hâlde. */
async function pair() {
  const u = await user(), a = await phone(u); await a.waitForSelector('.su'); await a.fill('[data-name]', 'Deneme Spor'); await a.tap1('[data-go]'); await a.waitForSelector('.sh [data-ck]'); await a.tap1('.sh [data-ck]'); await a.tap1('.sh [data-ok]'); await a.waitForFunction(() => bttSync.on() === true);
  const uid = await a.make('Tahta'); await a.setGroups([{ id: 'g1', name: 'U13', players: [P('p1', 'Ali', { no: 4 }), P('p2', 'Can', { photo: PX }), P('p3', 'Efe')] }]); await a.sync();
  const b = await phone(u); await b.waitForSelector('.cd'); await b.sync(); await same(a, b); return { u, a, b, uid };
}

test('yeni kayıtlar: yoklama, sezon planı, sesli anlatım ve komutlu tahta öbür telefona aynen gelir; ses tahtada kalır', async () => {
  const { a, b, uid } = await pair(), src = 'data:audio/wav;base64,' + 'UklG'.repeat(40000);
  const v = await a.evaluate(async ([u, src]) => { const T = bttCore, r = await bttStore.create({ kind: 'audio', name: 'Ses', data: { src } }), d = T.READY[0].make(); d.voice = { a: r.uid, d: 3, tl: [[0, 0, 0], [3, 1, 0]] }; await bttStore.put(u, { data: T.normalize(d) }); await bttStore.create({ kind: 'yoklama', name: 'U13', data: { group: 'g1', d: '2026-12-26', s: '18:00', p: { p1: 'p', p2: 'a' } } }); await bttStore.create({ kind: 'plan', name: 'Plan', data: { group: 'g1', season: '2026-2027', weeks: {}, players: {} } }); return r.uid; }, [uid, src]);
  await a.sync(); await b.sync(); await same(a, b); const l = await b.recs(); assert.equal(l.find(r => r.uid === v).data.src, src); assert.equal(l.find(r => r.uid === uid).data.voice.a, v); assert(l.find(r => r.uid === uid).data.items.some(i => i.ac)); assert(l.some(r => r.kind === 'yoklama') && l.some(r => r.kind === 'plan'));
});
test('maç: bir telefonda başlayan maç öbüründe süresi ve olaylarıyla görünür; açık maç ekranı yeni golü kendiliğinden alır', async () => {
  const { a, b, uid } = await pair(), m = await a.evaluate(u => { const M = bttCore.MATCH, m = M.norm({ opp: 'Kuzey', board: u, sq: [{ id: 's1', no: 9, name: 'Ali', s: 1 }] }); M.start(m, Date.now() - 600e3); return bttStore.create({ kind: 'match', name: 'Kuzey maçı', data: m }).then(r => r.uid); }, uid); await a.sync(); await b.sync(); await same(a, b);
  await b.waitForSelector('.lvb'); await b.tap1('.lvb'); await b.waitForSelector('.skr'); assert(/^10:/.test(await b.textContent('.ckt')));
  await a.evaluate(u => { const r = bttStore.S.items.get(u), d = bttCore.clone(r.data); d.ev.push({ id: 'e1', k: 'goal', t: 'a', h: 0, s: 610, p: 's1' }); return bttStore.put(u, { data: d }).then(() => 0); }, m); await a.sync(); await b.sync(); await b.waitForFunction(() => document.querySelector('.skt b').textContent === '1'); await same(a, b);
});
test('onay verilmeden hiçbir kayıt gitmez; "Şimdi değil" denince bir daha sorulmaz, menüden açılır', async () => {
  const u = await user(), p = await phone(u); await p.waitForSelector('.su'); await p.fill('[data-name]', 'Deneme Spor'); await p.tap1('[data-go]'); await p.waitForSelector('.sh [data-ck]'); await p.shot('1-onay'); await p.tap1('.sh [data-ok]'); assert(await p.$('.sh [data-ck]'), 'kutu işaretlenmeden açılmaz'); await p.tap1('.sh footer [data-x]');
  await p.make('Gizli'); await p.waitForTimeout(700); assert.equal(sql(`SELECT COUNT(*) FROM btt_records WHERE user_id = ${u.id}`), '0'); await p.reload(); await p.waitForSelector('.cd'); await p.waitForTimeout(500); assert(!(await p.$('.sh')), 'yeniden sorulmaz');
  await p.tap1('[data-club]'); await p.locator('.mi', { hasText: 'Hesaba yedekleme' }).tap(); await p.tap1('.sh [data-ck]'); await p.tap1('.sh [data-ok]'); await p.waitForFunction(() => /^Hesabına yedeklendi/.test(bttSync.text())); assert.equal(sql(`SELECT COUNT(*) FROM btt_records WHERE user_id = ${u.id}`), '2', 'tahta ve kulüp');
  await p.tap1('[data-club]'); await p.locator('.mi', { hasText: 'Hesaba yedekleme' }).tap(); await p.shot('2-durum'); assert((await p.textContent('.sh')).includes(u.email));
});
test('yeni telefon: aynı hesapla girince kulüp kurulumu sormadan tahta, fotoğraf, seans, klasör, kadro ve kulüp geri gelir', async () => {
  const { u, a, b } = await pair(); const f = await a.make('Maçlar', { kind: 'folder', data: null }), ph = await a.make('Fotoğraf', { kind: 'photo', data: { src: PX } }); await a.make('Seans', { kind: 'session', data: { date: '', parts: [] } }); const x = await a.make('Fotolu', { folder: f }); await a.evaluate(([x, ph]) => { const d = bttCore.clone(bttStore.S.items.get(x).data); d.pitch.type = 'photo'; d.pitch.photo = ph; d.pitch.ar = 1; return bttStore.put(x, { data: d }).then(() => 0); }, [x, ph]); await a.sync(); await b.context().close();
  const c = await phone(u); await c.waitForSelector('.cd'); assert(!(await c.$('.su'))); await c.sync(); await same(a, c); assert.equal((await c.groups())[0].players[1].photo, PX); assert.equal(await c.evaluate(() => bttStore.S.club.name), 'Deneme Spor'); await c.shot('3-yeni-telefon');
});
test('çevrimdışı: değişiklik telefonda kalır, uygulama kapanıp açılsa da unutulmaz, bağlanınca iki yöne de gider', async () => {
  const { a, b, uid } = await pair(); await a.offline(true); const n = await a.make('Çevrimdışı tahta'); await a.draw(uid, 'a1'); await a.waitForFunction(() => /internete bağlanınca/.test(bttSync.text())); await b.make('Diğer telefon'); await b.sync(); await a.reload(); await a.waitForSelector('.cd'); assert.equal((await a.rec('Çevrimdışı tahta')).length, 1);
  await a.offline(false); await a.sync(); await b.sync(); await same(a, b); const r = await b.recs(); assert(r.some(x => x.uid === n)); assert.deepEqual(r.find(x => x.uid === uid).data.log, ['a1']); assert.equal((await a.rec('Diğer telefon')).length, 1); assert.equal(r.length, 3, 'kopya oluşmaz');
});
test('çakışma: aynı tahta iki telefonda çizilirse iki hâl de iki telefonda durur; kopya bir kez oluşur', async () => {
  const { a, b, uid } = await pair(); await a.offline(true); await b.offline(true); await a.draw(uid, 'A çizimi'); await b.draw(uid, 'B çizimi'); await a.offline(false); await b.offline(false); await a.sync(); await b.sync(); await a.sync(); await b.sync(); await same(a, b);
  const r = await a.recs(); assert.equal(r.length, 2); assert.deepEqual(r.map(x => x.data.log[0]).sort(), ['A çizimi', 'B çizimi']); assert(r.some(x => /kopya/.test(x.name)));
});
test('çakışma, tahta açıkken: ekrandaki çizim kopya olarak sürer; değişmemiş açık tahta yeni hâli gösterir', async () => {
  const { a, b, uid } = await pair(); await a.tap1('.cd [data-u]'); await a.waitForSelector('.tl'); await b.draw(uid, 'uzaktan'); await b.sync(); await a.sync(); await a.waitForTimeout(200);
  await a.offline(true); const f = async t => { await a.tap1('[data-s="e:cone"]').catch(() => {}); }; await a.locator('.tl button', { hasText: 'Malzeme' }).tap(); await f(); const bx = await a.locator('.cv').boundingBox(); await a.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await a.waitForTimeout(300);
  const mine = (await a.recs()).find(x => x.uid === uid); assert(mine.data.items.some(i => i.t === 'e'), 'malzeme çizildi'); assert.deepEqual(mine.data.log || ['uzaktan'], ['uzaktan']);
  await b.draw(uid, 'uzaktan 2'); await b.sync(); await a.offline(false); await a.sync(); await a.waitForTimeout(300); await a.touchscreen.tap(bx.x + bx.width / 3, bx.y + bx.height / 3); await a.waitForTimeout(400); await a.sync(); await b.sync(); await same(a, b);
  const r = await b.recs(); assert.equal(r.length, 2, 'asıl ve kopya'); const k = r.find(x => /kopya/.test(x.name)); assert(k.data.items.filter(i => i.t === 'e').length >= 2, 'çakışmadan sonraki çizim de kopyada'); assert(!r.find(x => x.uid === uid).data.items.some(i => i.t === 'e'));
});
test('farklı alanlar birleşir; silinen kayıtta diğer telefonda çalışılmışsa kayıp olmaz; kalıcı silme iki telefona da gider', async () => {
  const { a, b, uid } = await pair(), x = await a.make('Silinecek'), y = await a.make('Çöpe'), z = await a.make('Kalıcı'); await a.sync(); await b.sync();
  await a.put(uid, { name: 'Yeni ad' }); await b.draw(uid, 'b'); await a.evaluate(u => bttStore.purge(u), x); await b.draw(x, 'emek'); await a.put(y, { deleted: Date.now() }); await b.draw(y, 'emek 2'); await a.evaluate(u => bttStore.purge(u), z); await a.sync(); await b.sync(); await a.sync(); await b.sync(); await same(a, b);
  const r = await a.recs(), g = u => r.find(i => i.uid === u); assert.equal(g(uid).name, 'Yeni ad'); assert.deepEqual(g(uid).data.log, ['b']); assert.deepEqual(g(x).data.log, ['emek']); assert.equal(g(y).deleted, null); assert(!g(z)); assert.equal(r.length, 3, 'gereksiz kopya yok');
  assert.equal(sql(`SELECT COUNT(*) FROM btt_records WHERE k = 'i:${z}' AND body IS NULL AND size = 0`), '1', 'silinen kaydın içeriği sunucuda kalmaz');
});
test('kadro: farklı oyuncular birleşir, aynı oyuncu farklı değiştiyse ikisi de kalır; değişmeyen silinir', async () => {
  const { a, b } = await pair(), ga = await a.groups(), gb = await b.groups(); ga[0].players[0].no = 10; ga[0].players.push(P('pa', 'Yeni A')); ga[0].players[2].name = 'Efe A'; gb[0].players[0].pos = 'forward'; gb[0].players.push(P('pb', 'Yeni B')); gb[0].players[2].name = 'Efe B'; gb[0].players = gb[0].players.filter(p => p.id !== 'p2'); gb.push({ id: 'g2', name: 'U15', players: [] });
  await a.setGroups(ga); await b.setGroups(gb); await a.sync(); await b.sync(); await a.sync(); await b.sync(); await same(a, b); const g = await a.groups(), pl = g[0].players, n = pl.map(p => p.name); assert.equal(g.length, 2); assert.deepEqual([pl[0].no, pl[0].pos], [10, 'forward']); assert(!n.includes('Can')); for (const x of ['Ali', 'Yeni A', 'Yeni B', 'Efe A']) assert(n.includes(x), n.join()); assert(n.some(x => x.startsWith('Efe B')), n.join()); assert.equal(pl.length, 5);
  await a.setGroups(g.filter(x => x.id !== 'g2')); await a.sync(); await b.sync(); assert.equal((await b.groups()).length, 1, 'silinen grup diğerinde de silinir');
});
test('kulüp bilgisi: farklı alanlar birleşir; aynı alan farklıysa üyeye sorulur, seçene kadar ikisi de durur', async () => {
  const { a, b } = await pair(), set = (p, o) => p.evaluate(o => bttStore.setClub({ ...bttStore.S.club, ...o }), o), nm = p => p.evaluate(() => bttStore.S.club); await set(a, { c1: '#111820' }); await set(b, { c2: '#D62828' }); await a.sync(); await b.sync(); await a.sync(); let c = await nm(a); assert.deepEqual([c.c1, c.c2], ['#111820', '#D62828']);
  await set(a, { name: 'A Spor' }); await set(b, { name: 'B Spor' }); await a.sync(); await b.evaluate(() => bttSync.run(true)); await b.waitForSelector('.sh [data-c=mine]'); assert.equal((await nm(b)).name, 'B Spor'); await b.shot('4-kulup'); await b.tap1('.sh [data-c=mine]'); await b.sync(); await a.sync(); assert.equal((await nm(a)).name, 'B Spor'); await same(a, b);
});
test('yanıt yolda kaybolursa aynı kayıt iki kez oluşmaz, kendi değişikliğin çakışma sayılmaz', async () => {
  const { a, b, uid } = await pair(); let lost = 0; await a.route(API + '/btt/v1/records', async r => { if (r.request().method() !== 'POST') return r.continue(); lost++; await r.fetch(); await r.abort(); });
  await a.draw(uid, '1'); const del = await a.make('Gidip silinen'); await a.evaluate(() => bttSync.run(true).catch(() => {})); assert(lost > 0); await a.draw(uid, '2'); await a.evaluate(u => bttStore.purge(u), del); await a.evaluate(() => bttSync.run(true).catch(() => {})); await a.draw(uid, '3'); await a.unroute(API + '/btt/v1/records'); await a.sync(); await b.sync(); await same(a, b); const r = await b.recs(); assert.equal(r.length, 1, r.map(x => x.name).join()); assert.deepEqual(r[0].data.log, ['1', '2', '3']);
});
test('çok kayıt: sayfalar hâlinde gider gelir; getirme yarıda kesilince kaldığı yerden sürer', async () => {
  const { u, a, b } = await pair(); await b.context().close(); await a.evaluate(async () => { for (let i = 0; i < 420; i++) await bttStore.create({ name: 'T' + i, data: { ...bttCore.newDoc({}), log: ['x'.repeat(i % 50 ? 200 : 300000)] } }); }); await a.sync(); const c = await phone(); let n = 0; await c.route(API + '/btt/v1/records?*', r => ++n === 2 ? r.abort() : r.continue()); await c.login(u);
  await c.waitForSelector('.tk-msg'); await c.reload(); await c.waitForSelector('.cd'); await c.sync(); assert(n > 3, 'sayfalı: ' + n); await same(a, c);
});
test('gelişigüzel çevrimdışı işler: iki telefon aynı yerde buluşur, son çizimlerin hiçbiri kaybolmaz', async () => {
  const { a, b, uid } = await pair(); let s = +process.env.BTT_TOHUM || 7; const rnd = n => (s = s * 16807 % 2147483647) % n, ids = [uid]; for (let i = 0; i < 5; i++) ids.push(await a.make('R' + i)); await a.sync(); await b.sync();
  for (let tur = 0; tur < 8; tur++) {
    const want = []; for (const [p, w] of [[a, 'a'], [b, 'b']]) { const last = {}; for (let i = 0; i < 6; i++) { const have = (await p.recs()).map(r => r.uid), u = have[rnd(have.length)]; const k = rnd(10); if (k < 5) { const t = `${w}${tur}.${i}`; await p.draw(u, t); last[u] = t; } else if (k < 7) { await p.put(u, { name: `ad ${w}${tur}.${i}` }); } else if (k < 8 && !last[u]) await p.put(u, { deleted: Date.now() }); else if (k < 9 && !last[u] && have.length > 4) await p.evaluate(u => bttStore.purge(u), u); else await p.make(`yeni ${w}${tur}.${i}`); } want.push(...Object.values(last)); }
    const [x, y] = rnd(2) ? [a, b] : [b, a]; await Promise.all([x.sync(), y.sync()]); await x.sync(); await y.sync(); await x.sync(); await same(a, b, 'tur ' + tur); const logs = (await a.recs()).flatMap(r => (r.data && r.data.log) || []); for (const t of want) assert(logs.includes(t), `tur ${tur}: ${t} kayboldu`);
  }
});
test('başka hesap: aynı telefonda diğer üyenin kayıtları görünmez ve onun hesabına gitmez; sunucu da vermez', async () => {
  const { u, a } = await pair(), v = await user(), out = async () => { await a.evaluate(() => bttUye.account()); await a.tap1('.uy [data-out]'); await a.waitForFunction(() => /Giriş/.test((document.querySelector('.uy h1') || {}).textContent)); }; await out(); await a.login(v); await a.waitForSelector('.su'); assert.equal((await a.recs()).length, 0); await a.waitForTimeout(500);
  assert.equal(sql(`SELECT COUNT(*) FROM btt_records WHERE user_id = ${v.id}`), '0'); assert.equal((await raw('GET', '/btt/v1/records?since=0', null, v.token)).s, 403); assert.equal((await raw('GET', '/btt/v1/records?since=0')).s, 401); await call('POST', '/btt/v1/backup', { consent: true }, v.token); assert.equal((await call('GET', '/btt/v1/records?since=0', null, v.token)).records.length, 0);
  await a.fill('[data-name]', 'V Spor'); await a.tap1('[data-go]'); await a.waitForSelector('.ls'); await a.evaluate(() => bttUye.account()); await a.tap1('.uy [data-out]'); await a.waitForSelector('.uy [data-signup]'); await a.login(u); await a.waitForFunction(() => window.bttStore && bttStore.S.club && bttStore.S.club.name === 'Deneme Spor'); assert.equal((await a.rec('Tahta')).length, 1);
});
test('hesaptaki yedeği sil: sunucuda kayıt kalmaz, telefonlardakiler durur; diğer telefon da durur', async () => {
  const { u, a, b } = await pair(); await a.evaluate(() => bttSync.disable(true)); assert.equal(sql(`SELECT (SELECT COUNT(*) FROM btt_records WHERE user_id = ${u.id}) + (SELECT COUNT(*) FROM btt_accounts WHERE user_id = ${u.id})`), '0'); await b.make('Sonradan'); await b.waitForFunction(() => bttSync.on() === false); assert.equal((await a.recs()).length, 1); assert.equal((await b.recs()).length, 2); assert.equal(sql(`SELECT COUNT(*) FROM btt_records WHERE user_id = ${u.id}`), '0');
  await a.evaluate(() => bttSync.enable()); await a.sync(); await b.evaluate(() => bttSync.enable()); await b.sync(); await a.sync(); await same(a, b); assert.equal((await a.recs()).length, 2, 'yeniden açınca kopya oluşmaz');
});
test('hesap silme: sunucudaki yedek de silinir, telefondaki kayıt kalır; diğer telefonun oturumu kapanır ve yazamaz', async () => {
  const { u, a, b } = await pair(); await a.evaluate(() => bttUye.account()); await a.tap1('.uy [data-del]'); await a.fill('.uy [data-k=password]', PW); await a.tap1('.uy [type=submit]'); await a.waitForSelector('.uy [data-signup]'); assert.equal(sql(`SELECT (SELECT COUNT(*) FROM btt_records WHERE user_id = ${u.id}) + (SELECT COUNT(*) FROM btt_accounts WHERE user_id = ${u.id})`), '0'); assert.equal((await a.recs()).length, 1);
  await b.make('Sonra'); await b.waitForSelector('.uy [data-signup]'); assert.equal(sql(`SELECT COUNT(*) FROM btt_records WHERE user_id = ${u.id}`), '0'); const v = await user(); await a.login(v); await a.waitForSelector('.cd'); assert.equal((await a.rec('Tahta')).length, 1, 'silinen hesabın telefondaki kayıtları yeni hesapta açılır'); await a.waitForTimeout(500); assert.equal(sql(`SELECT COUNT(*) FROM btt_records WHERE user_id = ${v.id}`), '0', 'yeni hesap onay vermeden gitmez');
});
(async () => {
  br = await chromium.launch(); const Y = 'yonetici@example.com', r = await raw('POST', '/v1/auth/register', { email: Y, password: PW, name: 'Yönetici' }); admin = r.s === 200 ? r.j.token : (await call('POST', '/v1/auth/login', { email: Y, password: PW })).token; if (r.s === 200) await call('POST', '/v1/auth/verify', { code: code(Y) }, admin);
  const ap = (await call('GET', '/v1/admin/apps', null, admin)).apps.find(x => x.slug === SLUG); appId = ap ? ap.id : (await call('POST', '/v1/admin/apps', { slug: SLUG, name: 'Bulut Taktik Tahtam', trialHours: 24, maxDevices: 3 }, admin)).app.id;
  let bad = 0, n = 0; for (const [k, f] of T.filter(t => t[0].includes(only))) { n++; const t0 = Date.now(); try { await f(); assert.deepEqual(errs, []); console.log('PASS ', k, `(${Date.now() - t0} ms)`); } catch (e) { bad++; errs.length = 0; console.log('FAIL ', k, '\n     ', String(e.stack).split('\n').slice(0, 9).join('\n      ')); } for (const c of br.contexts()) await c.close(); }
  await br.close(); console.log(`\nToplam: ${n}  Geçti: ${n - bad}  Kaldı: ${bad}`); process.exit(bad ? 1 : 0);
})();
