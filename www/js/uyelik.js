/* Üyelik ve lisans: giriş, üyelik, e-posta kodu, profil formu ve KVKK onayı, ücretsiz deneme, süre dolunca kilit ekranı, hesap.
 * WebFabrik merkezine bağlanır (adres ve uygulamanın kısa adı js/maker.js içinde: api ve slug). Lisans kişiye verilir; kulübe değil.
 * Tahtaların hesaba yedeklenmesi sync.js dosyasındadır. Bağlantı yokken, süresi dolmamış deneme ya da lisansla uygulama açılır. */
(function (root) {
  'use strict';
  const MK = root.BTT_MAKER || {}, BASE = root.BTT_API || MK.api || '', SLUG = MK.slug || '', KEY = 'btt_uyelik_v1', HOUR = 36e5, DAY = 864e5;
  const off = !BASE || !SLUG || root.BTT_UYELIKSIZ === true;      // adres tanımlı değilse uygulama üyeliksiz çalışır
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (q, el) => (el || document).querySelector(q), $$ = (q, el) => [...(el || document).querySelectorAll(q)];
  const when = t => new Date(t).toLocaleString(BTT_LOCALE, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), day = t => new Date(t).toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
  const PLANS = [['w', tr("uy_haftalik")], ['m', tr("uy_aylik")], ['q', tr("uy_3_aylik")], ['h', tr("uy_6_aylik")], ['y', tr("uy_yillik")]];
  let S = { token: null, user: null, access: null, app: null, seen: 0, denied: null }, box = null, pass = null, entered = false, timer = null, lastCheck = 0;
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
  const device = () => { let d = localStorage.getItem('btt_cihaz'); if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('btt_cihaz', d); } return { id: d, name: (navigator.userAgent.match(/\(([^)]+)\)/) || ['', 'Telefon'])[1].slice(0, 100) }; };

  // ---------- Sunucu ----------
  async function call(method, path, body, o = {}) {
    let r, j = null; const h = { 'Content-Type': 'application/json' }, sent = S.token; if (sent) { h.Authorization = 'Bearer ' + sent; h['X-WF-Token'] = sent; }
    try { r = await fetch(BASE + (o.root || '/v1') + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', signal: o.ms ? AbortSignal.timeout(o.ms) : undefined }); } catch (_) { const e = new Error(tr("uy_baglanti_yok")); e.net = true; throw e; }
    try { j = await r.json(); } catch (_) { if (r.ok) { const e = new Error(tr("uy_baglanti_yok")); e.net = true; throw e; } }
    if (!r.ok || !j || !j.ok) { const e = new Error(j && j.hata && j.hata.mesaj ? j.hata.mesaj : tr("uy_sunucu_hatasi", r.status)); e.status = r.status; e.code = j && j.hata && j.hata.kod; if (r.status === 401 && sent && S.token === sent) { S.token = null; S.access = null; save(); } throw e; }
    return j;
  }
  /** Eşitleme uçları. Açık olan kayıtlar başka hesabınsa istek gitmez; oturum kapandıysa giriş ekranı gelir. */
  async function api(method, path, body) {
    if (!S.token || !S.user || root.bttStore.uid() !== S.user.id) { const e = new Error(tr("uy_baglanti_yok")); e.net = true; throw e; }
    try { return await call(method, path, body, { root: '/btt/v1', ms: 90000 }); } catch (e) { if (e.status === 401 && !S.token && !box) { entered = false; login(e.message); } throw e; }
  }
  const signIn = j => { S.token = j.token; S.user = j.user; S.access = null; S.denied = null; save(); };
  /** Sunucudan güncel durumu alır. Şartlar tamamsa ve deneme hiç başlamadıysa ücretsiz deneme burada başlar. */
  async function check() { const j = await call('POST', '/apps/' + SLUG + '/start', {}); S.user = j.user; S.access = j.access; S.app = j.app; S.denied = j.trialDenied || null; S.seen = j.access.serverTime || Date.now(); lastCheck = Date.now(); save(); return j; }
  /** Durum: licensed, trial, expired, none, blocked. Saat geri alınmışsa (son sunucu saatinden eski) kayıtlı süreye güvenilmez. */
  function state() {
    const a = S.access, now = Date.now(); if (!S.token || !S.user || !a) return 'none'; if (S.user.blocked) return 'blocked';
    if (now < S.seen - 10 * 60000) return 'clock';
    if (a.licEnd && a.licEnd > now) return 'licensed'; if (a.trialEnd && a.trialEnd > now) return 'trial';
    return a.licEnd || a.trialEnd ? 'expired' : 'none';
  }
  const open = () => state() === 'licensed' || state() === 'trial';

  // ---------- Ekran ----------
  let toastT;
  function toast(m) { let t = $('.uy-ts'); if (!t) { t = document.createElement('div'); t.className = 'uy-ts'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200); }
  function hide() { if (box) { box.remove(); box = null; } }
  function shell(title, note, inner, submit) {
    if (!box) { box = document.createElement('div'); box.className = 'uy'; document.body.append(box); }
    box.innerHTML = `<div class="uy-in"><img src="img/logo.png" alt="" width="96" height="96"><h1>${esc(title)}</h1><p class="uy-nt" data-note>${esc(note)}</p><form class="uy-f" novalidate>${inner}</form></div>`; box.scrollTop = 0;
    const f = $('.uy-f', box), fail = m => { const n = $('[data-note]', box); n.textContent = m; n.classList.add('er'); box.scrollTop = 0; }, busy = on => $$('button', f).forEach(b => { b.disabled = on; });
    f.onsubmit = e => { e.preventDefault(); const o = {}; $$('[data-k]', f).forEach(i => { o[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.type === 'password' ? i.value : i.value.trim(); }); const had = !!S.token, p = submit && submit(o, fail); if (p) { busy(true); p.then(null, er => { busy(false); if (had && !S.token) return login(er.message); fail(er.message); }); } };
    return { f, fail, busy };
  }
  const field = (label, key, val, attr) => `<label class="fd"><span>${label}</span><input data-k="${key}" value="${esc(val || '')}" ${attr || ''}></label>`;
  const mailF = v => field(tr("uy_e_posta"), 'email', v, 'type="email" maxlength="190" inputmode="email" autocomplete="username" autocapitalize="none"'), passF = (label, ac) => field(label, 'password', '', `type="password" maxlength="200" autocomplete="${ac}" autocapitalize="none"`);
  const codeF = () => field(tr("uy_kod"), 'code', '', 'inputmode="numeric" maxlength="6" autocomplete="one-time-code"'), mailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const link = (key, text) => `<button type="button" class="uy-l" data-${key}>${text}</button>`, on = (a, key, fn) => { const b = $(`[data-${key}]`, a.f); if (b) b.onclick = fn; };

  // ---------- Google ve Apple ile giriş ----------
  /* Düğmeler yalnız telefonda ve sunucuda tanımı yapılmışsa görünür. Google telefondaki hesapla girer. Apple tarayıcıda açılır ve uygulamaya tek
   * kullanımlık kodla döner; kod, girişi başlatırken üretilen ve telefondan çıkmayan doğrulayıcı olmadan işe yaramaz. */
  const PEND = 'btt_apple', plug = n => { const c = root.Capacitor; return (c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins[n]) || null; };
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  const G_LOGO = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const A_LOGO = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#fff" d="M16.37 12.64c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.71-3.19-1.73-1.36-.14-2.65.8-3.34.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.62 1.11 8.79.73 1.06 1.6 2.25 2.75 2.21 1.1-.04 1.52-.71 2.85-.71s1.71.71 2.88.69c1.19-.02 1.94-1.08 2.67-2.15.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.32-.89-2.33-3.54zM14.18 6.19c.61-.74 1.02-1.76.91-2.78-.88.04-1.94.59-2.57 1.32-.56.65-1.05 1.7-.92 2.7.98.07 1.98-.5 2.58-1.24z"/></svg>';
  const extBox = '<div class="uy-x" data-ext hidden></div>'; let returned = null;
  /** Düğmeleri yerleştirir. Son bilinen durum hemen, sunucunun yanıtı gelince güncel durum gösterilir. */
  function ext(a) {
    if (!plug('Giris')) return;
    const draw = () => {
      const x = $('[data-ext]', a.f), o = S.ext || {}; if (!x) return; x.hidden = !o.google && !o.apple;
      x.innerHTML = `<p class="uy-or"><span>${tr("uy_ya_da")}</span></p>${o.google ? `<button type="button" class="uy-xb" data-google>${G_LOGO}<span>${tr("uy_google")}</span></button>` : ''}${o.apple ? `<button type="button" class="uy-xb k" data-apple>${A_LOGO}<span>${tr("uy_apple")}</span></button><p class="uy-xn">${tr("uy_apple_notu")}</p>` : ''}`;
      on(a, 'google', () => run(a, google)); on(a, 'apple', () => run(a, apple));
    };
    draw(); call('GET', '/auth/options').then(j => { const o = { google: j.google === true, apple: j.apple === true }, was = JSON.stringify(S.ext); S.ext = o; save(); if (JSON.stringify(o) !== was) draw(); }).catch(() => {});
  }
  function run(a, fn) { a.busy(true); fn().catch(e => { a.busy(false); if (e.code !== 'iptal') a.fail(e.message); }).then(() => { if (box && $('.uy-f', box) === a.f) a.busy(false); }); }
  async function google() {
    const s = await call('POST', '/auth/google/start', {}); let r;
    try { r = await plug('Giris').google({ clientId: s.clientId, nonce: s.nonce }); } catch (e) { const x = new Error(e.code === 'yok' ? tr("uy_google_hesap_yok") : tr("uy_google_acilamadi")); x.code = e.code === 'iptal' ? 'iptal' : 'uy'; throw x; }
    signIn(await call('POST', '/auth/google', { idToken: r.idToken, app: SLUG, device: device() })); return go();
  }
  async function apple() {
    const v = hex(crypto.getRandomValues(new Uint8Array(32))), c = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    const s = await call('POST', '/auth/apple/start', { app: SLUG, challenge: c }); localStorage.setItem(PEND, v);
    try { await plug('Giris').open({ url: s.url }); } catch (_) { throw new Error(tr("uy_tarayici_yok")); }
  }
  /** Apple'dan dönüş. Bu telefonda başlatılmamış ya da çoktan bitmiş girişin adresi yok sayılır. */
  function onReturn(url) {
    let u; try { u = new URL(url); } catch (_) { return; } if (!/:\/\/giris(\?|$)/.test(url) || S.token || !localStorage.getItem(PEND)) return;
    returned = { state: u.searchParams.get('durum'), code: u.searchParams.get('kod') }; if (box) login();
  }
  function finish(a) {
    const r = returned, v = localStorage.getItem(PEND); if (!r) return; returned = null; localStorage.removeItem(PEND);
    if (r.state === 'iptal') return; if (!r.code || !v) return a.fail(tr("uy_apple_olmadi"));
    const n = $('[data-note]', box); n.textContent = tr("uy_giris_tamamlaniyor");
    run(a, async () => { signIn(await call('POST', '/auth/apple', { code: r.code, verifier: v, app: SLUG, device: device() })); return go(); });
  }
  if (!off && plug('App')) plug('App').addListener('appUrlOpen', e => onReturn(e.url || ''));

  // ---------- Giriş, üyelik, şifre ----------
  function login(note, email) {
    const a = shell(tr("uy_giris_baslik"), note || tr("uy_giris_notu"), `${mailF(email)}${passF(tr("uy_sifre"), 'current-password')}<button type="submit" class="btn">${tr("uy_giris_yap")}</button>${extBox}${link('signup', tr("uy_uye_ol_baglanti"))}${link('forgot', tr("uy_sifremi_unuttum"))}`, (o, fail) => {
      if (!mailOk(o.email)) return fail(tr("uy_e_posta_gecersiz")); if (!o.password) return fail(tr("uy_sifreni_yaz"));
      return call('POST', '/auth/login', { email: o.email, password: o.password, app: SLUG, device: device() }).then(j => { signIn(j); return go(); });
    });
    if (note) $('[data-note]', box).classList.add('er');
    const em = () => $('[data-k=email]', a.f).value.trim(); on(a, 'signup', () => signup(em())); on(a, 'forgot', () => forgot(em())); ext(a); finish(a);
  }
  /** Deneme süresi merkezden saat olarak gelir; ekranda hafta, gün ya da saat diye yazılır. */
  const span = h => h % 168 === 0 ? tr("uy_hafta", h / 168) : h % 24 === 0 ? tr("uy_gun", h / 24) : tr("uy_saat", h);
  const trialText = a => tr("uy_uyelik_notu", span((a && a.trialHours) || 168));
  function signup(email) {
    const a = shell(tr("uy_uye_ol"), trialText(S.app), `${mailF(email)}${passF(tr("uy_sifre_belirle"), 'new-password')}<button type="submit" class="btn">${tr("uy_uye_ol")}</button>${extBox}${link('login', tr("uy_hesap_baslik_var"))}`, (o, fail) => {
      if (!mailOk(o.email)) return fail(tr("uy_e_posta_gecersiz")); if (o.password.length < 8) return fail(tr("uy_sifre_kisa"));
      return call('POST', '/auth/register', { email: o.email, password: o.password, app: SLUG, device: device() }).then(j => { signIn(j); verify(j.codeSent === false ? tr("uy_kod_gonderilemedi") : ''); });
    });
    // Süre merkezde değişmiş olabilir: söz verilen süre, denemenin gerçek süresidir.
    const was = trialText(S.app); call('GET', '/apps/' + SLUG).then(j => { const n = $('[data-note]', box); if (n && n.textContent === was) n.textContent = trialText(j.app); }).catch(() => {});
    on(a, 'login', () => login('', $('[data-k=email]', a.f).value.trim())); ext(a);
  }
  function forgot(email) {
    const a = shell(tr("uy_sifre_sifirla"), tr("uy_sifirlama_notu"), `${mailF(email)}<button type="submit" class="btn">${tr("uy_kod_gonder")}</button>${link('login', tr("uy_girise_don"))}`, (o, fail) => { if (!mailOk(o.email)) return fail(tr("uy_e_posta_gecersiz")); return call('POST', '/auth/forgot', { email: o.email }).then(() => reset(o.email)); });
    on(a, 'login', () => login());
  }
  function reset(email) {
    const a = shell(tr("uy_sifre_sifirla"), tr("uy_sifirlama_kod_notu"), `${codeF()}${passF(tr("uy_yeni_sifre"), 'new-password')}<button type="submit" class="btn">${tr("uy_sifre_sifirla")}</button>${link('login', tr("uy_girise_don"))}`, (o, fail) => {
      if (o.code.length < 6) return fail(tr("uy_kod_6_hane")); if (o.password.length < 8) return fail(tr("uy_sifre_kisa"));
      return call('POST', '/auth/reset', { email, code: o.code, password: o.password }).then(() => { login('', email); toast(tr("uy_sifre_degisti")); });
    });
    on(a, 'login', () => login());
  }
  function verify(note) {
    const a = shell(tr("uy_kod_baslik"), note || tr("uy_kod_notu", S.user.email), `${codeF()}<button type="submit" class="btn">${tr("uy_dogrula")}</button>${link('again', tr("uy_kodu_yeniden_gonder"))}${link('out', tr("uy_cikis_yap"))}`, (o, fail) => { if (o.code.length < 6) return fail(tr("uy_kod_6_hane")); return call('POST', '/auth/verify', { code: o.code }).then(j => { S.user = j.user; save(); return go(); }); });
    if (note) $('[data-note]', box).classList.add('er');
    on(a, 'again', () => { a.busy(true); call('POST', '/auth/verify/resend').then(() => { a.busy(false); toast(tr("uy_kod_gonderildi")); }, e => { a.busy(false); if (!S.token) return login(e.message); a.fail(e.message); }); }); on(a, 'out', signOut);
  }
  /** Üyelik formu: kim olduğu, hangi kulüpte, nereden. KVKK aydınlatma metni okunup onaylanmadan deneme başlamaz. */
  function profile() {
    const u = S.user || {};
    const a = shell(tr("uy_profil_baslik"), tr("uy_profil_notu"), `${field(tr("uy_ad_soyad"), 'name', u.name, 'maxlength="80" autocomplete="name"')}${field(tr("uy_kulup"), 'club', u.club, 'maxlength="80"')}${field(tr("uy_sehir"), 'city', u.city, 'maxlength="60"')}${field(tr("uy_gorev"), 'role', u.role, `maxlength="60" placeholder="${tr("uy_gorev_ornek")}"`)}${field(tr("uy_telefon"), 'phone', u.phone, 'maxlength="30" inputmode="tel" autocomplete="tel"')}
<details class="uy-kv"><summary>${tr("uy_kvkk_baslik")}</summary><div>${tr("uy_kvkk_metni", esc(MK.name || 'WebFabrik'), esc(MK.support || ''))}</div></details><label class="uy-ck"><input type="checkbox" data-k="kvkk" ${u.kvkk ? 'checked disabled' : ''}><span>${tr("uy_kvkk_onay")}</span></label><button type="submit" class="btn">${tr("uy_devam")}</button>${link('out', tr("uy_cikis_yap"))}`, (o, fail) => {
      if (o.name.length < 3) return fail(tr("uy_adini_yaz")); if (o.club.length < 2) return fail(tr("uy_kulubunu_yaz")); if (o.city.length < 2) return fail(tr("uy_sehrini_yaz")); if (!o.kvkk) return fail(tr("uy_kvkk_gerekli"));
      return call('PUT', '/me', { name: o.name, club: o.club, city: o.city, role: o.role, phone: o.phone, kvkk: true }).then(j => { S.user = j.user; save(); return go(); });
    });
    on(a, 'out', signOut);
  }

  // ---------- Kilit ----------
  function lock() {
    const st = state(), a = S.access || {}, pr = (S.app && S.app.prices) || {}, rows = PLANS.filter(p => pr[p[0]] > 0).map(p => `<div class="uy-pl"><span>${p[1]}</span><b>${tr("uy_fiyat", Number(pr[p[0]]).toLocaleString(BTT_LOCALE))}</b></div>`).join('');
    const title = st === 'blocked' ? tr("uy_engelli_baslik") : st === 'clock' ? tr("uy_saat_baslik") : a.licEnd ? tr("uy_lisans_bitti") : S.denied === 'device' ? tr("uy_cihaz_baslik") : tr("uy_deneme_bitti");
    const note = st === 'blocked' ? tr("uy_engelli_notu") : st === 'clock' ? tr("uy_saat_notu") : a.licEnd ? tr("uy_lisans_bitti_notu", day(a.licEnd)) : S.denied === 'device' ? tr("uy_cihaz_notu") : tr("uy_deneme_bitti_notu");
    const buy = !MK.sell || st === 'blocked' || st === 'clock' ? '' : `${rows ? `<div class="uy-pls">${rows}</div>` : ''}<button type="button" class="btn" data-buy>${tr("uy_lisans_al")}</button>`;
    const s = shell(title, note, `${buy}<p class="uy-me">${esc(tr("uy_hesap", S.user ? S.user.email : ''))}</p><button type="submit" class="btn g">${tr("uy_durumu_yenile")}</button>${link('out', tr("uy_cikis_yap"))}`, () => check().then(() => { if (open()) return go(); lock(); toast(tr("uy_hala_kapali")); }));
    if (!MK.sell && st !== 'clock' && MK.support) $('[data-note]', box).textContent += ' ' + tr("uy_destek", MK.support); on(s, 'buy', () => { s.fail(tr("uy_satin_alma_notu", MK.support || '')); $('[data-note]', box).classList.remove('er'); }); on(s, 'out', signOut);
  }
  function offline() { const s = shell(tr("uy_baglanti_baslik"), tr("uy_baglanti_notu"), `<button type="submit" class="btn">${tr("uy_yeniden_dene")}</button>${link('out', tr("uy_cikis_yap"))}`, () => go()); on(s, 'out', signOut); }
  function signOut() { const t = S.token; (t ? call('POST', '/auth/logout').catch(() => {}) : Promise.resolve()).then(() => { S.token = null; S.user = null; S.access = null; S.denied = null; save(); login(); }); }

  // ---------- Akış ----------
  /** Nerede kaldıysa oradan sürdürür: giriş, kod, form, deneme ya da kilit. Açıksa uygulamaya bırakır. */
  async function go() {
    if (!S.token) return login();
    try { await check(); } catch (e) { if (e.net) return open() ? enter() : offline(); if (!S.token) return login(e.code === 'hata.baska_cihaz' || e.code === 'hata.engelli' ? e.message : ''); throw e; }
    const need = (S.user && S.user.needs) || [];
    if (need.includes('verify')) return verify(); if (need.includes('profile') || need.includes('kvkk')) return profile();
    return open() ? enter() : lock();
  }
  function enter() {
    if (!pass && root.bttStore.uid() !== S.user.id) return location.reload();      // başka hesapla girildi: onun kayıtları açılır
    hide(); const st = state(), a = S.access, first = !entered; entered = true; if (pass) { pass(); pass = null; }
    clearTimeout(timer); const end = st === 'licensed' ? a.licEnd : a.trialEnd; timer = setTimeout(recheck, Math.min(Math.max(end - Date.now(), 0) + 1500, 2e9));
    if (first && root.bttSync) root.bttSync.kick();
    if (first) { const left = end - Date.now(); if (st === 'trial') toast(tr("uy_deneme_suruyor", when(end))); else if (left < 7 * DAY) toast(tr("uy_lisans_bitiyor", Math.max(1, Math.ceil(left / DAY)))); }
  }
  /** Süre dolunca ya da uygulamaya geri dönülünce durum yeniden sorulur; kapandıysa kilit ekranı gelir. */
  function recheck() { if (off || !S.token || box) return; check().then(() => { if (!open()) { entered = false; lock(); } else enter(); }, e => { if (!S.token) { entered = false; return login(e.message); } if (!open()) { entered = false; lock(); } }); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && entered && Date.now() - lastCheck > 60000) recheck(); });

  /** Uygulama açılırken çağrılır; üyelik ve süre uygunsa çözülür. */
  function gate() { if (off) return Promise.resolve(); return new Promise(ok => { pass = ok; go().catch(e => { offline(); $('[data-note]', box).textContent = e.message; }); }); }
  /** Hesabım: kim, hangi durumda, ne zamana kadar; çıkış ve hesabı silme. */
  function account() {
    if (off || !S.user) return; const st = state(), a = S.access || {};
    const line = st === 'licensed' ? tr("uy_lisansli_bitis", day(a.licEnd)) : st === 'trial' ? tr("uy_deneme_bitis", when(a.trialEnd)) : tr("uy_kapali");
    const s = shell(tr("uy_hesap_baslik"), '', `<dl class="uy-dl"><dt>${tr("uy_ad_soyad")}</dt><dd>${esc(S.user.name)}</dd><dt>${tr("uy_e_posta")}</dt><dd>${esc(S.user.email)}</dd><dt>${tr("uy_kulup")}</dt><dd>${esc(S.user.club)}</dd><dt>${tr("uy_durum")}</dt><dd>${esc(line)}</dd></dl><button type="button" class="btn" data-close>${tr("uy_kapat")}</button><button type="button" class="btn g" data-out>${tr("uy_cikis_yap")}</button><button type="button" class="btn d" data-del>${tr("uy_hesabi_sil")}</button>`);
    on(s, 'close', hide); on(s, 'out', () => { entered = false; signOut(); });
    on(s, 'del', () => {
      const pw = S.user.hasPassword !== false;      // yalnız Google ya da Apple ile girenin şifresi yoktur; onay kutusu işaretler
      const d = shell(tr("uy_hesabi_sil"), tr("uy_silme_notu") + ' ' + tr(pw ? "uy_silme_sifre" : "uy_silme_isaretle"), `${pw ? passF(tr("uy_sifre"), 'current-password') : `<label class="uy-ck"><input type="checkbox" data-k="sure"><span>${tr("uy_silme_onay")}</span></label>`}<button type="submit" class="btn d">${tr("uy_hesabi_kalici_sil")}</button>${link('back', tr("uy_vazgec"))}`, (o, fail) => {
        if (pw && !o.password) return fail(tr("uy_sifreni_yaz")); if (!pw && !o.sure) return fail(tr("uy_silme_isaretle"));
        return call('DELETE', '/me', pw ? { password: o.password } : {}).then(async () => { await root.bttSync.forget().catch(() => {}); entered = false; S.token = null; S.user = null; S.access = null; save(); login(); toast(tr("uy_hesap_silindi")); });
      });
      on(d, 'back', account);
    });
  }
  root.bttUye = { api, open, uid: () => off || !S.user ? null : S.user.id, email: () => S.user ? S.user.email : '', gate, account, enabled: () => !off, blocking: () => !!box, state, back: () => { if (!box) return false; if (entered && $('[data-close]', box)) { hide(); return true; } return false; } };
})(window);
