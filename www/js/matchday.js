/* Bulut Taktik Tahtam: maç günü ekranı (süre, skor, goller, kartlar, oyuncu değişikliği, maç raporu). Hesaplar match.js içindedir. */
window.bttMatchDay = u => {
  'use strict';
  const { T, ST, S, L, $, $$, esc, ic, toast, sheet, closeSheet, menu, ask, confirmBox, fail, seg, on, app, recs, out } = u, M = T.MATCH;
  const field = (l, k, v, a = '') => `<label class="fd"><span>${l}</span><input data-k="${k}" value="${esc(v || '')}" ${a}></label>`, read = (s, o) => { $$('[data-k]', s).forEach(i => { o[i.dataset.k] = i.value.trim(); }); return o; };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, day = d => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const pn = p => p ? [p.no, p.name || (p.no ? '' : tr("oyuncu_2"))].filter(x => x !== null && x !== '').join(' ') || tr("oyuncu_2") : '', us = () => S.club ? S.club.name : tr("bizim_takim");
  const halfName = (m, h) => h >= m.n ? tr("mg_uzatma", h - m.n + 1) : m.n === 1 ? tr("mg_mac") : m.n === 2 ? tr("mg_yari", h + 1) : tr("mg_devre", h + 1);
  const phaseText = m => ({ wait: tr("mg_baslamadi"), live: halfName(m, M.cur(m)), pause: tr("mg_durdu", halfName(m, M.cur(m))), break: tr("mg_devre_arasi", halfName(m, M.cur(m))), done: tr("mg_bitti") })[M.phase(m)];
  const nameOf = m => tr("mg_adi", m.opp || tr("rakip")), sides = m => { const s = M.score(m), a = [us(), s.a, 'a'], b = [m.opp || tr("rakip"), s.b, 'b']; return m.away ? [b, a] : [a, b]; }, scoreText = m => sides(m).map(x => x[1]).join(' - ');
  let V = null, tick = 0, lock = null; // V: { rec, m, chain }

  // ================= LİSTE =================
  const rows = () => recs('match').filter(r => !r.deleted), isLive = r => ['live', 'pause', 'break'].includes(M.phase(M.norm(r.data)));
  function shown() { const q = L.q.toLocaleLowerCase(BTT_LC), k = r => r.data.date || '9999'; return rows().filter(r => !q || [r.name, r.data.opp, r.data.title, r.data.place].join(' ').toLocaleLowerCase(BTT_LC).includes(q)).sort((a, b) => isLive(b) - isLive(a) || (k(a) < k(b) ? 1 : k(a) > k(b) ? -1 : b.updated - a.updated)); }
  function fill(box, l) {
    const html = (rows().some(r => M.norm(r.data).per.length) ? `<button type="button" class="ch" data-season>${ic('list')}${tr("mg_sezon")}</button>` : '') + (l.length ? `<div class="sl">${l.map(r => { const m = M.norm(r.data), x = day(m.date), ph = M.phase(m); return `<div class="se ${ph === 'done' ? 'old' : ''}"><button type="button" class="op" data-u="${r.uid}"><span class="dt">${x ? `<b>${x.getDate()}</b><i>${x.toLocaleDateString(BTT_LOCALE, { month: 'short' })}</i>` : ic('whistle')}</span><span class="nm"><b>${esc(r.name)}</b><small>${esc([ph === 'wait' ? '' : phaseText(m), m.title, ph === 'wait' ? m.time : '', m.place].filter(Boolean).join(' · ') || tr("mg_baslamadi"))}</small></span>${ph === 'wait' ? '' : `<span class="sco ${isLive(r) ? 'on' : ''}">${scoreText(m)}</span>`}</button><button type="button" class="ib" data-m="${r.uid}" aria-label="${tr("secenekleri", esc(r.name))}">${ic('more')}</button></div>`; }).join('')}</div>` : `<div class="emp">${L.q ? tr("mg_aranan_yok") : tr("mg_bos")}</div>`);
    if (box._h === html && box._t === 'mac') return; box._h = html; box._t = 'mac'; box.innerHTML = html;
    on(box, 'u', x => openMatch(S.items.get(x))); on(box, 'm', x => recMenu(S.items.get(x))); const b = $('[data-season]', box); if (b) b.onclick = seasonSheet;
  }
  /** Süren maç, hangi sekmede olunursa olunsun listenin üstünde durur. */
  const liveBar = () => { const r = rows().find(isLive); if (!r || L.tab === 'mac') return ''; const m = M.norm(r.data); return `<button type="button" class="lvb" data-live="${r.uid}"><i></i><span><b>${esc(sides(m).map(x => x[0]).join(' - '))}</b><small>${esc(phaseText(m))}</small></span><b class="sco on">${scoreText(m)}</b></button>`; };
  const bindBar = box => on(box, 'live', x => openMatch(S.items.get(x)));
  function recMenu(r, inside) {
    const m = inside ? V.m : M.norm(r.data), started = m.per.length;
    menu(r.name, [!inside && ['open', tr("ac"), () => openMatch(r)], ['pitch', tr("mg_tahta"), () => board(r, m)], started && ['img', tr("mg_rapor"), () => out.matchReport(m, reportData(m))], started && M.score(m).a > 0 && ['cube', tr("mg_ozet"), () => summary(r, m, inside)], ['edit', tr("mg_bilgiler"), () => infoSheet(m, o => inside ? (Object.assign(V.m, o), V.rec = { ...V.rec, name: nameOf(V.m) }, save(), draw()) : ST.put(r.uid, { name: nameOf({ ...m, ...o }), data: { ...m, ...o } }).catch(fail))],
      inside && started && !m.done && ['clock', tr("mg_saat_duzelt"), clockSheet], m.done && ['restore', tr("mg_yeniden_ac"), () => { if (inside) { M.reopen(V.m); save(); draw(); } else { const x = T.clone(m); M.reopen(x); ST.put(r.uid, { data: x }).then(z => openMatch(z.rec)).catch(fail); } }],
      ['del', tr("mg_sil"), async () => { if (inside) { await V.chain; u.goBack(); } u.trash(r); }, true]]);
  }
  /** 3D maç özeti; golün canlandırması ve sevinci maç kaydında saklanır. */
  function summary(r, m, inside) { const b = S.items.get(m.board); u.ozet({ m, teams: b && b.data ? b.data.teams : null, save: () => inside && V && V.m === m ? save() : ST.put(r.uid, { data: T.clone(m) }).catch(fail) }); }
  function seasonSheet() {
    const l = M.season(rows().map(r => M.norm(r.data)));
    sheet(tr("mg_sezon"), l.length ? `<div class="tb"><table><thead><tr><th>${tr("oyuncu_2")}</th><th>${tr("mg_mac")}</th><th>${tr("mg_dk")}</th><th>${tr("mg_gol")}</th><th>${tr("mg_asist")}</th><th>${tr("mg_kart")}</th></tr></thead><tbody>${l.map(p => `<tr><td>${esc(p.name)}</td><td>${p.m}</td><td>${M.mins(p.sec)}</td><td>${p.goal || ''}</td><td>${p.as || ''}</td><td>${[p.y && `<i class="kt y"></i>${p.y}`, p.red && `<i class="kt r"></i>${p.red}`].filter(Boolean).join(' ')}</td></tr>`).join('')}</tbody></table></div><p class="note">${tr("mg_sezon_notu")}</p>` : `<p class="note">${tr("mg_sezon_bos")}</p>`);
  }

  // ================= YENİ MAÇ =================
  const LENS = [15, 20, 25, 30, 35, 40, 45], lenUi = m => `<h4>${tr("mg_oneri_araligi")}</h4>${seg('dg', [[0, tr("mg_oneri_yok")], ...[5, 8, 10, 15].map(x => [x, tr("mg_dakika_2", x)])], m.gap || 0)}<h4>${tr("mg_kac_devre")}</h4>${seg('dn', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], m.n)}<h4>${tr("mg_devre_dk")}</h4>${seg('dl', LENS.map(x => [x, x]), m.len)}<h4>${tr("mg_ev")}</h4>${seg('aw', [['', tr("mg_ic")], ['1', tr("mg_dis")]], m.away ? '1' : '')}`;
  const bindLen = (s, o) => { for (const [n, f] of [['dg', v => { o.gap = +v; }], ['dn', v => { o.n = +v; }], ['dl', v => { o.len = +v; }], ['aw', v => { o.away = !!v; }]]) on(s, n, (v, b) => { f(v); $$(`[data-${n}]`, s).forEach(x => x.classList.toggle('on', x === b)); }); };
  const infoUi = m => `${field(tr("rakip"), 'opp', m.opp, 'maxlength="60"')}<div class="duo">${field(tr("tarih"), 'date', m.date, 'type="date"')}${field(tr("saat"), 'time', m.time, 'type="time"')}</div>${field(tr("saha"), 'place', m.place, 'maxlength="80"')}${field(tr("baslik"), 'title', m.title, `maxlength="60" placeholder="${tr("u13_ligi_5_hafta")}"`)}`;
  function infoSheet(m, done, btn = tr("kaydet")) {
    const o = { n: m.n, len: m.len, away: m.away, gap: m.gap || 0 }, s = sheet(tr("mg_bilgiler"), infoUi(m) + lenUi(m), { footer: `<button type="button" class="btn g" data-x>${tr("vazgec")}</button><button type="button" class="btn" data-ok>${btn}</button>` }); bindLen(s, o);
    $('[data-ok]', s).onclick = () => { read(s, o); if (!o.opp) { toast(tr("rakibi_yaz")); return $('[data-k=opp]', s).focus(); } closeSheet(); done(o); };
  }
  /** Yeni maç: kadro bir tahtadan ya da kadro grubundan gelir. */
  function newMatch() {
    const gs = ST.groups().filter(g => g.players.length), bs = recs('board').filter(r => !r.deleted && !r.tpl && r.data.items.some(i => i.t === 'p' && i.team === 'a')).sort(u.byDate).slice(0, 12);
    if (!gs.length && !bs.length) return toast(tr("mg_kadro_yok"));
    menu(tr("mg_kadro_nereden"), [...gs.map(g => ['squad', tr("mg_gruptan", g.name), () => pickSquad(g)]), ...bs.map(r => ['pitch', tr("mg_tahtadan", r.name), () => fromBoard(r.data)])]);
  }
  const blank = o => { const l = rows().sort(u.byDate)[0], p = l ? M.norm(l.data) : null; return M.norm({ date: iso(new Date()), len: p ? p.len : 45, n: p ? p.n : 2, gap: p ? p.gap : 0, ...o }); };
  function fromBoard(doc) {
    const x = T.normalize(T.clone(doc)); T.setFrame(x, 0); const mt = x.match || {}, m = blank({ ...mt, date: mt.date || iso(new Date()), opp: mt.opp || (x.teams.b.name === tr("rakip") ? '' : x.teams.b.name), sq: M.squadOf(x) }); if (!m.sq.length) return toast(tr("mg_tahtada_oyuncu_yok"));
    infoSheet(m, o => make(Object.assign(m, o), x), tr("mg_olustur"));
  }
  function pickSquad(g) {
    const st = new Map(), all = g.players.slice().sort((a, b) => (a.no ?? 999) - (b.no ?? 999)); let n = 11; const sizes = T.FORMS.map(f => T.sizeOf(f[1][0])).filter((x, i, a) => a.indexOf(x) === i);
    if (all.length < 11) n = sizes.filter(x => x <= all.length)[0] || sizes[sizes.length - 1]; const gk = all.find(p => p.pos === 'goalkeeper'); [...(gk ? [gk] : []), ...all.filter(p => p !== gk)].forEach((p, i) => st.set(p.id, i < n ? 1 : 2)); // 1 ilk kadro, 2 yedek, 0 yok
    const count = v => all.filter(p => st.get(p.id) === v).length, s = sheet(tr("mg_kadro"), `<p class="note">${tr("mg_kadro_notu")}</p><div class="sum" data-sum></div>${all.map(p => `<div class="pl"><span class="av">${esc(p.no ?? '')}</span><span class="n"><b>${esc(p.name)}</b></span><button type="button" class="s" data-q="${p.id}:1">${tr("mg_ilk")}</button><button type="button" class="s" data-q="${p.id}:2">${tr("yedek_2")}</button></div>`).join('')}`, { footer: `<button type="button" class="btn g" data-x>${tr("vazgec")}</button><button type="button" class="btn" data-ok>${tr("mg_devam")}</button>` });
    const mark = () => { $$('[data-q]', s).forEach(b => { const i = b.dataset.q.lastIndexOf(':'); const v = st.get(all.find(p => String(p.id) === b.dataset.q.slice(0, i)).id) === +b.dataset.q.slice(i + 1); b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); }); $('[data-sum]', s).innerHTML = `<b>${tr("mg_ilk_say", count(1))}</b><span>${tr("mg_yedek_say", count(2))}</span>`; };
    on(s, 'q', v => { const i = v.lastIndexOf(':'), p = all.find(x => String(x.id) === v.slice(0, i)), k = +v.slice(i + 1); st.set(p.id, st.get(p.id) === k ? 0 : k); mark(); }); mark();
    $('[data-ok]', s).onclick = () => {
      const a = all.filter(p => st.get(p.id) === 1), b = all.filter(p => st.get(p.id) === 2); if (!a.length || a.length > 11) return toast(tr("mg_en_cok_11")); const k = sizes.filter(x => x >= a.length).pop(), forms = T.FORMS.find(f => T.sizeOf(f[1][0]) === k)[1], d = T.newDoc({ type: k === 5 ? 'futsal' : 'full', orient: innerWidth > innerHeight ? 'h' : 'v' });
      T.applyFormation(d, 'a', forms[0], 'half'); for (const p of [...a.filter(x => x.pos === 'goalkeeper'), ...a.filter(x => x.pos !== 'goalkeeper')]) T.placePlayer(d, 'a', p); d.items = d.items.filter(i => i.t !== 'p' || i.name);
      for (const p of b) { const q = T.person({ ...p, pid: p.id, role: T.POS_ROLE[p.pos] }); d.bench.a.push(q); T.giveNo(d, 'a', q, p.no); } const m = blank({ sq: M.squadOf(d) }); infoSheet(m, o => make(Object.assign(m, o), d), tr("mg_olustur"));
    };
  }
  /** Maç, kadronun geldiği tahtanın kopyasıyla açılır; asıl tahta değişmez. */
  async function make(m, doc) {
    try { doc.teams.b.name = m.opp; const c = T.cleanMatch(m); if (c) doc.match = c; const b = await ST.create({ name: nameOf(m), data: doc }); m.board = b.uid; const r = await ST.create({ kind: 'match', name: nameOf(m), data: m }); u.leave(); L.tab = 'mac'; openMatch(r); } catch (e) { fail(e); }
  }
  function board(r, m) { const b = S.items.get(m.board); if (!b || b.deleted) return toast(tr("tahta_bulunamadi")); if (V) V.y = scrollY; (V ? V.chain : Promise.resolve()).then(() => u.openEditor(S.items.get(m.board))); }

  // ================= MAÇ EKRANI =================
  function openMatch(rec) { if (!rec) return; closeSheet(); V = { rec, m: M.norm(T.clone(rec.data)), chain: Promise.resolve(), y: 0, shown: new Set() }; if (!history.state || !history.state.se) history.pushState({ se: 1 }, ''); render(); }
  function close() { V = null; clearInterval(tick); awake(); closeSheet(); u.renderList(); }
  /** Maç sürerken ekran kendiliğinden kapanmaz. */
  async function awake() { const want = !!(V && M.live(V.m)) && !document.hidden; if (want && !lock && navigator.wakeLock) { try { const l = lock = await navigator.wakeLock.request('screen'); l.addEventListener('release', () => { if (lock === l) lock = null; }); if (!V || !M.live(V.m)) awake(); } catch (_) { lock = null; } } else if (!want && lock) { const l = lock; lock = null; l.release().catch(() => {}); } }
  document.addEventListener('visibilitychange', () => { awake(); if (V) time(); });
  function save(line) {
    const v = V, d = T.clone(v.m), name = v.rec.name;
    v.chain = v.chain.then(async () => {
      const b = line && S.items.get(d.board), x = b && !b.deleted ? T.normalize(T.clone(b.data)) : null; let ch = false; if (x) { T.setFrame(x, 0); ch = M.lineup(x, d); d.sq.forEach(p => { const q = v.m.sq.find(y => y.id === p.id); if (!q) return; if (p.xy) q.xy = p.xy; else delete q.xy; }); }
      const r = await ST.put(v.rec.uid, { data: d, name }, v.rec.lv); v.rec = r.rec; if (r.forked) toast(tr("mg_iki_yerde")); if (ch) { T.syncFrames(x); await ST.put(b.uid, { data: x }); }
    }).catch(() => toast(tr("cihaza_kaydedilemedi_telefonda_bos_yer_oldug")));
    awake();
  }
  function event(e) {
    const d = $('.lh .dot'); if (d) d.className = 'dot ' + window.bttSync.dot(); const c = S.items.get(V.rec.uid);
    if (e.uid === V.rec.uid && e.remote && c && c.lv !== V.rec.lv) { const v = V; v.chain = v.chain.then(() => { const n = S.items.get(v.rec.uid); if (V !== v || !n || n.lv === v.rec.lv) return; v.rec = n; v.m = M.norm(T.clone(n.data)); render(); }); }
  }
  function render() {
    app.innerHTML = `<div class="ls sv mg"><div class="lh"><div class="r"><button type="button" class="ib" data-bk aria-label="${tr("mg_listeye_don")}">${ic('back')}</button><h1></h1><button type="button" class="ib" data-st aria-label="${tr("kayit_durumu")}"><i class="dot ${window.bttSync.dot()}"></i></button><button type="button" class="ib" data-mn aria-label="${tr("secenekleri", tr("mg_mac"))}">${ic('more')}</button></div></div><div class="lb"><div data-top></div><div data-body></div></div></div>`;
    $('[data-bk]').onclick = u.goBack; $('[data-st]').onclick = () => toast(u.stateText()); $('[data-mn]').onclick = () => recMenu(V.rec, true); clearInterval(tick); tick = setInterval(time, 500); draw(); awake(); scrollTo(0, V.y);
  }
  /** Saat ve oynanan dakikalar; ekranın kalanına dokunmaz. */
  function time() {
    if (!V) return; const el = $('.mg .ckt'); if (!el) return; const m = V.m, h = M.cur(m), s = M.secs(m, h), L0 = M.span(m, h) * 60, over = h >= 0 && s >= L0; el.textContent = M.clock(over ? L0 : s); const x = $('.mg .ov2'); x.textContent = over ? '+' + M.clock(s - L0) : ''; el.parentNode.classList.toggle('over', over);
    if (over && M.live(m) && !V.shown.has(h)) { V.shown.add(h); if (s - L0 < 5) { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); toast(tr("mg_sure_doldu", halfName(m, h))); } }
    advice(m); const st = M.stats(m); $$('[data-min]').forEach(e => { const t = tr("mg_dakika", M.mins((st.get(e.dataset.min) || { sec: 0 }).sec)); if (e.textContent !== t) e.textContent = t; });
  }
  /** Değişiklik önerisi: süre ilerledikçe yenilenir, vakti gelince telefon bir kez titrer. */
  function advice(m) {
    const box = $('[data-sug]'); if (!box) return; const x = M.suggest(m), k = x ? [x.out, x.in, x.due].join() : ''; if (box.dataset.k === k) return; box.dataset.k = k; const p = id => esc(pn(m.sq.find(q => q.id === id)));
    box.innerHTML = x ? `<div class="sug ${x.due ? 'due' : ''}"><span><small>${tr(x.due ? "mg_oneri_vakti" : "mg_oneri")}</small><b>${tr("mg_oneri_metin", p(x.out), p(x.in))}</b></span><button type="button" class="btn" data-c="oneri">${tr("mg_uygula")}</button></div>` : ''; const b = $('[data-c]', box); if (b) b.onclick = () => act('oneri'); if (x && x.due && navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  const EV = { goal: 'ball', own: 'ball', yellow: 'kart', y2: 'kart', red: 'kart', sub: 'swap', note: 'note' };
  function evText(m, e) {
    const p = pn(m.sq.find(x => x.id === e.p)), q = pn(m.sq.find(x => x.id === e.q)), opp = m.opp || tr("rakip");
    if (e.k === 'goal') return [tr("mg_gol"), e.t === 'b' ? opp : [p || us(), q && tr("mg_asistli", q)].filter(Boolean).join(' · ')]; if (e.k === 'own') return [tr("mg_kk"), e.t === 'b' ? opp : p || us()]; if (e.k === 'sub') return [tr("mg_degisiklik"), tr("mg_girdi_cikti", q, p)]; if (e.k === 'note') return [tr("mg_not"), e.n || ''];
    return [{ yellow: tr("mg_sari"), y2: tr("mg_ikinci_sari"), red: tr("mg_kirmizi") }[e.k], [e.t === 'b' ? opp : p || us(), e.n].filter(Boolean).join(' · ')];
  }
  const marks = o => [o.goal && `<i class="gl">${ic('ball')}${o.goal > 1 ? o.goal : ''}</i>`, o.y && !o.red && '<i class="kt y"></i>', o.red && '<i class="kt r"></i>'].filter(Boolean).join('');
  function draw() {
    if (!V || !$('[data-top]')) return; const m = V.m, ph = M.phase(m), h = M.cur(m), st = M.stats(m), run = ph !== 'wait', b = (k, i, t, c = '') => `<button type="button" class="btn ${c}" data-c="${k}">${ic(i)}${t}</button>`; $('.lh h1').textContent = V.rec.name;
    const main = { wait: b('start', 'whistle', tr("mg_baslat")), live: b('pause', 'pause', tr("mg_duraklat"), 'g') + b('end', 'whistle', tr("mg_devreyi_bitir")), pause: b('start', 'play', tr("mg_surdur")) + b('end', 'whistle', tr("mg_devreyi_bitir"), 'g'), break: h + 1 < m.n ? b('start', 'whistle', tr("mg_devreyi_baslat", halfName(m, h + 1))) + b('finish', 'all', tr("mg_maci_bitir"), 'g') : b('finish', 'all', tr("mg_maci_bitir")) + (m.per.length < 8 ? b('start', 'plus', tr("mg_uzat"), 'g') : ''), done: b('report', 'img', tr("mg_rapor")) + (M.score(m).a ? b('film', 'cube', tr("mg_ozet"), 'g') : '') + b('board', 'pitch', tr("mg_tahta"), 'g') }[ph];
    $('[data-top]').innerHTML = `<div class="skr"><div class="skt">${sides(m).map(([n, g]) => `<span><small>${esc(n)}</small><b>${g}</b></span>`).join('<em>-</em>')}</div><div class="ckw" ${m.done ? 'hidden' : ''}><b class="ckt"></b><i class="ov2"></i></div><p>${esc(phaseText(m))}</p><div class="ctl">${main}</div></div><div data-sug></div>${!run || m.done ? '' : `<div class="kg ac">${[['goal:a', 'ball', tr("mg_gol_biz")], ['goal:b', 'ball', tr("mg_gol_rakip")], ['sub', 'swap', tr("mg_degisiklik")], ['card', 'kart', tr("mg_kart")], ['note', 'note', tr("mg_not")], ['board', 'pitch', tr("mg_tahta")]].map(([k, i, t]) => `<button type="button" data-c="${k}">${ic(i)}${t}</button>`).join('')}</div>`}`;
    const row = p => { const o = st.get(p.id); return `<div class="pl"><span class="av">${esc(p.no ?? '')}</span><button type="button" class="n" data-p="${p.id}"><b>${esc(p.name || tr("oyuncu_2"))}</b></button><span class="mks">${marks(o)}</span>${run ? `<span class="mn" data-min="${p.id}"></span>` : ''}</div>`; };
    const inn = m.sq.filter(p => st.get(p.id).on), ben = m.sq.filter(p => !st.get(p.id).on), ev = M.sorted(m).reverse(), box = (t, n, h0) => `<section class="sc"><header><h2>${t}</h2><span>${n}</span></header>${h0}</section>`;
    $('[data-body]').innerHTML = (run ? box(tr("mg_olaylar"), ev.length || '', ev.length ? `<div class="crd">${ev.map(e => { const [t, x] = evText(m, e); return `<button type="button" class="evr" data-e="${e.id}"><b>${M.minute(m, e.h, e.s)}'</b><i class="e-${e.k}">${ic(EV[e.k])}</i><span><b>${esc(t)}</b><small>${esc(x)}</small></span></button>`; }).join('')}</div>` : `<p class="note">${tr("mg_olay_yok")}</p>`) : `<p class="note">${tr("mg_kadro_degis")}</p>`) + box(run ? tr("mg_sahada") : tr("mg_ilk_kadro"), inn.length, `<div class="crd">${inn.map(row).join('')}</div>`) + (ben.length ? box(tr("yedekler"), ben.length, `<div class="crd">${ben.map(row).join('')}</div>`) : '');
    $$('.mg [data-c]').forEach(x => x.onclick = () => act(x.dataset.c)); $$('.mg [data-p]').forEach(x => x.onclick = () => playerMenu(m.sq.find(p => p.id === x.dataset.p))); $$('.mg [data-e]').forEach(x => x.onclick = () => editEvent(m.ev.find(e => e.id === x.dataset.e))); time();
  }

  // ---------- Olay girişi ----------
  function act(k) {
    const m = V.m; if (k === 'start') { M.start(m); save(); return draw(); } if (k === 'pause') { M.pause(m); save(); return draw(); }
    if (k === 'end') return confirmBox(tr("mg_devreyi_bitir"), tr("mg_devre_bitsin", halfName(m, M.cur(m))), tr("mg_bitir"), () => { M.endHalf(m); save(); draw(); });
    if (k === 'finish') return confirmBox(tr("mg_maci_bitir"), tr("mg_mac_bitsin", scoreText(m)), tr("mg_bitir"), () => { M.finish(m); save(); draw(); scrollTo(0, 0); });
    const t = M.at(m); if (k === 'goal:a') return goal(t); if (k === 'goal:b') return add({ k: 'goal', t: 'b', ...t }); if (k === 'sub') return sub(t); if (k === 'card') return card(t); if (k === 'board') return board(V.rec, m); if (k === 'film') return summary(V.rec, m, true); if (k === 'oneri') { const x = M.suggest(m); return x && add({ k: 'sub', t: 'a', p: x.out, q: x.in, ...t }); } if (k === 'report') return out.matchReport(m, reportData(m));
    if (k === 'note') return ask(tr("mg_not"), tr("mg_not_yaz"), '', n => add({ k: 'note', t: 'a', n, ...t }), { max: 200, area: true });
  }
  /** Olayı yazar. Dakika, düğmeye ilk basıldığı andır; oyuncu seçerken geçen süre eklenmez. */
  function add(e) {
    const v = V; e = { id: T.iid(), ...e }; v.m.ev.push(e); const line = ['sub', 'red', 'y2'].includes(e.k); save(line); draw(); const x = evText(v.m, e);
    toast(`${M.minute(v.m, e.h, e.s)}' ${x[0]}${x[1] ? ': ' + x[1] : ''}`, tr("geri_al"), () => { if (V !== v) return; v.m.ev = v.m.ev.filter(y => y.id !== e.id); save(line); draw(); });
  }
  const nowOn = () => { const st = M.stats(V.m); return V.m.sq.filter(p => st.get(p.id).on); }, canIn = () => { const st = M.stats(V.m); return V.m.sq.filter(p => !st.get(p.id).on && !st.get(p.id).red); };
  /** Oyuncu seçme penceresi: büyük düğmeler, numara ve isim. extra: [[anahtar, yazı]]. */
  function pick(title, list, done, extra = [], sub = '') {
    const st = M.stats(V.m), s = sheet(title, `${sub ? `<p class="note">${esc(sub)}</p>` : ''}${extra.length ? `<div class="cx">${extra.map(([k, t]) => `<button type="button" class="ch" data-x2="${k}">${esc(t)}</button>`).join('')}</div>` : ''}<div class="pgr">${list.map(p => `<button type="button" data-pp="${p.id}"><b>${esc(p.no ?? '-')}</b><span>${esc(p.name || tr("oyuncu_2"))}</span><small>${tr("mg_dakika", M.mins(st.get(p.id).sec))}</small></button>`).join('')}</div>`);
    on(s, 'pp', id => { closeSheet(); done(id); }); on(s, 'x2', k => { closeSheet(); done(null, k); });
  }
  function goal(t, who) {
    const asist = p => pick(tr("mg_asist_kim"), nowOn().filter(x => x.id !== p), q => add({ k: 'goal', t: 'a', p, ...(q ? { q } : {}), ...t }), [['no', tr("mg_asist_yok")]], pn(V.m.sq.find(x => x.id === p))); if (who) return asist(who);
    pick(tr("mg_gol_kim"), nowOn(), (p, k) => p ? asist(p) : add({ k: k === 'own' ? 'own' : 'goal', t: k === 'own' ? 'b' : 'a', ...t }), [['own', tr("mg_rakip_kk")], ['bil', tr("mg_bilinmiyor")]]);
  }
  function sub(t, o, i) {
    if (!canIn().length) return toast(tr("mg_yedek_yok")); if (!o) return pick(tr("mg_kim_cikiyor"), nowOn(), p => sub(t, p, i)); if (!i) return pick(tr("mg_kim_giriyor"), canIn(), q => sub(t, o, q), [], tr("mg_cikan", pn(V.m.sq.find(x => x.id === o)))); add({ k: 'sub', t: 'a', p: o, q: i, ...t });
  }
  function card(t) { menu(tr("mg_kart"), [['kart', tr("mg_bize_sari"), () => pick(tr("mg_sari"), V.m.sq, p => booked(p, t))], ['kart', tr("mg_bize_kirmizi"), () => pick(tr("mg_kirmizi"), V.m.sq, p => add({ k: 'red', t: 'a', p, ...t }))], ['kart', tr("mg_rakibe_sari"), () => add({ k: 'yellow', t: 'b', ...t })], ['kart', tr("mg_rakibe_kirmizi"), () => add({ k: 'red', t: 'b', ...t })]]); }
  const booked = (p, t) => { const o = M.stats(V.m).get(p); if (o.red) return toast(tr("mg_zaten_atildi")); add({ k: o.y ? 'y2' : 'yellow', t: 'a', p, ...t }); };
  function playerMenu(p) {
    const m = V.m, o = M.stats(m).get(p.id); if (M.phase(m) === 'wait') return menu(pn(p), [[o.on ? 'bench' : 'open', o.on ? tr("mg_yedege_al") : tr("mg_ilk_al"), () => { if (p.s) delete p.s; else p.s = 1; save(true); draw(); }]]);
    if (m.done) return toast(tr("mg_bitti_duzelt")); const t = M.at(m); menu(pn(p), [o.on && ['ball', tr("mg_gol"), () => goal(t, p.id)], o.on && canIn().length && ['swap', tr("mg_oyundan_al"), () => sub(t, p.id)], !o.on && !o.red && ['swap', tr("mg_oyuna_al"), () => sub(t, null, p.id)], !o.red && ['kart', o.y ? tr("mg_ikinci_sari") : tr("mg_sari"), () => booked(p.id, t)], !o.red && ['kart', tr("mg_kirmizi"), () => add({ k: 'red', t: 'a', p: p.id, ...t })], o.on && ['ball', tr("mg_kk"), () => add({ k: 'own', t: 'a', p: p.id, ...t })], ['note', tr("mg_not"), () => ask(tr("mg_not"), tr("mg_not_yaz"), '', n => add({ k: 'note', t: 'a', n: pn(p) + ': ' + n, ...t }), { max: 150, area: true })]]);
  }
  function editEvent(e) {
    const m = V.m, line = ['sub', 'red', 'y2'].includes(e.k), sel = (l, k, v, no) => `<label class="fd"><span>${l}</span><select data-k="${k}">${no ? `<option value="">${no}</option>` : ''}${m.sq.map(p => `<option value="${p.id}" ${p.id === v ? 'selected' : ''}>${esc(pn(p))}</option>`).join('')}</select></label>`, our = e.t === 'a' && e.k !== 'note';
    const s = sheet(evText(m, e)[0], `${field(tr("mg_dk"), 'min', M.minute(m, e.h, e.s), 'inputmode="text" maxlength="6"')}${our ? e.k === 'sub' ? sel(tr("mg_cikan_2"), 'p', e.p) + sel(tr("mg_giren"), 'q', e.q) : sel(tr("oyuncu_2"), 'p', e.p, tr("mg_bilinmiyor")) + (e.k === 'goal' ? sel(tr("mg_asist"), 'q', e.q, tr("mg_asist_yok")) : '') : ''}${e.k === 'note' || !our ? `<label class="fd"><span>${tr("mg_not")}</span><textarea data-k="n" maxlength="200" style="min-height:80px">${esc(e.n || '')}</textarea></label>` : ''}<button type="button" class="mi d" data-del>${ic('del')}<span>${tr("mg_olayi_sil")}</span></button>`, { footer: `<button type="button" class="btn g" data-x>${tr("vazgec")}</button><button type="button" class="btn" data-ok>${tr("kaydet")}</button>` });
    $('[data-ok]', s).onclick = () => { const o = read(s, {}); if (o.min !== M.minute(m, e.h, e.s)) { const t = M.parse(m, o.min); if (!t) { toast(tr("mg_dakika_yanlis")); return $('[data-k=min]', s).focus(); } Object.assign(e, t); } if (e.k === 'sub' && o.p === o.q) return toast(tr("mg_ayni_oyuncu")); for (const k of ['p', 'q', 'n']) if (k in o) { if (o[k]) e[k] = o[k]; else delete e[k]; } if (e.q === e.p) delete e.q; closeSheet(); save(line); draw(); };
    $('[data-del]', s).onclick = () => { closeSheet(); const v = V; v.m.ev = v.m.ev.filter(x => x.id !== e.id); save(line); draw(); toast(tr("mg_olay_silindi"), tr("geri_al"), () => { if (V !== v) return; v.m.ev.push(e); save(line); draw(); }); };
  }
  function clockSheet() { const s = sheet(tr("mg_saat_duzelt"), `<p class="note">${tr("mg_saat_notu")}</p><div class="kg">${[-60, -10, 10, 60, 300].map(x => `<button type="button" data-by="${x}">${ic('clock')}${x > 0 ? '+' : '-'}${Math.abs(x) >= 60 ? tr("dk", Math.abs(x) / 60) : tr("mg_sn", Math.abs(x))}</button>`).join('')}</div>`); on(s, 'by', x => { if (!V) return; M.shift(V.m, +x); save(); time(); }); }
  /** Rapor görselinin satırları. */
  function reportData(m) {
    const st = M.stats(m), ev = M.sorted(m), g = t => ev.filter(e => (e.k === 'goal' && e.t === t) || (e.k === 'own' && e.t !== t)).map(e => `${M.minute(m, e.h, e.s)}'  ${e.k === 'own' ? tr("mg_kk") : e.t === 'b' ? tr("mg_gol") : pn(m.sq.find(p => p.id === e.p)) || tr("mg_gol")}${e.q ? ` (${pn(m.sq.find(p => p.id === e.q))})` : ''}`);
    return { us: us(), sides: sides(m), sub: M.phase(m) === 'done' ? tr("mg_bitti") : phaseText(m), goals: { a: g('a'), b: g('b') }, players: m.sq.map(p => ({ no: p.no, name: p.name || tr("oyuncu_2"), min: M.mins(st.get(p.id).sec), ...st.get(p.id) })).filter(p => p.used || p.y || p.red), subs: ev.filter(e => e.k === 'sub').map(e => `${M.minute(m, e.h, e.s)}'  ${tr("mg_girdi_cikti", pn(m.sq.find(p => p.id === e.q)), pn(m.sq.find(p => p.id === e.p)))}`) };
  }
  return { shown, fill, liveBar, bindBar, newMatch, fromBoard, openMatch, open: () => !!V, render, close, event };
};
