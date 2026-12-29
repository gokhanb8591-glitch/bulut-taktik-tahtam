/* Oyuncuya ödev, hoca tarafı: tahta gruba gönderilir, oyuncu bağlantıdan üyeliksiz izler (sunucudaki /izle/ sayfası), hoca kimin izlediğini ve bildiğini görür.
 * Oyuncular çoğunlukla çocuktur: yalnız kısa ad gider ("Ali Y."); soyadı, fotoğraf, ses ve notlar gitmez. Hoca veli iznini aldığını onaylamadan gönderilmez. */
(root => {
  'use strict';
  const T = root.bttCore || require('./core.js');
  /** Kısa adlar: "Ali Yılmaz" → "Ali Y.". Aynı kısa ad iki kez çıkarsa forma numarası, o da yoksa sıra eklenir. */
  function shortNames(l) {
    const one = n => { const w = String(n || '').trim().split(/\s+/); return w.length < 2 ? w[0].slice(0, 30) : `${w.slice(0, -1).join(' ').slice(0, 30)} ${w[w.length - 1][0].toLocaleUpperCase(root.BTT_LC || 'tr')}.`; }, o = new Map(l.map(p => [String(p.id), one(p.name)])), n = {};
    for (const v of o.values()) n[v] = (n[v] || 0) + 1;
    const k = {}; for (const p of l) { const v = o.get(String(p.id)); if (n[v] > 1) { k[v] = (k[v] || 0) + 1; o.set(String(p.id), `${v} (${p.no != null && p.no !== '' && l.filter(q => o.get(String(q.id)) === v && q.no === p.no).length < 2 ? p.no : k[v] + '.'})`); } }
    return o;
  }
  /** Oyuncunun telefonuna gidecek tahta: adlar kısalır, özel olan her şey çıkar. names: kadrodaki kısa adlar. */
  function board(doc, names) {
    const d = T.clone(doc), all = [...d.items.filter(i => i.t === 'p'), ...d.bench.a, ...d.bench.b], rest = shortNames(all.filter(i => i.name && !names.has(String(i.pid))).map((i, k) => ({ id: k, name: i.name, no: i.no }))); let k = 0;
    for (const i of all) { if (i.name) i.name = names.get(String(i.pid)) || rest.get(String(k++)) || ''; delete i.pid; delete i.photo; }
    for (const f of ['quiz', 'voice', 'match', 'meta', 'yt', 'coach']) delete d[f]; d.show = { ...d.show, photos: false }; T.setFrame(d, 0); return d;
  }
  const G = { shortNames, board };

  root.bttOdev = u => {
    const { S, U, $, $$, esc, ic, toast, sheet, closeSheet, confirmBox, fail, seg, on, when } = u, F = { g: null, days: 7, push: true, off: new Set() }; let D = null;
    const groups = () => ((S.roster && S.roster.groups) || []).filter(g => g.players.length), take = r => { D = { groups: r.groups, tasks: r.tasks }; return r; }, load = () => U.api('GET', '/tasks').then(take), OK = 'btt_veli_izni';
    const okBefore = () => { try { return localStorage.getItem(OK) === String(U.uid()); } catch (_) { return false; } };
    /** x: { rec, doc } */
    function send(x) {
      if (!U.enabled() || !U.uid()) return toast(tr("od_uyelik")); const gs = groups(); if (!gs.length) return toast(tr("od_kadro_yok")); if (x.doc.pitch.type === 'photo') return toast(tr("od_foto_yok")); if (!gs.some(g => g.id === F.g)) { F.g = gs[0].id; F.off.clear(); }
      const g = gs.find(q => q.id === F.g), nm = shortNames(g.players), n = (x.doc.quiz || []).length, here = () => g.players.filter(p => !F.off.has(p.id));
      const s = sheet(tr("od_gonder"), `<p class="note">${n ? tr("od_soru_var", n) : tr("od_soru_yok")}</p>${gs.length > 1 ? `<label class="fd"><span>${tr("od_grup")}</span><select data-g>${gs.map(q => `<option value="${esc(q.id)}" ${q.id === F.g ? 'selected' : ''}>${esc(q.name)}</option>`).join('')}</select></label>` : ''}<details class="odk"><summary data-sm></summary><div class="cx">${g.players.map(p => `<button type="button" class="ch ${F.off.has(p.id) ? '' : 'on'}" data-p="${esc(p.id)}" aria-pressed="${!F.off.has(p.id)}">${esc(nm.get(String(p.id)))}</button>`).join('')}</div></details><h4>${tr("od_sure")}</h4>${seg('dy', [[3, tr("od_3_gun")], [7, tr("od_1_hafta")], [14, tr("od_2_hafta")]], F.days)}<label class="fd"><span>${tr("od_not")}</span><textarea data-nt maxlength="300" style="min-height:72px" placeholder="${tr("od_not_ornek")}"></textarea></label><label class="uy-ck"><input type="checkbox" data-vl ${okBefore() ? 'checked' : ''}><span>${tr("od_veli")}</span></label><button type="button" class="mi" data-vm>${ic('share')}<span>${tr("od_veli_mesaj")}</span></button><p class="note">${tr("od_ne_gider")}</p><p class="er" role="alert"></p>`, { footer: `<button type="button" class="btn g" data-bk2>${tr("vazgec")}</button><button type="button" class="btn" data-ok>${tr("od_gonder_dugme")}</button>` });
      const b = $('[data-ok]', s), er = $('.er', s), sum = () => { $('[data-sm]', s).textContent = tr("od_kac_oyuncu", here().length, g.players.length); }; sum(); const sel = $('[data-g]', s); if (sel) sel.onchange = () => { F.g = sel.value; F.off.clear(); send(x); };
      $$('[data-p]', s).forEach(c => { c.onclick = () => { const p = g.players.find(q => String(q.id) === c.dataset.p), off = !F.off.has(p.id); off ? F.off.add(p.id) : F.off.delete(p.id); c.classList.toggle('on', !off); c.setAttribute('aria-pressed', !off); sum(); }; }); on(s, 'dy', (v, e) => { F.days = +v; $$('[data-dy]', s).forEach(q => q.classList.toggle('on', q === e)); }); $('[data-bk2]', s).onclick = closeSheet; $('[data-vm]', s).onclick = () => u.send(tr("od_veli_metni", (S.club && S.club.name) || g.name, u.coach() || ''));
      b.onclick = async () => {
        const l = here(); if (!l.length) { er.textContent = tr("od_oyuncu_sec"); return; } if (!$('[data-vl]', s).checked) { er.textContent = tr("od_veli_gerek"); return; }
        b.disabled = true; b.textContent = tr("od_gonderiliyor"); er.textContent = ''; const c = S.club || {}, P = q => ({ id: String(q.id), name: nm.get(String(q.id)) });
        try {
          const r = take(await U.api('POST', '/tasks', { consent: true, group: { id: String(g.id), name: g.name }, roster: g.players.map(P), people: l.map(P), uid: x.rec.uid, name: x.rec.name, note: $('[data-nt]', s).value, coach: u.coach(), club: { name: c.name || '', color: c.c1 || '#0F1728', logo: c.logo || null }, days: F.days, notify: true, board: board(x.doc, nm), quiz: x.doc.quiz || [] })); try { localStorage.setItem(OK, String(U.uid())); } catch (_) {}
          if (s.isConnected) sent(r.groups.find(q => q.gid === String(g.id)), r.notified);
        } catch (e) { if (!s.isConnected) return fail(e); b.disabled = false; b.textContent = tr("od_gonder_dugme"); er.textContent = e.message; }
      };
    }
    const share = g => u.send(tr("od_mesaj", g.name, g.url));
    /** Gönderildi: bağlantı grubun hep aynı bağlantısıdır, bir kez paylaşmak yeter. */
    function sent(g, n) {
      const s = sheet(tr("od_acildi"), `<p class="note">${n ? tr("od_bildirildi", n) : ''} ${tr("od_baglanti_notu", esc(g.name))}</p><p class="lnk">${esc(g.url)}</p>`, { footer: `<button type="button" class="btn g" data-rs>${tr("od_sonuclar")}</button><button type="button" class="btn wa" data-sd>${ic('wa')} ${tr("od_baglanti_gonder")}</button>` });
      $('[data-sd]', s).onclick = () => share(g); $('[data-rs]', s).onclick = () => results();
    }
    async function results(id) {
      if (!U.enabled() || !U.uid()) return toast(tr("od_uyelik"));
      const s = sheet(tr("od_sonuclar"), `<p class="note">${tr("od_yukleniyor")}</p>`), bd = $('.bd', s); try { await load(); } catch (e) { bd.innerHTML = `<p class="note">${esc(e.message)}</p>`; return; } if (s.isConnected) id ? one(id) : list();
    }
    const right = (k, p) => k.quiz.filter(q => p.answers[q.id] && p.answers[q.id].ok).length, seen = k => k.people.filter(p => p.watched).length, grp = k => D.groups.find(g => g.gid === k.gid) || { name: '' };
    function list() {
      const s = sheet(tr("od_sonuclar"), D.tasks.length ? D.tasks.map(k => `<button type="button" class="mi" data-k="${k.id}">${ic('quiz')}<span><b>${esc(k.name)}</b><br><small>${esc([grp(k).name, when(k.created), k.closed ? tr("od_kapali") : k.due && k.due < Date.now() ? tr("od_suresi_doldu") : ''].filter(Boolean).join(' · '))}</small></span><em class="say">${seen(k)}/${k.people.length}</em></button>`).join('') : `<p class="note">${tr("od_hic_yok")}</p>`) ; on(s, 'k', v => one(+v));
      if (D.groups.length) { const d = document.createElement('div'); d.innerHTML = `<h4>${tr("od_baglantilar")}</h4>` + D.groups.map((g, i) => `<button type="button" class="mi" data-l="${i}">${ic('share')}<span>${esc(tr("od_grup_baglantisi", g.name))}</span></button>`).join('') + `<p class="note">${tr("od_60_gun")}</p>`; $('.bd', s).append(d); on(s, 'l', i => link(D.groups[+i])); }
    }
    function link(g) {
      const s = sheet(g.name, `<p class="lnk">${esc(g.url)}</p><button type="button" class="mi" data-a="sd">${ic('share')}<span>${tr("od_baglanti_gonder")}</span></button><button type="button" class="mi" data-a="nw">${ic('swap')}<span>${tr("od_yenile")}</span></button><button type="button" class="mi d" data-a="rm">${ic('del')}<span>${tr("od_grubu_sil")}</span></button>`);
      const act = (m, p, t) => U.api(m, p).then(r => { take(r); toast(t); list(); }).catch(fail);
      on(s, 'a', a => a === 'sd' ? share(g) : a === 'nw' ? confirmBox(tr("od_yenile"), tr("od_yenile_notu"), tr("od_yenile_dugme"), () => act('POST', `/task-groups/${g.gid}/renew`, tr("od_yenilendi"))) : confirmBox(tr("od_grubu_sil"), tr("od_grubu_sil_notu"), tr("sil"), () => act('DELETE', '/task-groups/' + g.gid, tr("od_silindi"))));
    }
    function one(id) {
      const k = D.tasks.find(q => q.id === id); if (!k) return list(); const ord = k.people.slice().sort((a, b) => b.watched - a.watched || b.opened - a.opened || right(k, b) - right(k, a) || a.name.localeCompare(b.name, root.BTT_LC)), miss = k.people.filter(p => !p.watched);
      const s = sheet(k.name, `<p class="note">${esc([grp(k).name, when(k.created), k.due ? tr("od_son_gun", when(k.due)) : ''].filter(Boolean).join(' · '))}</p><div class="odt"><span><b>${seen(k)}/${k.people.length}</b>${tr("od_izledi")}</span>${k.quiz.map((q, j) => { const a = k.people.filter(p => p.answers[q.id]); return `<span><b>${a.filter(p => p.answers[q.id].ok).length}/${a.length}</b>${tr("od_soruyu_bildi", j + 1)}</span>`; }).join('')}</div>${ord.map(p => `<div class="odp"><span><b>${esc(p.name)}</b><small>${p.watched ? tr("od_izledi_2") : p.opened ? tr("od_acti") : tr("od_acmadi")}</small></span>${k.quiz.map((q, j) => { const a = p.answers[q.id]; return `<i class="${a ? a.ok ? 'ok' : 'no' : ''}" role="img" aria-label="${tr("od_soru_durum", j + 1, a ? a.ok ? tr("dogru") : tr("od_yanlis") : tr("od_yanit_yok"))}">${a ? a.ok ? '✓' : '✕' : '·'}</i>`; }).join('')}</div>`).join('')}<div class="cx" style="margin-top:14px">${miss.length && !k.closed ? `<button type="button" class="ch" data-a="hat">${tr("od_hatirlat")}</button>` : ''}${k.closed ? '' : `<button type="button" class="ch" data-a="cl">${tr("od_kapat")}</button>`}<button type="button" class="ch" data-a="rm">${tr("sil")}</button></div>`, { footer: `<button type="button" class="btn g" data-bk2>${tr("geri")}</button>` });
      $('[data-bk2]', s).onclick = list; const act = (m, p, t, f) => U.api(m, p).then(r => { take(r); toast(t); f(); }).catch(fail);
      on(s, 'a', a => a === 'hat' ? u.send(tr("od_hatirlat_mesaj", k.name, grp(k).url)) : a === 'cl' ? confirmBox(tr("od_kapat"), tr("od_kapat_notu"), tr("od_kapat"), () => act('POST', `/tasks/${id}/close`, tr("od_kapandi"), () => one(id))) : confirmBox(tr("od_sil"), tr("od_sil_notu"), tr("sil"), () => act('DELETE', '/tasks/' + id, tr("od_silindi"), list)));
    }
    return { send, results };
  };
  Object.assign(root.bttOdev, G); if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
