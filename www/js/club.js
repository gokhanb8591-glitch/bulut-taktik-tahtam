/* Bulut Taktik Tahtam: kulüp kurulumu (ad, logo, iki renk), elle kadro ve grup yönetimi, yedek ve hakkında. board.js ekran yardımcılarını (u) verir. */
window.bttClubUi = u => {
  'use strict';
  const { T, ST, S, SH, OUT, $, $$, esc, ic, toast, sheet, closeSheet, menu, ask, confirmBox, fail, seg, on, app } = u;
  const APP = tr("bulut_taktik_tahtam"), VERSION = '1.8.4';
  const COLORS = ['#D62828', '#E85D04', '#F4B400', '#FFD43B', '#1B9E5A', '#0B6E4F', '#16C7D9', '#1D5FD6', '#0B2B5C', '#6A3FB5', '#C2185B', '#7A1F2B', '#111820', '#5F6B73', '#FFFFFF'];
  const POS = [['goalkeeper', tr("kaleci")], ['defender', tr("defans")], ['midfielder', tr("orta_saha")], ['forward', tr("forvet")]], posName = k => (POS.find(p => p[0] === k) || ['', ''])[1];
  const hex = v => { v = String(v || '').trim().toUpperCase(); if (/^[0-9A-F]{6}$/.test(v)) v = '#' + v; return /^#[0-9A-F]{6}$/.test(v) ? v : null; };
  const initials = n => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toLocaleUpperCase(BTT_LC) || '?';
  const inkOn = c => T.lum(c) > .62 ? '#0F1728' : '#FFFFFF';

  // ---------- Üretici bandı ----------
  const MK = window.BTT_MAKER || {};
  const makerUrl = () => { const c = window.Capacitor, ios = !!(c && c.getPlatform && c.getPlatform() === 'ios'); return (ios ? MK.appStoreUrl : MK.playUrl) || MK.webUrl || ''; };
  /** Küçük bant. Bağlantı tanımlıysa düğmedir ve mağaza sayfasını açar. */
  const maker = () => { if (!MK.name) return ''; const inner = `<img src="img/maker.png" alt="">${tr("tarafindan_uretilmistir", esc(MK.name))}`; return makerUrl() ? `<button type="button" class="mk" data-mk>${inner}</button>` : `<div class="mk">${inner}</div>`; };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-mk]')) { const u = makerUrl(); if (u) window.open(u, '_blank', 'noopener'); } });

  // ---------- Görsel seçme ----------
  /** Seçilen görseli küçültür. png: saydamlık korunur (logo); değilse JPEG (oyuncu fotoğrafı, kare kırpılır). */
  function pickImage({ max, png, square }, done) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none'; document.body.append(i);
    i.onchange = () => {
      const f = i.files[0]; i.remove(); if (!f) return; const url = URL.createObjectURL(f), im = new Image();
      im.onerror = () => { URL.revokeObjectURL(url); toast(tr("bu_dosya_gorsel_olarak_acilamadi")); };
      im.onload = () => {
        let sw = im.naturalWidth, sh = im.naturalHeight, sx = 0, sy = 0; if (square) { const m = Math.min(sw, sh); sx = (sw - m) / 2; sy = (sh - m) / 2; sw = sh = m; }
        const k = Math.min(1, max / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k)); const g = c.getContext('2d');
        if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); URL.revokeObjectURL(url); done(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .82));
      };
      im.src = url;
    };
    i.click();
  }

  // ---------- Kulüp ----------
  const load = () => SH.setLogo(S.club && S.club.logo);
  /** Başlıktaki kulüp düğmesi: logo, yoksa kulübün renginde baş harfler. */
  const badge = () => { const c = S.club; return c && c.logo ? `<img class="cl" src="${esc(c.logo)}" alt="">` : `<span class="cl" style="background:${esc(c ? c.c1 : '#0F1728')};color:${inkOn(c ? c.c1 : '#0F1728')}">${esc(initials(c && c.name))}</span>`; };
  const swatches = (name, cur) => `<div class="cs">${COLORS.map(c => `<button type="button" data-${name}="${c}" class="${c === cur ? 'on' : ''}" style="background:${c}" aria-label="${tr("renk", c)}" aria-pressed="${c === cur}"></button>`).join('')}</div><label class="fd hx"><span>${tr("renk_kodu_istege_bagli")}</span><input data-${name}x maxlength="7" placeholder="${tr("1d5fd6")}" value="${COLORS.includes(cur) ? '' : esc(cur)}" autocapitalize="characters"></label>`;
  /** Kulüp formu. box: formun basılacağı yer; d: düzenlenen kopya. */
  function clubForm(box, d) {
    const draw = () => {
      box.innerHTML = `<div class="cp" style="background:${esc(d.c1)};border-color:${esc(d.c2)};color:${inkOn(d.c1)}">${d.logo ? `<img src="${esc(d.logo)}" alt="">` : `<span style="border-color:${esc(d.c2)}">${esc(initials(d.name))}</span>`}<b data-pn>${esc(d.name || tr("kulubunun_adi"))}</b></div>\n<label class="fd"><span>${tr("kulup_adi")}</span><input data-name maxlength="40" value="${esc(d.name)}" placeholder="${tr("ornek_spor_kulubu")}" enterkeyhint="done"></label>\n<h4>${tr("logo_istege_bagli")}</h4><div class="cx"><button type="button" class="btn g" data-logo>${ic('img')} ${d.logo ? tr("logoyu_degistir") : tr("logo_sec")}</button>${d.logo ? `<button type="button" class="btn d" data-nologo>${ic('del')} ${tr("kaldir")}</button>` : ''}</div>\n<h4>${tr("ana_renk")}</h4>${swatches('c1', d.c1)}<h4>${tr("ikinci_renk")}</h4>${swatches('c2', d.c2)}`;
      const n = $('[data-name]', box); n.oninput = () => { d.name = n.value; $('[data-pn]', box).textContent = d.name || tr("kulubunun_adi"); };
      $('[data-logo]', box).onclick = () => pickImage({ max: 512, png: true }, src => { d.logo = src; draw(); });
      const x = $('[data-nologo]', box); if (x) x.onclick = () => { d.logo = null; draw(); };
      for (const k of ['c1', 'c2']) { on(box, k, v => { d[k] = v; draw(); }); const h = $(`[data-${k}x]`, box); h.onchange = () => { const v = hex(h.value); if (v) { d[k] = v; draw(); } else if (h.value.trim()) toast(tr("renk_kodu_1d5fd6_biciminde_olmali")); }; }
    };
    draw();
  }
  const valid = d => { d.name = String(d.name || '').trim(); if (d.name.length < 2) { toast(tr("kulubunun_adini_yaz")); return false; } return true; };
  const store = async d => { await ST.setClub({ name: d.name, logo: d.logo || null, c1: d.c1, c2: d.c2 }); await load(); };
  /** İlk açılış: kulüp bilgisi girilmeden tahtalar açılmaz. */
  function setup(done) {
    const d = { name: '', logo: null, c1: '#1D5FD6', c2: '#FFFFFF' };
    app.innerHTML = `<div class="su"><div class="sub"><img src="img/logo.png" alt="" width="84" height="84"><h1>${APP}</h1><p>${tr("hos_geldin_once_kulubunu_tanit_saha")}</p></div><div class="suf"><div data-form></div><button type="button" class="btn" data-go style="width:100%;margin-top:18px">${tr("basla")}</button><button type="button" class="btn g" data-rs style="width:100%;margin-top:10px">${ic('restore')} ${tr("yedekten_yukle")}</button>${maker()}</div></div>`;
    clubForm($('[data-form]', app), d);
    $('[data-go]', app).onclick = () => { if (valid(d)) store(d).then(done).catch(fail); };
    $('[data-rs]', app).onclick = () => restore(() => { if (S.club) done(); });
  }
  function edit() {
    const d = { ...S.club }, s = sheet(tr("kulup_bilgileri"), `<div data-form></div><label class="fd"><span>${tr("hoca_adi")}</span><input data-hoca maxlength="60" value="${esc(SH.coach())}"></label><p class="note">${tr("hoca_adi_notu")}</p>`, { footer: `<button type="button" class="btn g" data-x>${tr("vazgec")}</button><button type="button" class="btn" data-ok>${tr("kaydet")}</button>` });
    clubForm($('[data-form]', s), d);
    $('[data-ok]', s).onclick = () => { if (!valid(d)) return; SH.coach($('[data-hoca]', s).value); store(d).then(() => { closeSheet(); u.list(); u.paint(); toast(tr("kulup_bilgileri_kaydedildi_yeni_tahtalar_bu")); }).catch(fail); };
  }

  // ---------- Kadro ve gruplar ----------
  const R = { g: null };
  const groups = () => T.clone(ST.groups()), saveGroups = g => ST.setGroups(g).catch(fail);
  const byNo = (a, b) => (a.no ?? 999) - (b.no ?? 999) || a.name.localeCompare(b.name, BTT_LC);
  function roster() {
    const gs = groups(); if (!gs.some(g => g.id === R.g)) R.g = gs.length ? gs[0].id : null; const cur = gs.find(g => g.id === R.g);
    const s = sheet(tr("kadro_ve_gruplar"), `${gs.length ? `<div class="cx">${gs.map(g => `<button type="button" class="ch ${g.id === R.g ? 'on' : ''}" data-g="${g.id}" aria-pressed="${g.id === R.g}">${esc(g.name)} <small>${g.players.length}</small></button>`).join('')}<button type="button" class="ch" data-ng>${ic('plus')}${tr("grup")}</button></div>` : `<p class="note">${tr("oyuncularini_gruplara_ayir_u12_u14_a")}</p><button type="button" class="btn" data-ng style="width:100%">${ic('plus')} ${tr("ilk_grubu_ekle")}</button>`}
${cur ? `<div class="rh"><h4>${esc(cur.name)}</h4><button type="button" class="ib" data-gm aria-label="${tr("secenekleri", esc(cur.name))}">${ic('more')}</button></div>${cur.players.length ? cur.players.slice().sort(byNo).map(p => `<div class="pl"><span class="av">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc(p.no ?? initials(p.name))}</span><button type="button" class="n" data-p="${p.id}"><b>${esc(p.name)}</b><small>${esc([p.no != null ? tr("no", p.no) : '', posName(p.pos)].filter(Boolean).join(' · ') || tr("mevki_girilmemis"))}</small></button><button type="button" class="ib" data-p="${p.id}" aria-label="${tr("duzenle", esc(p.name))}">${ic('edit')}</button></div>`).join('') : `<p class="note">${tr("bu_grupta_oyuncu_yok")}</p>`}<p><button type="button" class="btn" data-np>${ic('plus')} ${tr("oyuncu_ekle")}</button> <button type="button" class="btn g" data-many>${ic('paste')} ${tr("toplu_ekle")}</button></p>` : ''}`);
    on(s, 'g', v => { R.g = v; roster(); });
    $$('[data-ng]', s).forEach(b => b.onclick = () => ask(tr("yeni_grup"), tr("grup_adi"), '', n => { const g = groups(), id = 'g' + T.iid(); g.push({ id, name: n, players: [] }); R.g = id; saveGroups(g).then(roster); }, { btn: tr("ekle"), max: 40 }));
    if (!cur) return;
    $('[data-gm]', s).onclick = () => menu(cur.name, [cur.players.length && ['list', tr("kr_grup_menu"), () => u.karne(cur.id)], ['text', tr("adini_degistir"), () => ask(tr("grup_adi"), tr("ad"), cur.name, n => { const g = groups(); g.find(x => x.id === cur.id).name = n; saveGroups(g).then(roster); }, { max: 40 })], ['del', tr("grubu_sil"), () => confirmBox(tr("grubu_sil"), tr("ve_icindeki_oyuncu_kadrodan_silinir_tahtalar", cur.name, cur.players.length), tr("sil"), () => saveGroups(groups().filter(x => x.id !== cur.id)).then(roster)), true], ['back', tr("kadroya_don"), roster]]);
    on(s, 'p', id => player(cur.id, id)); $('[data-np]', s).onclick = () => player(cur.id, null); $('[data-many]', s).onclick = () => many(cur.id);
  }
  function player(gid, pid) {
    const g0 = groups().find(g => g.id === gid), old = pid && g0.players.find(p => p.id === pid), d = old ? { ...old } : { id: 'p' + T.iid(), name: '', no: null, pos: null, photo: null };
    const draw = () => {
      const s = sheet(old ? tr("oyuncuyu_duzenle") : tr("oyuncu_ekle"), `<label class="fd"><span>${tr("ad_soyad")}</span><input data-n maxlength="60" value="${esc(d.name)}" enterkeyhint="next"></label><label class="fd"><span>${tr("forma_numarasi_istege_bagli")}</span><input data-no inputmode="numeric" maxlength="2" value="${d.no ?? ''}"></label><h4>${tr("mevki")}</h4>${seg('pos', POS, d.pos)}<h4>${tr("fotograf_istege_bagli")}</h4><div class="cx" style="align-items:center"><span class="av big">${d.photo ? `<img src="${esc(d.photo)}" alt="">` : esc(initials(d.name))}</span><button type="button" class="btn g" data-ph>${ic('img')} ${d.photo ? tr("degistir") : tr("fotograf_sec")}</button>${d.photo ? `<button type="button" class="btn d" data-nph>${ic('del')} ${tr("kaldir")}</button>` : ''}</div>${old ? `<button type="button" class="mi d" data-del style="margin-top:14px">${ic('del')}<span>${tr("oyuncuyu_kadrodan_sil")}</span></button>` : ''}`, { footer: `<button type="button" class="btn g" data-bk>${tr("vazgec")}</button><button type="button" class="btn" data-ok>${tr("kaydet")}</button>` });
      const read = () => { d.name = $('[data-n]', s).value.trim(); const n = parseInt($('[data-no]', s).value, 10); d.no = n >= 0 && n <= 99 ? n : null; };
      on(s, 'pos', (v, b) => { d.pos = d.pos === v ? null : v; $$('[data-pos]', s).forEach(x => x.classList.toggle('on', x === b && !!d.pos)); });
      $('[data-ph]', s).onclick = () => { read(); pickImage({ max: 256, square: true }, src => { d.photo = src; draw(); }); };
      const x = $('[data-nph]', s); if (x) x.onclick = () => { read(); d.photo = null; draw(); };
      $('[data-bk]', s).onclick = roster;
      $('[data-ok]', s).onclick = () => { read(); if (!d.name) { toast(tr("oyuncunun_adini_yaz")); return $('[data-n]', s).focus(); } const g = groups(), l = g.find(x => x.id === gid).players, i = l.findIndex(p => p.id === d.id); i >= 0 ? l[i] = d : l.push(d); saveGroups(g).then(roster); };
      const del = $('[data-del]', s); if (del) del.onclick = () => confirmBox(tr("oyuncuyu_sil"), tr("kadrodan_silinir_tahtalardaki_yeri_degismez", old.name), tr("sil"), () => { const g = groups(), gr = g.find(x => x.id === gid); gr.players = gr.players.filter(p => p.id !== d.id); saveGroups(g).then(roster); });
    };
    draw();
  }
  /** Her satıra bir oyuncu; başa numara yazılabilir. */
  function many(gid) {
    const s = sheet(tr("toplu_oyuncu_ekle"), `<label class="fd"><span>${tr("her_satira_bir_oyuncu")}</span><textarea data-t maxlength="4000" placeholder="${tr("1_mehmet_kaya_4_ali_demir")}"></textarea></label><p class="note">${tr("basa_forma_numarasi_yazarsan_numara_da")}</p>`, { footer: `<button type="button" class="btn g" data-bk>${tr("vazgec")}</button><button type="button" class="btn" data-ok>${tr("ekle")}</button>` });
    $('[data-bk]', s).onclick = roster;
    $('[data-ok]', s).onclick = () => {
      const add = $('[data-t]', s).value.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 80).map(l => { const m = /^(\d{1,2})[\s.)-]+(.+)$/.exec(l); return { id: 'p' + T.iid(), name: (m ? m[2] : l).slice(0, 60), no: m ? +m[1] : null, pos: null, photo: null }; });
      if (!add.length) return toast(tr("en_az_bir_oyuncu_yaz")); const g = groups(); g.find(x => x.id === gid).players.push(...add); saveGroups(g).then(() => { roster(); toast(tr("oyuncu_eklendi", add.length)); });
    };
  }

  // ---------- Yedek ----------
  function backup() {
    const d = new Date(), name = `bulut-taktik-tahtam-yedek-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    OUT.give(new Blob([JSON.stringify(ST.exportAll())], { type: 'application/json' }), name, null, tr("tahtalar_seanslar_kadro_ve_kulup_bilgisi"));
  }
  function restore(done) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json'; i.style.display = 'none'; document.body.append(i);
    i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return; try { let o; try { o = JSON.parse(await f.text()); } catch (_) { throw new Error(tr("bu_dosya_okunamadi")); } await ST.importAll(o); await load(); toast(tr("yedek_yuklendi")); if (done) done(); else u.list(); } catch (e) { fail(e); } };
    i.click();
  }

  // ---------- Hesaba yedekleme ----------
  const Y = window.bttSync; let clubAsked = false, offered = false, cloudEl = null;
  Y.onNote(toast);
  /** Onay ekranı: neyin nereye gittiği okunmadan yedekleme açılmaz. */
  function consent() {
    const s = sheet(tr("ye_ac_baslik"), `<p class="tx">${tr("ye_ac_metni")}</p><details class="lic"><summary>${tr("ye_kvkk_baslik")}</summary><p style="white-space:pre-line">${tr("ye_kvkk_metni", esc(MK.name || 'WebFabrik'), esc(MK.support || ''))}</p></details><label class="uy-ck"><input type="checkbox" data-ck><span>${tr("ye_onay")}</span></label>`, { footer: `<button type="button" class="btn g" data-x>${tr("ye_simdi_degil")}</button><button type="button" class="btn" data-ok>${tr("ye_ac")}</button>` });
    $('[data-ok]', s).onclick = e => { if (!$('[data-ck]', s).checked) return toast(tr("ye_onay_gerekli")); const b = e.currentTarget; b.disabled = true; Y.enable().then(() => { closeSheet(); toast(tr("ye_acildi")); }, er => { b.disabled = false; fail(er); }); };
  }
  /** Yedek hiç sorulmadıysa bir kez sorulur; sonra kulüp menüsünden açılır. */
  function offer() {
    if (offered || Y.on() !== null || !Y.available() || localStorage.getItem('btt_yedek_soruldu') === String(window.bttUye.uid())) return;
    if (document.querySelector('.bk') || !document.querySelector('.ls') || window.bttUye.blocking()) return; offered = true; localStorage.setItem('btt_yedek_soruldu', String(window.bttUye.uid())); consent();
  }
  function cloud() {
    if (Y.on() !== true) { if (Y.available()) return consent(); return Y.probe().then(() => Y.on() === true ? cloud() : Y.available() ? consent() : toast(tr("ye_henuz_yok")), fail); }
    const s = cloudEl = sheet(tr("ye_baslik"), `<p class="tx" data-yt>${esc(Y.text())}</p><p class="note">${tr("ye_aciklama", esc(window.bttUye.email()))}</p><button type="button" class="btn" data-now style="width:100%">${tr("ye_simdi")}</button><button type="button" class="mi" data-stop style="margin-top:14px">${ic('close')}<span>${tr("ye_durdur")}</span></button><button type="button" class="mi d" data-erase>${ic('del')}<span>${tr("ye_sil")}</span></button>`);
    $('[data-now]', s).onclick = () => Y.run(true).catch(() => {});
    $('[data-stop]', s).onclick = () => confirmBox(tr("ye_durdur"), tr("ye_durdur_notu"), tr("ye_durdur_dugme"), () => Y.disable(false).then(() => toast(tr("ye_durduruldu"))).catch(fail));
    $('[data-erase]', s).onclick = () => confirmBox(tr("ye_sil"), tr("ye_sil_notu"), tr("sil"), () => Y.disable(true).then(() => toast(tr("ye_silindi"))).catch(fail));
  }
  /** Kulüp bilgisi iki telefonda farklı: hangisinin kalacağını üye seçer. Seçilene kadar bu telefondaki durur, hesaptaki de değişmez. */
  function clubChoice() {
    const c = Y.clash(); if (!c || clubAsked || document.querySelector('.bk') || !document.querySelector('.ls') || window.bttUye.blocking()) return; clubAsked = true;
    const row = (k, x, t) => `<button type="button" class="mi" data-c="${k}"><span class="av big" style="background:${esc(x.c1)};color:${inkOn(x.c1)}">${x.logo ? `<img src="${esc(x.logo)}" alt="">` : esc(initials(x.name))}</span><span><b>${esc(x.name)}</b><br><small>${t}</small></span></button>`;
    const s = sheet(tr("ye_kulup_farkli"), `<p class="note">${tr("ye_kulup_farkli_notu")}</p>${row('theirs', c.body, tr("ye_hesaptaki"))}${row('mine', S.club, tr("ye_bu_telefondaki"))}`);
    on(s, 'c', v => { closeSheet(); Y.resolveClub(v === 'mine').catch(() => {}); });
  }
  ST.on(e => {
    if (e.club && e.sync) load().then(() => { u.list(); u.paint(); });
    if (cloudEl && cloudEl.isConnected && e.status) $('[data-yt]', cloudEl).textContent = Y.text();
    if (e.backup) offer(); if (Y.clash()) clubChoice();
  });

  // ---------- Hakkında ----------
  const MIT = 'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';
  function about() {
    sheet(tr("hakkinda"), `<div class="ab"><img src="img/logo.png" alt="" width="96" height="96"><b>${APP}</b><small>${tr("surum", VERSION)}</small></div><p class="tx">${tr("antrenorler_icin_taktik_tahtasi_dizilis_cizi")}</p><p class="note">${tr("telefonu_degistirmeden_ya_da_uygulamayi_silm")}</p>${MK.privacyUrl ? `<p class="note"><a href="${esc(MK.privacyUrl)}" target="_blank" rel="noopener">${tr("gizlilik_politikasi")}</a></p>` : ''}<h4>${tr("acik_kaynak_lisanslari")}</h4><p class="note"><b>${tr("three_js")}</b> ${tr("copyright_2010_2026_three_js_authors")}<br><b>${tr("capacitor")}</b> ${tr("copyright_2017_present_drifty_co_mit")}</p><details class="lic"><summary>${tr("mit_lisans_metni")}</summary><p>${esc(MIT)}</p></details>${maker()}`);
  }

  const open = () => menu(S.club.name, [['edit', tr("kulup_bilgileri"), edit], ['squad', tr("kadro_ve_gruplar"), roster], ['all', tr("yk_baslik"), () => u.attend()], window.bttUye.enabled() && ['quiz', tr("od_sonuclar"), () => u.tasks()], window.bttUye.enabled() && ['live', tr("ct_katil"), () => u.join()], window.bttUye.enabled() && ['restore', tr("ye_baslik"), cloud], ['down', tr("yedek_al"), backup], ['restore', tr("yedekten_yukle"), () => confirmBox(tr("yedekten_yukle"), tr("yedekteki_kayitlar_bu_cihazdakilere_eklenir_"), tr("dosya_sec"), () => restore())]].concat(window.bttUye.enabled() ? [['squad', tr("uy_hesap_baslik"), () => window.bttUye.account()]] : [], [['play', tr("tn_menu"), () => u.tour()], ['info', tr("hakkinda"), about]]));
  return { offer, load, badge, setup, menu: open, roster, edit, about, maker };
};
