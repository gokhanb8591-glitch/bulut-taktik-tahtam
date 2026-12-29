/* Canlı ortak tahta: iki hoca aynı tahtayı ayrı telefonlardan düzenler. Sunucuya birkaç saniyede bir sorulur, tahta parça parça birleşir:
 * ayrı oyuncuları aynı anda oynatmak birbirini ezmez, aynı oyuncuda son değişiklik geçer. Açık kare herkesin kendisinindir.
 * Tahta açan hocanındır ve onun telefonunda kalır; katılanın telefonuna yazılmaz, isterse kopyasını alır.
 * G saf işlevlerdir: split tahtayı parçalara ayırır, diff değişenleri bulur, apply gelenleri işler. */
(root => {
  'use strict';
  const T = root.bttCore || require('./core.js');
  const SKIP = new Set(['items', 'fi', 'voice', 'quiz', 'match', 'meta']); // kişiye ya da telefona ait olanlar gönderilmez
  /** Tahta → parça haritası (anahtar → metin). Yeri karelerde yazan öğenin o anki yeri gönderilmez; o, bakanın açık karesine göre değişir. */
  function split(doc) {
    const m = new Map();
    for (const k of Object.keys(doc)) if (!SKIP.has(k) && doc[k] !== undefined) m.set('f:' + k, JSON.stringify(doc[k]));
    for (const i of doc.items) {
      const o = { ...i };
      if (o.tr) {
        delete o.x;
        delete o.y;
        delete o.dir;
      }
      m.set('i:' + i.id, JSON.stringify(o));
    }
    return m;
  }
  function diff(was, now) {
    const o = [];
    for (const [k, v] of now) if (was.get(k) !== v) o.push([k, JSON.parse(v)]);
    for (const k of was.keys()) if (!now.has(k)) o.push([k, null]);
    return o;
  }
  /** Gelen parçaları tahtaya işler, açık kareyi korur. */
  function apply(doc, ops) {
    const d = { ...doc, items: doc.items.slice() },
      fi = doc.fi || 0;
    for (const [k, raw] of ops) {
      const id = k.slice(2),
        v = T.clean(raw);
      if (k[0] === 'f') {
        if (SKIP.has(id)) continue;
        if (v === null) delete d[id];
        else d[id] = v;
        continue;
      }
      const n = d.items.findIndex(x => x.id === id);
      if (v === null) {
        if (n >= 0) d.items.splice(n, 1);
      } else {
        if (!/^[\w-]{1,60}$/.test(id)) continue;
        const o = Array.isArray(v.tr) && v.tr[0] ? { ...v, id, x: v.tr[0][0], y: v.tr[0][1], dir: v.tr[0][2] } : { ...v, id };
        if (n >= 0) d.items[n] = o;
        else d.items.push(o);
      }
    }
    // Biri kare eklerken öbürü oyuncu oynattıysa yolların boyu tutmaz; oyuncunun hareketi silinmesin diye son yeriyle tamamlanır.
    const N = Array.isArray(d.frames) ? d.frames.length : 0;
    if (N > 1) d.items = d.items.map(i => (Array.isArray(i.tr) && i.tr.length && i.tr.length !== N ? { ...i, tr: Array.from({ length: N }, (_, k) => i.tr[k] || i.tr[i.tr.length - 1]) } : i));
    const n = T.normalize(T.clone(d));
    T.setFrame(n, fi);
    return n;
  }
  const empty = () => ({ ...T.newDoc(), items: [] });
  const G = { split, diff, apply, empty };

  root.bttCanli = u => {
    const { ST, U, $, esc, ic, toast, sheet, closeSheet, fail } = u,
      COL = ['#FF4FA3', '#FFD43B', '#9B6BFF', '#FF8A3D', '#3DDC97'],
      CID = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
    let L = null;
    const post = (a, o) => U.api('POST', '/live/' + a, { cid: CID, ...o }),
      nice = c => c.slice(0, 3) + ' ' + c.slice(3),
      active = E => !!L && L.E === E;
    function bind(E, r, code, owner) {
      stop();
      L = { E, id: r.live, seq: r.seq, code, owner, who: r.who || [], base: split(E.doc), t: 0, busy: false, bad: 0, wait: [], act: Date.now() };
      tick(200);
      pill();
    }
    /** Tahtayı canlı açar. Süren oturum varsa oradaki son hâl yüklenir; telefondaki hâl geri al listesinde kalır. */
    async function start(E) {
      if (E.doc.pitch.type === 'photo') return toast(tr("ct_foto_yok"));
      try {
        await E.chain;
        const r = await post('start', { uid: E.rec.uid, name: E.rec.name, ops: diff(new Map(), split(E.doc)) });
        if (u.ed() !== E) return;
        if (r.resumed && r.ops.length) u.put(E, keep(E.doc, apply(empty(), r.ops)), true);
        bind(E, r, r.code, true);
        info();
      } catch (e) {
        fail(e);
      }
    }
    /** Karşıya gitmeyen alanlar (ses, soru, maç, notlar) benim tahtamda olduğu gibi kalır. */
    const keep = (was, d) => {
      for (const k of SKIP) if (k !== 'items' && k !== 'fi' && was[k] !== undefined) d[k] = was[k];
      return d;
    };
    function joinSheet() {
      const s = sheet(tr("ct_katil"), `<p class="note">${tr("ct_katil_notu")}</p><label class="fd"><span>${tr("ct_kod")}</span><input class="kod" data-c inputmode="numeric" maxlength="7" autocomplete="off"></label><p class="er" role="alert"></p>`, { footer: `<button type="button" class="btn" data-ok>${tr("ct_katil_dugme")}</button>` }),
        i = $('[data-c]', s),
        b = $('[data-ok]', s),
        er = $('.er', s);
      i.focus();
      const go = async () => {
        const code = i.value.replace(/\D/g, '');
        if (code.length !== 6) {
          er.textContent = tr("ct_kod_6");
          return i.focus();
        }
        b.disabled = true;
        er.textContent = '';
        try {
          const r = await post('join', { code });
          if (!s.isConnected) return post('end', { live: r.live }).catch(() => {});
          closeSheet();
          bind(u.open({ uid: T.uid(), name: r.name, kind: 'board', data: apply(empty(), r.ops) }), r, code, false);
          toast(tr("ct_katildin", r.owner));
        } catch (e) {
          if (!s.isConnected) return;
          b.disabled = false;
          er.textContent = e.message;
        }
      };
      b.onclick = go;
      i.onkeydown = e => {
        if (e.key === 'Enter') go();
      };
    }
    const copy = (E, name = E.rec.name) => ST.create({ kind: 'board', name, data: T.clone(E.doc) }).then(() => toast(tr("kopya_senin_tahtalarina_eklendi"))).catch(fail);
    function info() {
      if (!L) return;
      const x = L,
        s = sheet(
          tr("ct_baslik"),
          `<p class="note">${x.owner ? tr("ct_sahip_notu") : tr("ct_konuk_notu")}</p>${x.owner ? `<div class="kodb" aria-label="${esc(x.code.split('').join(' '))}">${nice(x.code)}</div>` : ''}<h4>${tr("ct_kimler")}</h4><p>${tr("ct_sen")}${x.who.map((w, i) => `, <b style="border-bottom:3px solid ${COL[i % 5]}">${esc(w.name)}</b>`).join('')}</p>${x.owner ? `<button type="button" class="mi" data-sd>${ic('share')}<span>${tr("ct_kod_gonder")}</span></button>` : `<button type="button" class="mi" data-cp>${ic('copy')}<span>${tr("ct_kopya")}</span></button>`}<button type="button" class="mi d" data-end>${ic('close')}<span>${x.owner ? tr("ct_bitir") : tr("ct_cik")}</span></button>`,
        ),
        c = $('[data-cp]', s),
        d = $('[data-sd]', s);
      if (c)
        c.onclick = () => {
          closeSheet();
          copy(x.E);
        };
      if (d) d.onclick = () => u.send(tr("ct_mesaj", nice(x.code)));
      $('[data-end]', s).onclick = () => {
        closeSheet();
        finish();
      };
    }
    async function finish() {
      const x = L;
      if (!x) return;
      await round(true).catch(() => {});
      stop();
      post('end', { live: x.id, close: x.owner ? 1 : 0 }).catch(() => {});
      if (x.owner) toast(tr("ct_bitti_sahip"));
      else {
        u.close();
        toast(tr("ct_ciktin"));
      }
    }
    /** Tahta kapanınca son değişiklikler gider ve listeden düşülür. Sahibinin oturumu süresince açık kalır; tahtayı açıp sürdürebilir. */
    function leave(E) {
      if (!active(E)) return;
      const x = L,
        ops = diff(x.base, split(E.doc)),
        bye = () => post('end', { live: x.id }).catch(() => {});
      stop();
      ops.length ? post('sync', { live: x.id, since: x.seq, ops, sel: [] }).catch(() => {}).then(bye) : bye();
    }
    function stop() {
      if (!L) return;
      clearTimeout(L.t);
      const E = L.E;
      L = null;
      if (u.ed() === E) pill();
    }
    function tick(ms) {
      if (!L) return;
      clearTimeout(L.t);
      const x = L;
      x.t = setTimeout(() => {
        if (L === x) round();
      }, ms);
    }
    /** Bekleme: ikisi de çalışırken bir saniye; kimse yokken ya da tahta dururken seyrekleşir. Pil ve sunucu yorulmaz. */
    const pause = x => (x.bad ? Math.min(15000, 2000 * x.bad) : !x.who.length ? 3000 : Date.now() - x.act < 20000 ? 1100 : 2200);
    async function round(last) {
      const x = L;
      if (!x) return;
      if (u.ed() !== x.E) return stop();
      if (x.busy) return last ? new Promise(ok => setTimeout(ok, 700)).then(() => round()) : undefined;
      if (document.hidden && !last) return tick(5000);
      x.busy = true;
      const E = x.E,
        now = split(E.doc),
        out = E.G && E.G.dirty ? [] : diff(x.base, now);
      try {
        const r = await post('sync', { live: x.id, since: x.seq, ops: out, sel: [...E.sel].slice(0, 8) });
        if (L !== x) return;
        x.bad = 0;
        if (r.ended) {
          stop();
          if (x.owner) return toast(tr("ct_sure_sahip"));
          const keepIt = { doc: T.clone(E.doc), rec: E.rec };
          u.close();
          return toast(tr("ct_sure_konuk"), tr("ct_kopya_kisa"), () => copy(keepIt));
        }
        for (const [k, v] of out) v === null ? x.base.delete(k) : x.base.set(k, now.get(k));
        if (out.length || r.ops.length) x.act = Date.now();
        x.seq = r.seq;
        const came = r.who.filter(w => !x.who.some(o => o.id === w.id)),
          gone = x.who.filter(w => !r.who.some(o => o.id === w.id)),
          sel = JSON.stringify(r.who) !== JSON.stringify(x.who);
        x.who = r.who;
        if (came.length) toast(tr("ct_geldi", came.map(w => w.name).join(', ')));
        else if (gone.length) toast(tr("ct_gitti", gone.map(w => w.name).join(', ')));
        x.wait.push(...r.ops);
        merge(x);
        if (sel) u.paint();
      } catch (e) {
        if (L !== x) return;
        x.bad++;
        if ([400, 401, 403, 413].includes(e.status)) {
          stop();
          fail(e);
        }
      } finally {
        x.busy = false;
        if (L === x) {
          pill();
          tick(pause(x));
        }
      }
    }
    /** Parmak sahadayken gelen değişiklik bekletilir; elindeki oyuncu kaymaz. Bu arada benim de değiştirdiğim parça bende kalır, birazdan gönderilir. */
    function merge(x) {
      const E = x.E;
      if (!x.wait.length || E.G || E.poly || E.play || E.ask || u.busy()) return;
      const ops = x.wait;
      x.wait = [];
      const now = split(E.doc),
        take = ops.filter(([k]) => now.get(k) === x.base.get(k));
      for (const [k, v] of ops) if (v === null) x.base.delete(k);
      if (!take.length) return;
      const d = keep(E.doc, apply(E.doc, take)),
        s = split(d);
      for (const [k] of take) s.has(k) ? x.base.set(k, s.get(k)) : x.base.delete(k);
      u.put(E, d, false, take);
    }
    /** Tahta değişti: beklemeden gönderilir. */
    const poke = () => {
      if (!L || L.busy) return;
      merge(L);
      tick(250);
    };
    /** Tahtanın üstünde canlı düğmesi: kimler var, bağlantı var mı. */
    function pill() {
      const o = $('.cv .clp');
      if (!L) {
        if (o) o.remove();
        return;
      }
      const b = o || document.createElement('button'),
        t = L.bad ? tr("ct_bekliyor") : L.who.length ? tr("ct_canli", L.who.map(w => w.name.split(' ')[0]).join(', ')) : L.owner ? tr("ct_canli", nice(L.code)) : tr("ct_yalniz");
      b.type = 'button';
      b.className = 'clp' + (L.bad ? ' w' : '');
      if (b._t !== t) {
        b._t = t;
        b.innerHTML = '<i></i>' + esc(t);
      }
      b.onclick = info;
      if (!o) $('.cv').append(b);
    }
    /** Öbür hocanın seçtiği oyuncuların çevresinde onun rengiyle halka. */
    function marks(g, d, w) {
      if (!L) return;
      L.who.forEach((h, n) => {
        for (const id of h.sel) {
          const i = d.items.find(q => q.id === id);
          if (!i) continue;
          const c = T.center(i),
            [x, y] = T.toV(w, ...c),
            r = T.radius(d) * (w.d3 ? w.at(...c) : w.s) * 1.45;
          g.save();
          g.strokeStyle = COL[n % 5];
          g.lineWidth = 3;
          g.setLineDash([8, 5]);
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.stroke();
          g.restore();
        }
      });
    }
    return { start, joinSheet, info, leave, poke, marks, pill, active };
  };
  root.bttCanli.G = G;
  if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
