/* Hesaba yedekleme ve eşitleme. Uygulama her zaman önce cihaza yazar (store.js); burası cihazdaki kayıtları üyenin hesabıyla karşılaştırıp farkı gönderir ve getirir.
 *
 * Kuyruk yoktur: her kaydın sunucuyla en son aynı olduğu sürüm (lv) M.m içinde durur. Cihazdaki lv farklıysa kayıt gönderilir; kayıt cihazda yoksa silindiği bildirilir.
 * Bu yüzden internetsizken ya da uygulama kapanınca hiçbir değişiklik unutulmaz.
 * Aynı kayıt iki cihazda değiştiyse: farklı alanlar birleştirilir; aynı alan değiştiyse iki hâl de saklanır (kopya). Değişiklik, silmeden önce gelir.
 *
 * Kayıt anahtarları: i:<uid> tahta, maç, seans, klasör, çalışma, takım, sezon planı, yoklama, fotoğraf, ses; g:<id> kadro grubu; c:club kulüp bilgisi. */
(function (root) {
  'use strict';
  const T = root.bttCore, ST = root.bttStore, U = root.bttUye, S = ST.S, KEY = /^[a-z]:[A-Za-z0-9_-]{1,70}$/, CLUB = 'c:club', BATCH = 1500000;
  const fresh = () => ({ on: null, epoch: null, cursor: 0, done: false, last: 0, m: {}, clash: null, ord: {}, skip: {} });
  let M = fresh(), st = 'none', msg = '', left = 0, batch = BATCH, chain = Promise.resolve(), queued = false, timer = 0, dirtyAt = 0, tries = 0, ready = false;

  // ---------- Yardımcılar ----------
  /** Tahtaya bağlı dosya kaydı: içeriği hiç değişmez. */
  const media = r => r.kind === 'photo' || r.kind === 'audio';
  const str = v => JSON.stringify(v === undefined ? null : v);
  /** Kısa içerik özeti (değişti mi sorusu için; güvenlik amaçlı değildir). */
  function hash(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36); }
  const h = v => hash(str(v)), saveM = () => ST.kvSet('sync', M);
  const itemLv = r => r.lv || 'h' + h(r), itemBase = r => ({ n: r.name, f: r.folder || null, d: r.deleted ? 1 : 0, t: r.tpl ? 1 : 0, h: h(r.data) });
  const FIELDS = ['name', 'no', 'pos', 'photo'], playerBase = p => FIELDS.map(f => h(p[f])), groupBase = g => ({ n: g.name, p: Object.fromEntries(g.players.map(p => [p.id, playerBase(p)])) });
  const CF = ['name', 'logo', 'c1', 'c2'], clubBase = c => CF.map(f => h(c[f] || null)), clubLv = c => 'h' + hash(clubBase(c).join()), groupLv = g => 'h' + h(g);

  /** Cihazdaki bütün kayıtlar: anahtar → { lv, body(), base() }. */
  function local() {
    const o = new Map();
    for (const r of S.items.values()) o.set('i:' + r.uid, { lv: itemLv(r), kind: r.kind, body: () => str(r), base: () => itemBase(r) });
    for (const g of ST.groups()) o.set('g:' + g.id, { lv: groupLv(g), body: () => str({ o: M.ord[g.id], g }), base: () => groupBase(g) });
    if (S.club && !M.clash) o.set(CLUB, { lv: clubLv(S.club), body: () => str(S.club), base: () => clubBase(S.club) });
    for (const k of [...o.keys()]) if (!KEY.test(k)) o.delete(k);
    return o;
  }
  /** Gönderilecekler. Önce silinenler, sonra fotoğraflar (tahta gelmeden fotoğrafı orada olsun). */
  function changes(all) {
    const L = local(), out = [];
    for (const k in M.m) if (!L.has(k) && !(k === CLUB)) out.push({ k, del: true, z: 0 });
    for (const [k, r] of L) { const m = M.m[k]; if ((!m || m.lv !== r.lv) && (all || M.skip[k] !== r.lv)) out.push({ k, r, z: media(r) ? 1 : 2 }); }
    return out.sort((a, b) => a.z - b.z);
  }

  // ---------- Birleştirme ----------
  /** İki cihazda değişen kayıt. Dönen: 'remote' (sunucudaki yeterli), 'clash' (ikisi de saklanır) ya da birleşmiş kayıt. */
  function mergeItem(l, r, b) {
    const L = itemBase(l), R = itemBase(r); if (str(L) === str(R) || media(l)) return 'remote';
    if (!b) return 'clash';
    const lc = k => L[k] !== b[k], rc = k => R[k] !== b[k], both = k => lc(k) && rc(k) && L[k] !== R[k], n = { ...r, lv: T.iid(), updated: Date.now(), dirty: false };
    if (l.kind === 'folder' && both('n')) n.name = `${r.name} / ${l.name}`.slice(0, 60); else if (both('n') || both('h') || both('t')) return 'clash'; else if (lc('n')) n.name = l.name;
    if (lc('h')) n.data = l.data; if (lc('t')) n.tpl = l.tpl; if (lc('f') && !rc('f')) n.folder = l.folder;
    const work = c => c('n') || c('h');
    if (lc('d') || rc('d')) n.deleted = L.d !== R.d && ((L.d && work(rc)) || (R.d && work(lc))) ? null : (lc('d') ? l : r).deleted;      // bir cihazda silinip diğerinde çalışılan kayıt çöpte kaybolmaz
    return str(itemBase(n)) === str(R) ? 'remote' : n;
  }
  function mergeGroup(l, r, b) {
    const bp = (b && b.p) || {}, rp = new Map(r.players.map(p => [p.id, p])), lp = new Set(l.players.map(p => p.id)), out = []; let clash = 0;
    const kept = (p, other) => !bp[p.id] || str(playerBase(p)) !== str(bp[p.id]) || other;
    for (const p of l.players) {
      const q = rp.get(p.id); if (!q) { if (kept(p, false)) out.push(p); continue; }
      const P = playerBase(p), Q = playerBase(q), B = bp[p.id], n = { ...q }; let bad = false;
      FIELDS.forEach((f, i) => { if (P[i] === Q[i]) return; if (B && Q[i] === B[i]) n[f] = p[f]; else if (!B || P[i] !== B[i]) bad = true; });
      if (bad) { out.push(q, { ...p, id: 'p' + T.iid(), name: ST.copyName(p.name).slice(0, 60) }); clash++; } else out.push(n);
    }
    for (const q of r.players) if (!lp.has(q.id) && kept(q, false)) out.push(q);
    const name = l.name === r.name || (b && l.name === b.n) ? r.name : b && r.name === b.n ? l.name : `${r.name} / ${l.name}`.slice(0, 40);
    return { g: { ...r, name, players: out }, clash };
  }

  // ---------- Sunucudan gelen kaydı uygula ----------
  const photoUsed = uid => [...S.items.values()].some(r => r.data && ((r.data.pitch && r.data.pitch.photo === uid) || (r.data.voice && r.data.voice.a === uid)));
  /** r: { k, v, lv, body }. force: çakışma yanıtından geldi, sürüm numarasına bakmadan işlenir. */
  async function apply(r, force) {
    const k = r.k, m = M.m[k]; if (!KEY.test(k)) return;
    if (m && !force && m.v >= r.v) return;
    const sent = m && (m.s || []).find(x => x.lv === r.lv);
    if (sent) { if (r.body !== null) M.m[k] = { v: r.v, lv: r.lv, b: sent.b }; else if (local().has(k)) M.m[k] = { v: r.v, lv: null }; else delete M.m[k]; return; }      // gönderilmiş ama yanıtı gelmemiş kendi hâlimiz: çakışma değildir
    let o = null; if (r.body !== null) { try { o = JSON.parse(r.body); } catch (_) { return; } }
    if (k === CLUB) return o && applyClub(r, o, m);
    if (k[0] === 'g') return applyGroup(r, o, m);
    if (k[0] === 'i') return applyItem(r, o, m);
  }
  async function applyItem(r, o, m) {
    const uid = r.k.slice(2); let act = '', copy = null;
    if (o) o.uid = uid;
    const n = await ST.mutate(uid, l => {
      act = ''; copy = null;
      if (!o) { if (!l) { act = 'gone'; return undefined; } if (m && m.lv === itemLv(l) && !(media(l) && photoUsed(uid))) { act = 'gone'; return null; } act = 'keep'; return undefined; }
      if (!l || (m && m.lv === itemLv(l))) { act = 'take'; return o; }
      if (itemLv(l) === r.lv) { act = 'same'; return undefined; }
      const x = mergeItem(l, o, m && m.b);
      if (x === 'remote') { act = 'take'; return o; }
      if (x === 'clash') { act = 'take'; copy = { ...l, uid: T.uid(), name: ST.copyName(l.name), rev: 1, lv: T.iid(), updated: Date.now() }; return o; }
      act = 'merge'; return x;
    }, () => copy);
    if (act === 'gone') delete M.m[r.k]; else if (act === 'keep') M.m[r.k] = { v: r.v, lv: null }; else M.m[r.k] = { v: r.v, lv: r.lv, b: itemBase(o) };
    if (copy) ST.emit({ uid, conflict: true, copy, sync: true }); else if (act !== 'same' && act !== 'keep' && !(act === 'gone' && n === undefined)) ST.emit({ uid, remote: true, sync: true });
  }
  async function applyGroup(r, o, m) {
    const id = r.k.slice(2), gs = ST.groups(), l = gs.find(g => g.id === id), g = o && o.g; let next = null;
    if (o && !(g && Array.isArray(g.players))) return; if (g) g.id = id;
    if (!g) { if (!l) { delete M.m[r.k]; return; } if (m && m.lv === groupLv(l)) { delete M.m[r.k]; next = gs.filter(x => x.id !== id); } else { M.m[r.k] = { v: r.v, lv: null }; return; } }
    else {
      if (o.o) M.ord[id] = o.o; M.m[r.k] = { v: r.v, lv: groupLv(g), b: groupBase(g) };
      if (!l) next = [...gs, g]; else if (groupLv(l) === groupLv(g)) return; else if (m && m.lv === groupLv(l)) next = gs.map(x => x.id === id ? g : x);
      else { const x = mergeGroup(l, g, m && m.b); next = gs.map(y => y.id === id ? x.g : y); if (x.clash) notify(tr("ye_oyuncu_iki_cihazda", x.g.name)); }
    }
    next = next.map((x, i) => [x, M.ord[x.id] || 9e15 + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]); await ST.setGroups(next, true);
  }
  async function applyClub(r, o, m) {
    const l = S.club, R = clubBase(o), lv = clubLv(o), take = async c => { M.clash = null; M.m[CLUB] = { v: r.v, lv, b: R }; if (c) await ST.setClub(c, true); };
    if (!l || !o.name) return o.name && take(o); if (clubLv(l) === lv) return take(null); if (m && m.lv === clubLv(l) && !M.clash) return take(o);
    const b = !M.clash && m && m.b, n = { ...o }, L = clubBase(l); let bad = !b; if (b) CF.forEach((f, i) => { if (L[i] === R[i]) return; if (R[i] === b[i]) n[f] = l[f] || null; else if (L[i] !== b[i]) bad = true; });
    if (!bad) return take(n);
    M.clash = { v: r.v, lv, body: o };      // aynı bilgi iki cihazda farklı: hangisinin kalacağını üye seçer
  }
  /** Kulüp bilgisi çakışmasında üyenin seçimi. mine: bu telefondaki kalsın. */
  function resolveClub(mine) { return serial(async () => { const c = M.clash; if (!c) return; M.clash = null; M.m[CLUB] = { v: c.v, lv: c.lv, b: clubBase(c.body) }; await saveM(); if (!mine) await ST.setClub(c.body, true); }).then(() => run()); }

  // ---------- Eşitleme ----------
  const serial = f => { const p = chain.then(f); chain = p.catch(() => {}); return p; };
  const reset = () => { M = { ...M, epoch: null, cursor: 0, done: false, m: {}, clash: null, skip: {} }; };
  async function pull() {
    for (let more = true; more;) {
      const j = await U.api('GET', '/records?since=' + M.cursor);
      if (j.epoch !== M.epoch || j.seq < M.cursor) { const first = !M.epoch && !M.cursor; reset(); M.epoch = j.epoch; if (!first) { await saveM(); continue; } }
      for (const r of j.records) await apply(r);
      M.cursor = j.cursor; more = j.more; if (more) M.done = false; await saveM();
    }
    M.done = true; await saveM();
  }
  async function push(all) {
    let clash = false, full = 0; const list = changes(all), t0 = Date.now();
    list.forEach((c, i) => { const id = c.k.slice(2); if (c.k[0] === 'g' && !c.del && !M.ord[id]) M.ord[id] = t0 + i; });
    while (list.length) {
      const recs = []; let size = 0; const now = local();
      while (list.length && recs.length < 200) {
        const c = list[0], m = M.m[c.k], L = now.get(c.k);
        if (!L && !m) { list.shift(); continue; }      // bu arada silindi, sunucuya hiç gitmemişti
        const body = L ? L.body() : null, n = body ? new Blob([body]).size : 0; if (recs.length && size + n > batch) break;
        size += n; list.shift(); recs.push({ k: c.k, base: m ? m.v : 0, lv: L ? L.lv : 'x' + T.iid(), body, b: L ? L.base() : null, c });
      }
      if (!recs.length) break;
      for (const r of recs) { const m = M.m[r.k] || (M.m[r.k] = { v: 0, lv: null }); m.s = [...(m.s || []), { lv: r.lv, b: r.b }].slice(-5); }
      await saveM(); let j;      // yanıt kaybolursa gönderdiğimiz hâli sonra tanıyalım
      try { j = await U.api('POST', '/records', { epoch: M.epoch, records: recs.map(({ k, base, lv, body }) => ({ k, base, lv, body })) }); }
      catch (e) {
        if (e.status !== 413) throw e;
        if (recs.length > 1) { batch = Math.max(100000, Math.floor(size / 2)); list.unshift(...recs.map(r => r.c)); continue; }
        M.skip[recs[0].k] = recs[0].lv; await saveM(); continue;
      }
      const by = new Map(recs.map(r => [r.k, r]));
      for (const x of j.results) {
        const r = by.get(x.k); if (!r) continue;
        if (x.s === 'ok') { delete M.skip[x.k]; if (r.body === null) delete M.m[x.k]; else M.m[x.k] = { v: x.v, lv: r.lv, b: r.b }; }
        else if (x.s === 'conflict') { clash = true; if (x.record) await apply(x.record, true); }
        else { M.skip[x.k] = r.lv; if (x.s === 'full') full++; }
      }
      if (j.before === M.cursor) M.cursor = j.seq; await saveM();
    }
    return { clash, full };
  }
  /** Tek eşitleme: önce getir, sonra gönder; gönderirken çakışma çıktıysa yinele. */
  function run(all) {
    if (queued && !all) return chain; queued = true;
    return serial(async () => {
      queued = false; clearTimeout(timer); timer = 0; if (M.on !== true || !U.open()) return; const t0 = Date.now(); set('busy');
      try {
        let r = {}; for (let i = 0; i < 6; i++) { await pull(); r = await push(all && !i); if (!r.clash) break; }
        tries = 0; M.last = Date.now(); if (dirtyAt <= t0) dirtyAt = 0; await saveM(); left = changes(true).length;
        set(Object.keys(M.skip).some(k => local().has(k)) ? 'skip' : left ? 'wait' : 'ok', r.full ? tr("ye_yer_doldu") : ''); if (left && !r.full && st === 'wait') later(5000);
      } catch (e) {
        if (e.code === 'hata.btt_onay') { const b = await U.api('GET', '/backup').catch(() => null); if (b && !b.backup.on) { reset(); M.on = false; await saveM(); set('off'); notify(tr("ye_baska_cihazda_kapandi")); return; } }
        left = changes(true).length; set(e.net ? 'offline' : 'error', e.message); tries++; later(Math.min(15000 * 2 ** (tries - 1), 600000)); throw e;
      }
      if (M.clash) ST.emit({ clubClash: true, sync: true });
    });
  }
  const quiet = () => run().catch(() => {});
  function later(ms) { clearTimeout(timer); timer = setTimeout(quiet, ms); }
  /** Cihazda bir şey değişti: kısa süre beklenir, sürekli çizimde en geç 30 saniyede bir gönderilir. */
  function touched() { if (!ready || M.on !== true) return; const now = Date.now(); if (!dirtyAt) dirtyAt = now; if (st === 'ok') set('wait'); if (st === 'offline' || st === 'error') return; later(Math.max(0, Math.min(root.BTT_SYNC_MS || 4000, dirtyAt + 30000 - now))); }

  // ---------- Durum ----------
  let note = null; const notify = t => note && note(t);
  function set(s, m) { st = s; msg = m || ''; document.querySelectorAll('.lh .dot,.top .dot').forEach(d => { d.className = 'dot ' + dot(); }); ST.emit({ status: true, sync: true }); }
  const dot = () => S.state === 'error' || (M.on === true && (st === 'error' || st === 'skip')) ? 'error' : M.on === true && (st === 'offline' || st === 'wait') ? 'offline' : S.state;
  const at = t => new Date(t).toLocaleString(BTT_LOCALE, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  function text() {
    if (M.on !== true) return tr("tum_tahtalar_bu_cihazda_kayitli");
    return st === 'busy' ? tr("ye_yedekleniyor") : st === 'offline' ? tr("ye_cevrimdisi") : st === 'error' ? tr("ye_hata", msg) : st === 'skip' ? msg || tr("ye_sigmayan", Object.keys(M.skip).length) : st === 'wait' || !M.last ? tr("ye_bekliyor") : tr("ye_tamam", at(M.last));
  }

  // ---------- Açma, kapama, açılış ----------
  let avail = null;      // sunucuda yedekleme var mı: null bilinmiyor
  async function probe() {
    try { const j = await U.api('GET', '/backup'); avail = true; if (j.backup.on && M.on === null) await serial(() => { M.on = true; return saveM(); }); return j.backup; }
    catch (e) { if (e.status === 503 || e.status === 404) avail = false; if (e.net || e.status === 401) throw e; return null; }
  }
  /** Üye onayladı: sunucuda açılır, ilk yedek hemen başlar. */
  async function enable() { await U.api('POST', '/backup', { consent: true }); avail = true; await serial(() => { M.on = true; return saveM(); }); quiet(); }
  /** Bu telefonda durdurur; erase: hesaptaki kopya da silinir. Telefondaki kayıtlara dokunulmaz. */
  async function disable(erase) { if (erase) await U.api('DELETE', '/backup'); await serial(() => { if (erase) reset(); M.on = false; clearTimeout(timer); return saveM(); }); set('off'); }
  /** Hesap silindi: eşitleme izi silinir, telefondaki kayıtlar kalır. */
  const forget = () => serial(async () => { M = fresh(); clearTimeout(timer); await saveM(); ST.release(); st = 'none'; });
  /** Açılışta çağrılır. Bu telefonda kulüp yoksa ve hesapta yedek varsa önce o getirilir. */
  async function begin() {
    if (!U.enabled() || S.memory || ST.partial()) return; const m = await ST.kvRead('sync'); M = { ...fresh(), ...(m || {}) }; ready = true;
    if (S.club) { if (M.on === true) run(true).catch(() => {}); else probe().then(() => { if (M.on === true) quiet(); ST.emit({ backup: true, sync: true }); }).catch(() => {}); return; }
    const l = document.querySelector('.tk-load [data-l]');
    try { if (M.on !== true) await probe(); if (M.on === true) { if (l) l.textContent = tr("ye_getiriliyor"); await run(true); } sessionStorage.removeItem('btt_ilk'); }
    catch (e) { if (sessionStorage.getItem('btt_ilk')) return; sessionStorage.setItem('btt_ilk', '1'); throw new Error(tr("ye_getirilemedi", e.message)); }      // ikinci denemede de olmazsa kurulumla sürer; sonra birleşir
  }
  ST.on(e => { if (!e.sync && !e.remote && !e.synced) touched(); });
  addEventListener('online', () => { tries = 0; if (ready && M.on === true) quiet(); });
  document.addEventListener('visibilitychange', () => { if (!ready || M.on !== true) return; if (document.hidden ? dirtyAt : Date.now() - M.last > 20000) quiet(); });
  setInterval(() => { if (ready && M.on === true && !document.hidden && st !== 'offline' && st !== 'error' && Date.now() - M.last > 120000) quiet(); }, 30000);

  root.bttSync = { begin, run, enable, disable, forget, resolveClub, probe, text, dot, hash, mergeItem, mergeGroup, itemBase, groupBase, clash: () => M.clash, on: () => M.on, available: () => avail, last: () => M.last, left: () => left, kick: () => { if (ready && M.on === true) quiet(); }, onNote: f => { note = f; } };
})(window);
