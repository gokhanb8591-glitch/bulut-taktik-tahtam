/* Bulut Taktik Tahtam çekirdeği: saha ölçüleri, dizilişler, çizim ve dokunma hesapları. DOM'a bağlı değildir.
 * Bütün konumlar metre cinsindendir ve sahanın yatay hâline göre saklanır (x: hücum yönü, y: genişlik);
 * yatay/dikey çevirme yalnız görünümü değiştirir, veriyi değiştirmez. */
(function (root) {
  'use strict';
  const FOOT = { w: 105, h: 68 };
  const PITCH = {
    full: { label: tr("tam_saha"), world: 'foot', crop: [0, 0, 105, 68] },
    half: { label: tr("yari_saha"), world: 'foot', crop: [52.5, 0, 52.5, 68] },
    box: { label: tr("ceza_sahasi_cevresi"), world: 'foot', crop: [68, 8, 37, 52] },
    blank: { label: tr("bos_alan"), world: 'blank', crop: [0, 0, 60, 40] },
    futsal: { label: tr("futsal_sahasi"), world: 'futsal', crop: [0, 0, 40, 20] },
    photo: { label: tr("fotograf"), world: 'photo', crop: [0, 0, 90, 60] },
  };
  /** Tahtanın görünen alanı [x, y, en, boy]; fotoğrafta resmin en boy oranına göre. */
  const area = doc => { const p = doc.pitch; if (p.type !== 'photo') return PITCH[p.type].crop; const r = p.ar || 1.5; return r >= 1 ? [0, 0, 60 * r, 60] : [0, 0, 60, 60 / r]; };
  const base = doc => doc.pitch.type === 'photo' ? 42 : PITCH[doc.pitch.type].crop[3], pad = doc => doc.pitch.type === 'photo' ? 0 : PITCH[doc.pitch.type].crop[3] * .045;
  /** Kulüp işareti: logo, altında kulübün adı (logo yoksa yalnız ad). Kare tuval; yazı saha çizgisinin renginde. */
  let marks = {}, markLogo = null, clubInfo = { name: '', c1: '#0F1728', c2: '#0CAEC8' };
  function clubMark(line) {
    if (typeof document === 'undefined' || (!markLogo && !clubInfo.name)) return null; if (marks[line]) return marks[line]; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    if (markLogo) { const k = Math.min(360 / markLogo.naturalWidth, 360 / markLogo.naturalHeight), w = markLogo.naturalWidth * k, h = markLogo.naturalHeight * k; g.drawImage(markLogo, 256 - w / 2, 180 - h / 2, w, h); }
    let px = markLogo ? 74 : 96; g.font = `800 ${px}px ${FONT}`; while (px > 30 && g.measureText(clubInfo.name).width > 492) { px -= 4; g.font = `800 ${px}px ${FONT}`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = line; g.fillText(clubInfo.name, 256, markLogo ? 430 : 256); return (marks[line] = c);
  }
  /** İki renk birbirine yakın mı (rakip forması kulübünkiyle karışmasın). */
  const near = (a, b) => { const x = parseInt(String(a).slice(1), 16), y = parseInt(String(b).slice(1), 16); return Math.hypot((x >> 16) - (y >> 16), (x >> 8 & 255) - (y >> 8 & 255), (x & 255) - (y & 255)) < 110; };
  const setClub = c => { clubInfo = { name: (c && c.name) || '', c1: (c && c.c1) || '#0F1728', c2: (c && c.c2) || '#0CAEC8' }; marks = {}; };
  let photoOf = () => null; // uid → hazır görsel; ekran tarafı verir
  const THEMES = {
    green: { label: tr("yesil"), a: '#2F8F4E', b: '#2A8447', line: '#FFFFFF' },
    dark: { label: tr("koyu_yesil"), a: '#1C5A37', b: '#195031', line: '#E9F5EE' },
    turq: { label: tr("turkuaz"), a: '#0A8794', b: '#097D89', line: '#FFFFFF' },
    light: { label: tr("acik_guneste"), a: '#FFFFFF', b: '#F1F7F8', line: '#17323A' },
    black: { label: tr("siyah_tahta"), a: '#20282A', b: '#1C2426', line: '#DDE7E9' },
  };
  const FORMS = [
    [tr("11_e_11"), ['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '3-4-3', '5-3-2', '4-1-4-1']],
    [tr("8_e_8"), ['3-3-1', '2-3-2', '3-2-2', '2-4-1', '3-1-3']],
    [tr("7_ye_7"), ['2-3-1', '3-2-1', '2-2-2', '3-1-2', '1-3-2']],
    [tr("futsal"), ['1-2-1', '2-2', '3-1']],
  ];
  // Alışılmış forma numaraları (savunmadan hücuma, soldan sağa). Listede olmayan diziliş sırayla numaralanır.
  const NUMS = {
    '4-4-2': [1, 3, 5, 4, 2, 11, 8, 6, 7, 10, 9], '4-3-3': [1, 3, 5, 4, 2, 8, 6, 10, 11, 9, 7], '4-2-3-1': [1, 3, 5, 4, 2, 8, 6, 11, 10, 7, 9],
    '3-5-2': [1, 5, 4, 2, 3, 8, 6, 10, 7, 11, 9], '3-4-3': [1, 5, 4, 2, 3, 8, 6, 7, 11, 9, 10], '5-3-2': [1, 3, 5, 4, 6, 2, 8, 10, 7, 11, 9], '4-1-4-1': [1, 3, 5, 4, 2, 6, 11, 8, 10, 7, 9],
  };
  const COLORS = ['#FFFFFF', '#111820', '#FFD43B', '#E5383B', '#16C7D9', '#FF8A3D', '#7ED957', '#C77DFF'];
  const TEAM_COLORS = ['#16C7D9', '#FFFFFF', '#E5383B', '#FF8A3D', '#FFD43B', '#1B9E5A', '#8E44AD', '#111820'];
  const DRAW = {
    free: tr("serbest_cizim"), line: tr("duz_cizgi"), pass: tr("pas"), run: tr("topsuz_kosu"), dribble: tr("top_surme"), curve: tr("egri_ok"),
    circle: tr("daire"), rect: tr("dikdortgen"), poly: tr("bolge"), text: tr("yazi"),
  };
  // Malzemeler. up: ekranda hep dik çizilir (saha çevrilse de); diğerleri sahayla döner. box: yarı en ve boy (birim: malzeme ölçüsü).
  const EQUIP = {
    ball: { label: tr("top"), color: '#FFFFFF', up: 1, box: [.5, .5] }, cone: { label: tr("huni"), color: '#FF8A3D', up: 1, box: [.7, .8] }, disc: { label: tr("canak"), color: '#FFD43B', up: 1, box: [.6, .36] },
    pole: { label: tr("slalom_cubugu"), color: '#E5383B', up: 1, box: [.35, 1.2] }, hurdle: { label: tr("engel"), color: '#FFD43B', box: [.35, 1] }, ladder: { label: tr("merdiven"), color: '#FFD43B', box: [2.5, .55] },
    ring: { label: tr("cember"), color: '#16C7D9', up: 1, box: [.75, .75] }, dummy: { label: tr("manken"), color: '#16C7D9', up: 1, box: [.6, 1.25] }, goal: { label: tr("buyuk_kale"), color: '#FFFFFF', box: [.5, 1.55] }, mini: { label: tr("mini_kale"), color: '#FFFFFF', box: [.32, .75] },
  };
  const TOPICS = [tr("pas"), tr("pres"), tr("bitiricilik"), tr("duran_top"), tr("dar_alan"), tr("cikis"), tr("top_surme"), tr("savunma"), tr("gecis"), tr("kaleci"), tr("koordinasyon"), tr("kondisyon"), tr("isinma"), tr("oyun")];
  const AGES = ['U7', 'U8', 'U9', 'U10', 'U11', 'U12', 'U13', 'U14', 'U15', 'U16', 'U17', 'U18', 'U19', tr("a_takim")];
  const MAX_FRAMES = 40, FRAME_S = 1.5;
  const LINK = '#FFD43B';
  const ARROW = ['line', 'pass', 'run', 'dribble', 'curve'];
  const round = v => Math.round(v * 100) / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clone = o => JSON.parse(JSON.stringify(o));
  function uid() { const a = new Uint8Array(16); (root.crypto || require('crypto').webcrypto).getRandomValues(a); return Array.from(a, x => x.toString(16).padStart(2, '0')).join(''); }
  const iid = () => Math.random().toString(36).slice(2, 9) + Math.random().toString(36).slice(2, 5);

  function newDoc(o) {
    return {
      v: 1, pitch: { type: (o && o.type) || 'full', orient: (o && o.orient) || 'v', theme: 'green' },
      teams: { a: { name: clubInfo.name || tr("bizim_takim"), color: clubInfo.c1 === '#0F1728' && !clubInfo.name ? '#16C7D9' : clubInfo.c1, gk: '#FFD43B' }, b: { name: tr("rakip"), color: near(clubInfo.c1, '#E5383B') ? '#FFFFFF' : '#E5383B', gk: '#7ED957' } },
      show: { names: true, photos: false, dirs: true }, size: 1, items: [], bench: { a: [], b: [] },
    };
  }
  /** Çalışma bilgileri: konu, yaş, oyuncu sayısı, süre, alan, hedef, notlar. Boşsa null (boş nesne sunucuda diziye dönüşür). */
  function cleanMeta(m) {
    if (!m || typeof m !== 'object') return null; const o = {}, num = v => { const n = Math.round(Number(v)); return n > 0 && n < 1000 ? n : 0; };
    const tp = (Array.isArray(m.topics) ? m.topics : []).filter(t => TOPICS.includes(t)), ag = (Array.isArray(m.ages) ? m.ages : []).filter(a => AGES.includes(a)); if (tp.length) o.topics = tp; if (ag.length) o.ages = ag;
    let a = num(m.pmin), b = num(m.pmax); if (a && b && a > b) [a, b] = [b, a]; if (a) o.pmin = a; if (b) o.pmax = b; if (num(m.min)) o.min = num(m.min);
    for (const [k, n] of [['area', 40], ['goal', 300], ['notes', 3000]]) { const t = String(m[k] || '').trim().slice(0, n); if (t) o[k] = t; }
    return Object.keys(o).length ? o : null;
  }
  function cleanMatch(m) { if (!m || typeof m !== 'object') return null; const o = {}; for (const [k, n] of [['title', 60], ['opp', 60], ['date', 10], ['time', 5], ['place', 80]]) { const t = String(m[k] || '').trim().slice(0, n); if (t) o[k] = t; } return Object.keys(o).length ? o : null; }
  /** YouTube adresinden video kimliği ve başlangıç saniyesi; tanınmazsa null. */
  function parseYt(url) {
    const s = String(url || '').trim(), m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})(?![\w-])/.exec(s); if (!m) return null;
    const q = /[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?/.exec(s); return { id: m[1], t: q ? (+q[1] || 0) * 3600 + (+q[2] || 0) * 60 + (+q[3] || 0) : 0 };
  }
  /** Eski ya da eksik kaydı tamamlar; bilinmeyen öğeyi atar (bozuk veri ekranı kilitlemesin). */
  function normalize(d) {
    const n = newDoc(); d = d && typeof d === 'object' ? d : {};
    const p = d.pitch || {}, ph = p.type === 'photo'; if (PITCH[p.type] && !ph) n.pitch.type = p.type; if (ph) { if (/^[a-f0-9]{32}$/.test(p.photo) && p.ar > .2 && p.ar < 5) Object.assign(n.pitch, { type: 'photo', photo: p.photo, ar: Number(p.ar) }); else n.pitch.type = 'blank'; } if (p.orient === 'h' || p.orient === 'v') n.pitch.orient = p.orient; if (THEMES[p.theme]) n.pitch.theme = p.theme;
    for (const t of ['a', 'b']) { Object.assign(n.teams[t], (d.teams || {})[t] || {}); if (d.bench && Array.isArray(d.bench[t])) n.bench[t] = d.bench[t]; }
    Object.assign(n.show, d.show || {}); n.size = [.8, 1, 1.25].includes(d.size) ? d.size : 1;
    const ok = q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]);
    n.items = (Array.isArray(d.items) ? d.items : []).filter(i => i && i.id && ((i.t === 'p' && ok([i.x, i.y])) || (i.t === 'e' && EQUIP[i.k] && ok([i.x, i.y])) || (i.t === 's' && DRAW[i.k] && Array.isArray(i.p) && i.p.length && i.p.every(ok))));
    const mt = cleanMeta(d.meta), ma = cleanMatch(d.match), yt = (Array.isArray(d.yt) ? d.yt : []).filter(v => v && /^[\w-]{11}$/.test(v.id)).slice(0, 5).map(v => ({ id: v.id, t: clamp(Math.round(Number(v.t)) || 0, 0, 36000), n: String(v.n || '').slice(0, 80) })); if (mt) n.meta = mt; if (ma) n.match = ma; if (yt.length) n.yt = yt;
    // Eski kayıtta 0 yazan oyuncular sıradaki numarayı alır.
    for (const t of ['a', 'b']) for (const p of [...n.items.filter(i => i.t === 'p' && i.team === t), ...n.bench[t]]) if (p && p.no !== null && Number(p.no) === 0) { p.no = null; giveNo(n, t, p); }
    if (Array.isArray(d.links)) { n.links = d.links; cleanLinks(n); }
    if (Array.isArray(d.frames) && d.frames.length > 1) {
      n.frames = d.frames.slice(0, MAX_FRAMES).map((f, k) => { const o = { s: clamp(Number(f && f.s) || FRAME_S, .25, 10) }, c = k && f && f.c && api.cleanOrders ? api.cleanOrders(f.c, n) : []; if (k && f && f.a) o.a = 1; if (c.length) o.c = c; return o; }); const N = n.frames.length; n.fi = clamp(Math.round(Number(d.fi)) || 0, 0, N - 1);
      for (const i of n.items) if (animated(i)) { if (!Array.isArray(i.tr) || i.tr.length !== N || !i.tr.every(ok)) i.tr = Array.from({ length: N }, () => [i.x, i.y, i.dir ?? null]); else place(i, n.fi); }
    } else for (const i of n.items) { delete i.tr; delete i.fr; }
    return n;
  }

  // ---------- Oyuncu bağları ----------
  /* doc.links = [{ id, ids: [oyuncu…], move: 1 birlikte hareket, loop: 1 uçlar da birleşir }]. Bir oyuncu tek bağdadır. */
  function cleanLinks(doc) {
    if (!doc.links) return; const has = new Set(doc.items.filter(i => i.t === 'p').map(i => i.id)), l = [];
    for (const k of doc.links) { if (!k || !k.id || !Array.isArray(k.ids)) continue; const ids = k.ids.filter(i => has.delete(i)); if (ids.length > 1) l.push({ id: String(k.id), ids, move: k.move ? 1 : 0, loop: k.loop && ids.length > 2 ? 1 : 0 }); }
    if (l.length) doc.links = l; else delete doc.links;
  }
  const linkOf = (doc, id) => (doc.links || []).find(l => l.ids.includes(id)) || null;
  /** Oyuncuları bağlar; daha önce başka bağda olan oradan çıkar. Sıra, hattın uzandığı yöne göredir; çizgi çaprazlaşmaz. */
  function link(doc, its) {
    const ps = its.filter(i => i.t === 'p'); if (ps.length < 2) return null; const X = ps.map(i => i.x), Y = ps.map(i => i.y), ax = Math.max(...X) - Math.min(...X) > Math.max(...Y) - Math.min(...Y) ? 'x' : 'y', ids = ps.slice().sort((a, b) => a[ax] - b[ax]).map(i => i.id);
    for (const l of doc.links || []) l.ids = l.ids.filter(i => !ids.includes(i)); const l = { id: iid(), ids, move: 1, loop: 0 }; doc.links = [...(doc.links || []), l]; cleanLinks(doc); return doc.links.find(q => q.id === l.id);
  }
  /** Seçilenlerle birlikte hareket edecek oyuncular da eklenir. */
  function movers(doc, its) { const s = new Set(its.map(i => i.id)); for (const l of doc.links || []) if (l.move && l.ids.some(i => s.has(i))) l.ids.forEach(i => s.add(i)); return doc.items.filter(i => s.has(i.id)); }
  /** Bağ çizgileri: [oyuncu a, oyuncu b] çiftleri. */
  function linkSegs(doc) { if (!doc.links) return []; const by = new Map(doc.items.map(i => [i.id, i])), o = []; for (const l of doc.links) { const p = l.ids.map(i => by.get(i)).filter(Boolean); for (let k = 1; k < p.length; k++) o.push([p[k - 1], p[k]]); if (l.loop && p.length > 2) o.push([p[p.length - 1], p[0]]); } return o; }

  // ---------- Animasyon ----------
  /* doc.frames[k].s: k. kareye geçiş süresi (sn). Oyuncu ve topun her karedeki yeri kendi üstünde durur: tr[k] = [x, y, yön, ox, oy];
   * ox, oy önceki kareden buraya gelen yolun geçtiği orta nokta (yoksa düz yol). x, y, dir her zaman açık olan karenin (doc.fi) yeridir.
   * Diğer malzemeler bütün karelerde sabittir. Çizimde fr varsa yalnız o karede görünür. */
  const animated = i => i.t === 'p' || (i.t === 'e' && i.k === 'ball');
  const visible = (doc, i) => i.fr === undefined || !doc.frames || i.fr === doc.fi;
  function place(i, k) { const q = i.tr[k]; i.x = q[0]; i.y = q[1]; if (q[2] === null && i.dir === undefined) return; i.dir = q[2]; }
  function setFrame(doc, k) { if (!doc.frames) return; doc.fi = clamp(k, 0, doc.frames.length - 1); for (const i of doc.items) if (i.tr) place(i, doc.fi); }
  /** Ekranda yapılan değişikliği açık kareye yazar. Sonraki karelerde hiç kımıldamamış olan öğe birlikte kayar. */
  function syncFrames(doc) {
    cleanLinks(doc); const n = (doc.frames || []).length;
    if (n < 2) { delete doc.frames; delete doc.fi; for (const i of doc.items) { delete i.tr; delete i.fr; } return; }
    const k = doc.fi;
    for (const i of doc.items) {
      if (!animated(i)) continue; const dir = i.dir ?? null, tr = i.tr;
      if (!Array.isArray(tr) || tr.length !== n) { i.tr = Array.from({ length: n }, () => [i.x, i.y, dir]); continue; }
      const [ox, oy, od] = tr[k], dx = i.x - ox, dy = i.y - oy, bend = q => { if (q.length > 3) { q[3] = round(q[3] + dx / 2); q[4] = round(q[4] + dy / 2); } };
      if (dx || dy) { if (k && api.adapt) api.adapt(doc, k, i, dx, dy); bend(tr[k]); tr[k][0] = i.x; tr[k][1] = i.y; let j = k + 1; for (; j < n && tr[j].length < 4 && tr[j][0] === ox && tr[j][1] === oy; j++) { tr[j][0] = i.x; tr[j][1] = i.y; } if (j < n) bend(tr[j]); }
      if (dir !== od) for (let j = k; j < n && tr[j][2] === od; j++) tr[j][2] = dir;
    }
    if (api.runOrders) api.runOrders(doc);
  }
  function addFrame(doc) {
    if ((doc.frames || []).length >= MAX_FRAMES) return false;
    if (!doc.frames) { doc.frames = [{ s: FRAME_S }, { s: FRAME_S }]; doc.fi = 0; syncFrames(doc); }
    else { syncFrames(doc); const k = doc.fi + 1; doc.frames.splice(k, 0, { s: FRAME_S }); for (const i of doc.items) { if (i.tr) i.tr.splice(k, 0, i.tr[k - 1].slice(0, 3)); if (i.fr >= k) i.fr++; } }
    setFrame(doc, doc.fi + 1); return true;
  }
  function delFrame(doc, k) {
    if (!doc.frames) return; syncFrames(doc); doc.frames.splice(k, 1); doc.items = doc.items.filter(i => i.fr !== k);
    for (const i of doc.items) { if (i.fr > k) i.fr--; if (i.tr) { i.tr.splice(k, 1); if (i.tr[k]) i.tr[k].length = 3; } }
    setFrame(doc, Math.min(doc.fi > k ? doc.fi - 1 : doc.fi, doc.frames.length - 1)); syncFrames(doc);
  }
  /** Öğenin önceki kareden açık kareye yolu; kımıldamadıysa null. */
  function trail(doc, i) {
    if (!doc.frames || !doc.fi || !i.tr) return null; const a = i.tr[doc.fi - 1], q = i.tr[doc.fi]; if (Math.hypot(a[0] - i.x, a[1] - i.y) < .05 && q.length < 4) return null;
    return { a: [a[0], a[1]], b: [i.x, i.y], m: q.length > 3 ? [q[3] + (i.x - q[0]) / 2, q[4] + (i.y - q[1]) / 2] : null };
  }
  /** Oynatıcı: at(t) ile kopya belgedeki öğeleri t anına taşır (t: 0 … kare sayısı-1). Asıl belge değişmez. */
  function player(doc) {
    const n = doc.frames.length, pd = { ...doc, items: doc.items.map(i => i.tr ? { ...i } : i) }, mv = pd.items.filter(i => i.tr), moved = (tr, k) => k >= 0 && k < n - 1 && (tr[k][0] !== tr[k + 1][0] || tr[k][1] !== tr[k + 1][1]);
    // Her adımın yol uzunluğu: 3D'de adım atışı gidilen mesafeyle eşleşir, ayak kaymaz.
    const legs = new Map(mv.map(i => { let c = 0; return [i, i.tr.map((b, k) => { if (!k) return 0; const a = i.tr[k - 1], m = b.length > 3 ? [b[3], b[4]] : null; return c += m ? Math.hypot(m[0] - a[0], m[1] - a[1]) + Math.hypot(b[0] - m[0], b[1] - m[1]) : Math.hypot(b[0] - a[0], b[1] - a[1]); })]; }));
    return { doc: pd, n, at(t) {
      t = clamp(t, 0, n - 1); const k = Math.min(Math.floor(t), n - 2), u = t - k; pd.fi = Math.floor(t);
      for (const i of mv) {
        const tr = i.tr, a = tr[k], b = tr[k + 1];
        if (!moved(tr, k) && b.length < 4) { i.x = b[0]; i.y = b[1]; i.pe = 1; i.v = 0; i.go = legs.get(i)[k]; }
        else { // Duran öğe yumuşak kalkar ve durur; hareketi süren öğe kare aralarında yavaşlamaz.
          const s0 = moved(tr, k - 1) ? 1 : 0, s1 = moved(tr, k + 1) ? 1 : 0, e = (u * u * u - 2 * u * u + u) * s0 + (3 - 2 * u) * u * u + (u * u * u - u * u) * s1;
          const q = b.length > 3 ? quad(a, ctrl(a, [b[3], b[4]], b), b, e) : [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; i.x = q[0]; i.y = q[1];
          // pe: yolun alınan oranı, v: hız (m/sn), go: baştan beri gidilen yol, hd: gidiş yönü (derece).
          const L = legs.get(i), len = L[k + 1] - L[k], de = (3 * u * u - 4 * u + 1) * s0 + 6 * u * (1 - u) + (3 * u * u - 2 * u) * s1, c = b.length > 3 && ctrl(a, [b[3], b[4]], b), h = c ? [(1 - e) * (c[0] - a[0]) + e * (b[0] - c[0]), (1 - e) * (c[1] - a[1]) + e * (b[1] - c[1])] : [b[0] - a[0], b[1] - a[1]];
          i.pe = e; i.v = Math.max(0, len * de / doc.frames[k + 1].s); i.go = L[k] + len * e; i.hd = Math.atan2(h[1], h[0]) * 180 / Math.PI;
        }
        if (a[2] === b[2]) i.dir = a[2]; else { const d = i.t === 'p' && i.team === 'b' ? 180 : 0, f = a[2] ?? d, g = b[2] ?? d, df = ((g - f) % 360 + 540) % 360 - 180; i.dir = f + df * u; }
      }
      pd.at = t; if (api.live) api.live(pd, k, u); return pd;
    } };
  }
  /** Küçük resim ve kapak: ilk kare. */
  const cover = data => { const d = normalize(clone(data)); // kopya: kaydın kendisi başka kareye kaymasın
    setFrame(d, 0); return d; };

  // ---------- Görünüm ----------
  /** Tuval boyutuna göre görünüm. z/px/py: kullanıcının yakınlaştırması ve kaydırması. */
  function makeView(doc, W, H, cam) {
    const [cx, cy, cw, ch] = area(doc), m = pad(doc), v = doc.pitch.orient === 'v' && doc.pitch.type !== 'photo';
    const vw = (v ? ch : cw) + 2 * m, vh = (v ? cw : ch) + 2 * m, z = cam ? cam.z : 1;
    const s = Math.min(W / vw, H / vh) * z;
    return { v, s, W, H, crop: [cx, cy, cw, ch], ox: (W - vw * s) / 2 + m * s + (cam ? cam.x : 0), oy: (H - vh * s) / 2 + m * s + (cam ? cam.y : 0), vw, vh };
  }
  const toV = (w, x, y) => w.to ? w.to(x, y) : w.v ? [(y - w.crop[1]) * w.s + w.ox, (w.crop[0] + w.crop[2] - x) * w.s + w.oy] : [(x - w.crop[0]) * w.s + w.ox, (y - w.crop[1]) * w.s + w.oy];
  const fromV = (w, a, b) => w.from ? w.from(a, b) : w.v ? [w.crop[0] + w.crop[2] - (b - w.oy) / w.s, (a - w.ox) / w.s + w.crop[1]] : [(a - w.ox) / w.s + w.crop[0], (b - w.oy) / w.s + w.crop[1]];
  /** Oyuncu yarıçapı (metre): saha türüne göre ekranda benzer büyüklükte kalır. */
  const radius = doc => base(doc) * .036 * (doc.size || 1);

  /** 3D figürün ölçeği: boyu 1,8 katı. Saha büyüdükçe figür de büyür ki uzaktan seçilsin; gerçek boyun altına inmez. */
  const figure = doc => Math.max(radius(doc) * .95, 1);

  /** Malzeme birimi (metre). */
  const unit = doc => base(doc) * .036;
  const equipBox = (doc, it, w) => EQUIP[it.k].box.map(v => v * unit(doc) * (it.sc || 1) * w.s);
  const equipAngle = (w, it) => EQUIP[it.k].up && !w.d3 ? (it.dir || 0) * Math.PI / 180 : viewAngle(w, it.dir || 0, w.d3 ? it.x : 0, w.d3 ? it.y : 0);

  // ---------- Saha ----------
  function drawPitch(g, doc, w) {
    const T = THEMES[doc.pitch.theme] || THEMES.green, [cx, cy, cw, ch] = w.crop, kind = PITCH[doc.pitch.type].world, m = pad(doc);
    const rect = (x0, y0, x1, y1) => { const a = toV(w, x0, y0), b = toV(w, x1, y1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]; };
    if (kind === 'photo') {
      const im = photoOf(doc.pitch.photo), q = rect(0, 0, cw, ch); g.fillStyle = '#17282C'; g.fillRect(0, 0, w.W, w.H); if (im) return void g.drawImage(im, ...q);
      g.fillStyle = '#22383D'; g.fillRect(...q); g.fillStyle = '#DDE7E9'; g.font = `700 ${Math.max(11, Math.min(18, q[2] / 16))}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tr("fotograf_yukleniyor"), q[0] + q[2] / 2, q[1] + q[3] / 2); return;
    }
    g.fillStyle = T.a; g.fillRect(0, 0, w.W, w.H);
    const step = kind === 'foot' ? 105 / 20 : cw / 12;
    g.fillStyle = T.b; for (let x = Math.floor(cx / step) * step, i = Math.round(x / step); x < cx + cw; x += step, i++) if (i % 2) { const r = rect(Math.max(x, cx), cy - m, Math.min(x + step, cx + cw), cy + ch + m); g.fillRect(...r); }
    // Kulüp işareti saha ortasında, oyuncu ve çizimleri bastırmayacak kadar soluk; küçük resimlerde yok.
    const mk = doc.mark !== false && Math.min(w.W, w.H) > 260 && clubMark(T.line); if (mk) { const p = toV(w, cx + cw / 2, cy + ch / 2), z = ch * .25 * w.s; g.globalAlpha = .32; g.drawImage(mk, p[0] - z / 2, p[1] - z / 2, z, z); g.globalAlpha = 1; }
    g.strokeStyle = g.fillStyle = T.line; g.lineWidth = Math.max(1.2, ch * .0026 * w.s); g.lineJoin = 'round'; g.lineCap = 'butt';
    g.save(); g.beginPath(); g.rect(...rect(cx - m, cy - m, cx + cw + m, cy + ch + m)); g.clip();
    const box = (x0, y0, x1, y1) => g.strokeRect(...rect(x0, y0, x1, y1));
    const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(...toV(w, x0, y0)); g.lineTo(...toV(w, x1, y1)); g.stroke(); };
    const arc = (x, y, r, a0, a1) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40; g.lineTo(...toV(w, x + r * Math.cos(a), y + r * Math.sin(a))); } g.stroke(); };
    const dot = (x, y, r) => { const p = toV(w, x, y); g.beginPath(); g.arc(p[0], p[1], Math.max(1.6, r * w.s), 0, 7); g.fill(); };
    if (kind === 'foot') {
      box(0, 0, 105, 68); line(52.5, 0, 52.5, 68); arc(52.5, 34, 9.15, 0, 2 * Math.PI); dot(52.5, 34, .35);
      for (const f of [0, 1]) {
        const X = v => f ? 105 - v : v, th = Math.acos(5.5 / 9.15);
        box(X(0), 13.84, X(16.5), 54.16); box(X(0), 24.84, X(5.5), 43.16); dot(X(11), 34, .35); box(X(0), 30.34, X(-2), 37.66);
        f ? arc(94, 34, 9.15, Math.PI - th, Math.PI + th) : arc(11, 34, 9.15, -th, th);
        const q = Math.PI / 2; f ? (arc(105, 0, 1, q, 2 * q), arc(105, 68, 1, 2 * q, 3 * q)) : (arc(0, 0, 1, 0, q), arc(0, 68, 1, 3 * q, 4 * q));
      }
      if (doc.pitch.type === 'box') { g.setLineDash([6, 6]); g.globalAlpha = .45; box(cx, cy, cx + cw, cy + ch); g.setLineDash([]); g.globalAlpha = 1; }
    } else if (kind === 'futsal') {
      box(0, 0, 40, 20); line(20, 0, 20, 20); arc(20, 10, 3, 0, 2 * Math.PI); dot(20, 10, .15);
      for (const f of [0, 1]) {
        const X = v => f ? 40 - v : v, q = Math.PI / 2; box(X(0), 8.5, X(-.9), 11.5); dot(X(6), 10, .12); dot(X(10), 10, .12); line(X(6), 8.42, X(6), 11.58);
        if (f) { arc(40, 8.42, 6, 2 * q, 3 * q); arc(40, 11.58, 6, q, 2 * q); } else { arc(0, 8.42, 6, 3 * q, 4 * q); arc(0, 11.58, 6, 0, q); }
      }
    } else box(cx, cy, cx + cw, cy + ch);
    g.restore();
  }

  // ---------- Öğeler ----------
  const lum = c => { const n = parseInt(String(c).slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  const inkOn = c => lum(c) > .58 ? '#17323A' : '#FFFFFF';
  const quad = (a, c, b, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };
  /** Okun orta noktası m verilir; eğri tam bu noktadan geçer. */
  const ctrl = (a, m, b) => [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2];
  /** Şeklin dünya koordinatında çokgen çizgisi. */
  function path(it) {
    const p = it.p;
    if (ARROW.includes(it.k)) { if (!it.m) return [p[0], p[1]]; const c = ctrl(p[0], it.m, p[1]), o = []; for (let i = 0; i <= 28; i++) o.push(quad(p[0], c, p[1], i / 28)); return o; }
    if (it.k === 'rect') return [p[0], [p[1][0], p[0][1]], p[1], [p[0][0], p[1][1]], p[0]];
    if (it.k === 'circle') { const cx = (p[0][0] + p[1][0]) / 2, cy = (p[0][1] + p[1][1]) / 2, rx = Math.abs(p[1][0] - p[0][0]) / 2, ry = Math.abs(p[1][1] - p[0][1]) / 2, o = []; for (let i = 0; i <= 48; i++) { const a = i / 24 * Math.PI; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return o; }
    if (it.k === 'poly' && p.length > 2) return [...p, p[0]];
    return p;
  }
  const textPx = (doc, it, w) => Math.max(9, radius(doc) / (doc.size || 1) * [.95, 1.35, 2][(it.size || 2) - 1] * w.s);
  const FONT = 'Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  let measure = null;
  function textBox(g, doc, it, w) {
    const px = textPx(doc, it, w), lines = String(it.text || '').split('\n'); g = g || measure; let W = px;
    if (g) { g.font = `800 ${px}px ${FONT}`; W = Math.max(...lines.map(l => g.measureText(l).width)); }
    const c = toV(w, ...it.p[0]), h = px * 1.22 * lines.length; return { x: c[0] - W / 2, y: c[1] - h / 2, w: W, h, px, lines, c };
  }
  const strokePx = (doc, it, w) => Math.max(1.6, base(doc) * [.004, .0072, .012][(it.w || 2) - 1] * w.s);

  function drawShape(g, doc, it, w) {
    g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = g.fillStyle = it.color || '#FFFFFF';
    if (it.k === 'text') {
      const b = textBox(g, doc, it, w); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = b.px * .2; g.strokeStyle = lum(it.color) > .45 ? 'rgba(10,30,34,.75)' : 'rgba(255,255,255,.85)';
      b.lines.forEach((l, i) => { const y = b.y + b.px * 1.22 * (i + .5); g.strokeText(l, b.c[0], y); g.fillText(l, b.c[0], y); }); g.restore(); return;
    }
    const lw = strokePx(doc, it, w), pts = path(it).map(q => toV(w, q[0], q[1])); g.lineWidth = lw;
    if (['circle', 'rect', 'poly'].includes(it.k)) {
      g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]));
      if (it.fill && it.p.length > 1) { g.globalAlpha = .28; g.fill(); g.globalAlpha = 1; } g.stroke(); g.restore(); return;
    }
    if (it.k === 'free') {
      g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 1) g.lineTo(pts[0][0] + .1, pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      if (pts.length > 1) g.lineTo(...pts[pts.length - 1]); g.stroke(); g.restore(); return;
    }
    // Oklar: gövde ucun içinde biter ki kalın çizgide uç sivri kalsın.
    const head = it.k === 'line' ? 0 : Math.max(9, lw * 3.6); let len = 0; const seg = [0];
    for (let i = 1; i < pts.length; i++) seg.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    if (len < 1) { g.restore(); return; }
    const at = d => { d = clamp(d, 0, len); let i = 1; while (i < seg.length - 1 && seg[i] < d) i++; const k = (d - seg[i - 1]) / ((seg[i] - seg[i - 1]) || 1), a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    const end = Math.max(0, len - head * .8);
    if (it.k === 'run') g.setLineDash([lw * 3.2, lw * 2.6]);
    g.beginPath();
    if (it.k === 'dribble') { const wave = Math.max(9, lw * 4.2), amp = wave * .32, n = Math.max(1, Math.round((end - wave * .5) / wave)), L = n * wave; for (let d = 0; d <= L; d += 1.5) { const q = at(d * Math.min(1, end / L)), o = Math.sin(d / wave * 2 * Math.PI) * amp; g.lineTo(q[0] - Math.sin(q[2]) * o, q[1] + Math.cos(q[2]) * o); } g.lineTo(...at(end).slice(0, 2)); }
    else for (let d = 0, n = it.m ? 40 : 1; d <= n; d++) { const q = at(end * d / n); g.lineTo(q[0], q[1]); }
    g.stroke(); g.setLineDash([]);
    if (head) { const t = pts[pts.length - 1], q = at(len - head), a = Math.atan2(t[1] - q[1], t[0] - q[0]); g.beginPath(); g.moveTo(t[0], t[1]); for (const k of [-1, 1]) g.lineTo(t[0] - head * Math.cos(a + k * .48), t[1] - head * Math.sin(a + k * .48)); g.closePath(); g.fill(); }
    g.restore();
  }
  const dirOf = it => Number.isFinite(it.dir) ? it.dir : it.team === 'b' ? 180 : 0;
  const viewAngle = (w, deg, x = 0, y = 0) => { const a = deg * Math.PI / 180, p = toV(w, x, y), q = toV(w, x + Math.cos(a), y + Math.sin(a)); return Math.atan2(q[1] - p[1], q[0] - p[0]); };
  const shortName = n => { const p = String(n || '').trim().split(/\s+/); return p.length < 2 ? p[0] : p[0] + ' ' + p[p.length - 1][0] + '.'; };
  function labels(doc) { // Aynı ad iki kez varsa soyadının baş harfi eklenir.
    const c = {}; for (const i of doc.items) if (i.t === 'p' && i.name) { const f = i.name.trim().split(/\s+/)[0]; c[i.team + f] = (c[i.team + f] || 0) + 1; }
    return i => { const f = String(i.name || '').trim().split(/\s+/)[0]; return c[i.team + f] > 1 ? shortName(i.name) : f; };
  }
  function drawPlayer(g, doc, it, w, label, photo) {
    const T = doc.teams[it.team] || doc.teams.a, col = it.vest || (it.gk ? T.gk : T.color), r = radius(doc) * w.s, [x, y] = toV(w, it.x, it.y);
    if (doc.show.dirs) { const a = viewAngle(w, dirOf(it)); g.beginPath(); g.moveTo(x + Math.cos(a) * r * 1.62, y + Math.sin(a) * r * 1.62); g.lineTo(x + Math.cos(a + .62) * r * 1.02, y + Math.sin(a + .62) * r * 1.02); g.lineTo(x + Math.cos(a - .62) * r * 1.02, y + Math.sin(a - .62) * r * 1.02); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(12,34,38,.55)'; g.lineWidth = Math.max(1, r * .08); g.stroke(); }
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill();
    if (photo) { g.save(); g.clip(); const k = Math.max(2 * r / photo.width, 2 * r / photo.height), W = photo.width * k; g.drawImage(photo, x - W / 2, y - r, W, photo.height * k); g.restore(); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = col; g.lineWidth = r * .2; g.stroke(); }
    else { g.strokeStyle = lum(col) > .58 ? 'rgba(12,34,38,.7)' : 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1.2, r * .11); g.stroke(); }
    if (it.no !== null && it.no !== undefined && it.no !== '') {
      const s = String(it.no); g.textAlign = 'center'; g.textBaseline = 'middle';
      if (photo) { const q = r * .52; g.beginPath(); g.arc(x + r * .74, y - r * .74, q, 0, 7); g.fillStyle = col; g.fill(); g.fillStyle = inkOn(col); g.font = `800 ${q * 1.15}px ${FONT}`; g.fillText(s, x + r * .74, y - r * .72); }
      else { g.fillStyle = inkOn(col); g.font = `800 ${r * (s.length > 2 ? .8 : 1.08)}px ${FONT}`; g.fillText(s, x, y + r * .06); }
    }
    if (doc.show.names && label) { const px = Math.max(9.5, r * .8); g.font = `700 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineWidth = px * .28; g.lineJoin = 'round'; const light = doc.pitch.theme === 'light'; g.strokeStyle = light ? 'rgba(255,255,255,.95)' : 'rgba(8,28,32,.8)'; g.fillStyle = light ? '#17323A' : '#FFFFFF'; g.strokeText(label, x, y + r * 1.16); g.fillText(label, x, y + r * 1.16); }
  }
  /** Malzeme çizimi: birim ölçekte, koyu dış çizgiyle (her saha renginde seçilsin). */
  function drawEquip(g, doc, it, w) {
    const U = unit(doc) * (it.sc || 1) * w.s, [x, y] = toV(w, it.x, it.y), c = it.color || EQUIP[it.k].color, dark = 'rgba(12,34,38,.8)';
    g.save(); g.translate(x, y); g.rotate(equipAngle(w, it)); g.scale(U, U); g.lineJoin = g.lineCap = 'round';
    const poly = p => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); }, oval = (a, b, rx, ry) => { g.beginPath(); g.ellipse(a, b, rx, ry, 0, 0, 7); };
    const face = (f, l = .1) => { g.lineWidth = l * 2; g.strokeStyle = dark; g.stroke(); g.fillStyle = f; g.fill(); };
    const bars = (ls, l) => { for (const [col, k] of [[dark, l + .14], [c, l]]) { g.strokeStyle = col; g.lineWidth = k; g.beginPath(); for (const [a, b, d, e] of ls) { g.moveTo(a, b); g.lineTo(d, e); } g.stroke(); } };
    if (it.k === 'ball') { oval(0, 0, .46, .46); face('#FFFFFF', .07); g.fillStyle = '#17262A'; poly([0, 1, 2, 3, 4].map(i => { const a = i * 1.2566 - 1.5708; return [.19 * Math.cos(a), .19 * Math.sin(a)]; })); g.fill(); g.strokeStyle = '#17262A'; g.lineWidth = .06; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.5708; g.moveTo(.19 * Math.cos(a), .19 * Math.sin(a)); g.lineTo(.42 * Math.cos(a), .42 * Math.sin(a)); } g.stroke(); }
    else if (it.k === 'cone') { oval(0, .55, .66, .2); face(c); poly([[-.44, .55], [-.1, -.74], [.1, -.74], [.44, .55]]); face(c); g.fillStyle = '#FFFFFF'; poly([[-.32, .1], [-.21, -.3], [.21, -.3], [.32, .1]]); g.fill(); }
    else if (it.k === 'disc') { oval(0, 0, .58, .33); face(c); oval(0, -.07, .22, .11); g.fillStyle = dark; g.fill(); }
    else if (it.k === 'pole') { oval(0, 1, .32, .14); face('#3B4A4E'); poly([[-.09, 1], [-.09, -1.15], [.09, -1.15], [.09, 1]]); face(c, .08); g.fillStyle = '#FFFFFF'; for (const q of [-.75, -.05]) g.fillRect(-.09, q, .18, .35); }
    else if (it.k === 'hurdle') bars([[0, -.92, 0, .92], [-.28, -.92, .28, -.92], [-.28, .92, .28, .92]], .16);
    else if (it.k === 'ladder') { const l = [[-2.45, -.48, 2.45, -.48], [-2.45, .48, 2.45, .48]]; for (let i = 0; i <= 8; i++) l.push([-2.45 + i * .6125, -.48, -2.45 + i * .6125, .48]); bars(l, .09); }
    else if (it.k === 'ring') { for (const [col, k] of [[dark, .26], [c, .14]]) { oval(0, 0, .62, .62); g.strokeStyle = col; g.lineWidth = k; g.stroke(); } }
    else if (it.k === 'dummy') { oval(0, 1.08, .5, .13); face('#3B4A4E'); g.beginPath(); g.moveTo(-.2, 1.05); g.lineTo(-.48, -.25); g.quadraticCurveTo(-.5, -.62, -.16, -.62); g.lineTo(.16, -.62); g.quadraticCurveTo(.5, -.62, .48, -.25); g.lineTo(.2, 1.05); g.closePath(); face(c); oval(0, -.9, .27, .27); face(c); }
    else { // Kale: ağzı dönük olduğu yöne (sağ) bakar.
      const [d, h] = it.k === 'goal' ? [.9, 1.5] : [.55, .7], a = -d / 2, b = d / 2; g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(a, -h, d, 2 * h); g.strokeStyle = doc.pitch.theme === 'light' ? 'rgba(12,34,38,.45)' : 'rgba(255,255,255,.6)'; g.lineWidth = .035; g.beginPath();
      for (let q = -h; q <= h + .01; q += h / 5) { g.moveTo(a, q); g.lineTo(b, q); } for (let q = a; q < b; q += d / 3) { g.moveTo(q, -h); g.lineTo(q, h); } g.stroke(); bars([[b, -h, a, -h], [a, -h, a, h], [a, h, b, h]], .07); bars([[b, -h, b, h]], .15);
    }
    g.restore();
  }
  function drawLock(g, x, y) { g.fillStyle = '#17323A'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 3.5, y - 1, 7, 5); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y - 1, 2.3, Math.PI, 0); g.stroke(); }

  /** Bütün öğeler. photos: url → hazır görsel. */
  function drawItems(g, doc, w, photos) {
    const lab = labels(doc);
    for (const it of doc.items) if (it.t === 's' && it.k !== 'text' && visible(doc, it)) drawShape(g, doc, it, w);
    for (const it of doc.items) if (it.t === 'e' && it.k !== 'ball') drawEquip(g, doc, it, w);
    const sg = linkSegs(doc); if (sg.length) { const r = radius(doc) * w.s; g.lineCap = 'round'; for (const [c, k] of [['rgba(12,34,38,.55)', .42], [LINK, .24]]) { g.strokeStyle = c; g.lineWidth = Math.max(1.5, r * k); g.beginPath(); for (const [a, b] of sg) { g.moveTo(...toV(w, a.x, a.y)); g.lineTo(...toV(w, b.x, b.y)); } g.stroke(); } }
    if (api.drawOrders) api.drawOrders(g, doc, w, false);
    for (const it of doc.items) if (it.t === 'p') drawPlayer(g, doc, it, w, lab(it), doc.show.photos && it.photo && photos ? photos(it.photo) : null);
    for (const it of doc.items) if (it.t === 'e' && it.k === 'ball') drawEquip(g, doc, it, w);
    for (const it of doc.items) if (it.t === 's' && it.k === 'text' && visible(doc, it)) drawShape(g, doc, it, w);
    if (api.drawOrders) api.drawOrders(g, doc, w, 'text');
  }
  function render(g, doc, W, H, photos) { const w = makeView(doc, W, H); drawPitch(g, doc, w); drawItems(g, doc, w, photos); return w; }

  // ---------- Dokunma ----------
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  function shapeDist(g, doc, it, w, p) {
    if (it.k === 'text') { const b = textBox(g, doc, it, w); return Math.hypot(Math.max(b.x - p[0], 0, p[0] - b.x - b.w), Math.max(b.y - p[1], 0, p[1] - b.y - b.h)); }
    const pts = path(it).map(q => toV(w, q[0], q[1])); if (pts.length === 1) return Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]);
    let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(p, pts[i - 1], pts[i])); return d;
  }
  /** p: ekran noktası. Oyuncu > yazı/çizgi > bölge içi. Dokunma alanı en az 44 px (yarıçap 22). */
  function hit(g, doc, w, p, only) {
    let best = null, bd = 1e9;
    if (only !== 's') for (const it of doc.items) if (it.t !== 's' && (only !== 'p' || it.t === 'p')) {
      const c = toV(w, it.x, it.y); let d = Math.hypot(p[0] - c[0], p[1] - c[1]), lim = Math.max(22, radius(doc) * w.s);
      if (it.t === 'e') { const a = -equipAngle(w, it), dx = p[0] - c[0], dy = p[1] - c[1], b = equipBox(doc, it, w), o = Math.hypot(Math.max(0, Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) - b[0]), Math.max(0, Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) - b[1])); lim = 22; if (o <= 6) d = Math.min(d, 12 + o); }
      if (d <= lim && d <= bd) { bd = d; best = it; }
    }
    if (best || only === 'p') return best;
    if (only === 's') { const e = hit(g, { ...doc, items: doc.items.filter(i => i.t === 'e') }, w, p); if (e) return e; } // silgi malzemeyi de siler
    for (const it of doc.items) if (it.t === 's' && visible(doc, it)) { const d = shapeDist(g, doc, it, w, p); if (d <= 18 && d <= bd) { bd = d; best = it; } }
    if (best) return best;
    for (let i = doc.items.length - 1; i >= 0; i--) { const it = doc.items[i]; if (it.t === 's' && visible(doc, it) && it.fill && ['circle', 'rect', 'poly'].includes(it.k) && inside(p, path(it).map(q => toV(w, q[0], q[1])))) return it; }
    return null;
  }
  const ptsOf = it => it.t !== 's' ? [[it.x, it.y]] : it.m ? [...it.p, it.m] : it.p;
  function bbox(it) { const p = it.t !== 's' ? ptsOf(it) : path(it), x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }
  const center = it => { const b = bbox(it); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
  function move(it, dx, dy) { if (it.t !== 's') { it.x = round(it.x + dx); it.y = round(it.y + dy); } else { it.p = it.p.map(q => [round(q[0] + dx), round(q[1] + dy)]); if (it.m) it.m = [round(it.m[0] + dx), round(it.m[1] + dy)]; } }
  /** Öğelerin merkezi sahanın görünen alanından (küçük pay ile) çıkmasın. */
  function clampMove(doc, its, dx, dy) {
    const [cx, cy, cw, ch] = area(doc), m = pad(doc) * .8; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const it of its) { const c = center(it); x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); }
    const lim = (d, lo, hi, a, b) => hi - lo > b - a ? d : clamp(d, Math.min(0, a - lo), Math.max(0, b - hi));
    return [lim(dx, x0, x1, cx - m, cx + cw + m), lim(dy, y0, y1, cy - m, cy + ch + m)];
  }
  /** Serbest çizgiyi sadeleştirir (Ramer–Douglas–Peucker). */
  function simplify(pts, eps) {
    if (pts.length < 3) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
    while (st.length) { const [a, b] = st.pop(); let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const d = segDist(pts[i], pts[a], pts[b]); if (d > m) { m = d; k = i; } } if (m > eps) { keep[k] = 1; st.push([a, k], [k, b]); } }
    return pts.filter((_, i) => keep[i]);
  }

  // ---------- Hizalama (ekranda görünen yöne göre) ----------
  function align(items, mode, orient) {
    const v = orient === 'v', S = it => { const c = center(it); return v ? [c[1], -c[0]] : c; }, put = (it, dx, dy) => v ? move(it, -dy, dx) : move(it, dx, dy);
    const cs = items.map(it => ({ it, c: S(it) })), xs = cs.map(o => o.c[0]), ys = cs.map(o => o.c[1]), mid = a => (Math.min(...a) + Math.max(...a)) / 2;
    if (mode === 'dx' || mode === 'dy') { const k = mode === 'dx' ? 0 : 1; cs.sort((a, b) => a.c[k] - b.c[k]); const lo = cs[0].c[k], st = (cs[cs.length - 1].c[k] - lo) / (cs.length - 1 || 1); cs.forEach((o, i) => { const d = lo + st * i - o.c[k]; k ? put(o.it, 0, d) : put(o.it, d, 0); }); return; }
    const t = { left: Math.min(...xs), right: Math.max(...xs), cx: mid(xs), top: Math.min(...ys), bottom: Math.max(...ys), cy: mid(ys) }[mode];
    cs.forEach(o => ['left', 'right', 'cx'].includes(mode) ? put(o.it, t - o.c[0], 0) : put(o.it, 0, t - o.c[1]));
  }

  // ---------- Diziliş ----------
  const sizeOf = f => f.split('-').reduce((a, b) => a + Number(b), 0) + 1;
  /** Dizilişin yerleri; spread: 'half' takım kendi yarısında, 'full' sahaya yayılmış. */
  function slots(form, type, team, spread, crop) {
    if (type === 'half' || type === 'box') spread = 'full'; // dar alanda yarıya sığmaz, oyuncular üst üste biner
    const rows = form.split('-').map(Number), R = rows.length, [cx, cy, cw, ch] = crop || PITCH[type].crop, nums = NUMS[form], far = spread === 'full' ? .82 : .45, near = spread === 'full' ? .2 : .155;
    const out = [{ role: 'GK', d: spread === 'full' ? .05 : .045, u: .5 }];
    rows.forEach((n, r) => {
      const d = R === 1 ? (near + far) / 2 : near + (far - near) * r / (R - 1), span = [0, .36, .58, .74, .8, .84][n - 1] ?? .84;
      for (let i = 0; i < n; i++) { const u = n === 1 ? .5 : .5 - span / 2 + span * i / (n - 1), wide = n >= 4 && (i === 0 || i === n - 1) ? (far - near) * .07 : 0; out.push({ role: r === 0 ? 'D' : r === R - 1 ? 'F' : 'M', d: d + (r === R - 1 ? 0 : wide), u }); }
    });
    return out.map((s, i) => ({ role: s.role, gk: i === 0, no: nums ? nums[i] : i + 1, x: round(cx + cw * (team === 'b' ? 1 - s.d : s.d)), y: round(cy + ch * (team === 'b' ? 1 - s.u : s.u)) }));
  }
  /** Forma numarası: 0, boş ya da bozuk değer numara sayılmaz. */
  const num = v => { const n = Number(v); return v !== null && v !== '' && Number.isInteger(n) && n > 0 && n < 1000 ? n : null; };
  /** Oyuncuya numara verir. want kadrodaki gerçek numaradır; yoksa takımda kullanılmayan sıradaki numara verilir (an: 1, kendiliğinden verildi). */
  function giveNo(doc, team, it, want) {
    const others = [...doc.items.filter(i => i.t === 'p' && i.team === team), ...doc.bench[team]].filter(p => p !== it), w = num(want), used = new Set(others.map(p => num(p.no)));
    if (w) { it.no = w; delete it.an; const o = others.find(p => num(p.no) === w && (p.an || !p.name)); if (o) { o.no = null; giveNo(doc, team, o); } return it; }
    if (!num(it.no) || used.has(num(it.no))) { let n = 1; while (used.has(n)) n++; it.no = n; }
    if (it.name) it.an = 1; else delete it.an; return it;
  }
  const person = p => ({ no: num(p.no), name: p.name || '', pid: p.pid || null, photo: p.photo || null, role: p.role || null, ...(p.an ? { an: 1 } : {}) });
  /** Dizilişi uygular: sahadaki isimler en yakın yere geçer, artan isimler yedeğe iner, boş yerler numarayla dolar. */
  function applyFormation(doc, team, form, spread) {
    const S = slots(form, doc.pitch.type, team, spread, area(doc)), old = doc.items.filter(i => i.t === 'p' && i.team === team), used = new Set(), got = Array(S.length).fill(null);
    const take = (i, p) => { got[i] = p; used.add(p); };
    const gk = old.find(p => p.gk); if (gk) take(0, gk);
    const pairs = []; old.forEach(p => { if (!used.has(p) && !p.gk) S.forEach((s, i) => { if (i) pairs.push([Math.hypot(p.x - s.x, p.y - s.y) - (p.name ? 1000 : 0), i, p]); }); });
    pairs.sort((a, b) => a[0] - b[0]); for (const [, i, p] of pairs) if (!got[i] && !used.has(p)) take(i, p);
    const rest = old.filter(p => !used.has(p)); for (const p of rest) if (p.name) doc.bench[team].push(person(p));
    // Adsız oyuncular yeni dizilişin numarasını alır; adı olanlar kendi numarasını korur.
    const taken = new Set(got.filter(p => p && p.name && num(p.no)).map(p => num(p.no))); let next = 1; const free = n => { if (n && !taken.has(n)) { taken.add(n); return n; } while (taken.has(next)) next++; taken.add(next); return next; };
    const neu = S.map((s, i) => { const p = got[i]; return p ? Object.assign(p, { x: s.x, y: s.y, role: s.role, gk: s.gk, no: p.name ? p.no : free(s.no) }) : { id: iid(), t: 'p', team, gk: s.gk, role: s.role, no: free(s.no), name: '', pid: null, photo: null, x: s.x, y: s.y, dir: null }; });
    doc.items = [...doc.items.filter(i => !(i.t === 'p' && i.team === team)), ...neu]; doc.teams[team].form = form; for (const p of neu) if (!num(p.no)) giveNo(doc, team, p);
    return rest.filter(p => p.name).length;
  }
  const POS_ROLE = { goalkeeper: 'GK', defender: 'D', midfielder: 'M', forward: 'F' };
  /** Kadrodan oyuncuyu sahaya alır: mevkisine uyan ilk adsız yer, yoksa herhangi adsız yer, o da yoksa yeni oyuncu. */
  function placePlayer(doc, team, pl) {
    const role = POS_ROLE[pl.pos] || pl.role || null, empty = doc.items.filter(i => i.t === 'p' && i.team === team && !i.name);
    const slot = empty.find(i => i.role === role) || empty.find(i => role === 'GK' ? i.gk : !i.gk) || (role ? null : empty[0]);
    const who = { name: pl.name, pid: pl.pid ?? pl.id ?? null, photo: pl.photo || null };
    if (slot) { Object.assign(slot, who); return giveNo(doc, team, slot, pl.an ? null : pl.no); }
    // Boş yer kalmadıysa kenarda, kimsenin üstüne binmeyen ilk noktaya konur.
    const [cx, cy, cw, ch] = area(doc), R = radius(doc) * 2.6, us = doc.items.filter(i => i.t === 'p'), q = [cx + cw * (team === 'b' ? .7 : .3), cy + ch * .06];
    for (let n = 0; n < 60 && us.some(i => Math.hypot(i.x - q[0], i.y - q[1]) < R); n++) { q[1] += ch * .08; if (q[1] > cy + ch * .95) { q[1] = cy + ch * .06; q[0] += cw * .07 * (team === 'b' ? -1 : 1); } }
    const it = { id: iid(), t: 'p', team, gk: role === 'GK' && !doc.items.some(i => i.t === 'p' && i.team === team && i.gk), role, no: num(pl.no), x: round(q[0]), y: round(q[1]), dir: null, ...who };
    doc.items.push(it); return giveNo(doc, team, it, pl.an ? null : pl.no);
  }
  /** Saha türü değişimi: farklı sahaya geçince oranla taşır; aynı sahanın başka kesitinde yerinde bırakır. */
  function setPitch(doc, type, photo) {
    const from = area(doc), w = PITCH[doc.pitch.type].world, to = PITCH[type]; if (type === doc.pitch.type && !photo) return 0;
    doc.pitch.type = type; if (photo) { doc.pitch.photo = photo.uid; doc.pitch.ar = photo.ar; } else { delete doc.pitch.photo; delete doc.pitch.ar; }
    if (w !== to.world || photo) fit(doc, from, area(doc));
    const [x, y, W, H] = area(doc); return doc.items.filter(i => { const c = center(i); return c[0] < x - 1 || c[0] > x + W + 1 || c[1] < y - 1 || c[1] > y + H + 1; }).length;
  }
  function fit(doc, a, b) { const f = q => [round(b[0] + (q[0] - a[0]) / a[2] * b[2]), round(b[1] + (q[1] - a[1]) / a[3] * b[3])]; for (const i of doc.items) if (i.t !== 's') { [i.x, i.y] = f([i.x, i.y]); if (i.tr) i.tr = i.tr.map(q => [...f(q), q[2], ...(q.length > 3 ? f([q[3], q[4]]) : [])]); } else { i.p = i.p.map(f); if (i.m) i.m = f(i.m); } for (const k of doc.frames || []) for (const o of k.c || []) { if (o.to) o.to = f(o.to); if (o.m) o.m = f(o.m); delete o.of; } }

  const api = { LINK, link, linkOf, linkSegs, movers, clubMark, setClub, club: () => clubInfo, setLogo: im => { markLogo = im; marks = {}; }, labels, area, cleanMatch, parseYt, setPhotos: f => { photoOf = f; }, FONT, lum, drawPlayer, EQUIP, TOPICS, AGES, MAX_FRAMES, FRAME_S, cleanMeta, animated, visible, setFrame, syncFrames, addFrame, delFrame, trail, player, cover, figure, unit, equipBox, equipAngle, drawEquip, drawShape, quad, ctrl, FOOT, PITCH, THEMES, FORMS, COLORS, TEAM_COLORS, DRAW, ARROW, POS_ROLE, round, clamp, clone, uid, iid, newDoc, normalize, makeView, toV, fromV, radius, drawPitch, drawItems, drawLock, render, hit, shapeDist, textBox, path, bbox, center, move, clampMove, simplify, align, sizeOf, slots, applyFormation, placePlayer, person, num, giveNo, setPitch, fit, dirOf, viewAngle, inkOn, setMeasure: g => { measure = g; } };
  root.bttCore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
