/* Taktik Tahtası çalışma hazırlayıcı: yazılan istekten ("U13, 14 oyuncu, pas, 20 dakika") oynayan bir tahta kurar.
 * G saf işlevdir (node ile denenir): parse isteği okur, make hazır kalıptan plan üretir, clean yapay zekâ yanıtını denetler, build planı tahtaya çevirir.
 * plan: { name, goal, notes, area, type, ps: [[takım, no, x, y, kaleci]], balls: [[x, y]], eq: [[malzeme, x, y, yön]], steps: [[[oyuncu, komut, hedef]]] } */
(root => {
  'use strict';
  const T = root.bttCore || require('./core.js'), low = s => String(s || '').toLocaleLowerCase(BTT_LC), r1 = v => Math.round(v * 10) / 10;
  const WORDS = [[tr("duran_top"), /korner|serbest|duran top|taç\b/], [tr("kaleci"), /kaleci/], [tr("isinma"), /ısınma|isinma/], [tr("koordinasyon"), /koordinasyon|merdiven|çabukluk|cabukluk|çeviklik/], [tr("kondisyon"), /kondisyon|dayanıklılık|sürat|surat|koşu/], [tr("bitiricilik"), /bitiri|şut|sut\b|gol\b|son vuruş/], [tr("dar_alan"), /dar alan|rondo|kaçan top|top saklama/], [tr("pres"), /pres/], [tr("gecis"), /geçiş|kontra|hızlı hücum/], [tr("cikis"), /çıkış|cikis|oyun kurma|geriden/], [tr("savunma"), /savunma|defans|markaj/], [tr("top_surme"), /top sür|dripling|çalım|calim|slalom/], [tr("oyun"), /çift kale|cift kale|maç\b|küçük oyun/], [tr("pas"), /pas/]];
  function parse(text) {
    const s = low(text), age = /\bu\s?-?(\d{1,2})\b/.exec(s), n = /(\d{1,2})\s*(?:oyuncu|kişi|kisi|çocuk|cocuk|sporcu|futbolcu)/.exec(s), m = /(\d{1,3})\s*(?:dk|dakika)/.exec(s), a = age ? 'U' + (+age[1]) : /a takım/.test(s) ? tr("a_takim") : null, tp = WORDS.filter(w => w[1].test(s)).map(w => w[0]);
    return { text: String(text || '').trim(), age: T.AGES.includes(a) ? a : null, n: n ? Math.max(2, Math.min(24, +n[1])) : 12, min: m ? Math.max(3, Math.min(120, +m[1])) : 15, topic: tp[0] || tr("pas") };
  }
  /** Oyuncuları en çok k kişilik dengeli gruplara böler. */
  const split = (n, k) => { const g = Math.ceil(n / k); return Array.from({ length: g }, (_, i) => Math.floor(n / g) + (i < n % g ? 1 : 0)); };
  const square = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(p => ['cone', ...p]);
  const small = q => q.age && +q.age.slice(1) <= 11;

  const MAKE = {
    Pas: [q => {
      const gs = split(q.n, 8), w = gs.length > 2 ? 14 : 18, ps = [], eq = [], balls = [], st = [[], [], [], []]; let no = 1;
      gs.slice(0, 3).forEach((c, g) => { const x = 60 / Math.min(3, gs.length) * (g + .5) - w / 2, y = 20 - w / 2, C = [[x, y], [x + w, y], [x + w, y + w], [x, y + w]], id = []; eq.push(...square(x, y, w)); for (let i = 0; i < c; i++) { const k = i % 4, b = Math.floor(i / 4), dx = k === 0 || k === 3 ? -1 : 1, dy = k < 2 ? -1 : 1; ps.push(['a', no, C[k][0] + dx * (1.2 + b * 2.4), C[k][1] + dy * (.4 + b * 2.4)]); id.push('a' + no++); } balls.push([C[0][0] + 1, C[0][1] + .8]);
        for (let k = 0; k < Math.min(4, c) - (c < 4 ? 1 : 0); k++) st[k].push([id[k], 'pas', id[(k + 1) % Math.min(4, c)]]); });
      return { name: tr("kare_pas"), type: 'blank', ps, eq, balls, steps: st.filter(l => l.length), area: `${w} x ${w} m`, goal: tr("dogru_ayaga_dogru_siddette_pas_ve"), notes: tr("her_kosede_en_az_bir_oyuncu") };
    }, q => rondo(q, tr("pas"))],
    'Dar alan': [q => rondo(q, tr("dar_alan")), q => game(q, tr("dar_alan"))],
    Pres: [q => { const p = rondo(q, tr("pres")); return { ...p, name: tr("top_kaybinda_aninda_pres"), goal: tr("top_kaybedilince_ilk_5_saniyede_geri"), notes: tr("ortadakiler_topu_kazaninca_kaptiran_iki_oyun") }; }, q => game(q, tr("pres"))],
    Savunma: [q => ({ name: tr("bire_bir_savunma"), type: 'half', ...pairs(q, 'sav'), area: '15 x 20 m', goal: tr("hucum_oyuncusunu_yavaslatip_disari_yonlendir"), notes: tr("hucumcu_topu_surer_savunmaci_yarim_donuk") }), q => game(q, tr("savunma"))],
    Bitiricilik: [q => {
      const f = Math.max(2, q.n - 1), a = Math.ceil(f / 2), ps = [], id = []; for (let i = 0; i < f; i++) { const l = i < a, k = l ? i : i - a; ps.push(['a', i + 2, l ? Math.max(54, 74 - k * 2.6) : 85 + k * .2, l ? 24 - (k % 2) : Math.min(66, 42 + k * 2.4)]); id.push('a' + (i + 2)); } if (q.n > 2) ps.push(['b', 1, 103, 34, 1]);
      return { name: tr("duvar_pasi_ve_sut"), type: 'half', ps, eq: [['cone', 74, 27], ['cone', 86, 39]], balls: [[76, 24]], steps: [[[id[0], 'pas', id[a]]], [[id[0], 'kos', [87, 27]], [id[a], 'pas', [87.5, 28.5]]], [[id[0], 'sut'], ...(q.n > 2 ? [['b1', 'uc']] : [])]], area: tr("yari_saha"), goal: tr("donen_topa_ilk_dokunusta_kaleye_sut"), notes: tr("soldaki_oyuncu_pas_verir_donus_pasini") };
    }, q => ({ ...fill(T.PLAYS[1], q), name: tr("orta_ve_kafa"), area: tr("yari_saha"), goal: tr("zamaninda_kosu_ve_ceza_sahasinda_dogru"), notes: tr("kanattan_orta_gelir_biri_on_direge") })],
    'Top sürme': [q => {
      const l = Math.min(4, Math.max(1, Math.ceil(q.n / 4))), ps = [], eq = [], balls = [], a = [], b = [], c = []; let no = 1; for (let i = 0; i < l; i++) { const y = 40 / (l + 1) * (i + 1), m = Math.floor(q.n / l) + (i < q.n % l ? 1 : 0); for (let k = 0; k < 5; k++) eq.push(['cone', 18 + k * 6, y]); const id = 'a' + no; for (let k = 0; k < m; k++) ps.push(['a', no++, 12 - k * 2.7, y]); balls.push([13.3, y + .6]); a.push([id, 'sur', [24, y - 1.8]]); b.push([id, 'sur', [36, y + 1.8]]); c.push([id, 'sur', [49, y]]); }
      return { name: tr("slalom_yarisi"), type: 'blank', ps, eq, balls, steps: [a, b, c], area: '40 x 25 m', goal: tr("topu_yakinda_tutarak_yon_degistirmek"), notes: tr("her_sira_bir_takim_hunilerin_arasindan") };
    }],
    'Çıkış': [() => ({ ...T.PLAYS[3], name: tr("kaleciden_oyun_kurma"), area: tr("tam_saha"), goal: tr("baski_altinda_kaleciden_orta_sahaya_temiz"), notes: tr("kaleci_topu_alinca_stoperler_acilir_on") })],
    'Geçiş': [q => ({ name: tr("3_e_2_hizli_hucum"), type: 'half', ps: [['a', 7, 62, 14], ['a', 9, 60, 34], ['a', 11, 62, 54], ['b', 4, 86, 27], ['b', 5, 86, 41], ['b', 1, 103, 34, 1], ...wait(q.n - 6)], balls: [[61.5, 34]], eq: [], steps: [[['a9', 'sur', [75, 34]], ['a7', 'kos', [80, 13]], ['a11', 'kos', [80, 55]]], [['a9', 'pas', 'a7'], ['b4', 'pres'], ['a11', 'kos', [93, 44]]], [['a7', 'orta', 'a11'], ['b5', 'kos', [95, 40]]], [['a11', 'plase'], ['b1', 'uc']]], area: tr("yari_saha"), goal: tr("sayi_ustunlugunu_en_gec_8_saniyede"), notes: tr("uc_hucumcu_iki_savunmaciya_karsi_cikar") })],
    Kaleci: [q => ({ name: tr("uc_acidan_kaleci_calismasi"), type: 'half', ps: [['a', 7, 90, 18], ['a', 9, 86, 34], ['a', 11, 90, 50], ['b', 1, 103, 34, 1], ...wait(q.n - 4)], balls: [[91.5, 18.6], [87.8, 34], [91.5, 49.4]], eq: [['cone', 90, 20], ['cone', 86, 36], ['cone', 90, 52]], steps: [[['a7', 'plase'], ['b1', 'egil']], [['b1', 'kos', [103, 34]]], [['a9', 'sut'], ['b1', 'uc']]], area: tr("ceza_sahasi"), goal: tr("dogru_aci_alma_ve_suttan_sonra"), notes: tr("sutlar_sirayla_sol_orta_sagdan_gelir") })],
    'Duran top': [q => ({ ...fill(T.PLAYS[2], q), name: tr("korner_on_direk_kosusu"), area: tr("yari_saha"), goal: tr("herkesin_kendi_kosusunu_ve_yerini_bilmesi"), notes: tr("once_rakipsiz_sonra_savunmayla_dene_her") })],
    Koordinasyon: [q => coord(q, tr("koordinasyon"))], 'Isınma': [q => coord(q, tr("isinma")), q => rondo(q, tr("isinma"))], Kondisyon: [q => coord(q, tr("kondisyon"))], Oyun: [q => game(q, tr("oyun"))],
  };
  /** Hazır oyuna sırada bekleyenleri ekler. */
  const fill = (p, q) => ({ ...p, ps: [...p.ps, ...wait(q.n - p.ps.length)] });
  const wait = n => Array.from({ length: Math.max(0, Math.min(14, n)) }, (_, i) => ['a', 20 + i, 56 + (i % 7) * 2.6, 63 + Math.floor(i / 7) * 2.8]);
  function rondo(q, topic) {
    const gs = split(q.n, 8).slice(0, 3), w = small(q) ? 10 : 12, ps = [], eq = [], balls = [], st = [[], [], []]; let no = 1, bn = 1;
    gs.forEach((c, g) => { const d = c >= 7 ? 2 : c >= 4 ? 1 : 0, o = c - d, cx = 60 / gs.length * (g + .5), R = w / 2, out = [], mid = []; eq.push(...square(cx - R, 20 - R, w)); for (let i = 0; i < o; i++) { const a = i / o * 2 * Math.PI - Math.PI / 2; ps.push(['a', no, cx + Math.cos(a) * (R + .8), 20 + Math.sin(a) * (R + .8)]); out.push('a' + no++); } for (let i = 0; i < d; i++) { ps.push(['b', bn, cx + (i ? 1.6 : -1.6), 20 + (i ? 1 : -1)]); mid.push('b' + bn++); } balls.push([cx + .8, 20 - R + .4]);
      const p = [0, Math.floor(o / 2), 1 % o, Math.min(o - 1, Math.floor(o / 2) + 1)]; for (let k = 0; k < 3; k++) if (p[k] !== p[k + 1]) { st[k].push([out[p[k]], 'pas', out[p[k + 1]]]); if (mid[k % 2]) st[k].push([mid[k % 2], 'pres']); } });
    return { name: tr("rondo", gs.map(c => { const d = c >= 7 ? 2 : c >= 4 ? 1 : 0; return tr("e", c - d, d); }).filter((x, i, l) => l.indexOf(x) === i).join(` ${tr("ve")} `)), type: 'blank', ps, eq, balls, steps: st, area: tr("alan_x_m", gs.length, w, w), goal: topic === tr("pres") ? tr("topu_cabuk_geri_kazanmak") : tr("baski_altinda_cabuk_ve_dogru_pas"), notes: tr("distakiler_topu_kaybetmeden_dondurur_topu_ka") };
  }
  function game(q, topic) {
    const h = Math.floor(q.n / 2), ps = [], F = [[8, 20], [18, 9], [18, 31], [25, 20], [14, 20], [27, 9], [27, 31], [22, 14], [22, 26], [10, 10], [10, 30], [28, 20]]; for (let i = 0; i < h; i++) { const [x, y] = F[i % 12]; ps.push(['a', i + 1, x, y], ['b', i + 1, 60 - x, 40 - y]); } if (q.n % 2) ps.push(['a', 99, 30, 34]);
    const z = h - 1, st = h > 2 ? [[['a1', 'pas', 'a2'], ['b2', 'pres']], [['a2', 'pas', 'a3'], ['b3', 'pres']], [['a3', 'sur', [36, 26]], ['b' + Math.min(h, 4), 'pres']], [['a3', 'plase']]] : [[['a1', 'pas', 'a' + (z + 1)]]].filter(() => h > 1);
    return { name: tr("e_oyun", h, h), type: 'blank', ps, eq: [['mini', 3, 20, 180], ['mini', 57, 20, 0], ...square(3, 3, 54, 34)], balls: [[9.6, 20]], steps: st, area: small(q) ? '30 x 20 m' : '40 x 30 m', goal: topic === tr("pres") ? tr("rakip_sahada_topu_kazanip_hemen_kaleye") : topic === tr("savunma") ? tr("takim_halinde_kapanip_bosluk_vermemek") : tr("dar_alanda_cabuk_karar"), notes: (q.n % 2 ? `${tr("tek_kalan_oyuncu_topa_sahip_olan")}\n` : '') + (topic === tr("pres") ? `${tr("rakip_sahada_kazanilan_toptan_gelen_gol")}\n` : '') + tr("3_ya_da_4_dakikalik_setler") };
  }
  function pairs(q) { const ps = [], h = Math.min(8, Math.floor(q.n / 2)); for (let i = 0; i < h; i++) ps.push(['a', i + 2, 72 - i * 2.4, 30 - (i % 2)], ['b', i + 2, 88 + (i ? 1 + (i % 4) * 2.6 : 0), i ? 52 + Math.floor(i / 4) * 3 : 33]); ps.push(['b', 1, 103, 34, 1]); return { ps, balls: [[74, 30]], eq: square(72, 26, 20, 15), steps: [[['a2', 'sur', [80, 30]], ['b2', 'pres']], [['a2', 'calim', [87, 27]], ['b2', 'kos', [89, 29]]], [['a2', 'sut'], ['b2', 'blok'], ['b1', 'uc']]] }; }
  function coord(q, topic) {
    const l = Math.min(4, Math.max(1, Math.ceil(q.n / 4))), ps = [], eq = [], a = [], b = []; let no = 1; for (let i = 0; i < l; i++) { const y = 40 / (l + 1) * (i + 1), m = Math.floor(q.n / l) + (i < q.n % l ? 1 : 0), id = 'a' + no; eq.push(['ladder', 21, y, 0], ['hurdle', 31, y, 0], ['hurdle', 35, y, 0], ['cone', 50, y]); for (let k = 0; k < m; k++) ps.push(['a', no++, 13 - k * 2.7, y]); a.push([id, 'kos', [28, y]]); b.push([id, 'kos', [48, y]]); }
    return { name: topic === tr("kondisyon") ? tr("parkurlu_tempo_kosusu") : topic === tr("isinma") ? tr("hareketli_isinma_parkuru") : tr("merdiven_ve_engel_parkuru"), type: 'blank', ps, eq, balls: [], steps: [a, b], area: '45 x 25 m', goal: topic === tr("kondisyon") ? tr("yuksek_tempoda_duzgun_teknik") : tr("hizli_ayak_dengeli_durus"), notes: `${tr("merdivende_iki_ayak_engelde_dizler_yukari")}\n` + (topic === tr("kondisyon") ? tr("4_tekrar_bir_set_setler_arasi") : tr("tempoyu_yavas_yavas_artir")) + `\n${tr("bak_kollar_ayaklarla_birlikte_calisir")}` };
  }
  let turn = 0;
  /** Hazır kalıptan plan; aynı istek yeniden gelince varsa öbür kalıbı verir. */
  const make = (q, k = turn++) => { const l = MAKE[q.topic] || MAKE.Pas; return l[k % l.length](q); };

  /** Plan → tahta; çalışma bilgileri de dolar. */
  function build(p, q, orient) { const d = T.buildPlay({ ...p, balls: p.balls || (p.ball ? [p.ball] : undefined) }, orient); d.meta = T.cleanMeta({ topics: [q.topic], ages: q.age ? [q.age] : [], pmin: q.n, pmax: q.n, min: q.min, area: p.area, goal: p.goal, notes: p.notes }); d.show.names = false; return T.normalize(d); }
  const G = { parse, make, build, topics: Object.keys(MAKE), MAKE };

  root.bttAi = u => {
    const { ST, $, $$, esc, ic, toast, sheet, closeSheet, L, openEditor } = u, EX = [tr("u13_14_oyuncu_pas_calismasi_20"), tr("u10_12_cocuk_top_surme_15"), 'U17, 16 oyuncu, pres, 25 dakika', 'U15, 10 oyuncu, bitiricilik, 20 dakika']; let last = '';
    async function done(p, q, how) { const orient = innerWidth > innerHeight ? 'h' : 'v', d = build(p, q, orient), r = await ST.create({ name: p.name.slice(0, 100), folder: L.folder, data: d }); closeSheet(); openEditor(r); toast(how); }
    function open() {
      const s = sheet(tr("calisma_hazirla"), `<label class="fd"><span>${tr("ne_calismak_istiyorsun")}</span><textarea data-q maxlength="400" style="min-height:96px" placeholder="${EX[0]}">${esc(last)}</textarea></label><div class="cx">${EX.map((e, i) => `<button type="button" class="ch" data-e="${i}">${e}</button>`).join('')}</div><p class="note">${tr("yas_oyuncu_sayisi_konu_ve_sureyi")}</p><p class="er" role="alert"></p>`, { footer: `<button type="button" class="btn" data-k>${tr("hazirla")}</button>` }), t = $('[data-q]', s);
      $$('[data-e]', s).forEach(b => { b.onclick = () => { t.value = EX[+b.dataset.e]; }; }); const text = () => { const v = t.value.trim(); if (v.length < 3) { t.focus(); return null; } return last = v; };
      $('[data-k]', s).onclick = () => { const v = text(); if (!v) return; const q = parse(v); done(make(q), q, tr("hazir_kaliptan_kuruldu_oyuncu", q.topic, q.n)); };
    }
    return { open };
  };
  root.bttAi.G = G; if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
