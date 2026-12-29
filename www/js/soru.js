/* Taktik soruları: hoca tahtaya soru ekler, takıma telefondan ya da ekrandan izletir; hareket soruda durur, oyuncu yanıtını dokunarak verir. Yanıtlar hiçbir yere yazılmaz. */
window.bttGorev = u => {
  'use strict';
  const { T, ST, S, $, $$, esc, ic, sheet, closeSheet, on, pick, present } = u;
  const IDEAS = [tr("top_sende_nereye_oynarsin"), tr("topu_kaybettin_ilk_ne_yaparsin"), tr("topsuzsun_nereye_kosarsin"), tr("rakip_cikiyor_nerede_durursun"), tr("kimi_tutman_gerekiyor")];
  /** x: { rec, doc, commit } */
  function open(x) {
    const d = x.doc, l = d.quiz || [], N = (d.frames || [0]).length;
    const s = sheet(tr("taktik_sorulari"), `<p class="note">${tr("sorularini_ekle_sonra_telefonu_ya_da", N < 2 ? ` ${tr("bu_tahtada_hareket_yok_istersen_yalniz")}` : '')}</p>${l.map((q, i) => `<div class="lk"><b>${i + 1}. ${esc(q.q)}</b><small>${N > 1 ? `${tr("kare_3")} ` + (q.k + 1) + ' · ' : ''}${q.t === 'spot' ? tr("sahada_yer_gosterme") : esc(q.o.map((o, k) => k === q.a ? tr("dogru_2", o) : o).join(' · '))}</small><div class="cx"><button type="button" class="ch" data-ed="${i}">${tr("duzenle_2")}</button><button type="button" class="ch" data-rm="${i}">${tr("sil")}</button></div></div>`).join('')}${l.length < 10 ? `<button type="button" class="mi" data-n="mc">${ic('plus')}<span>${tr("sikli_soru_ekle")}</span></button><button type="button" class="mi" data-n="spot">${ic('plus')}<span>${tr("sahada_goster_sorusu_ekle")}</span></button>` : ''}`, { footer: `<button type="button" class="btn" data-pv ${l.length ? '' : 'disabled'}>${tr("takima_sor")}</button>` });
    const save = q => { d.quiz = T.cleanQuiz(q, N); if (!d.quiz.length) delete d.quiz; x.commit(); open(x); }; on(s, 'ed', i => edit(x, l[+i])); on(s, 'rm', i => save(l.filter((_, k) => k !== +i))); on(s, 'n', t => edit(x, { t, k: d.fi || 0, q: '', o: ['', ''], a: 0 }));
    $('[data-pv]', s).onclick = () => preview(x);
  }
  function edit(x, q0) {
    const d = x.doc, N = (d.frames || [0]).length, q = { ...q0, o: [...(q0.o || [])] }; while (q.t !== 'spot' && q.o.length < 4) q.o.push('');
    const s = sheet(q0.id ? tr("soruyu_duzenle") : q.t === 'spot' ? tr("sahada_goster_sorusu") : tr("sikli_soru"), `<datalist id="tk-qi">${IDEAS.map(t => `<option value="${t}">`).join('')}</datalist><label class="fd"><span>${tr("soru")}</span><input data-q maxlength="160" list="tk-qi" placeholder="${IDEAS[q.t === 'spot' ? 2 : 0]}" value="${esc(q.q)}"></label>${N > 1 ? `<label class="fd"><span>${tr("hareket_hangi_karede_dursun")}</span><select data-f>${d.frames.map((_, k) => `<option value="${k}" ${k === q.k ? 'selected' : ''}>${tr("kare_4", k + 1, k === N - 1 ? ` ${tr("sonunda")}` : '')}</option>`).join('')}</select></label>` : ''}${q.t === 'spot' ? `<p class="note">${tr("kaydet_e_basinca_tahtaya_donersin_dogru")}</p>` : `<h4>${tr("siklar_dogru_olanin_yuvarlagini_sec")}</h4>${q.o.map((o, i) => `<label class="opt"><input type="radio" name="tk-a" value="${i}" ${i === q.a ? 'checked' : ''} aria-label="${tr("sik_dogru", i + 1)}"><input data-o maxlength="60" placeholder="${i < 2 ? [tr("ornek_7_numaraya_araya"), tr("ornek_kaleciye_geri")][i] : tr("istege_bagli")}" value="${esc(o)}"></label>`).join('')}`}<p class="er" role="alert"></p>`, { footer: `<button type="button" class="btn g" data-bk2>${tr("geri")}</button><button type="button" class="btn" data-ok>${tr("kaydet")}</button>` });
    $('[data-bk2]', s).onclick = () => open(x); $('[data-ok]', s).onclick = () => {
      const o = { ...q, id: q.id || T.iid(), q: $('[data-q]', s).value.trim(), k: $('[data-f]', s) ? +$('[data-f]', s).value : 0 }, bad = t => { $('.er', s).textContent = t; }; if (!o.q) return bad(tr("soruyu_yaz"));
      const put = z => { d.quiz = T.cleanQuiz([...(d.quiz || []).filter(y => y.id !== z.id), z], N); x.commit(); open(x); };
      if (o.t === 'spot') { closeSheet(); return pick(o.k, tr("dogru_yere_dokun"), p => p ? put({ ...o, at: p, r: 6 }) : open(x)); }
      const v = $$('[data-o]', s).map(i => i.value.trim()), a = +($('[name=tk-a]:checked', s) || {}).value || 0; if (v.filter(Boolean).length < 2) return bad(tr("en_az_iki_sik_yaz")); if (!v[a]) return bad(tr("dogru_sik_bos_olamaz")); o.o = v.filter(Boolean); o.a = v.slice(0, a).filter(Boolean).length; delete o.at; put(o);
    };
  }
  /** Takıma sorar; yanıtlar hiçbir yere yazılmaz. */
  function preview(x) {
    const d = T.clone(x.doc), qs = (d.quiz || []).map(q => ({ id: q.id, k: q.k, t: q.t, q: q.q, o: q.o || [] })), by = new Map((d.quiz || []).map(q => [q.id, q])); delete d.quiz;
    const S1 = present([{ id: x.rec.uid, name: x.rec.name, sub: '', load: () => Promise.resolve(d) }], { qs, ans: {}, answer: (q, v) => { const f = by.get(q.id), ok = f.t === 'spot' ? Math.hypot(v[0] - f.at[0], v[1] - f.at[1]) <= f.r : v === f.a; return Promise.resolve(f.t === 'spot' ? { v, ok, at: f.at, r: f.r } : { v, ok, a: f.a }); }, end: () => { S1().close(); open(x); } });
  }
  return { open };
};
