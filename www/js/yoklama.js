/* Yoklama: idmana kim geldi. Her yoklama ayrı kayıttır (kind 'yoklama'): { group, d: 'YYYY-AA-GG', s: '18:00', p: { oyuncu: p geldi | l geç geldi | a gelmedi | e izinli | i hasta } }.
 * Son beş yoklama kadro listesine eklenir (g.ses, p.tr); kadro penceresi, hazır çalışmalar ve sezon planı oradan okur. Oyuncu adı kayda girmez. */
(root => {
  'use strict';
  const LAST = 5, CODE = ['p', 'l', 'a', 'e', 'i'];
  const clean = d => ({
    group: String((d && d.group) || ''),
    d: /^\d{4}-\d\d-\d\d$/.test((d && d.d) || '') ? d.d : '',
    s: /^\d\d:\d\d$/.test((d && d.s) || '') ? d.s : '',
    p: Object.fromEntries(Object.entries((d && d.p) || {}).filter(([, c]) => CODE.includes(c))),
  });
  /** Bir grubun yoklamaları, en yenisi önce. */
  const listOf = (items, gid) =>
    [...items]
      .filter(r => r.kind === 'yoklama' && !r.deleted && r.data && String(r.data.group) === String(gid))
      .map(r => ({ uid: r.uid, ...clean(r.data) }))
      .filter(r => r.d)
      .sort((a, b) => (a.d + a.s < b.d + b.s ? 1 : -1));
  /** Kadro gruplarına son yoklamaları ekler; gruplar değişmez, kopya döner. */
  const enrich = (groups, items) =>
    groups.map(g => {
      const l = listOf(items, g.id).slice(0, LAST);
      return l.length ? { ...g, ses: l.map(r => ({ d: r.d, s: r.s })), players: g.players.map(p => ({ ...p, tr: l.map(r => r.p[p.id] || null) })) } : g;
    });
  const G = { clean, listOf, enrich, CODE, LAST };

  root.bttYoklama = u => {
    const { S, ST, $, $$, esc, ic, toast, sheet, closeSheet, confirmBox, on, fail, roster } = u, KD = root.bttKadro, iso = root.bttSezon.G.iso;
    let last = null;
    const hhmm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    /** Grubun yoklamaları ve yeni yoklama. done: kaydedince ya da kapatınca dönülecek pencere. */
    function open(gid, done) {
      const gs = ST.groups().filter(g => g.players.length);
      if (!gs.length)
        return toast(tr("yoklama_icin_once_kadroya_grup_ve"), tr("kadroyu_ac"), roster);
      const g = gs.find(x => String(x.id) === String(gid ?? last)) || gs[0], l = listOf(S.items.values(), g.id);
      last = g.id;
      const s = sheet(
        tr("yk_baslik"),
        `<div class="cx">${gs.map(x => `<button type="button" class="ch ${x === g ? 'on' : ''}" data-yg="${x.id}">${esc(x.name)}</button>`).join('')}</div><p><button type="button" class="btn" data-new style="width:100%">${ic('plus')} ${tr("bugunun_yoklamasini_al")}</button></p>${l.length ? `<h4>${tr("alinan_yoklamalar")}</h4>${l.slice(0, 40).map(r => { const n = g.players.filter(p => KD.came(r.p[p.id])).length; return `<button type="button" class="mi" data-yu="${r.uid}">${ic('cal')}<span>${esc(KD.dayName(r))}${r.s && r.d !== iso(new Date()) ? ' ' + r.s : ''}<br><small>${tr("oyuncu_geldi_oyuncu_gelmedi", n, Object.keys(r.p).length - n)}</small></span></button>`; }).join('')}` : `<p class="note">${tr("bu_grupta_henuz_yoklama_yok_yoklama")}</p>`}${l.length ? `<h4>${tr("son_idman", Math.min(LAST, l.length))}</h4>${enrich([g], S.items.values())[0].players.map(p => { const st = KD.stat(enrich([g], S.items.values())[0], p); return `<div class="mr"><span><b>${esc(p.name)}</b></span>${KD.dots(g, st)}</div>`; }).join('')}` : ''}`,
        done ? { footer: `<button type="button" class="btn g" data-bk2>${tr("geri")}</button>` } : {},
      );
      on(s, 'yg', v => open(v, done));
      on(s, 'yu', v => take(g, l.find(r => r.uid === v), done));
      const now = new Date(), today = l.find(r => r.d === iso(now));
      $('[data-new]', s).onclick = () => take(g, today || { d: iso(now), s: hhmm(now), p: {} }, done);
      const b = $('[data-bk2]', s);
      if (b) b.onclick = done;
    }
    function take(g, r, done) {
      const p = { ...r.p }, ST5 = KD.ST;
      const s = sheet(
        `${g.name}: yoklama`,
        `<div class="duo"><label class="fd"><span>${tr("tarih")}</span><input type="date" data-d value="${r.d}"></label><label class="fd"><span>${tr("saat")}</span><input type="time" data-s value="${r.s || ''}"></label></div><p><button type="button" class="btn g" data-all style="width:100%">${ic('all')} ${tr("hepsi_geldi")}</button></p>${g.players.map(x => `<div class="yk"><b>${esc([x.no, x.name].filter(v => v !== null && v !== undefined && v !== '').join(' '))}</b><div class="sg">${CODE.map(c => `<button type="button" data-yc="${x.id}:${c}" class="y${c}">${ST5[c][0]}</button>`).join('')}</div></div>`).join('')}${r.uid ? `<button type="button" class="mi d" data-del>${ic('del')}<span>${tr("bu_yoklamayi_sil")}</span></button>` : ''}`,
        { footer: `<button type="button" class="btn g" data-bk2>${tr("uy_vazgec")}</button><button type="button" class="btn" data-ok></button>` },
      );
      const draw = () => {
        $$('[data-yc]', s).forEach(b => {
          const i = b.dataset.yc.lastIndexOf(':'), v = p[b.dataset.yc.slice(0, i)] === b.dataset.yc.slice(i + 1);
          b.classList.toggle('on', v);
          b.setAttribute('aria-pressed', v);
        });
        $('[data-ok]', s).textContent = tr("kaydet_geldi", g.players.filter(x => KD.came(p[x.id])).length);
      };
      on(s, 'yc', v => {
        const i = v.lastIndexOf(':'), id = v.slice(0, i), c = v.slice(i + 1);
        if (p[id] === c) delete p[id];
        else p[id] = c;
        draw();
      });
      draw();
      $('[data-all]', s).onclick = () => {
        g.players.forEach(x => { if (!p[x.id]) p[x.id] = 'p'; });
        draw();
      };
      $('[data-bk2]', s).onclick = () => open(g.id, done);
      $('[data-ok]', s).onclick = () => {
        const d = clean({ group: g.id, d: $('[data-d]', s).value, s: $('[data-s]', s).value, p });
        if (!d.d) return toast(tr("tarihi_sec"));
        if (!Object.keys(d.p).length) return toast(tr("en_az_bir_oyuncuyu_isaretle"));
        (r.uid ? ST.put(r.uid, { data: d }) : ST.create({ kind: 'yoklama', name: tr("yoklama", g.name, d.d), data: d }))
          .then(() => { ST.refresh(); open(g.id, done); toast(tr("yoklama_kaydedildi")); })
          .catch(fail);
      };
      const del = $('[data-del]', s);
      if (del)
        del.onclick = () =>
          confirmBox(tr("yoklamayi_sil"), tr("bu_gunun_yoklamasi_silinir"), tr("sil"), () =>
            ST.purge(r.uid).then(() => { ST.refresh(); open(g.id, done); }).catch(fail),
          );
    }
    ST.on(e => { if (e.remote && (!e.uid || (S.items.get(e.uid) || { kind: 'yoklama' }).kind === 'yoklama')) ST.refresh(); });
    return { open };
  };
  Object.assign(root.bttYoklama, G);
  if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
