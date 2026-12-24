/* Kayıtlar: her şey yalnız bu cihazda (IndexedDB) durur, sunucu yoktur.
 * items: tahta, klasör, seans, kütüphane çalışması ve tahta fotoğrafları. kv: kulüp bilgisi ve kadro. */
(function (root) {
  'use strict';
  const DAY = 864e5, TRASH = 30, DB = 'btt_v1';
  const T = root.bttCore, S = { me: null, club: null, items: new Map(), others: [], lib: [], roster: null, state: 'saved', message: '', memory: false };
  const subs = new Set(); let db = null, bc = null, mem = {};
  const emit = e => subs.forEach(f => f(e || {}));

  // ---------- IndexedDB ----------
  const wait = rq => new Promise((ok, no) => { rq.onsuccess = () => ok(rq.result); rq.onerror = () => no(rq.error); });
  async function openDb() {
    try { const rq = indexedDB.open(DB, 1); rq.onupgradeneeded = () => { rq.result.createObjectStore('items', { keyPath: 'uid' }); rq.result.createObjectStore('kv'); }; db = await wait(rq); db.onversionchange = () => db.close(); }
    catch (_) { db = null; S.memory = true; }
  }
  /** Tek kaydı atomik değiştirir: fn(eski) yeni kaydı ya da null (sil) döner; undefined dönerse dokunulmaz. */
  function mutate(uid, fn) {
    if (!db) { const n = fn(S.items.get(uid) || null); if (n) S.items.set(uid, n); else if (n === null) S.items.delete(uid); return Promise.resolve(n); }
    return new Promise((ok, no) => {
      const tx = db.transaction('items', 'readwrite', { durability: 'strict' }), st = tx.objectStore('items'), g = st.get(uid); let n;
      g.onsuccess = () => { n = fn(g.result || null); if (n) st.put(n); else if (n === null) st.delete(uid); };
      tx.oncomplete = () => { if (n) S.items.set(uid, n); else if (n === null) S.items.delete(uid); if (bc) bc.postMessage(uid); ok(n); };
      tx.onerror = tx.onabort = () => no(tx.error || new Error(tr("cihaza_kaydedilemedi")));
    });
  }
  const kvGet = k => db ? wait(db.transaction('kv').objectStore('kv').get(k)).catch(() => null) : Promise.resolve(mem[k] ?? null);
  const kvSet = (k, v) => { if (!db) { mem[k] = v; return Promise.resolve(); } return new Promise((ok, no) => { const tx = db.transaction('kv', 'readwrite', { durability: 'strict' }); tx.objectStore('kv').put(v, k); tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error || new Error(tr("cihaza_kaydedilemedi"))); }); };
  async function loadAll() { if (db) S.items = new Map((await wait(db.transaction('items').objectStore('items').getAll())).map(r => [r.uid, r])); }

  // ---------- Kulüp ve kadro ----------
  let groups = [];
  /** Kulüp ve kadro değişince tahta ekranının beklediği biçimler yeniden kurulur. */
  function apply() {
    S.me = { admin_id: 'local', name: S.club ? S.club.name : '', is_full: false, groups: groups.map(g => ({ id: g.id, name: g.name })) };
    S.roster = { groups, extra: [], clubs: [] };
    if (T.setClub) T.setClub(S.club);
  }
  async function setClub(c) { await kvSet('club', c); S.club = c; apply(); emit({ club: true }); }
  async function setGroups(g) { await kvSet('groups', g); groups = g; apply(); emit({ roster: true }); }

  // ---------- Açılış ----------
  async function start() {
    await openDb(); await loadAll(); S.club = await kvGet('club'); groups = (await kvGet('groups')) || []; apply();
    // Çöp kutusunda süresi dolanlar ve hiçbir tahtanın kullanmadığı fotoğraflar silinir.
    const now = Date.now(), used = new Set();
    for (const r of [...S.items.values()]) if (r.deleted && now - r.deleted > TRASH * DAY) await mutate(r.uid, () => null);
    for (const r of S.items.values()) { const p = r.data && r.data.pitch; if (p && p.photo) used.add(p.photo); }
    for (const r of [...S.items.values()]) if (r.kind === 'photo' && !used.has(r.uid) && now - r.updated > DAY) await mutate(r.uid, () => null);
    if (root.BroadcastChannel && db) { bc = new BroadcastChannel(DB); bc.onmessage = async e => { const r = await wait(db.transaction('items').objectStore('items').get(e.data)); r ? S.items.set(r.uid, r) : S.items.delete(e.data); emit({ uid: e.data, remote: true }); }; }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  // ---------- Kayıt ----------
  const blank = o => ({ uid: T.uid(), kind: 'board', name: tr("yeni_tahta"), folder: null, tpl: false, data: null, rev: 0, deleted: null, ...o });
  const ok = () => { S.state = 'saved'; S.message = ''; emit(); }, bad = e => { S.state = 'error'; S.message = tr("cihaza_kaydedilemedi_telefonda_bos_yer_oldug"); emit(); throw e; };
  async function create(o) { const r = Object.assign(blank(o), { dirty: false, rev: 1, updated: Date.now(), lv: T.iid() }); await mutate(r.uid, () => r).catch(bad); ok(); return r; }
  /** lv: düzenleyen ekranın son gördüğü sürüm. Kayıt başka pencerede değiştiyse ezilmez, kopya açılır. */
  async function put(uid, ch, lv) {
    let fork = null;
    const n = await mutate(uid, old => {
      if (!old || (lv && old.lv !== lv)) { fork = { ...(old || blank({})), ...ch, uid: T.uid(), rev: 0 }; return undefined; }
      return { ...old, ...ch, dirty: false, rev: (old.rev || 0) + 1, updated: Date.now(), lv: T.iid() };
    }).catch(bad);
    if (fork) { const r = await create({ ...fork, name: copyName(fork.name), deleted: null }); return { rec: r, forked: true }; }
    ok(); return { rec: n, forked: false };
  }
  const copyName = n => tr("kopya", String(n).replace(/ \(kopya( \d+)?\)$/, '').slice(0, 100));
  async function purge(uid) { await mutate(uid, () => null); emit(); }
  const fetchOther = async uid => S.items.get(uid) || null;
  /** Kütüphane çalışmalarının çizimi. Dönen: uid → data. */
  async function drills(uids) { const out = new Map(); for (const u of uids) { const r = S.items.get(u); if (r) out.set(u, r.data); } return out; }
  /** Tahta fotoğrafı (zemin). */
  async function photo(uid) { const o = S.items.get(uid); return (o && o.data && o.data.src) || null; }
  const sync = () => { emit({ synced: true }); return Promise.resolve(); };

  /** Yedek: bütün kayıtlar, kulüp ve kadro tek dosyada. */
  const exportAll = () => ({ app: 'bulut-taktik-tahtam', v: 1, at: Date.now(), club: S.club, groups, items: [...S.items.values()] });
  async function importAll(o) {
    if (!o || o.app !== 'bulut-taktik-tahtam' || !Array.isArray(o.items)) throw new Error(tr("bu_dosya_bir_bulut_taktik_tahtam"));
    for (const r of o.items) if (r && r.uid && r.kind) await mutate(r.uid, old => old && old.updated >= r.updated ? undefined : r);
    if (o.club && o.club.name) await setClub(o.club); if (Array.isArray(o.groups)) await setGroups(o.groups); emit();
  }

  root.bttStore = { photo, drills, S, start, sync, create, put, purge, fetchOther, setClub, setGroups, groups: () => groups, exportAll, importAll, copyName, on: f => { subs.add(f); return () => subs.delete(f); }, TRASH, DAY };
})(window);
