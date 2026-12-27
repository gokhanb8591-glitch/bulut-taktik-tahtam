/* Bulut Taktik Tahtam üyelik ve lisans testi (telefon boyutu, dokunmatik). Gerçek WebFabrik API'sine karşı çalışır.
 * Gerekenler: webfabrik-yonetim deposundaki test sunucusu (tablolar kurulu, posta "dosya" sürücüsünde, yönetici yonetici@example.com,
 * izinli_kaynaklar içinde BTT_BASE), www klasörünü sunan yerel sunucu, deneme süresini geçmişe almak için WF_SQL (ör. "mariadb ... wf_test -e").
 * BTT_BASE=http://127.0.0.1:8772 WF_API=http://127.0.0.1:8770/api WF_MAIL=/yol/posta WF_SQL="..." WF_SAHTE=/yol/webfabrik-yonetim/tests/sahte-kimlik.cjs WF_DB_PASS=... node tests/uyelik.cjs */
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path'), { execSync } = require('child_process'), B = process.env.BTT_BASE, API = process.env.WF_API, MAIL = process.env.WF_MAIL, SQL = process.env.WF_SQL, SHOT = process.env.BTT_SHOTS, SLUG = 'bulut-taktik-tahtam';
const call = async (method, p, body, token) => { const r = await fetch(API + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => null); assert(j && j.ok, `${method} ${p} → ${r.status} ${JSON.stringify(j)}`); return j; };
const mails = to => fs.readdirSync(MAIL).sort().map(f => JSON.parse(fs.readFileSync(path.join(MAIL, f), 'utf8'))).filter(x => x.kime.toLowerCase() === to), code = to => { const m = mails(to).pop(); assert(m, 'e-posta gitti: ' + to); return /(\d{6})/.exec(m.konu)[1]; };
const sql = q => execSync(`${SQL} "${q}"`);
(async () => {
  const br = await chromium.launch(), opt = { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, bypassCSP: true }, errs = [];
  const open = async c => { const q = await c.newPage(); q.setDefaultTimeout(8000); await q.addInitScript(a => { try { localStorage.btt_tanitim = '1'; } catch (_) {} window.BTT_API = a; }, API); q.on('pageerror', e => errs.push(e.message)); await q.goto(B + '/index.html'); return q; };
  // Yönetici ve uygulama kaydı (yönetim uygulamasının yaptığı iş)
  let admin = (await call('POST', '/v1/auth/register', { email: 'yonetici@example.com', password: 'yonetici-sifre-1', name: 'Yönetici' })).token; await call('POST', '/v1/auth/verify', { code: code('yonetici@example.com') }, admin);
  const appId = (await call('POST', '/v1/admin/apps', { slug: SLUG, name: 'Bulut Taktik Tahtam', pkg: 'com.buluttaktik.tahtam', trialHours: 168, prices: { w: 299, m: 599, y: 2599 } }, admin)).app.id;
  const member = async () => (await call('GET', '/v1/admin/members?q=hoca', null, admin)).members[0];
  const cx = await br.newContext(opt); let p = await open(cx);
  const W = ms => p.waitForTimeout(ms), go = async q => { const l = p.locator(q).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); await W(150); }, txt = q => p.locator(q).first().innerText(), shot = async n => { if (SHOT) await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const note = t => p.waitForFunction(s => { const n = document.querySelector('.uy [data-note]'); return n && n.textContent.includes(s); }, t), title = t => p.waitForFunction(s => { const n = document.querySelector('.uy h1'); return n && n.textContent.includes(s); }, t), inApp = () => p.waitForFunction(() => !document.querySelector('.uy') && !document.querySelector('.tk-load'));
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('btt_uyelik_v1'))), step = async (n, f) => { await f(); console.log('PASS ', n); };
  const EM = 'hoca@example.com', PW = 'hoca-sifre-12';

  await step('ilk açılış: uygulama giriş ister; üyelik alanları denetlenir; kod e-postayla gelir, yanlış kod kabul edilmez', async () => {
    await title('Giriş yap'); assert(await p.evaluate(() => bttUye.blocking() && !!document.querySelector('.tk-load')), 'girişsiz tahta açılmaz'); await shot('1-giris');
    await p.fill('.uy [data-k=email]', EM); await p.fill('.uy [data-k=password]', 'yanlis-sifre'); await go('.uy [type=submit]'); await note('yanlış'); assert.equal(await p.inputValue('.uy [data-k=email]'), EM, 'yanlış şifrede yazılan e-posta kalır');
    await go('.uy [data-signup]'); await note('1 hafta'); await call('PUT', '/v1/admin/apps/' + appId, { name: 'Bulut Taktik Tahtam', pkg: 'com.buluttaktik.tahtam', trialHours: 72, prices: { w: 299, m: 599, y: 2599 } }, admin); await go('.uy [data-login]'); await go('.uy [data-signup]'); await note('3 gün'); await call('PUT', '/v1/admin/apps/' + appId, { name: 'Bulut Taktik Tahtam', pkg: 'com.buluttaktik.tahtam', trialHours: 168, prices: { w: 299, m: 599, y: 2599 } }, admin); assert.equal(await p.inputValue('.uy [data-k=email]'), EM); await p.fill('.uy [data-k=password]', 'kisa'); await go('.uy [type=submit]'); await note('en az 8'); await p.fill('.uy [data-k=password]', PW); await go('.uy [type=submit]');
    await title('E-postanı doğrula'); await note(EM); await shot('2-kod'); await p.fill('.uy [data-k=code]', '000000'); await go('.uy [type=submit]'); await note('Kod yanlış'); await p.fill('.uy [data-k=code]', code(EM)); await go('.uy [type=submit]'); await title('Seni tanıyalım');
  });
  await step('üyelik formu: ad, kulüp, şehir ve KVKK onayı olmadan deneme başlamaz; tamamlanınca 1 haftalık deneme açılır ve yöneticiye bildirim gider', async () => {
    assert.equal((await member()).access.length, 0, 'form dolmadan deneme yok'); await go('.uy [type=submit]'); await note('Adını'); await p.fill('.uy [data-k=name]', 'Deneme Hoca'); await go('.uy [type=submit]'); await note('Kulübünün'); await p.fill('.uy [data-k=club]', 'Örnek Spor'); await p.fill('.uy [data-k=city]', 'İzmir'); await go('.uy [type=submit]'); await note('aydınlatma');
    await go('.uy-kv summary'); assert((await txt('.uy-kv div')).includes('Veri sorumlusu: WebFabrik')); await shot('3-form'); await go('.uy [data-k=kvkk]'); const t0 = Date.now(); await go('.uy [type=submit]'); await inApp();
    assert((await txt('.uy-ts')).includes('Ücretsiz denemen')); await shot('4-acildi'); const m = await member(); assert.equal(m.name, 'Deneme Hoca'); assert.equal(m.club, 'Örnek Spor'); assert.equal(m.kvkk, true); assert.equal(m.access[0].state, 'trial'); assert(Math.abs(m.access[0].trialEnd - t0 - 168 * 36e5) < 120000);
    const b = mails('yonetici@example.com').pop(); assert(b.konu.includes('Deneme Hoca') && b.govde.includes('Örnek Spor') && b.govde.includes('İzmir'), 'yöneticiye bildirim'); assert.equal(await p.evaluate(() => bttUye.state()), 'trial'); assert.equal(await p.evaluate(() => bttUye.blocking()), false);
  });
  await step('yeniden açınca giriş sormaz; internet yokken süren denemeyle açılır', async () => {
    await p.reload(); await inApp(); await p.route(API + '/**', r => r.abort()); await p.reload(); await inApp(); assert.equal(await p.evaluate(() => bttUye.state()), 'trial'); await p.unroute(API + '/**');
  });
  await step('deneme bitince kilit ekranı gelir: fiyatlar görünür, tahta açılmaz; internet yokken de açılmaz', async () => {
    sql(`UPDATE access SET trial_end = '2020-01-01 00:00:00' WHERE app_id = ${appId}`); await p.reload(); await title('Ücretsiz denemen bitti'); const t = await txt('.uy'); assert(t.includes('Haftalık') && t.includes('299 TL') && t.includes('2.599 TL') && !t.includes('3 aylık'), t); assert(t.includes(EM)); assert(await p.evaluate(() => bttUye.blocking() && !!document.querySelector('.tk-load'))); await shot('5-kilit');
    await go('.uy [data-buy]'); await note('bilgi@webfabrik.com.tr'); await go('.uy [type=submit]'); await p.waitForFunction(() => (document.querySelector('.uy-ts') || {}).textContent === 'Henüz açık bir lisans görünmüyor.'); await title('Ücretsiz denemen bitti');
    await p.route(API + '/**', r => r.abort()); await p.reload(); await title('Bağlantı gerekli'); await p.unroute(API + '/**'); await go('.uy [type=submit]'); await title('Ücretsiz denemen bitti');
  });
  await step('yönetici lisans açınca "Durumu yenile" ile uygulama açılır; Hesabım durumu gösterir', async () => {
    const m = await member(); await call('POST', `/v1/admin/members/${m.id}/grant`, { appId, plan: 'm' }, admin); await go('.uy [type=submit]'); await inApp(); assert.equal(await p.evaluate(() => bttUye.state()), 'licensed');
    await p.evaluate(() => bttUye.account()); await title('Hesabım'); const t = await txt('.uy'); assert(t.includes('Deneme Hoca') && t.includes(EM) && t.includes('Lisanslı; bitiş'), t); await shot('6-hesabim'); assert.equal(await p.evaluate(() => bttUye.back()), true, 'geri tuşu Hesabım ekranını kapatır'); assert.equal(await p.evaluate(() => bttUye.blocking()), false);
  });
  await step('lisans iptal edilince uygulamaya dönüldüğünde kilitlenir; engellenen üye giremez', async () => {
    const m = await member(); await call('POST', `/v1/admin/members/${m.id}/revoke`, { appId }, admin); await p.reload(); await title('Lisansının süresi doldu'); await call('POST', `/v1/admin/members/${m.id}/grant`, { appId, plan: 'y' }, admin); await go('.uy [type=submit]'); await inApp();
    await call('POST', `/v1/admin/members/${m.id}/block`, { on: true }, admin); await p.reload(); await title('Giriş yap'); await p.fill('.uy [data-k=email]', EM); await p.fill('.uy [data-k=password]', PW); await go('.uy [type=submit]'); await p.waitForFunction(() => /kapat|engel/i.test(document.querySelector('.uy [data-note]').textContent)); assert(await p.evaluate(() => bttUye.blocking()));
    await call('POST', `/v1/admin/members/${m.id}/block`, { on: false }, admin); await go('.uy [type=submit]'); await inApp();
  });
  await step('aynı telefonda ikinci hesap yeni deneme alamaz', async () => {
    await p.evaluate(() => bttUye.account()); await go('.uy [data-out]'); await title('Giriş yap'); assert.equal((await st()).token, null); await go('.uy [data-signup]'); await p.fill('.uy [data-k=email]', 'ikinci@example.com'); await p.fill('.uy [data-k=password]', 'ikinci-sifre-1'); await go('.uy [type=submit]'); await title('E-postanı doğrula');
    await p.fill('.uy [data-k=code]', code('ikinci@example.com')); await go('.uy [type=submit]'); await title('Seni tanıyalım'); await p.fill('.uy [data-k=name]', 'İkinci Kişi'); await p.fill('.uy [data-k=club]', 'Başka Spor'); await p.fill('.uy [data-k=city]', 'Bursa'); await go('.uy [data-k=kvkk]'); await go('.uy [type=submit]'); await title('Bu telefonda deneme kullanılmış'); await shot('7-cihaz');
  });
  await step('hesap silme: şifre ister; silinince sunucuda kalmaz ve giriş ekranına dönülür', async () => {
    await go('.uy [data-out]'); await title('Giriş yap'); await p.fill('.uy [data-k=email]', EM); await p.fill('.uy [data-k=password]', PW); await go('.uy [type=submit]'); await inApp(); await p.evaluate(() => bttUye.account()); await go('.uy [data-del]'); await title('Hesabı sil');
    await p.fill('.uy [data-k=password]', 'yanlis-sifre'); await go('.uy [type=submit]'); await note('yanlış'); assert(await member(), 'yanlış şifreyle silinmez'); await p.fill('.uy [data-k=password]', PW); await go('.uy [type=submit]'); await title('Giriş yap'); assert.equal(await member(), undefined); assert.equal((await st()).token, null);
  });
  // Telefon eklentilerinin yerine sahteleri konur; belirteçleri test sunucusunun tanıdığı sahte Google ve Apple imzalar.
  const gir = require(process.env.WF_SAHTE), keys = await gir.start(), kur = v => call('POST', '/v1/kurulum/giris', { dbPass: process.env.WF_DB_PASS || 'testwf', ...v });
  let who = { sub: 'g-1', email: 'gmail@example.com', name: 'Gül Hoca' }, gerr = null, opened = null; await cx.close(); const cy = await br.newContext(opt);
  await cy.exposeFunction('sahteGoogle', o => gerr ? { hata: gerr } : { idToken: gir.google(o.nonce, who.sub, who.email, who.name) }); await cy.exposeFunction('sahteAc', o => { opened = new URL(o.url); });
  await cy.addInitScript(() => { const L = {}; window.sahteDonus = url => (L.appUrlOpen || []).forEach(f => f({ url })); window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { addListener: (n, f) => { (L[n] = L[n] || []).push(f); }, exitApp() {} }, Giris: { google: async o => { const r = await window.sahteGoogle(o); if (r.hata) throw Object.assign(new Error('x'), { code: r.hata }); return r; }, open: o => window.sahteAc(o) } } }; });
  const appleBack = async (sub, email, user) => { const f = new URLSearchParams({ state: opened.searchParams.get('state'), ...(sub ? { id_token: gir.apple(opened.searchParams.get('nonce'), sub, email), ...(user ? { user: JSON.stringify(user) } : {}) } : { error: 'user_cancelled_authorize' }) }); const t = await (await fetch(API + '/v1/auth/apple/return', { method: 'POST', body: f })).text(), m = /href="intent:\/\/giris\?([^#]+)#/.exec(t); assert(m, t); return 'com.buluttaktik.tahtam://giris?' + m[1].replace(/&amp;/g, '&'); };
  const buttons = () => p.evaluate(() => ['google', 'apple'].filter(k => document.querySelector(`.uy [data-${k}]`)).join()), count = async q => (await call('GET', '/v1/admin/members?q=' + q, null, admin)).members.length;
  const form = async () => { await title('Seni tanıyalım'); await p.fill('.uy [data-k=club]', 'Bulut Spor'); await p.fill('.uy [data-k=city]', 'Ankara'); await go('.uy [data-k=kvkk]'); await go('.uy [type=submit]'); };

  await step('Google ve Apple düğmeleri sunucuda tanım yapılmadan görünmez; yapılınca yalnız açık olan görünür', async () => {
    p = await open(cy); await title('Giriş yap'); await W(600); assert.equal(await buttons(), ''); await kur({ googleClient: gir.GOOGLE }); await p.reload(); await p.waitForSelector('.uy [data-google]'); assert.equal(await buttons(), 'google'); await kur({ appleService: gir.APPLE }); await p.reload(); await p.waitForSelector('.uy [data-apple]'); await shot('8-google-apple');
    await go('.uy [data-signup]'); await title('Üye ol'); assert.equal(await buttons(), 'google,apple'); await shot('9-uye-ol');
  });
  await step('Google: vazgeçince uyarı çıkmaz, hesap yoksa açıklanır; girince kod istenmeden form gelir ve deneme başlar', async () => {
    gerr = 'iptal'; await go('.uy [data-google]'); await W(300); assert(!await p.locator('.uy-nt.er').count()); gerr = 'yok'; await go('.uy [data-google]'); await note('Google hesabı bulunamadı'); assert(await p.locator('.uy [data-google]').isEnabled()); gerr = null;
    await go('.uy [data-google]'); await title('Seni tanıyalım'); assert.equal(await p.inputValue('.uy [data-k=name]'), 'Gül Hoca'); await form(); await inApp(); assert.equal(await p.evaluate(() => bttUye.state()), 'trial'); assert.equal((await st()).user.email, 'gmail@example.com');
  });
  await step('şifresiz hesap silme: şifre sorulmaz, kutu işaretlenmeden silinmez', async () => {
    await p.evaluate(() => bttUye.account()); await go('.uy [data-del]'); await title('Hesabı sil'); assert.equal(await p.locator('.uy [type=password]').count(), 0); await go('.uy [type=submit]'); await note('kutuyu işaretle'); assert.equal(await count('gmail'), 1); await go('.uy [data-k=sure]'); await shot('10-sil'); await go('.uy [type=submit]'); await title('Giriş yap'); assert.equal(await count('gmail'), 0);
  });
  await step('Apple: tarayıcıda açılır; vazgeçince girişte kalınır; başka yerden gelen adres yok sayılır; dönünce girilir', async () => {
    await go('.uy [data-apple]'); await W(300); assert.equal(opened.hostname, 'appleid.apple.com'); let u = await appleBack(); await p.evaluate(x => sahteDonus(x), u); await W(300); await title('Giriş yap'); assert(!await p.locator('.uy-nt.er').count());
    await p.evaluate(() => sahteDonus('com.buluttaktik.tahtam://giris?durum=tamam&kod=' + 'a'.repeat(64))); await W(300); assert(!await p.locator('.uy-nt.er').count(), 'başlatılmamış giriş yok sayılır');
    await go('.uy [data-apple]'); await W(300); await p.evaluate(() => sahteDonus('com.buluttaktik.tahtam://giris?durum=tamam&kod=' + 'a'.repeat(64))); await note('tamamlanamadı');
    await go('.uy [data-apple]'); await W(300); u = await appleBack('a-1', 'elma@example.com', { name: { firstName: 'Elif', lastName: 'Kaya' } }); await p.evaluate(x => sahteDonus(x), u); await title('Seni tanıyalım'); assert.equal(await p.inputValue('.uy [data-k=name]'), 'Elif Kaya'); await form(); await title('Bu telefonda deneme kullanılmış');
  });
  await step('aynı e-postadaki üye Google ve Apple ile kendi hesabına girer; ikinci hesap açılmaz', async () => {
    assert.equal(await count('ikinci'), 1); who = { sub: 'g-2', email: 'ikinci@example.com', name: 'Başka Ad' }; await go('.uy [data-out]'); await title('Giriş yap'); await go('.uy [data-google]'); await title('Ücretsiz denemen bitti'); let s = await st(); assert.equal(s.user.club, 'Başka Spor'); assert.equal(s.user.name, 'İkinci Kişi'); const id = s.user.id;
    await go('.uy [data-out]'); await title('Giriş yap'); await go('.uy [data-apple]'); await W(300); const u = await appleBack('a-2', 'ikinci@example.com'); await p.evaluate(x => sahteDonus(x), u); await title('Ücretsiz denemen bitti'); assert.equal((await st()).user.id, id); assert.equal(await count('ikinci'), 1);
  });
  keys.close(); assert.deepEqual(errs, [], 'tarayıcı hatası'); console.log('\nHepsi geçti.'); await br.close();
})().catch(e => { console.log('FAIL ', e.message.split('\n').slice(0, 8).join('\n      '), (String(e.stack).match(/uyelik\.cjs:\d+:\d+/) || [''])[0]); process.exit(1); });
