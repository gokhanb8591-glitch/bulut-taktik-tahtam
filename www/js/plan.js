/* Bulut Taktik Tahtam: antrenman seansları ve çalışma kütüphanesi. taktik.js ekran yardımcılarını (u) verir. */
window.bttPlan = u => {
  'use strict';
  const {
    T,
    ST,
    S,
    L,
    $,
    $$,
    esc,
    ic,
    toast,
    sheet,
    closeSheet,
    menu,
    ask,
    confirmBox,
    fail,
    seg,
    on,
    thumb,
    app,
    recs,
    byDate,
    when,
    out,
  } = u;
  const HZ = window.bttHazir,
    KD = window.bttKadro;
  const SEC = [
      ['warm', tr("isinma")],
      ['main', tr("ana_bolum")],
      ['game', tr("oyun")],
      ['cool', tr("soguma")],
    ],
    secName = k => (SEC.find(x => x[0] === k) || SEC[1])[1];
  const low = s => String(s || '').toLocaleLowerCase(BTT_LC),
    int = v => {
      const n = parseInt(v, 10);
      return n > 0 && n < 1000 ? n : 0;
    },
    range = (a, b) => (a && b && a !== b ? `${a}-${b}` : String(a || b || ''));
  const day = d => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || '');
    return m ? new Date(+m[1], m[2] - 1, +m[3]) : null;
  };
  const longDay = d => {
    const x = day(d);
    return x ? x.toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long', weekday: 'long' }) : tr("tarih_secilmedi");
  };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const field = (l, k, v, a = '') =>
      `<label class="fd"><span>${l}</span><input data-k="${k}" value="${esc(v || '')}" ${a}></label>`,
    area = (l, k, v, max) =>
      `<label class="fd"><span>${l}</span><textarea data-k="${k}" maxlength="${max}" style="min-height:90px">${esc(v || '')}</textarea></label>`;

  // ================= ÇİZİM VERİSİ =================
  const wait = new Map();
  let timer = 0;
  /** Tahtanın çizimi cihazdaki kayıttan gelir. */
  function data(uid) {
    if (HZ.is(uid)) return Promise.resolve(HZ.build(uid));
    const r = S.items.get(uid);
    if (r) return Promise.resolve(r.data);
    return new Promise(ok => {
      wait.has(uid) ? wait.get(uid).push(ok) : wait.set(uid, [ok]);
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const w = new Map(wait);
        wait.clear();
        let m = new Map();
        try {
          m = await ST.drills([...w.keys()]);
        } catch (_) {}
        w.forEach((f, k) => f.forEach(g => g(m.get(k) || null)));
      }, 40);
    });
  }

  // ================= ÇALIŞMA BİLGİLERİ =================
  /** Art arda gelen yaşlar tek aralık yazılır: U9-U13, U14 ve üstü. */
  const agesText = l => {
    const i = (l || []).map(a => T.AGES.indexOf(a));
    if (i.length < 3 || i.some((x, k) => k && x !== i[k - 1] + 1)) return (l || []).join(', ');
    return l[l.length - 1] === tr("a_takim") ? tr("ve_ustu", l[0]) : l[0] + '-' + l[l.length - 1];
  };
  const metaText = m => {
    m = m || {};
    return [
      (m.topics || []).join(', '),
      agesText(m.ages),
      m.pmin || m.pmax ? tr("oyuncu", range(m.pmin, m.pmax)) : '',
      m.min ? tr("mg_dakika_2", m.min) : '',
    ]
      .filter(Boolean)
      .join(' · ');
  };
  function metaSheet(m, done, title = tr("calisma_bilgileri"), btn = tr("kaydet")) {
    m = m || {};
    const tp = new Set(m.topics || []),
      ag = new Set(m.ages || []),
      chips = (n, all, set) =>
        `<div class="cx">${all.map(x => `<button type="button" class="ch ${set.has(x) ? 'on' : ''}" data-${n}="${x}" aria-pressed="${set.has(x)}">${x}</button>`).join('')}</div>`;
    const s = sheet(
      title,
      `<h4>${tr("konu")}</h4>${chips('tp', T.TOPICS, tp)}<h4>${tr("yas_grubu_secmezsen_her_yas")}</h4>${chips('ag', T.AGES, ag)}<div class="tri">${field(tr("en_az_oyuncu"), 'pmin', m.pmin, 'inputmode="numeric" maxlength="3"')}${field(tr("en_cok_oyuncu"), 'pmax', m.pmax, 'inputmode="numeric" maxlength="3"')}${field(tr("sure_dk"), 'min', m.min, 'inputmode="numeric" maxlength="3"')}</div>${field(tr("alan_olcusu"), 'area', m.area, `maxlength="40" placeholder="${tr("30_x_20_m")}"`)}${field(tr("hedef"), 'goal', m.goal, 'maxlength="300"')}${area(tr("kocluk_notlari"), 'notes', m.notes, 3000)}`,
      {
        footer: `<button type="button" class="btn g" data-x>${tr("uy_vazgec")}</button><button type="button" class="btn" data-ok>${btn}</button>`,
      },
    );
    for (const [n, set] of [
      ['tp', tp],
      ['ag', ag],
    ])
      on(s, n, (v, b) => {
        set.has(v) ? set.delete(v) : set.add(v);
        b.classList.toggle('on', set.has(v));
        b.setAttribute('aria-pressed', set.has(v));
      });
    $('[data-ok]', s).onclick = () => {
      const o = { topics: T.TOPICS.filter(x => tp.has(x)), ages: T.AGES.filter(x => ag.has(x)) };
      $$('[data-k]', s).forEach(i => {
        o[i.dataset.k] = i.value;
      });
      closeSheet();
      done(T.cleanMeta(o));
    };
  }

  // ================= KÜTÜPHANE =================
  const F = { topic: '', age: '', n: '', src: '' },
    SIZES = [
      ['1-6', '1-6 oyuncu'],
      ['7-12', '7-12 oyuncu'],
      ['13-18', '13-18 oyuncu'],
      ['19-99', tr("19_ve_ustu")],
    ];
  const filtered = () => !!(F.topic || F.age || F.n || F.src);
  /** Kütüphane: bu cihazda sakladığın çalışmalar ve hazır çalışmalar. */
  function drills() {
    const own = recs('drill')
        .filter(r => !r.deleted)
        .map(r => ({ ...r, owner: S.me.name, mine: true, meta: r.data.meta || null })),
      gone = new Set(recs('drill').map(r => r.uid));
    return [...own, ...S.lib.filter(r => !r.mine && !gone.has(r.uid))].sort(byDate).concat(HZ.recs);
  }
  function fits(r) {
    const m = r.meta || {};
    if (F.src && (F.src === 'hazir') !== !!r.ready) return false;
    if (F.topic && !(m.topics || []).includes(F.topic)) return false;
    if (F.age && (m.ages || []).length && !m.ages.includes(F.age)) return false;
    if (F.n && (m.pmin || m.pmax)) {
      const [a, b] = F.n.split('-').map(Number);
      if ((m.pmin || 1) > b || (m.pmax || (m.pmin && !m.pmax ? 99 : 1)) < a) return false;
    }
    return true;
  }
  const hay = r => {
    const m = r.meta || {};
    return low([r.name, ...(m.topics || []), ...(m.ages || []), m.goal, m.notes].join(' '));
  };
  function shown(tab) {
    const q = low(L.q);
    if (tab === 'lib') return drills().filter(r => fits(r) && (!q || hay(r).includes(q)));
    const k = r => r.data.date || '9999';
    return recs('session')
      .filter(
        r =>
          !r.deleted && (!q || low([r.name, r.data.group, r.data.goal, ...r.data.parts.map(p => p.title)].join(' ')).includes(q)),
      )
      .sort((a, b) => (k(a) < k(b) ? 1 : k(a) > k(b) ? -1 : b.updated - a.updated));
  }
  const cardText = r => [metaText(r.meta), r.updated ? when(r.updated) : tr("hazir_calisma")].filter(Boolean).map(esc).join('<br>');
  const opts = (all, cur, first) =>
    `<option value="">${first}</option>` +
    all
      .map(x => {
        const [v, t] = Array.isArray(x) ? x : [x, x];
        return `<option value="${v}" ${v === cur ? 'selected' : ''}>${t}</option>`;
      })
      .join('');
  const filters = () =>
    `<div class="fold">${[
      ['', tr("hepsi")],
      ['hazir', tr("hazir_calismalar", HZ.recs.length)],
      ['hoca', tr("benim_eklediklerim")],
    ]
      .map(([k, t]) => `<button type="button" class="ch ${F.src === k ? 'on' : ''}" data-src="${k}">${t}</button>`)
      .join(
        '',
      )}</div><div class="flt"><select data-flt="topic" aria-label="${tr("konu")}">${opts(T.TOPICS, F.topic, tr("her_konu"))}</select><select data-flt="age" aria-label="${tr("yas_grubu")}">${opts(T.AGES, F.age, tr("her_yas"))}</select><select data-flt="n" aria-label="${tr("oyuncu_sayisi")}">${opts(SIZES, F.n, tr("oyuncu_sayisi"))}</select></div>`;
  const bindFilters = box => {
    $$('[data-src]', box).forEach(x => {
      x.onclick = () => {
        F.src = x.dataset.src;
        u.fillList();
      };
    });
    $$('[data-flt]', box).forEach(x => {
      x.onchange = () => {
        F[x.dataset.flt] = x.value;
        u.fillList();
      };
    });
  };
  async function full(uid) {
    const r = drills().find(x => x.uid === uid);
    if (!r) throw new Error(tr("calisma_kutuphaneden_kaldirilmis"));
    if (r.data) return r;
    const d = await data(uid);
    if (!d) throw new Error(tr("bu_calismanin_cizimi_bulunamadi"));
    return { ...r, data: d };
  }
  /** Hazır çalışma: ne işe yarar, 3D izle, kendi oyuncularınla aç. */
  function readySheet(r) {
    const m = r.meta || {},
      gs = (S.roster && S.roster.groups) || [],
      P = { g: '', all: '' };
    const s = sheet(
      r.name,
      `<canvas class="hz" data-c></canvas><p class="note">${esc(metaText(m))}${m.area ? ' · ' + esc(m.area) : ''}</p>${m.goal ? `<h4>${tr("hedef")}</h4><p class="tx">${esc(m.goal)}</p>` : ''}${m.notes ? `<h4>${tr("nasil_yapilir")}</h4><p class="tx">${esc(m.notes)}</p>` : ''}${gs.length ? `<h4>${tr("kendi_oyuncularinla")}</h4><label class="fd"><span>${tr("grup")}</span><select data-g><option value="">${tr("isimsiz_ac")}</option>${gs.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select></label><div data-w></div>` : ''}<button type="button" class="mi" data-ss>${ic('cal')}<span>${tr("seansa_ekle")}</span></button>`,
      {
        footer: `<button type="button" class="btn g" data-3>${ic('cube')} ${tr("3d_izle")}</button><button type="button" class="btn" data-ok>${tr("tahtama_al")}</button>`,
      },
    );
    thumb($('[data-c]', s), HZ.build(r.uid));
    const grp = () => gs.find(g => String(g.id) === P.g);
    const who = () => {
      const g = grp(),
        x = $('[data-w]', s);
      if (!x) return;
      if (!g) {
        x.innerHTML = '';
        return;
      }
      const n = g.ses ? g.players.filter(p => KD.came((p.tr || [])[0])).length : 0;
      if (!n) P.all = '1';
      x.innerHTML = seg(
        'al',
        [n ? ['', tr("son_idmana_gelenler", n)] : null, ['1', tr("butun_grup", g.players.length)]].filter(Boolean),
        P.all,
      );
      on(x, 'al', v => {
        P.all = v;
        who();
      });
    };
    const sel = $('[data-g]', s);
    if (sel)
      sel.onchange = () => {
        P.g = sel.value;
        P.all = '';
        who();
      };
    $('[data-3]', s).onclick = () => {
      closeSheet();
      u.present([{ id: r.uid, name: r.name, sub: metaText(m), load: () => Promise.resolve(HZ.build(r.uid)) }], 0, true);
    };
    $('[data-ss]', s).onclick = () => {
      closeSheet();
      pickSession({ ...r, data: HZ.build(r.uid) });
    };
    $('[data-ok]', s).onclick = async () => {
      const d = HZ.build(r.uid, innerWidth > innerHeight ? 'h' : 'v'),
        g = grp();
      if (g) {
        KD.fill(d, g, P.all ? -1 : 0, true);
        d.show.names = true;
      }
      const x = await ST.create({ kind: 'board', name: r.name, folder: L.folder, data: d });
      closeSheet();
      u.openEditor(x);
      toast(g ? tr("oyuncular_yerlesti_kalanlar_yedekte_istersen") : tr("tahtalarina_eklendi_istedigin_gibi_degistir"));
    };
  }
  const openDrill = uid =>
    HZ.is(uid)
      ? readySheet(HZ.recs.find(r => r.uid === uid))
      : full(uid)
          .then(r => u.openEditor(r.mine && S.items.has(uid) ? S.items.get(uid) : r, !(r.mine && S.items.has(uid))))
          .catch(fail);
  const toMine = r => ST.create({ kind: 'board', name: r.name, data: T.clone(r.data) });
  function drillMenu(uid) {
    const r = drills().find(x => x.uid === uid);
    if (!r) return;
    if (r.ready) return readySheet(r);
    const own = r.mine && S.items.get(uid);
    menu(r.name, [
      ['open', own ? tr("ac_ve_duzenle") : tr("incele"), () => openDrill(uid)],
      [
        'copy',
        tr("tahtalarima_kopyala"),
        () =>
          full(uid)
            .then(toMine)
            .then(x => toast(tr("kopya_tahtalarina_eklendi"), tr("ac"), () => u.openEditor(x)))
            .catch(fail),
      ],
      [
        'cal',
        tr("seansa_ekle"),
        () =>
          full(uid)
            .then(x => pickSession(x))
            .catch(fail),
      ],
      (r.meta || {}).goal || (r.meta || {}).notes ? ['info', tr("hedef_ve_notlar"), () => infoSheet(r)] : null,
      own && [
        'edit',
        tr("bilgileri_duzenle"),
        () =>
          metaSheet(own.data.meta, m => {
            const d = T.clone(S.items.get(uid).data);
            if (m) d.meta = m;
            else delete d.meta;
            ST.put(uid, { data: d }).then(() => toast(tr("bilgiler_kaydedildi")));
          }),
      ],
      own && ['text', tr("adini_degistir"), () => ask(tr("calisma_adi"), tr("ad"), own.name, n => ST.put(uid, { name: n }))],
      own && ['del', tr("kutuphaneden_kaldir"), () => u.trash(own), true],
    ]);
  }
  const infoSheet = r => {
    const m = r.meta || {};
    sheet(
      r.name,
      `<p class="note">${esc(metaText(m))}${m.area ? ' · ' + esc(m.area) : ''}</p>${m.goal ? `<h4>${tr("hedef")}</h4><p class="tx">${esc(m.goal)}</p>` : ''}${m.notes ? `<h4>${tr("kocluk_notlari")}</h4><p class="tx">${esc(m.notes)}</p>` : ''}`,
    );
  };
  /** Tahtanın o anki hâli kütüphaneye ayrı kayıt olarak girer; tahtadaki sonraki değişiklik kütüphaneyi etkilemez. */
  function publish(r) {
    const n = r.data.items.filter(i => i.t === 'p').length,
      m = r.data.meta || (n ? { pmin: n, pmax: n } : null);
    metaSheet(
      m,
      async x => {
        const d = T.clone(r.data);
        if (x) d.meta = x;
        else delete d.meta;
        await ST.create({ kind: 'drill', name: r.name, data: d });
        toast(tr("kutuphaneye_eklendi"));
      },
      tr("kutuphaneye_ekle"),
      tr("ekle"),
    );
  }
  const boards = () =>
    recs('board')
      .filter(r => !r.deleted && !r.tpl)
      .sort(byDate);
  /** Küçük resimli seçim listesi. rows: {uid, name, sub}. */
  function pick(title, rows, empty, done) {
    const s = sheet(
      title,
      rows.length
        ? `<input class="srch" type="search" data-q placeholder="${tr("ara")}" aria-label="${tr("ara")}"><div data-r></div>`
        : `<p class="note">${empty}</p>`,
    );
    if (!rows.length) return;
    const fill = q => {
      const l = rows.filter(r => low(r.name + ' ' + r.sub).includes(low(q))).slice(0, 60);
      $('[data-r]', s).innerHTML =
        l
          .map(
            r =>
              `<button type="button" class="mi" data-u="${r.uid}"><canvas class="mt" data-c="${r.uid}"></canvas><span>${esc(r.name)}<br><small>${esc(r.sub)}</small></span></button>`,
          )
          .join('') || `<p class="note">${tr("bulunamadi")}</p>`;
      $$('[data-c]', s).forEach(c => data(c.dataset.c).then(d => d && c.isConnected && thumb(c, d)));
      on(s, 'u', x => {
        closeSheet();
        done(x);
      });
    };
    $('[data-q]', s).oninput = e => fill(e.target.value.trim());
    fill('');
  }
  const pickBoard = done =>
    pick(
      tr("tahta_sec"),
      boards().map(r => ({ uid: r.uid, name: r.name, sub: when(r.updated) })),
      tr("henuz_tahtan_yok"),
      x => done(S.items.get(x)),
    );
  const pickDrill = done =>
    pick(
      tr("kutuphaneden_sec"),
      drills().map(r => ({ uid: r.uid, name: r.name, sub: metaText(r.meta) })),
      tr("kutuphanede_calisma_yok"),
      x => full(x).then(toMine).then(done).catch(fail),
    );
  const addToLib = () =>
    pick(
      tr("hangi_tahta_eklensin"),
      boards().map(r => ({ uid: r.uid, name: r.name, sub: when(r.updated) })),
      tr("once_bir_tahta_ciz_sonra_kutuphaneye"),
      x => publish(S.items.get(x)),
    );

  // ================= SEANS =================
  let V = null; // { rec, d, ro, chain }
  const total = d => d.parts.reduce((a, p) => a + int(p.min), 0);
  const norm = d => {
    const o = { date: '', time: '', group: '', goal: '', notes: '', ...(d || {}) };
    o.parts = (Array.isArray(o.parts) ? o.parts : []).filter(p => p && p.id);
    return o;
  };
  const partOf = (r, sec) => {
    const m = (r && r.data.meta) || {};
    return {
      id: T.iid(),
      sec,
      title: r ? r.name : secName(sec),
      board: r ? r.uid : null,
      min: m.min || (sec === 'main' ? 20 : sec === 'game' ? 20 : 10),
      players: range(m.pmin, m.pmax),
      area: m.area || '',
      goal: m.goal || '',
      notes: m.notes || '',
    };
  };
  function fillSessions(box, rows) {
    const today = iso(new Date()),
      html =
        `<div class="fold"><button type="button" class="ch" data-yok>${ic('all')}${tr("yk_baslik")}</button></div>` +
        (rows.length
        ? `<div class="sl">${rows
            .map(r => {
              const d = r.data,
                x = day(d.date),
                n = d.parts.length;
              return `<div class="se ${d.date && d.date < today ? 'old' : ''}"><button type="button" class="op" data-u="${r.uid}"><span class="dt">${x ? `<b>${x.getDate()}</b><i>${x.toLocaleDateString(BTT_LOCALE, { month: 'short' })}</i>` : ic('cal')}</span><span class="nm"><b>${esc(r.name)}</b><small>${esc([d.group, d.time, tr("mg_dakika_2", total(d)), tr("calisma", n)].filter(Boolean).join(' · '))}</small></span></button><button type="button" class="ib" data-m="${r.uid}" aria-label="${tr("secenekleri", esc(r.name))}">${ic('more')}</button></div>`;
            })
            .join('')}</div>`
        : `<div class="emp">${L.q ? tr("aramana_uyan_seans_yok") : tr("henuz_seansin_yok_yeni_seans_ile")}</div>`);
    if (box._h === html && box._t === 'ses') return;
    box._h = html;
    box._t = 'ses';
    box.innerHTML = html;
    $$('[data-u]', box).forEach(b => (b.onclick = () => openSession(S.items.get(b.dataset.u))));
    $$('[data-m]', box).forEach(b => (b.onclick = () => sesMenu(S.items.get(b.dataset.m))));
  }
  const copySes = r => ST.create({ kind: 'session', name: ST.copyName(r.name), data: { ...T.clone(r.data), date: '' } });
  function sesMenu(r, inside) {
    menu(r.name, [
      !inside && ['open', tr("ac"), () => openSession(r)],
      r.data.parts.some(p => p.board) && ['play', tr("sunum_modu"), () => u.present(slides(norm(r.data)), 0)],
      ['book', tr("pdf_olarak_cikar"), () => out.sessionPdf({ name: r.name, d: norm(r.data), longDay, secName, data })],
      [
        'text',
        tr("adini_degistir"),
        () => ask(tr("seans_adi"), tr("ad"), r.name, n => (inside ? save({ name: n }) : ST.put(r.uid, { name: n }))),
      ],
      ['copy', tr("kopyasini_cikar"), () => copySes(r).then(() => toast(tr("kopya_olusturuldu_tarihini_secmeyi_unutma")))],
      [
        'del',
        tr("seansi_sil"),
        async () => {
          if (inside) {
            await V.chain;
            u.goBack();
          }
          u.trash(r);
        },
        true,
      ],
    ]);
  }
  const newSession = async () => {
    const g = S.me.groups || [],
      d = new Date();
    openSession(
      await ST.create({
        kind: 'session',
        name: tr("antrenman", d.toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long' })),
        data: { date: iso(d), time: '', group: g.length === 1 ? g[0].name : '', goal: '', notes: '', parts: [] },
      }),
    );
  };
  function pickSession(r) {
    const l = shownAll();
    menu(tr("hangi_seansa"), [
      ...l.slice(0, 20).map(s => ['cal', s.name + (s.data.date ? ' · ' + longDay(s.data.date) : ''), () => addTo(s, r)]),
      ['plus', tr("yeni_seans"), () => newSession().then(() => addPart('main', r, true))],
    ]);
  }
  const shownAll = () =>
    recs('session')
      .filter(r => !r.deleted)
      .sort(byDate);
  /** Sunum için tahtası olan çalışmalar, sırayla. */
  const slides = d =>
    SEC.flatMap(([k]) => d.parts.filter(p => p.sec === k && p.board)).map(p => ({
      id: p.board,
      name: p.title,
      sub: [secName(p.sec), tr("mg_dakika_2", int(p.min))].join(' · '),
      load: () => data(p.board),
    }));
  async function addTo(s, r) {
    const b = await toMine(r),
      d = norm(T.clone(s.data));
    d.parts.push(partOf(b, 'main'));
    await ST.put(s.uid, { data: d });
    toast(tr("seansa_eklendi"), tr("seansi_ac"), () => openSession(S.items.get(s.uid)));
  }

  function openSession(rec, ro) {
    if (!rec) return;
    closeSheet();
    V = { rec, d: norm(T.clone(rec.data)), ro: !!ro, chain: Promise.resolve(), y: 0 };
    if (!history.state || !history.state.se) history.pushState({ se: 1 }, '');
    render();
  }
  function close() {
    V = null;
    closeSheet();
    u.renderList();
  }
  function save(ex) {
    const v = V;
    if (v.ro) return;
    const d = T.clone(v.d);
    if (ex && ex.name) v.rec = { ...v.rec, name: ex.name };
    v.chain = v.chain
      .then(async () => {
        const r = await ST.put(v.rec.uid, { data: d, name: v.rec.name }, v.rec.lv);
        v.rec = r.rec;
        if (r.forked) {
          toast(tr("seans_baska_pencerede_de_degisti_senin"));
          if (V === v) head();
        }
      })
      .catch(() => toast(tr("cihaza_kaydedilemedi_telefonda_bos_yer_oldug")));
    head();
    parts();
  }
  function event(e) {
    const c = V.rec && S.items.get(V.rec.uid);
    head();
    if (e.uid === V.rec.uid && e.conflict && e.copy) {
      V.rec = e.copy;
      toast(tr("seans_baska_pencerede_de_degismis_senin"));
      head();
    } else if (e.uid === V.rec.uid && e.remote && c && c.lv !== V.rec.lv) {
      const v = V;
      v.chain = v.chain.then(() => {
        const n = S.items.get(v.rec.uid);
        if (V !== v || !n || n.lv === v.rec.lv || n.dirty) return;
        v.rec = n;
        v.d = norm(T.clone(n.data));
        if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) document.activeElement.blur();
        render();
      });
    } else if (e.uid && V.d.parts.some(p => p.board === e.uid)) parts();
  }
  function head() {
    const n = $('.lh h1');
    if (!n || !V) return;
    n.textContent = V.rec.name;
    const d = $('.lh .dot');
    if (d) {
      d.className = 'dot ' + window.bttSync.dot();
      d.title = u.stateText();
    }
  }
  function render() {
    const d = V.d,
      ro = V.ro,
      dis = ro ? 'disabled' : '',
      gs = [...new Set([...(S.me.groups || []).map(g => g.name), ...T.AGES])];
    app.innerHTML = `<div class="ls sv"><div class="lh"><div class="r"><button type="button" class="ib" data-bk aria-label="${tr("seans_listesine_don")}">${ic('back')}</button><h1></h1>${ro ? `<button type="button" class="ib" data-mr aria-label="${tr("seans_secenekleri")}">${ic('more')}</button>` : `<button type="button" class="ib" data-st aria-label="${tr("kayit_durumu")}"><i class="dot"></i></button><button type="button" class="ib" data-mn aria-label="${tr("seans_secenekleri")}">${ic('more')}</button>`}</div></div><div class="lb"><fieldset class="crd" ${dis}><div class="duo">${field(tr("tarih"), 'date', d.date, 'type="date"')}${field(tr("saat"), 'time', d.time, 'type="time"')}</div>${field(tr("yas_grubu"), 'group', d.group, `list="tk-gr" maxlength="60" placeholder="${tr("u12")}"`)}<datalist id="tk-gr">${gs.map(g => `<option value="${esc(g)}">`).join('')}</datalist>${field(tr("seansin_hedefi"), 'goal', d.goal, 'maxlength="300"')}${area(tr("genel_notlar"), 'notes', d.notes, 3000)}</fieldset><div data-parts></div></div></div>`;
    $('[data-bk]').onclick = u.goBack;
    if (ro)
      $('[data-mr]').onclick = () =>
        menu(V.rec.name, [
          [
            'play',
            tr("sunum_modu"),
            () => {
              const l = slides(V.d);
              l.length ? u.present(l, 0) : toast(tr("bu_seansta_tahta_yok"));
            },
          ],
          ['book', tr("pdf_olarak_cikar"), () => out.sessionPdf({ name: V.rec.name, d: V.d, longDay, secName, data })],
        ]);
    else {
      $('[data-st]').onclick = () => toast(u.stateText());
      $('[data-mn]').onclick = () => sesMenu({ ...V.rec, data: V.d }, true);
    }
    $$('.crd [data-k]').forEach(i => {
      i.oninput = () => {
        V.d[i.dataset.k] = i.value.trim();
        clearTimeout(V.tm);
        const v = V;
        V.tm = setTimeout(() => {
          if (V === v) save();
        }, 500);
      };
      i.onchange = () => {
        V.d[i.dataset.k] = i.value.trim();
        clearTimeout(V.tm);
        save();
      };
    });
    head();
    parts();
    scrollTo(0, V.y);
  }
  function parts() {
    const box = $('[data-parts]');
    if (!box || !V) return;
    const d = V.d,
      ro = V.ro;
    const lv = p => (S.items.get(p.board) || {}).lv || '',
      gone = p => p.board && !ro && (!S.items.has(p.board) || S.items.get(p.board).deleted);
    const html = `<div class="sum"><b>${tr("toplam_dk", total(d))}</b><span>${tr("calisma", d.parts.length)}</span></div>${SEC.map(([k, t]) => {
      const l = d.parts.filter(p => p.sec === k);
      return `<section class="sc"><header><h2>${t}</h2><span>${l.length ? tr("mg_dakika_2", l.reduce((a, p) => a + int(p.min), 0)) : ''}</span>${ro ? '' : `<button type="button" class="btn g" data-add="${k}" aria-label="${tr("calisma_ekle", t)}">${ic('plus')}${tr("ekle")}</button>`}</header>${l.map((p, i) => `<div class="pr"><button type="button" class="op" data-p="${p.id}">${p.board && !gone(p) ? `<canvas class="mt" data-c="${p.board}" data-l="${lv(p)}"></canvas>` : `<span class="mt no">${ic('pitch')}</span>`}<span class="nm"><b>${esc(p.title)}</b><small>${esc([tr("mg_dakika_2", int(p.min)), p.players && tr("oyuncu", p.players), p.area].filter(Boolean).join(' · '))}</small>${p.goal ? `<small>${esc(p.goal)}</small>` : ''}${gone(p) ? `<small class="wr">${tr("tahtasi_silinmis")}</small>` : ''}</span></button>${ro || l.length < 2 ? '' : `<span class="mv"><button type="button" class="ib" data-up="${p.id}" ${i ? '' : 'disabled'} aria-label="${tr("yukari", esc(p.title))}">${ic('up')}</button><button type="button" class="ib" data-dn="${p.id}" ${i < l.length - 1 ? '' : 'disabled'} aria-label="${tr("asagi", esc(p.title))}">${ic('down')}</button></span>`}</div>`).join('')}</section>`;
    }).join('')}`;
    if (box._h === html) return;
    box._h = html;
    box.innerHTML = html;
    $$('[data-c]', box).forEach(c => data(c.dataset.c).then(x => x && c.isConnected && thumb(c, x)));
    on(box, 'add', addMenu);
    on(box, 'p', id => partSheet(d.parts.find(p => p.id === id)));
    on(box, 'up', id => shift(id, -1));
    on(box, 'dn', id => shift(id, 1));
  }
  function shift(id, by) {
    const a = V.d.parts,
      i = a.findIndex(p => p.id === id);
    let j = i + by;
    while (a[j] && a[j].sec !== a[i].sec) j += by;
    if (!a[j]) return;
    [a[i], a[j]] = [a[j], a[i]];
    save();
  }
  const addPart = (sec, r, quiet) => {
    const p = partOf(r, sec);
    V.d.parts.push(p);
    save();
    if (!quiet) partSheet(p);
  };
  const addMenu = sec =>
    menu(secName(sec), [
      ['pitch', tr("tahtalarimdan_sec"), () => pickBoard(r => addPart(sec, r))],
      ['book', tr("kutuphaneden_sec"), () => pickDrill(r => addPart(sec, r))],
      [
        'draw',
        tr("yeni_tahta_ciz"),
        () =>
          u.newSheet(r => {
            addPart(sec, r, true);
            openBoard(r.uid);
          }),
      ],
      ['text', tr("tahtasiz_ekle"), () => addPart(sec, null)],
    ]);
  /** Tahta seansın üstünde açılır; geri dönünce seans kaldığı yerden sürer. */
  function openBoard(uid) {
    V.y = scrollY;
    const r = S.items.get(uid);
    if (r && !V.ro) return u.openEditor(r);
    ST.fetchOther(uid)
      .then(x => {
        if (!x) throw new Error(tr("tahta_bulunamadi"));
        u.openEditor(x, true);
      })
      .catch(fail);
  }
  function partSheet(p) {
    const ro = V.ro,
      ok = p.board && (ro || (S.items.has(p.board) && !S.items.get(p.board).deleted));
    let sec = p.sec;
    const s = sheet(
      ro ? p.title : tr("calisma_2"),
      `${ok ? `<button type="button" class="btn" data-open style="width:100%">${ic('pitch')} ${tr("tahtayi_ac")}</button>` : ''}<fieldset ${ro ? 'disabled' : ''}>${field(tr("baslik"), 'title', p.title, 'maxlength="120"')}<h4>${tr("bolum")}</h4>${seg('sec', SEC, sec)}<div class="tri">${field(tr("sure_dk"), 'min', p.min, 'inputmode="numeric" maxlength="3"')}${field(tr("oyuncu_sayisi"), 'players', p.players, 'maxlength="20" placeholder="12"')}${field(tr("alan_olcusu"), 'area', p.area, `maxlength="40" placeholder="${tr("30_x_20_m")}"`)}</div>${field(tr("hedef"), 'goal', p.goal, 'maxlength="300"')}${area(tr("kocluk_notlari"), 'notes', p.notes, 3000)}</fieldset>${ro ? '' : `<button type="button" class="mi" data-chg>${ic('swap')}<span>${ok ? tr("tahtayi_degistir") : tr("tahta_bagla")}</span></button><button type="button" class="mi d" data-del>${ic('del')}<span>${tr("seanstan_cikar")}</span></button>`}`,
      ro
        ? {}
        : {
            footer: `<button type="button" class="btn g" data-x>${tr("uy_vazgec")}</button><button type="button" class="btn" data-ok>${tr("kaydet")}</button>`,
          },
    );
    const read = () => {
      $$('[data-k]', s).forEach(i => {
        p[i.dataset.k] = i.value.trim();
      });
      p.min = int(p.min);
      p.title = p.title || secName(sec);
      p.sec = sec;
    };
    on(s, 'sec', (v, b) => {
      sec = v;
      $$('[data-sec]', s).forEach(x => x.classList.toggle('on', x === b));
    });
    const q = $('[data-open]', s);
    if (q)
      q.onclick = () => {
        if (!ro) {
          read();
          save();
        }
        closeSheet();
        openBoard(p.board);
      };
    if (ro) return;
    $('[data-ok]', s).onclick = () => {
      read();
      closeSheet();
      save();
    };
    $('[data-chg]', s).onclick = () => {
      read();
      save();
      pickBoard(r => {
        p.board = r.uid;
        save();
      });
    };
    $('[data-del]', s).onclick = () => {
      const i = V.d.parts.indexOf(p);
      closeSheet();
      V.d.parts.splice(i, 1);
      save();
      toast(tr("seanstan_cikarildi"), tr("geri_al"), () => {
        if (!V) return;
        V.d.parts.splice(i, 0, p);
        save();
      });
    };
  }
  /** Kütüphaneyi hazır çalışmalarla açar; konu ve yaş verilirse süzer. */
  function showReady(topic = '', age = '') {
    Object.assign(F, { src: 'hazir', topic, age, n: '' });
    L.q = '';
    L.tab = 'lib';
    u.renderList();
  }
  return {
    showReady,
    partOf,
    shown,
    cardText,
    filters,
    filtered,
    bindFilters,
    data,
    openDrill,
    drillMenu,
    publish,
    addToLib,
    metaSheet,
    newSession,
    openSession,
    fillSessions,
    open: () => !!V,
    slides: () => V && slides(V.d),
    render,
    close,
    event,
  };
};
