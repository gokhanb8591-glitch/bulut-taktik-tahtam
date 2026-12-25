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

  // ---------- Giriş, üyelik, şifre ----------
  function login(note, email) {
    const a = shell(tr("uy_giris_baslik"), note || tr("uy_giris_notu"), `${mailF(email)}${passF(tr("uy_sifre"), 'current-password')}<button type="submit" class="btn">${tr("uy_giris_yap")}</button>${link('signup', tr("uy_uye_ol_baglanti"))}${link('forgot', tr("uy_sifremi_unuttum"))}`, (o, fail) => {
      if (!mailOk(o.email)) return fail(tr("uy_e_posta_gecersiz")); if (!o.password) return fail(tr("uy_sifreni_yaz"));
      return call('POST', '/auth/login', { email: o.email, password: o.password, app: SLUG, device: device() }).then(j => { signIn(j); return go(); });
    });
    if (note) $('[data-note]', box).classList.add('er');
    const em = () => $('[data-k=email]', a.f).value.trim(); on(a, 'signup', () => signup(em())); on(a, 'forgot', () => forgot(em()));
  }
  /** Deneme süresi merkezden saat olarak gelir; ekranda hafta, gün ya da saat diye yazılır. */
  const span = h => h % 168 === 0 ? tr("uy_hafta", h / 168) : h % 24 === 0 ? tr("uy_gun", h / 24) : tr("uy_saat", h);
  const trialText = a => tr("uy_uyelik_notu", span((a && a.trialHours) || 168));
  function signup(email) {
    const a = shell(tr("uy_uye_ol"), trialText(S.app), `${mailF(email)}${passF(tr("uy_sifre_belirle"), 'new-password')}<button type="submit" class="btn">${tr("uy_uye_ol")}</button>${link('login', tr("uy_hesap_baslik_var"))}`, (o, fail) => {
      if (!mailOk(o.email)) return fail(tr("uy_e_posta_gecersiz")); if (o.password.length < 8) return fail(tr("uy_sifre_kisa"));
      return call('POST', '/auth/register', { email: o.email, password: o.password, app: SLUG, device: device() }).then(j => { signIn(j); verify(j.codeSent === false ? tr("uy_kod_gonderilemedi") : ''); });
    });
    // Süre merkezde değişmiş olabilir: söz verilen süre, denemenin gerçek süresidir.
    const was = trialText(S.app); call('GET', '/apps/' + SLUG).then(j => { const n = $('[data-note]', box); if (n && n.textContent === was) n.textContent = trialText(j.app); }).catch(() => {});
    on(a, 'login', () => login('', $('[data-k=email]', a.f).value.trim()));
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
    const buy = st === 'blocked' || st === 'clock' ? '' : `${rows ? `<div class="uy-pls">${rows}</div>` : ''}<button type="button" class="btn" data-buy>${tr("uy_lisans_al")}</button>`;
    const s = shell(title, note, `${buy}<p class="uy-me">${esc(tr("uy_hesap", S.user ? S.user.email : ''))}</p><button type="submit" class="btn g">${tr("uy_durumu_yenile")}</button>${link('out', tr("uy_cikis_yap"))}`, () => check().then(() => { if (open()) return go(); lock(); toast(tr("uy_hala_kapali")); }));
    on(s, 'buy', () => { s.fail(tr("uy_satin_alma_notu", MK.support || '')); $('[data-note]', box).classList.remove('er'); }); on(s, 'out', signOut);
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
    on(s, 'del', () => { const d = shell(tr("uy_hesabi_sil"), tr("uy_silme_notu"), `${passF(tr("uy_sifre"), 'current-password')}<button type="submit" class="btn d">${tr("uy_hesabi_kalici_sil")}</button>${link('back', tr("uy_vazgec"))}`, (o, fail) => { if (!o.password) return fail(tr("uy_sifreni_yaz")); return call('DELETE', '/me', { password: o.password }).then(async () => { await root.bttSync.forget().catch(() => {}); entered = false; S.token = null; S.user = null; S.access = null; save(); login(); toast(tr("uy_hesap_silindi")); }); }); on(d, 'back', account); });
  }
  root.bttUye = { api, open, uid: () => off || !S.user ? null : S.user.id, email: () => S.user ? S.user.email : '', gate, account, enabled: () => !off, blocking: () => !!box, state, back: () => { if (!box) return false; if (entered && $('[data-close]', box)) { hide(); return true; } return false; } };
})(window);
