/* Bulut Taktik Tahtam: sunum ekranı ve tahta fotoğrafları. */
(root => {
  'use strict';
  const T = root.bttCore, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IC = { share: '<circle cx="6" cy="12" r="2.500"/><circle cx="17" cy="5.500" r="2.500"/><circle cx="17" cy="18.500" r="2.500"/><path d="M8.200 10.800l6.600-4M8.200 13.200l6.600 4"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', play: '<path d="M7 4.500l12 7.500-12 7.500z"/>', pause: '<path d="M8 5v14M16 5v14"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', fprev: '<path d="M17 5l-8 7 8 7M6 5v14"/>', fnext: '<path d="M7 5l8 7-8 7M18 5v14"/>', video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>', loop: '<path d="M5 11a6 6 0 016-5h7M15 3l3 3-3 3M19 13a6 6 0 01-6 5H6M9 21l-3-3 3-3"/>' };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

  // ---------- Tahta fotoğrafları ----------
  const imgs = new Map(); let source = () => Promise.resolve(null);
  /** Fotoğrafı yükler; bir kez çözülür, bulunamazsa null (sonraki istekte yeniden denenir). */
  function load(uid) {
    let o = imgs.get(uid); if (o) return o.p; o = { im: null }; imgs.set(uid, o);
    o.p = Promise.resolve(source(uid)).then(src => src ? new Promise((ok, no) => { const i = new Image(); i.onload = () => { o.im = i; ok(i); }; i.onerror = no; i.src = src; }) : null).catch(() => null).then(i => { if (!i) imgs.delete(uid); return i; }); return o.p;
  }
  const get = uid => { const o = imgs.get(uid); return o && o.im; };
  T.setPhotos(get);
  /** Kulüp logosu sahaya ve panolara basılır; hazır olunca cb çağrılır. */
  let logoOk; const logo = new Promise(ok => { logoOk = ok; });
  /** src: kulüp logosu (data URL) ya da boş. */
  const setLogo = src => new Promise(ok => { const end = im => { T.setLogo(im); logoOk(); ok(); }; if (!src) return end(null); const i = new Image(); i.onload = () => end(i); i.onerror = () => end(null); i.src = src; });
  const ready = doc => doc.pitch.type === 'photo' ? load(doc.pitch.photo) : Promise.resolve(null);

  /** Ekranın biçimine göre yön: geniş ekranda yatay, dikey ekranda dikey saha. */
  const fitOrient = (doc, W, H) => ({ ...doc, pitch: { ...doc.pitch, orient: W > H * 1.05 ? 'h' : H > W * 1.05 ? 'v' : doc.pitch.orient } });

  /** YouTube penceresi. Video YouTube'dan açılır; internet ister. */
  function video(v) {
    const b = document.createElement('div'); b.className = 'bk c vd'; const u = `https://www.youtube-nocookie.com/embed/${v.id}?start=${v.t || 0}&playsinline=1&rel=0`;
    b.innerHTML = `<div class="sh" role="dialog" aria-modal="true" aria-label="${tr("video")}"><header><b>${esc(v.n || tr("ornek_pozisyon"))}</b><button type="button" class="ib" data-vx aria-label="${tr("kapat")}">${ic('close')}</button></header><div class="vf"><iframe src="${u}" title="${esc(v.n || 'YouTube videosu')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${navigator.onLine === false ? `<p class="warn" style="margin:0 18px 8px">${tr("internet_yok_video_youtube_dan_acildigi")}</p>` : ''}<p class="note" style="padding:0 18px 12px">${tr("acilmazsa")} <a href="https://www.youtube.com/watch?v=${v.id}&t=${v.t || 0}s" target="_blank" rel="noopener">${tr("youtube_da_izle")}</a></p></div>`;
    b.onclick = e => { if (e.target === b || e.target.closest('[data-vx]')) b.remove(); }; document.body.append(b); return b;
  }

  // ---------- 3 boyut ----------
  let lib3 = null;
  /** 3D dosyaları yalnız ilk 3D açılışında yüklenir (uygulamanın içinden, internetsiz). */
  function load3() {
    const one = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/${f}.js`; s.onload = () => ok(); s.onerror = () => { s.remove(); no(new Error('3D')); }; document.head.append(s); });
    return lib3 || (lib3 = one('three').then(() => one('view3d')).then(() => root.btt3d).catch(e => { lib3 = null; throw e; }));
  }

  /**
   * Sunum: list = [{ name, sub, load: () => Promise<data> }]. Sağa sola kaydırınca tahta değişir, dokununca düğmeler gizlenir ya da görünür.
   * o: { start, onClose, players: url → görsel, d3: 3D ile aç, share: (öğe, tahta, 3D bakış açısı) paylaş menüsü }. onClose yoksa kapatma düğmesi çıkmaz (paylaşılan tek tahta).
   */
  function show(list, o = {}) {
    const el = document.createElement('div'); el.className = 'pz'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', tr("sunum"));
    el.innerHTML = `<canvas></canvas><div class="pt0"><div><b></b><small></small></div>${o.share ? `<button type="button" data-z="share" aria-label="${tr("paylas")}">${ic('share')}</button>` : ''}<button type="button" class="d3" data-z="d3" aria-label="${tr("3_boyutlu_gorunum")}"><i>${tr("3d")}</i></button>${o.onClose ? `<button type="button" data-z="close" aria-label="${tr("sunumu_kapat")}">${ic('close')}</button>` : ''}</div><div class="pw"><div class="pk" hidden></div><div class="pb"></div></div>`;
    document.body.append(el); const cv = el.querySelector('canvas'), g = cv.getContext('2d'), $ = q => el.querySelector(q);
    let i = Math.max(0, Math.min(list.length - 1, o.start || 0)), raw = null, doc = null, P = null, W = 0, H = 0, raf = 0, hideT = 0, dead = false, seq = 0, sp = 1, loop = true, p0 = null, lock = null;
    const players = o.players || (() => null);
    // 3D açıkken üstte ayrı bir tuval durur; düz tahta altında hazır bekler.
    let D = null, want3 = !!o.d3, view3 = null, busy3 = false; const can3 = () => raw && raw.pitch.type !== 'photo', now3 = () => P && P.t >= 0 ? P.pl.doc : raw;
    const note = t => { const n = document.createElement('p'); n.className = 'pn'; n.textContent = t; el.append(n); setTimeout(() => n.remove(), 3500); };
    function off3() { if (!D) return; const d = D; D = null; d.api.dispose(); d.cv.remove(); el.classList.remove('is3'); }
    /** 3D'yi kurar ya da açık tahtaya geçirir. Açılamazsa düz görünüm kalır ve nedeni söylenir. */
    async function on3() {
      if (!want3 || !can3()) { off3(); return bar(); } if (D) { D.api.set(now3()); D.api.view(view3); return bar(); } if (busy3) return; busy3 = true; bar(); let K; try { K = await load3(); } catch (_) { busy3 = false; want3 = false; if (!dead) { bar(); note(tr("3d_gorunumu_ilk_kez_acmak_icin")); } return; }
      busy3 = false; if (dead || !want3 || !can3()) return bar(); const c = document.createElement('canvas'); c.className = 'c3'; cv.after(c);
      try { const api = K.create(c, { players, tap: toggle, onLost: () => { off3(); want3 = false; bar(); draw(); note(tr("telefonun_bellegi_yetmedigi_icin_duz_gorunum")); } }); D = { api, cv: c }; view3 = view3 || (W > H ? 'side' : 'goal'); api.size(W, H); api.set(now3()); api.view(view3); el.classList.add('is3'); }
      catch (_) { if (D) off3(); else c.remove(); want3 = false; note(tr("bu_cihaz_3d_gorunumu_desteklemiyor")); draw(); } bar();
    }
    const toggle = () => { if (el.classList.contains('hid')) wake(); else { clearTimeout(hideT); el.classList.add('hid'); } };
    function draw() {
      if (D && raw) return D.api.sync(now3()); if (dead || !W) return; const k = Math.min(2, devicePixelRatio || 1); g.setTransform(k, 0, 0, k, 0, 0); if (!raw) { g.fillStyle = '#17282C'; g.fillRect(0, 0, W, H); return; }
      T.render(g, P && P.t >= 0 ? P.pl.doc : doc, W, H, players);
    }
    function size() { const r = el.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), t = P && P.t; W = r.width; H = r.height; cv.width = Math.round(W * k); cv.height = Math.round(H * k); if (raw) { doc = fitOrient(raw, W, H); if (doc.frames) { P = { ...P, pl: T.player(doc) }; if (t >= 0) P.pl.at(t); } } if (D && D.api.size(W, H)) D.api.view(view3); draw(); }
    const n = () => (raw && raw.frames ? raw.frames.length : 0);
    function bar() {
      const b = (k, icon, t, dis) => `<button type="button" data-z="${k}" aria-label="${t}" ${dis ? 'disabled' : ''}>${icon.startsWith('<') ? icon : ic(icon)}</button>`, m = list.length > 1;
      $('.pb').innerHTML = (m ? b('prev', 'prev', tr("onceki_tahta"), !i) : '') + (n() ? b('fprev', 'fprev', tr("onceki_kare")) + b('play', P && P.on ? 'pause' : 'play', P && P.on ? tr("durdur") : tr("oynat")) + b('fnext', 'fnext', tr("sonraki_kare")) + b('sp', `<i>${String(sp).replace('.', ',')}x</i>`, tr("hiz")) : '') + (raw && raw.yt ? raw.yt.map((v, q) => b('v' + q, 'video', v.n || tr("video"))).join('') : '') + (m ? b('next', 'next', tr("sonraki_tahta"), i === list.length - 1) : ''); $('.pb').hidden = !$('.pb').innerHTML;
      const t3 = $('.d3'), k3 = $('.pk'); t3.hidden = !can3(); t3.disabled = busy3; t3.classList.toggle('on', !!D); t3.setAttribute('aria-pressed', !!D); k3.hidden = !D; if (D) k3.innerHTML = Object.entries(root.btt3d.VIEWS).map(([k, v]) => `<button type="button" data-z="k:${k}" class="${k === view3 ? 'on' : ''}">${v.label}</button>`).join('');
      const x = list[i]; $('.pt0 b').textContent = x.name; $('.pt0 small').textContent = [m ? `${i + 1}/${list.length}` : '', x.sub].filter(Boolean).join(' · ');
    }
    function pause() { if (P) P.on = false; cancelAnimationFrame(raf); }
    function play() {
      if (!n()) return; if (P.t < 0 || P.t >= n() - 1) P.t = 0; P.on = true; let last = 0, hold = 0; const me = P;
      const tick = now => { if (dead || P !== me && (!P || !P.on) || !P.on) return; const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; if (P.t >= n() - 1) { hold += dt; if (!loop) { P.on = false; bar(); return; } if (hold > .8) { P.t = 0; hold = 0; } } else P.t = Math.min(n() - 1, P.t + dt * sp / raw.frames[Math.floor(P.t) + 1].s); P.pl.at(P.t); draw(); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick); bar(); wake();
    }
    const frame = d => { pause(); const t = P.t < 0 ? 0 : P.t; P.t = Math.max(0, Math.min(n() - 1, d > 0 ? Math.floor(t) + 1 : Math.ceil(t) - 1)); P.pl.at(P.t); bar(); draw(); };
    async function go(k, dir) {
      if (k < 0 || k >= list.length) return; pause(); i = k; const me = ++seq; raw = doc = P = null; bar(); $('.pt0 small').textContent = tr("yukleniyor"); let d = null; try { d = await list[k].load(); } catch (_) {} if (dead || me !== seq) return;
      if (!d) { draw(); bar(); $('.pt0 small').textContent = tr("bu_tahta_acilamadi"); return; } raw = T.cover(d); doc = fitOrient(raw, W, H); if (raw.frames) P = { pl: T.player(doc), t: 0, on: false }; draw(); bar(); if (P) P.pl.at(0); on3();
      if (dir && cv.animate) cv.animate([{ transform: `translateX(${dir * 12}%)`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
      ready(raw).then(() => me === seq && draw()); if (raw.show.photos && o.warm) o.warm(raw).then(() => { if (me !== seq) return; if (D) D.api.set(now3()); draw(); }); wake();
    }
    function wake() { el.classList.remove('hid'); clearTimeout(hideT); if (P && P.on) hideT = setTimeout(() => el.classList.add('hid'), 3000); }
    function close() { if (dead) return; dead = true; pause(); clearTimeout(hideT); off3(); ro.disconnect(); removeEventListener('keydown', key, true); if (lock) lock.release().catch(() => {}); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); el.remove(); if (o.onClose) o.onClose(); }
    const act = k => { if (k === 'close') return close(); if (k === 'share') { if (!raw) return; pause(); bar(); wake(); const d = T.clone(raw); if (P) T.setFrame(d, Math.round(Math.max(0, P.t))); return o.share(list[i], d, D ? D.api.pose() : null); } if (k === 'd3') { want3 = !D; if (want3) on3(); else { off3(); bar(); draw(); } return wake(); } if (k.startsWith('k:')) { view3 = k.slice(2); D.api.view(view3, true); bar(); return wake(); } if (k === 'prev') return go(i - 1, -1); if (k === 'next') return go(i + 1, 1); if (k === 'fprev') return frame(-1); if (k === 'fnext') return frame(1); if (k === 'sp') { sp = { .5: 1, 1: 2, 2: .5 }[sp]; bar(); return wake(); } if (k === 'play') { if (P.on) { pause(); bar(); wake(); } else play(); return; } if (k[0] === 'v') { pause(); bar(); video(raw.yt[+k.slice(1)]); } };
    el.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b && !b.disabled) act(b.dataset.z); });
    cv.addEventListener('pointerdown', e => { p0 = p0 ? null : [e.clientX, e.clientY]; }); cv.addEventListener('pointercancel', () => { p0 = null; });
    cv.addEventListener('pointerup', e => { if (!p0) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1]; p0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); else if (Math.hypot(dx, dy) < 12) toggle(); });
    // Kumanda ve klavye: ok tuşları tahta değiştirir, boşluk oynatır.
    const key = e => { if (document.querySelector('.bk')) return; const k = { ArrowRight: 'next', PageDown: 'next', ArrowLeft: 'prev', PageUp: 'prev', ' ': 'play', Escape: 'close' }[e.key]; if (!k || (k === 'close' && !o.onClose) || (k === 'play' && !P)) return; e.preventDefault(); e.stopPropagation(); act(k); }; addEventListener('keydown', key, true);
    const ro = new ResizeObserver(size); ro.observe(el); size(); go(i); logo.then(() => { if (dead) return; if (D && raw) D.api.set(now3()); draw(); });
    const fe = document.documentElement; if (o.full && fe.requestFullscreen) fe.requestFullscreen() /* yalnız sunum değil bütün sayfa: paylaş ve video pencereleri de görünsün */.catch(() => {}); if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { dead ? l.release() : lock = l; }).catch(() => {});
    return { close, el, d3: () => D && D.api };
  }
  root.bttShow = { load3, logo, setLogo, show, video, load, get, ready, fitOrient, setSource: f => { source = f; } };
})(window);
