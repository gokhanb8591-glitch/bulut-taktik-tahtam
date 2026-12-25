/* Taktik Tahtası 3 boyutlu sahne. Kitaplık three.js'tedir; ikisi de 3D ilk açılınca yüklenir.
 * Saha, çizimler, yazılar, merdiven ve çember düz tahtanın kendi çizimidir ve yere kaplanır; böylece iki görünüm birbirinden ayrılmaz.
 * Dünya: tahtanın x'i sağa (X), y'si öne (Z), yükseklik Y; hepsi metre.
 * Oyuncular eklemli figürlerdir: koşu, vuruş, kafa, müdahale ve kurtarış, oynatıcının verdiği hız ve komuttan (core.player, orders.live) hesaplanır. */
(root => {
  'use strict';
  const T = root.bttCore, H = root.bttThree, RAD = Math.PI / 180, FLAT = ['ladder', 'ring'], clamp = T.clamp;
  const VIEWS = { side: { label: tr("tribun"), az: 90, po: 58 }, goal: { label: tr("kale_arkasi"), az: 180, po: 56 }, top: { label: tr("tepeden"), az: 90, po: 2 }, ball: { label: tr("u3_top") }, eye: { label: tr("u3_goz") } };
  const mat = c => new H.MeshLambertMaterial({ color: c }), X = new H.Vector3(1, 0, 0), Y = new H.Vector3(0, 1, 0), Z = new H.Vector3(0, 0, 1);
  const m4 = new H.Matrix4(), q4 = new H.Quaternion(), q5 = new H.Quaternion(), v3 = new H.Vector3(), s3 = new H.Vector3(), one = new H.Vector3(1, 1, 1);
  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, w) => a + (b - a) * w, turn = (a, b) => ((b - a) % 360 + 540) % 360 - 180;

  // ================= FİGÜR =================
  /* Boyu 1,8 birim; +X yönüne bakar, sağı +Z'dir. Her parça kendi ekleminde başlar ve aşağı (-Y) uzar. */
  const HIP = .93, THIGH = .44, SHIN = .43, CHEST = .5, UPPER = .27, FORE = .25;
  function parts() {
    const lathe = (pts, sx = 1, sz = 1, n = 12) => new H.LatheGeometry(pts.map(([r, y]) => new H.Vector2(r, y)), n).scale(sx, 1, sz), ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new H.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z), join = l => H.mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g));
    return {
      torso: lathe([[.001, -.04], [.15, -.04], [.155, .08], [.172, .22], [.198, .36], [.19, .44], [.12, .5], [.062, .53], [.001, .53]], .66, 1.06, 16),
      hips: lathe([[.001, -.12], [.12, -.11], [.165, -.02], [.158, .06], [.001, .07]], .74, 1.02, 14),
      shorts: lathe([[.001, -.25], [.108, -.25], [.105, -.1], [.09, .02], [.001, .04]]),
      thigh: lathe([[.001, -.46], [.052, -.45], [.06, -.36], [.078, -.18], [.08, 0], [.001, .02]]),
      sock: lathe([[.001, -.41], [.036, -.4], [.044, -.28], [.062, -.13], [.054, -.02], [.05, .02], [.001, .03]]),
      boot: join([ball(.07, .055, -.425, 0, 1.75, .62, .74), ball(.05, -.02, -.4, 0, 1, 1, .9)]),
      sleeve: lathe([[.001, -.17], [.064, -.17], [.066, -.06], [.06, .02], [.03, .055], [.001, .06]]),
      arm: lathe([[.001, -.28], [.036, -.27], [.042, -.15], [.04, 0], [.001, .01]]),
      fore: lathe([[.001, -.25], [.026, -.24], [.038, -.08], [.036, 0], [.001, .02]]),
      hand: ball(.042, 0, -.285, 0, .8, 1.25, .62),
      head: join([ball(.105, .012, .16, 0, 1, 1.2, .88), new H.CylinderGeometry(.05, .058, .12, 10).translate(0, .03, 0), ball(.02, .112, .145, 0)]),
      hair: new H.SphereGeometry(.112, 12, 8, 0, Math.PI * 2, 0, Math.PI * .5).rotateZ(.42).scale(1.02, 1.1, .94).translate(0, .175, 0),
    };
  }
  const PAIR = { shorts: 2, thigh: 2, sock: 2, boot: 2, sleeve: 2, arm: 2, fore: 2, hand: 2 };
  const SKIN = ['#F0C6A2', '#E3B48F', '#D29B73', '#B97E57', '#8D5A3A', '#EBBE98'], HAIR = ['#1D1713', '#2B1D14', '#3F2A1B', '#4A311D', '#14110F', '#33241A'];
  const seed = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  /** Oyuncunun o anki duruşu. Açılar radyan: h kalça (+ öne), k diz, a omuz (+ öne), b kolu yana açma, e dirsek. l sol, r sağ. */
  function pose(i, S, sd) {
    const v = i.v || 0, act = i.act, P = { y: 0, pitch: 0, roll: 0, lean: 0, twist: 0, hl: .03, hr: -.03, kl: .06, kr: .06, al: .05, ar: .02, bl: .16, br: .16, el: .22, er: .22 }, j = (sd % 7 - 3) * .012; P.hl += j; P.al += j * 2; P.ar -= j * 2;
    const set = (o, w) => { for (const k in o) P[k] = mix(P[k], o[k], w); };
    if (v > .05) { // Koşu: bir tam döngü 2,4 birim yol.
      const a = clamp(v / 4.6, .12, 1.12), f = (i.go || 0) / (2.4 * S) * 2 * Math.PI + sd % 6, s = Math.sin(f), c = Math.cos(f);
      set({ hl: .12 * a + s * .82 * a, hr: .12 * a - s * .82 * a, kl: .18 + a * (.12 + 1.35 * Math.max(0, c)), kr: .18 + a * (.12 + 1.35 * Math.max(0, -c)), al: -s * .8 * a, ar: s * .8 * a, bl: .14, br: .14, el: .3 + 1.15 * a, er: .3 + 1.15 * a, lean: -.2 * a, twist: s * .16 * a, y: -.035 * a + .05 * a * Math.abs(c) }, clamp(v / .8, 0, 1));
    }
    const guard = w => set({ hl: .42, hr: .3, kl: .72, kr: .66, lean: -.32, y: -.085, bl: .62, br: .62, al: .35, ar: .35, el: .75, er: .75 }, w);
    if (i.gk && (!act || act.k !== 'save')) guard(.62 * (1 - clamp(v / 1.5, 0, 1)));
    if (!act) return P; const t = (act.u - act.ku) * act.s;
    if (act.k === 'pass' || act.k === 'cross' || act.k === 'shoot') {
      const p = act.k === 'pass' ? .72 : 1.08, w = smooth((t + .36) / .16) * (1 - smooth((t - .2) / .28));
      const hr = t < -.1 ? mix(0, -.95, smooth((t + .34) / .24)) : t < .06 ? mix(-.95, 1.2, smooth((t + .1) / .16)) : mix(1.2, .5, smooth((t - .06) / .3)), kr = t < -.1 ? 1.35 * smooth((t + .34) / .24) : t < .06 ? mix(1.35, .08, smooth((t + .1) / .15)) : .25;
      set({ hr: hr * p, kr: kr * p, hl: .16, kl: .3, lean: t < 0 ? .1 : -.14, twist: t < 0 ? -.25 * p : .3 * p, al: t < 0 ? -.5 : .7 * p, ar: t < 0 ? .5 : -.7 * p, bl: .75 * p, br: .5, el: .4, er: .4, y: -.03 }, w);
    } else if (act.k === 'header') {
      const w = smooth((t + .4) / .15) * (1 - smooth((t - .22) / .22)), up = clamp((t + .32) / .64, 0, 1); set({ hl: -.1, hr: .35, kl: .95, kr: .8, bl: .8, br: .8, al: t < 0 ? .6 : -.3, ar: t < 0 ? .6 : -.3, el: .9, er: .9, lean: t < -.05 ? .38 : mix(.38, -.5, smooth((t + .05) / .12)) }, w); P.y += 4 * up * (1 - up) * .52;
    } else if (act.k === 'tackle') {
      const w = smooth((act.u - .5) / .16) * (1 - smooth((act.u - .86) / .13)); set({ y: -.69, pitch: 1.12, hr: .42, kr: .05, hl: .5, kl: 1.5, al: -.7, ar: -.3, bl: .7, br: .9, el: .2, er: .4, lean: -.35, twist: 0 }, w);
    } else if (act.k === 'save') {
      if (!act.shot) guard(.8); else { const w = smooth((act.u - act.ku) / .24) * (1 - smooth((act.u - .84) / .15)), far = clamp(Math.abs(act.side) / (S * 1.1), 0, 1), dir = Math.sign(act.side * Math.cos((i.dir ?? (i.team === 'b' ? 180 : 0)) * RAD)) || 1; guard(1 - w); set({ roll: dir * 1.3 * far, y: mix(-.2, -.3, far), al: mix(1.25, 2.85, far), ar: mix(1.25, 2.85, far), bl: .12, br: .12, el: .15, er: .15, hl: .25, hr: dir > 0 ? -.1 : .5, kl: .4, kr: .6, lean: -.1 }, w); }
    } else if (act.k === 'press' || act.k === 'mark') guard(smooth((act.u - .62) / .3) * .95);
    return P;
  }

  /** o: { players: adres → hazır görsel, onLost: görüntü düşerse, tap: tek dokunuş, out: dışa aktarma (sabit boyut), edit: çizim ekranı (dokunmayı ekran yönetir) } */
  function create(cv, o = {}) {
    const R = new H.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }), sc = new H.Scene(), cam = new H.PerspectiveCamera(40, 1, .5, 1400), geo = parts();
    R.shadowMap.enabled = true; R.shadowMap.type = H.PCFShadowMap;
    sc.add(new H.HemisphereLight('#F4FAFF', '#6F9A78', 1.75)); const sun = new H.DirectionalLight('#FFF3DC', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(o.out ? 4096 : 2048, o.out ? 4096 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sc.add(sun, sun.target);
    const C = { az: 90, po: 52, d: 100, x: 0, z: 0, d0: 100, mode: null, eye: null, ea: null }; let W = 1, HH = 1, dpr = o.out ? 1 : Math.min(2, root.devicePixelRatio || 1), box = [0, 0, 105, 68], B = null, cur = null, raf = 0, dead = false, slow = 0, last = 0, anim = 0;
    const G = {}; // sahnenin bölümleri: stage, equip, team, orders
    const free = g => g.traverse(m => { if (m.geometry && !m.userData.keep) m.geometry.dispose(); for (const k of [].concat(m.material || [])) { if (k.map && !k.map.userData.keep) k.map.dispose(); k.dispose(); } if (m.isInstancedMesh) m.dispose(); });
    const renew = k => { if (G[k]) { sc.remove(G[k]); free(G[k]); } G[k] = new H.Group(); sc.add(G[k]); return G[k]; };
    const paint = () => { if (!raf && !dead) raf = requestAnimationFrame(now); };
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const tex = (c, rep) => { const t = new H.CanvasTexture(c); t.colorSpace = H.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (rep) t.wrapS = H.RepeatWrapping; return t; };

    // ---------- Yer ----------
    const grain = canvas(256, 256); { const g = grain.getContext('2d'), im = g.createImageData(256, 256); let s = 9; for (let i = 0; i < im.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = s >> 16 & 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v > 128 ? 255 : 0; im.data[i + 3] = Math.abs(v - 128) * .16; } g.putImageData(im, 0, 0); }
    function ground(doc) {
      const c = B.gc, g = c.getContext('2d'), d = { ...doc, pitch: { ...doc.pitch, orient: 'h' }, mark: false, links: null, frames: null, items: doc.items.filter(i => (i.t === 's' && T.visible(doc, i)) || (i.t === 'e' && FLAT.includes(i.k))).map(i => i.fr === undefined ? i : { ...i, fr: undefined }) };
      g.setTransform(1, 0, 0, 1, 0, 0); T.drawPitch(g, d, T.makeView(d, c.width, c.height)); if (B.grass) { g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, c.width, c.height); } T.drawItems(g, d, T.makeView(d, c.width, c.height)); B.gt.needsUpdate = true;
    }
    const groundSig = doc => JSON.stringify([doc.items.filter(i => i.t === 's' || (i.t === 'e' && FLAT.includes(i.k))), doc.items.some(i => i.t === 's' && i.fr !== undefined) ? doc.fi : 0]);

    // ---------- Sabit nesneler ----------
    const rod = (a, b, r, m, shade = true) => { const p = new H.Vector3(...a), q = new H.Vector3(...b), e = new H.Mesh(new H.CylinderGeometry(r, r, p.distanceTo(q), 8), m); e.position.copy(p).lerp(q, .5); e.quaternion.setFromUnitVectors(Y, q.sub(p).normalize()); e.castShadow = shade; e.userData.rod = true; return e; };
    /** Aynı renkteki çubukları tek parçada birleştirir; telefonda çizim sayısı azalır. */
    const fuse = g => {
      const sets = new Map(); for (const e of [...g.children]) if (e.userData.rod) { const k = e.material.color.getHex() + ':' + e.castShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(e); }
      for (const l of sets.values()) if (l.length > 1) { const e = new H.Mesh(H.mergeGeometries(l.map(x => { x.updateMatrix(); return x.geometry.applyMatrix4(x.matrix); })), l[0].material); e.castShadow = l[0].castShadow; g.remove(...l); l.forEach((x, i) => { x.geometry.dispose(); if (i && x.material !== e.material) x.material.dispose(); }); g.add(e); }
      return g;
    };
    /** Kale: ağzı +X'e bakar. d derinlik, w yarı genişlik, h yükseklik. */
    function goal(d, w, h, r, color, x0 = -d / 2) {
      const g = new H.Group(), m = mat(color), x1 = x0 + d, l = [], top = x0 + d * .4; g.add(rod([x1, 0, -w], [x1, h, -w], r, m), rod([x1, 0, w], [x1, h, w], r, m), rod([x1, h, -w], [x1, h, w], r, m)); for (const z of [-w, w]) g.add(rod([top, h, z], [x0, 0, z], r * .5, m), rod([x1, h, z], [top, h, z], r * .5, m)); g.add(rod([x0, r * .5, -w], [x0, r * .5, w], r * .5, m));
      const seg = (a, b) => l.push(...a, ...b), n = Math.max(8, Math.round(w * 5)), v = Math.max(6, Math.round(h * 3)); for (let i = 0; i <= n; i++) { const z = -w + 2 * w * i / n; seg([x1, h, z], [top, h, z]); seg([top, h, z], [x0, 0, z]); } for (let i = 0; i <= v; i++) { const f = i / v, bx = top + (x0 - top) * f, by = h * (1 - f); seg([bx, by, -w], [bx, by, w]); for (const z of [-w, w]) { seg([bx, by, z], [x1, by, z]); const xx = x0 + d * f, yy = xx > top ? h : h * (xx - x0) / (top - x0); seg([xx, 0, z], [xx, yy, z]); } }
      const e = new H.BufferGeometry(); e.setAttribute('position', new H.Float32BufferAttribute(l, 3)); g.add(new H.LineSegments(e, new H.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .42 }))); return fuse(g);
    }
    function equip(it, U) {
      const g = new H.Group(), c = it.color || T.EQUIP[it.k].color, add = (ge, col, y, x = 0) => { const e = new H.Mesh(ge, mat(col)); e.position.set(x, y, 0); e.castShadow = true; g.add(e); }; let k = 1;
      if (it.k === 'cone') { k = .62; add(new H.BoxGeometry(1.05, .09, 1.05), c, .045); add(new H.CylinderGeometry(.07, .4, 1.2, 18), c, .68); add(new H.CylinderGeometry(.19, .275, .26, 18), '#FFFFFF', .74); }
      else if (it.k === 'disc') { k = .72; add(new H.CylinderGeometry(.22, .55, .2, 20, 1, true), c, .11); add(new H.CylinderGeometry(.24, .24, .02, 16), c, .2); }
      else if (it.k === 'pole') { k = .72; add(new H.CylinderGeometry(.26, .32, .1, 14), '#3B4A4E', .05); add(new H.CylinderGeometry(.06, .06, 2.4, 10), c, 1.2); add(new H.SphereGeometry(.075, 10, 8), c, 2.42); }
      else if (it.k === 'hurdle') { k = .8; const m = mat(c); g.add(rod([0, .62, -.92], [0, .62, .92], .07, m)); for (const z of [-.92, .92]) g.add(rod([0, 0, z], [0, .62, z], .06, m), rod([-.3, .05, z], [.3, .05, z], .06, m)); }
      else if (it.k === 'dummy') { k = .72; add(new H.CylinderGeometry(.42, .48, .08, 18), '#3B4A4E', .04); for (const z of [-.16, .16]) g.add(rod([0, .05, z], [0, .8, z], .035, mat('#3B4A4E'))); const b = new H.Mesh(new H.CylinderGeometry(.44, .3, 1.15, 16).scale(.42, 1, 1), mat(c)); b.position.y = 1.32; b.castShadow = true; g.add(b); add(new H.SphereGeometry(.21, 14, 10), c, 2.1); }
      else if (it.k === 'goal' || it.k === 'mini') g.add(it.k === 'goal' ? goal(.9, 1.5, 1.3, .05, '#FFFFFF') : goal(.55, .7, .62, .04, '#FFFFFF'));
      g.scale.setScalar(U * k * (it.sc || 1)); g.position.set(it.x, 0, it.y); g.rotation.y = -(it.dir || 0) * RAD; return g;
    }
    /** Kenar panosu ve tribün. +Z'ye (sahaya) bakar; w genişlik. */
    function stand(w, u) {
      const cl = T.club(), g = new H.Group(), on = T.lum(cl.c1) > .62 ? '#0F1728' : '#FFFFFF', mk = T.clubMark(on), c = canvas(1024, 96), q = c.getContext('2d'); q.fillStyle = cl.c1; q.fillRect(0, 0, 1024, 96); q.fillStyle = cl.c2; q.fillRect(0, 86, 1024, 10); q.fillStyle = on; q.textBaseline = 'middle'; q.textAlign = 'center'; let px = 54; q.font = `800 ${px}px ${T.FONT}`; const name = (cl.name || tr("bulut_taktik_tahtam")).toLocaleUpperCase(BTT_LC); while (px > 24 && q.measureText(name).width > 860) { px -= 4; q.font = `800 ${px}px ${T.FONT}`; } q.fillText(name, 512, 46);
      const bh = u * 1.15, n = Math.max(1, Math.round(w / (bh * 10.7))), bt = tex(c, true); bt.repeat.x = n; const ad = new H.Mesh(new H.PlaneGeometry(w, bh), new H.MeshBasicMaterial({ map: bt })); ad.position.y = bh / 2; g.add(ad);
      // Tribün: koltuk sıraları ve kulüp renklerinde seyirciler.
      const D = u * 9, HT = u * 5.4, k = canvas(512, 256), s = k.getContext('2d'); s.fillStyle = '#26323E'; s.fillRect(0, 0, 512, 256); let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, cols = [cl.c1, cl.c1, cl.c2, cl.c2, '#E9EEF2', '#C2CBD3', '#39424E', '#8C98A5', '#A33A3A'];
      for (let r = 0; r < 13; r++) { s.fillStyle = r % 2 ? '#313E4B' : '#2B3743'; s.fillRect(0, r * 20, 512, 14); for (let x = 5; x < 512; x += 10.7) { if (rnd() < .16) continue; const y = r * 20 + 3 + rnd() * 2; s.fillStyle = cols[Math.floor(rnd() * cols.length)]; s.fillRect(x - 3.4, y + 5, 7, 9); s.fillStyle = SKIN[Math.floor(rnd() * SKIN.length)]; s.beginPath(); s.arc(x, y + 2.6, 2.7, 0, 7); s.fill(); } }
      const ct = tex(k, true); ct.repeat.x = Math.max(1, Math.round(w / (u * 11))); const sl = new H.Mesh(new H.PlaneGeometry(w, Math.hypot(D, HT)), new H.MeshBasicMaterial({ map: ct, color: '#D9E0E6' })); sl.rotation.x = -Math.atan2(D, HT); sl.position.set(0, bh * .9 + HT / 2, -u * 1.6 - D / 2); g.add(sl);
      const back = new H.Mesh(new H.BoxGeometry(w, u * 1.1, u * .3), mat('#DCE3E8')); back.position.set(0, bh * .9 + HT + u * .5, -u * 1.6 - D); g.add(back); const roof = new H.Mesh(new H.BoxGeometry(w * 1.01, u * .16, D * .62), mat('#EEF2F5')); roof.position.set(0, bh * .9 + HT + u * 3.1, -u * 1.6 - D * .74); roof.rotation.x = .1; g.add(roof); for (let i = 0; i <= 4; i++) g.add(rod([(i / 4 - .5) * w * .98, bh + HT, -u * 1.6 - D], [(i / 4 - .5) * w * .98, bh + HT + u * 3.1, -u * 1.6 - D], u * .08, mat('#AEB9C2'), false));
      if (mk) { const p = new H.Mesh(new H.PlaneGeometry(u * 3.4, u * 3.4), new H.MeshBasicMaterial({ map: tex(mk), transparent: true })), z = new H.Mesh(new H.PlaneGeometry(u * 4, u * 3.8), new H.MeshBasicMaterial({ color: cl.c1 })); z.position.set(0, bh * .9 + HT * .56, -u * 1.6 - D * .5); z.rotation.x = -Math.atan2(D, HT); p.position.copy(z.position); p.rotation.copy(z.rotation); z.translateZ(u * .1); p.translateZ(u * .16); g.add(z, p); }
      return fuse(g);
    }
    function pylon(u, x, z, tx, tz) { const g = new H.Group(), m = mat('#B9C3CB'), h = u * 17; g.add(rod([0, 0, 0], [0, h, 0], u * .16, m, false)); const p = new H.Mesh(new H.BoxGeometry(u * 3.4, u * 2, u * .3), new H.MeshBasicMaterial({ color: '#FFFBE8' })); p.position.y = h; p.lookAt(new H.Vector3(tx - x, 0, tz - z)); g.add(p); g.position.set(x, 0, z); return g; }

    /** Sahneyi kurar: yer, tribün, kaleler, ışık. Yalnız saha, renk ya da kulüp değişince yenilenir. */
    function stage(doc) {
      const g = renew('stage'), [bx, by, bw, bh] = box = T.area(doc), m = bh * .045, GW = Math.min(o.edit ? 2048 : 3072, R.capabilities.maxTextureSize), gc = canvas(GW, Math.round(GW * (bh + 2 * m) / (bw + 2 * m))), cx = bx + bw / 2, cz = by + bh / 2;
      const th = T.THEMES[doc.pitch.theme] || T.THEMES.green, world = T.PITCH[doc.pitch.type].world, r = T.radius(doc), U = T.unit(doc), S = T.figure(doc);
      B = { gc, gt: tex(gc), grass: ['green', 'dark'].includes(doc.pitch.theme), stands: [], tags: [], r, U, S, sig: {} };
      const sky = canvas(4, 256), q = sky.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6FA9DA'); gr.addColorStop(.55, '#B9D8EC'); gr.addColorStop(1, '#E4EFF4'); q.fillStyle = gr; q.fillRect(0, 0, 4, 256); if (sc.background && sc.background.dispose) sc.background.dispose(); sc.background = tex(sky); sc.fog = new H.Fog('#D3E4EC', bw * 1.6, bw * 5);
      const pm = new H.Mesh(new H.PlaneGeometry(bw + 2 * m, bh + 2 * m).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ map: B.gt })); pm.position.set(cx, 0, cz); g.add(pm);
      const far = new H.Mesh(new H.CircleGeometry(bw * 6, 48).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: new H.Color(th.b).multiplyScalar(.78) })); far.position.set(cx, -.15 * bh / 68, cz); g.add(far);
      const sh = new H.Mesh(new H.PlaneGeometry(bw * 1.5, bh * 1.6).rotateX(-Math.PI / 2), new H.ShadowMaterial({ opacity: .34, depthWrite: false })); sh.position.set(cx, .012 * r, cz); sh.receiveShadow = true; sh.renderOrder = 1; g.add(sh);
      sun.position.set(cx - bw * .32, bw * .62, cz + bh * .62); sun.target.position.set(cx, 0, cz); const s = sun.shadow.camera, e = Math.hypot(bw, bh) * .56; s.left = s.bottom = -e; s.right = s.top = e; s.near = 1; s.far = bw * 2; s.updateProjectionMatrix();
      const gl = world === 'foot' ? [[0, 34, 3.66, 105], [105, 34, 3.66, 105]] : world === 'futsal' ? [[0, 10, 1.6, 40], [40, 10, 1.6, 40]] : [];
      for (const [x, y, w] of gl) if (x >= bx - .1 && x <= bx + bw + .1) { const k = goal(w * .55, w, S * 1.8, U * .05, '#FFFFFF', -w * .55); k.position.set(x, 0, y); if (x) k.rotation.y = Math.PI; g.add(k); }
      if (world === 'foot') for (const x of [0, 105]) for (const y of [0, 68]) if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) { const f = new H.Group(); f.add(rod([0, 0, 0], [0, S * 1.5, 0], S * .025, mat('#FFFFFF'))); const p = new H.Mesh(new H.PlaneGeometry(S * .45, S * .3), new H.MeshLambertMaterial({ color: T.club().c2, side: H.DoubleSide })); p.position.set(S * .23, S * 1.34, 0); f.add(p); f.position.set(x, 0, y); g.add(f); }
      const mk = T.clubMark(th.line); if (mk) { const z = bh * .3; B.mark = new H.Mesh(new H.PlaneGeometry(z, z).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ map: tex(mk), transparent: true, opacity: .34, depthWrite: false })); B.mark.position.set(cx, .01 * r, cz); g.add(B.mark); }
      const off = m + U * 1.2, open = bx > 0; for (const [x, y, a, w] of [[cx, by - off, 0, bw + 2 * m], [bx + bw + off, cz, -90, bh + 2 * m], [cx, by + bh + off, 180, bw + 2 * m], [bx - off, cz, 90, bh + 2 * m]]) { if (a === 90 && open) continue; const k = stand(w, U); k.position.set(x, 0, y); k.rotation.y = a * RAD; k.userData.n = [Math.sin(a * RAD), Math.cos(a * RAD)]; g.add(k); B.stands.push(k); }
      const po = m + U * 7; for (const [x, z] of [[bx - po, by - po], [bx + bw + po, by - po], [bx - po, by + bh + po], [bx + bw + po, by + bh + po]]) if (!(open && x < bx)) { const k = pylon(U, x, z, cx, cz); g.add(k); }
    }

    // ---------- Oyuncular ve top ----------
    /** Oyuncu etiketi: düz tahtadaki daire, numara ve ad. */
    function label(doc, it, name) {
      const c = canvas(256, 128), g = c.getContext('2d'), d = { ...doc, show: { ...doc.show, dirs: false } }, w = { v: false, s: 36 / T.radius(doc), crop: [it.x, it.y, 1, 1], ox: 128, oy: 44 }; const run = p => { g.clearRect(0, 0, 256, 128); T.drawPlayer(g, d, { ...it, lock: false }, w, name, p); }; run(doc.show.photos && it.photo && o.players ? o.players(it.photo) : null); try { g.getImageData(0, 0, 1, 1); } catch (_) { c.width = 256; run(null); }
      const s = new H.Sprite(new H.SpriteMaterial({ map: tex(c), depthTest: false, transparent: true })); s.center.set(.5, .16); s.renderOrder = 6; return s;
    }
    const ballTex = (() => { // Siyah beşgenler ve dikişler: yirmi yüzlünün köşelerine göre.
      const c = canvas(256, 128), g = c.getContext('2d'), im = g.createImageData(256, 128), f = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-f, f]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const n = Math.hypot(1, f);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const p = (y + .5) / 128 * Math.PI, t = x / 256 * 2 * Math.PI, d = [-Math.cos(t) * Math.sin(p), Math.cos(p), Math.sin(t) * Math.sin(p)], s = V.map(k => (k[0] * d[0] + k[1] * d[1] + k[2] * d[2]) / n).sort((a, b) => b - a), v = s[0] > .945 ? 26 : s[0] - s[1] < .022 ? 150 : 250, i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); const t = tex(c); t.userData.keep = true; return t; })();
    const inst = (g, ge, material, n, keep) => { const e = new H.InstancedMesh(ge, material, Math.max(1, n)); e.count = n; e.frustumCulled = false; e.userData.keep = keep; g.add(e); return e; };
    const looks = doc => JSON.stringify([doc.items.filter(i => i.t === 'p').map(i => [i.id, i.no, i.name, i.team, i.gk, i.vest, i.photo && doc.show.photos && o.players && o.players(i.photo) ? 1 : 0]), doc.items.filter(i => i.t === 'e' && i.k === 'ball').map(i => i.id), doc.teams, doc.show, doc.links]);
    function team(doc) {
      const g = renew('team'), P = doc.items.filter(i => i.t === 'p'), n = P.length, col = new H.Color(), white = () => mat('#FFFFFF'); B.pl = P.map(i => i.id); B.balls = doc.items.filter(i => i.t === 'e' && i.k === 'ball').map(i => i.id); B.sd = P.map(i => seed(i.id)); B.part = {};
      for (const k in geo) { const e = B.part[k] = inst(g, geo[k], white(), n * (PAIR[k] || 1), true); e.castShadow = true; }
      const paintAll = (k, i, c) => { const N = PAIR[k] || 1; for (let j = 0; j < N; j++) B.part[k].setColorAt(i * N + j, col.set(c)); };
      // Sırt numaraları tek dokuda; her oyuncu kendi karesini kullanır.
      const at = canvas(1024, 1024), q = at.getContext('2d'), nt = tex(at); B.back = [];
      P.forEach((it, i) => {
        const t = doc.teams[it.team] || doc.teams.a, c = it.vest || (it.gk ? t.gk : t.color), L = T.lum(c), sd = B.sd[i], sk = SKIN[sd % SKIN.length], ho = L > .75 ? '#20303C' : L < .2 ? '#E9EEF1' : it.gk ? c : '#FFFFFF';
        for (const [k, v] of [['torso', c], ['sleeve', c], ['hips', ho], ['shorts', ho], ['sock', L > .75 && !it.gk ? '#F4F7F8' : c], ['boot', ['#15191E', '#F2F4F5', '#E5483B', '#1E6FD0'][sd % 4]], ['thigh', sk], ['arm', it.gk ? c : sk], ['fore', it.gk ? c : sk], ['hand', it.gk ? '#F4F7F8' : sk], ['head', sk], ['hair', HAIR[(sd >>> 3) % HAIR.length]]]) paintAll(k, i, v);
        if (i < 64 && it.no !== null && it.no !== undefined && it.no !== '') { const x = i % 8, y = Math.floor(i / 8); q.fillStyle = T.inkOn(c) === '#FFFFFF' ? '#FFFFFF' : '#101820'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `800 ${String(it.no).length > 2 ? 62 : 92}px ${T.FONT}`; q.fillText(String(it.no), x * 128 + 64, y * 128 + 68); const ge = new H.CylinderGeometry(.2, .176, .3, 8, 1, true, Math.PI * 1.5 - .8, 1.6).scale(.68, 1, 1.07).translate(0, .245, 0), uv = ge.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, (x + uv.getX(j)) / 8, 1 - (y + 1 - uv.getY(j)) / 8); const e = new H.Mesh(ge, new H.MeshLambertMaterial({ map: nt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); e.matrixAutoUpdate = false; e.frustumCulled = false; g.add(e); B.back.push([i, e]); }
      });
      B.ball = inst(g, new H.SphereGeometry(1, 20, 14), new H.MeshLambertMaterial({ map: ballTex }), B.balls.length); B.ball.castShadow = true;
      B.ring = inst(g, new H.RingGeometry(.5, .62, 32).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .85, depthWrite: false }), n); B.ring.renderOrder = 2; B.blob = inst(g, new H.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: '#04160E', transparent: true, opacity: .22, depthWrite: false }), n + B.balls.length); B.blob.renderOrder = 1;
      B.dir = doc.show.dirs ? inst(g, new H.CircleGeometry(.24, 3).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .9, depthWrite: false }), n) : null; if (B.dir) B.dir.renderOrder = 2; B.link = inst(g, new H.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: T.LINK, transparent: true, opacity: .9, depthWrite: false }), T.linkSegs(doc).length); B.link.renderOrder = 2;
      const lab = T.labels(doc); B.tags = P.map((it, i) => { const t = doc.teams[it.team] || doc.teams.a, c = it.vest || (it.gk ? t.gk : t.color); B.ring.setColorAt(i, col.set(c)); if (B.dir) B.dir.setColorAt(i, col.set(c)); const s = label(doc, it, lab(it)); g.add(s); return s; });
    }

    // ---------- Figürü yerleştir ----------
    const J = {}; for (const k of ['root', 'chest', 'neck', 'tl', 'tr', 'sl', 'sr', 'ul', 'ur', 'fl', 'fr']) J[k] = new H.Matrix4();
    const joint = (out, par, x, y, z, rz, rx = 0, ry = 0) => { q4.setFromAxisAngle(Z, rz); if (rx) q4.multiply(q5.setFromAxisAngle(X, rx)); if (ry) q4.multiply(q5.setFromAxisAngle(Y, ry)); out.compose(v3.set(x, y, z), q4, one).premultiply(par); return out; };
    function body(k, it, yaw, look, hide) {
      const P = pose(it, B.S, B.sd[k]), S = hide ? 0 : B.S, p = B.part; m4.compose(v3.set(it.x, 0, it.y), q4.setFromAxisAngle(Y, -yaw * RAD), s3.set(S, S, S));
      joint(J.root, m4, 0, HIP + P.y, 0, P.pitch, P.roll, P.twist * .4); joint(J.chest, J.root, 0, .05, 0, P.lean, 0, -P.twist); joint(J.neck, J.chest, .01, CHEST, 0, -P.lean * .7 - P.pitch * .6, 0, -look * RAD);
      p.torso.setMatrixAt(k, J.chest); p.hips.setMatrixAt(k, J.root); p.head.setMatrixAt(k, J.neck); p.hair.setMatrixAt(k, J.neck);
      const leg = (n, z, h, kn, T1, S1) => { joint(T1, J.root, 0, -.03, z, h, z > 0 ? -.03 : .03); joint(S1, T1, 0, -THIGH, 0, -kn); p.shorts.setMatrixAt(n, T1); p.thigh.setMatrixAt(n, T1); p.sock.setMatrixAt(n, S1); p.boot.setMatrixAt(n, S1); }; leg(k * 2, -.09, P.hl, P.kl, J.tl, J.sl); leg(k * 2 + 1, .09, P.hr, P.kr, J.tr, J.sr);
      const arm = (n, z, a, b, e, A1, F1) => { joint(A1, J.chest, 0, .41, z, a, z > 0 ? -b : b); joint(F1, A1, 0, -UPPER, 0, e); p.sleeve.setMatrixAt(n, A1); p.arm.setMatrixAt(n, A1); p.fore.setMatrixAt(n, F1); p.hand.setMatrixAt(n, F1); }; arm(k * 2, -.215, P.al, P.bl, P.el, J.ul, J.fl); arm(k * 2 + 1, .215, P.ar, P.br, P.er, J.ur, J.fr); return P;
    }
    /** Yerler, yönler ve duruşlar: oynatırken yalnız bu çalışır. */
    function move(doc) {
      const r = B.r, S = B.S, by = new Map(doc.items.map(i => [i.id, i])), flat = (e, k, x, y, z, a, s) => e.setMatrixAt(k, m4.compose(v3.set(x, y, z), q4.setFromAxisAngle(Y, a), s3.setScalar(s))), b0 = B.balls.length ? by.get(B.balls[0]) : null; let sh = 0;
      B.pl.forEach((id, k) => {
        const it = by.get(id), dir = T.dirOf(it), w = it.v > .4 ? clamp((it.v - .4) / 1.3, 0, 1) : 0, yaw = dir + turn(dir, it.hd || 0) * w, look = b0 ? clamp(turn(yaw, Math.atan2(b0.y - it.y, b0.x - it.x) / RAD), -62, 62) : 0, P = body(k, it, yaw, look, C.mode === 'eye' && C.eye === id), a = -yaw * RAD;
        flat(B.blob, sh++, it.x, .02 * r, it.y, 0, S * .42); flat(B.ring, k, it.x, .028 * r, it.y, 0, S); if (B.dir) flat(B.dir, k, it.x + Math.cos(a) * S * .84, .03 * r, it.y - Math.sin(a) * S * .84, a, S); B.tags[k].position.set(it.x, S * (1.9 + Math.max(P.y, -.35)), it.y); it.yaw3 = yaw;
      });
      for (const [k, e] of B.back) { B.part.torso.getMatrixAt(k, e.matrix); e.matrixWorldNeedsUpdate = true; }
      B.balls.forEach((id, k) => { const i = by.get(id), u = S * .2 * (i.sc || 1), h = i.h || 0, len = i.go || i.x + i.y, a = (i.hd || 0) * RAD; m4.compose(v3.set(i.x, u + h, i.y), q4.setFromAxisAngle(s3.set(Math.sin(a), 0, -Math.cos(a)), (len + (h ? i.x + i.y : 0)) / u * .7), one.setScalar(u)); one.setScalar(1); B.ball.setMatrixAt(k, m4); flat(B.blob, sh++, i.x, .02 * r, i.y, 0, u * (1.1 + h * .05)); });
      T.linkSegs(doc).forEach(([a, b], k) => B.link.setMatrixAt(k, m4.compose(v3.set((a.x + b.x) / 2, .035 * r, (a.y + b.y) / 2), q4.setFromAxisAngle(Y, -Math.atan2(b.y - a.y, b.x - a.x)), s3.set(Math.hypot(b.x - a.x, b.y - a.y), 1, r * .16))));
      for (const e of [...Object.values(B.part), B.blob, B.ring, B.link, B.ball, B.dir]) if (e) e.instanceMatrix.needsUpdate = true;
    }

    // ---------- Komut okları ----------
    const pills = new Map(); function pill(text, color) { const k = text + color; let t = pills.get(k); if (!t) { const c = canvas(512, 72); T.pill(c.getContext('2d'), text, 256, 36, 36, color); t = tex(c); t.userData.keep = true; if (pills.size > 80) { for (const x of pills.values()) x.dispose(); pills.clear(); } pills.set(k, t); } return t; }
    /** Yerde (ortada havada) uzanan şerit ok. */
    function ribbon(pts, w, y0, arc, dash) {
      const pos = [], n = pts.length, at = i => { const u = i / (n - 1); return [pts[i][0], y0 + 4 * u * (1 - u) * arc, pts[i][1]]; }, quad = (a, b, sx, sy, sz) => pos.push(a[0] - sx, a[1] - sy, a[2] - sz, a[0] + sx, a[1] + sy, a[2] + sz, b[0] + sx, b[1] + sy, b[2] + sz, a[0] - sx, a[1] - sy, a[2] - sz, b[0] + sx, b[1] + sy, b[2] + sz, b[0] - sx, b[1] - sy, b[2] - sz), e = at(n - 1), d = at(n - 4), L = Math.hypot(e[0] - d[0], e[2] - d[2]) || 1, ux = (e[0] - d[0]) / L, uz = (e[2] - d[2]) / L, hd = w * 3.4; let run = 0;
      for (let i = 1; i < n; i++) { let a = at(i - 1), b = at(i); const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || .001, rest = Math.hypot(e[0] - a[0], e[2] - a[2]); if (rest < hd * .8) break; const parts = dash ? Math.max(1, Math.ceil(l / (w * 1.2))) : 1; for (let j = 0; j < parts; j++) { run += l / parts; if (dash && Math.floor(run / (w * 2.4)) % 2) continue; const p = [0, 1, 2].map(x => mix(a[x], b[x], j / parts)), q = [0, 1, 2].map(x => mix(a[x], b[x], (j + 1) / parts)), nx = -(b[2] - a[2]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2; quad(p, q, nx, 0, nz); if (arc) quad(p, q, 0, w / 2, 0); } }
      const dy = arc ? (d[1] - e[1]) / L : 0; pos.push(e[0], e[1], e[2], e[0] - ux * hd - uz * hd * .55, e[1] + dy * hd, e[2] - uz * hd + ux * hd * .55, e[0] - ux * hd + uz * hd * .55, e[1] + dy * hd, e[2] - uz * hd - ux * hd * .55); const g = new H.BufferGeometry(); g.setAttribute('position', new H.Float32BufferAttribute(pos, 3)); return g;
    }
    function orders(doc) {
      const l = T.orderPaths(doc), play = doc.at !== undefined && doc.at % 1 > 0, key = JSON.stringify([play, l.map(p => [p.label, p.color, p.pts.length ? [p.pts[0], p.pts[p.pts.length - 1], p.pts[12]] : p.at, p.arc])]); if (B.sig.orders === key) return tagsFor(doc); B.sig.orders = key; const g = renew('orders'), r = B.r; B.notes = [];
      for (const p of l) { if (p.pts.length) for (const [w, c, a, y] of [[.36, '#06151C', .4, .04], [.22, p.color, .95, .05]]) { const e = new H.Mesh(ribbon(p.pts, w * r, y * r, p.arc, p.dash), new H.MeshBasicMaterial({ color: c, transparent: true, opacity: play ? a * .45 : a, side: H.DoubleSide, depthWrite: false })); e.renderOrder = w > .3 ? 3 : 4; g.add(e); } if (play || !p.label) continue; const s = new H.Sprite(new H.SpriteMaterial({ map: pill(p.label, p.color), depthTest: false, transparent: true })); s.center.set(.5, -1.42); s.renderOrder = 7; g.add(s); B.notes.push([s, p.it.id]); }
      tagsFor(doc);
    }
    const tagsFor = () => { for (const [s, id] of B.notes || []) { const k = B.pl.indexOf(id); if (k >= 0) s.position.copy(B.tags[k].position); } };

    // ---------- Güncelle ----------
    const stageSig = doc => JSON.stringify([doc.pitch.type, doc.pitch.theme, doc.size, T.club(), !!T.clubMark('#FFFFFF')]);
    /** Yalnız değişen bölümü yeniden kurar. lazy: sürüklerken yere kaplanan çizimler beklesin. */
    function update(doc, lazy) {
      cur = doc; const st = stageSig(doc), fresh = !B || B.sig.stage !== st; if (fresh) { stage(doc); B.sig.stage = st; } const s = B.sig, g = groundSig(doc), t = looks(doc), e = JSON.stringify(doc.items.filter(i => i.t === 'e' && i.k !== 'ball' && !FLAT.includes(i.k)));
      if (s.ground !== g && (!lazy || !s.ground)) { s.ground = g; ground(doc); } if (s.team !== t) { s.team = t; s.orders = null; team(doc); } if (s.equip !== e) { s.equip = e; const q = renew('equip'); for (const it of doc.items) if (it.t === 'e' && it.k !== 'ball' && !FLAT.includes(it.k)) q.add(equip(it, B.U)); }
      move(doc); orders(doc); paint(); return fresh;
    }
    const set = doc => { B = null; update(doc); }, sync = doc => { if (B) update(doc); };

    // ---------- Kamera ----------
    const ballNow = () => { const i = cur && cur.items.find(x => x.t === 'e' && x.k === 'ball'); return i ? [i.x, i.y, i.h || 0] : null; };
    function place() {
      let fov = 40; const eye = C.mode === 'eye' && cur && cur.items.find(i => i.id === C.eye);
      if (eye) {
        const S = B.S, b = ballNow(), own = !b || Math.hypot(b[0] - eye.x, b[1] - eye.y) < B.r * 2, want = own ? eye.yaw3 ?? T.dirOf(eye) : Math.atan2(b[1] - eye.y, b[0] - eye.x) / RAD; C.ea = C.ea === null ? want : C.ea + turn(C.ea, want) * .14; if (Math.abs(turn(C.ea, want)) > .3) paint(); fov = 66; const a = (C.ea + C.look) * RAD, h = S * 1.72; cam.position.set(eye.x + Math.cos(a) * S * .1, h, eye.y + Math.sin(a) * S * .1); cam.up.set(0, 1, 0); cam.lookAt(eye.x + Math.cos(a) * 20, h - 2.2 - C.tilt, eye.y + Math.sin(a) * 20);
      } else {
        if (C.mode === 'ball') { const b = ballNow(); if (b) { const k = C.snap ? 1 : .12; C.snap = false; C.x += (b[0] - C.x) * k; C.z += (b[1] - C.z) * k; if (Math.hypot(b[0] - C.x, b[1] - C.z) > .05) paint(); } }
        const p = C.po * RAD, a = C.az * RAD, R0 = C.d * Math.sin(p); cam.position.set(C.x + R0 * Math.cos(a), C.d * Math.cos(p), C.z + R0 * Math.sin(a)); cam.up.set(0, 1, 0); cam.lookAt(C.x, 0, C.z);
      }
      if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    }
    /** Sahanın dört köşesi de ekrana sığacak en yakın bakış; saha, düğmelerden kalan yerde ortalanır. */
    function fit() {
      const k = { ...C }, [x, y, w, h] = box, pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]], hi = o.out ? .94 : o.edit ? 1 - 124 / HH : 1 - 124 / HH, lo = o.out ? -.94 : o.edit ? -1 + 132 / HH : -1 + 244 / HH, tall = B ? B.S * 2.1 : 5, a = C.az * RAD, ux = Math.cos(a), uz = Math.sin(a); let off = 0, d = 100; C.mode = null;
      const aim = () => { C.x = x + w / 2 + ux * off; C.z = y + h / 2 + uz * off; place(); }, span = () => { let u = -9, v = 9, side = 0; for (const [p, q] of pts) for (const t of [0, tall]) { v3.set(p, t, q).project(cam); if (v3.z >= 1) return null; u = Math.max(u, v3.y); v = Math.min(v, v3.y); side = Math.max(side, Math.abs(v3.x)); } return [u, v, side]; };
      for (let n = 0; n < 7; n++) { let p = 5, q = 1000; for (let i = 0; i < 20; i++) { C.d = d = (p + q) / 2; aim(); const s = span(); if (s && s[2] < .97 && s[0] - s[1] < hi - lo) q = d; else p = d; } C.d = d = q; aim(); const s = span(); if (!s) break; off += ((hi + lo) - (s[0] + s[1])) / 2 * d * Math.tan(cam.fov / 2 * RAD) / Math.max(.3, Math.cos(C.po * RAD)); }
      aim(); const r = { d, x: C.x, z: C.z }; Object.assign(C, k); return r;
    }
    const reach = () => fit().d;
    /** Hazır bakış. ball: topu izler; eye: id'li oyuncunun gözünden (yoksa topa en yakın oyuncu). */
    function view(name, soft, id) {
      cancelAnimationFrame(anim); const V = VIEWS[name] || VIEWS.side, from = { ...C }, [x, y, w, h] = box;
      if (name === 'eye') { const b = ballNow() || [x + w / 2, y + h / 2], ps = cur.items.filter(i => i.t === 'p'), e = ps.find(i => i.id === id) || ps.sort((p, q) => Math.hypot(p.x - b[0], p.y - b[1]) - Math.hypot(q.x - b[0], q.y - b[1]))[0]; if (!e) return false; Object.assign(C, { mode: 'eye', eye: e.id, ea: null, look: 0, tilt: 0 }); move(cur); paint(); return true; }
      const az = name === 'ball' ? (from.mode === 'eye' || from.po < 20 ? (HH > W ? 180 : 90) : from.az) : name === 'top' && HH > W ? 180 : V.az, was = from.mode; C.mode = null; C.az = az; C.po = name === 'ball' ? 62 : name === 'goal' && HH > W * 1.1 ? 42 : V.po; const to = { az, po: C.po, ...fit() }; C.d0 = to.d; if (was === 'eye') move(cur);
      if (name === 'ball') { Object.assign(C, to, { mode: 'ball', d: to.d * .42, snap: true }); paint(); return true; } if (!soft || was === 'eye') { Object.assign(C, to); paint(); return true; }
      const da = turn(from.az, to.az), t0 = performance.now(), step = t => { if (dead) return; const u = Math.min(1, (t - t0) / 450), e = u * u * (3 - 2 * u); C.az = from.az + da * e; for (const k of ['po', 'd', 'x', 'z']) C[k] = from[k] + (to[k] - from[k]) * e; paint(); if (u < 1) anim = requestAnimationFrame(step); }; Object.assign(C, from, { mode: null }); anim = requestAnimationFrame(step); return true;
    }
    /** Ekranda (a, b) piksel kaydırma → yerde kaydırma. */
    function pan(a, b) { if (C.mode) { if (C.mode === 'eye') return; C.mode = null; } const k = 2 * C.d * Math.tan(cam.fov / 2 * RAD) / HH, s = C.az * RAD, fx = -Math.cos(s), fz = -Math.sin(s), [x, y, w, h] = box, q = b * k / Math.max(.35, Math.cos(C.po * RAD)); C.x = clamp(C.x + fz * a * k + fx * q, x, x + w); C.z = clamp(C.z - fx * a * k + fz * q, y, y + h); }
    function zoom(f) { C.d = clamp(C.d * f, C.d0 * .12, C.d0 * 1.4); }
    function orbit(dx, dy) { cancelAnimationFrame(anim); if (C.mode === 'eye') { C.look = clamp(C.look - dx * .25, -110, 110); C.tilt = clamp(C.tilt - dy * .05, -8, 14); } else { C.az += dx * .35; C.po = clamp(C.po - dy * .3, 2, 86); } paint(); }
    const pinch = (f, dx, dy) => { cancelAnimationFrame(anim); if (C.mode !== 'eye') { zoom(f); pan(dx, dy); } paint(); };
    if (!o.edit) {
      const pts = new Map(); let moved = 0, multi = false; const mid = () => { const [a, b] = [...pts.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
      cv.addEventListener('pointerdown', e => { cancelAnimationFrame(anim); try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (!pts.size) { moved = 0; multi = false; } if (pts.size < 2) pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) multi = true; });
      cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (pts.size > 1) { const a = mid(); pts.set(e.pointerId, [e.clientX, e.clientY]); const b = mid(); pinch(a[2] > 10 && b[2] > 10 ? a[2] / b[2] : 1, b[0] - a[0], b[1] - a[1]); } else { moved += Math.hypot(dx, dy); pts.set(e.pointerId, [e.clientX, e.clientY]); if (moved >= 8) orbit(dx, dy); } });
      const up = e => { if (!pts.delete(e.pointerId)) return; if (e.type === 'pointerup' && !pts.size && !multi && moved < 8 && o.tap) o.tap(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', e => { e.preventDefault(); pinch(Math.exp(e.deltaY * .001), 0, 0); }, { passive: false });
    }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead && o.onLost) o.onLost(); });

    // ---------- Ekran ile saha arasında ----------
    const px = (x, h, z) => { v3.set(x, h, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * HH, v3.z]; }, to = (x, y) => { const p = px(x, 0, y); if (p[2] < 1) return [p[0], p[1]]; return [-1e4, -1e4]; };
    /** Ekran noktasının yerdeki karşılığı; ufkun üstünde sahanın çok ötesi. */
    function from(a, b) { v3.set(a / W * 2 - 1, 1 - b / HH * 2, .5).unproject(cam).sub(cam.position).normalize(); const y = Math.min(v3.y, -.012), t = cam.position.y / -y; return [cam.position.x + v3.x * t, cam.position.z + v3.z * t]; }
    /** Noktadaki piksel/metre. */
    const scale = (x, y) => { const c = Math.cos(C.az * RAD), s = Math.sin(C.az * RAD), p = px(x - s * .5, 0, y + c * .5), q = px(x + s * .5, 0, y - c * .5); return Math.max(.5, Math.hypot(p[0] - q[0], p[1] - q[1])); };
    /** Düz tahtanın dokunma ve çizim hesaplarının 3D'de de çalışması için görünüm. */
    const lens = () => { place(); return { v: false, s: scale(C.mode === 'eye' ? box[0] + box[2] / 2 : C.x, C.mode === 'eye' ? box[1] + box[3] / 2 : C.z), at: scale, W, H: HH, crop: box, ox: 0, oy: 0, vw: box[2], vh: box[3], to, from, d3: true }; };
    /** Dokunulan oyuncu, top ya da malzeme. Oyuncunun ayağından başına kadar her yeri tutulur. */
    function pick(p, only) {
      let best = null, bd = 1e9; const seg = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
      for (const i of cur.items) { if (i.t === 's' || (only === 'p' && i.t !== 'p') || (C.mode === 'eye' && i.id === C.eye)) continue; const isP = i.t === 'p', h = isP ? B.S * 2 : i.k === 'ball' ? B.S * .3 : FLAT.includes(i.k) || i.k === 'disc' ? .1 : B.U * (i.sc || 1), a = px(i.x, i.h || 0, i.y), b = px(i.x, (i.h || 0) + h, i.y); if (a[2] >= 1) continue; const s = scale(i.x, i.y), w = isP ? B.S * .35 * s : i.k === 'ball' ? 0 : Math.min(...T.EQUIP[i.k].box) * B.U * (i.sc || 1) * s, d = Math.max(0, seg(a, b) - w); if (d > Math.max(20 - w, 8)) continue; const z = d + (isP ? 0 : i.k === 'ball' ? -3 : 4) + a[2] * 2; if (z < bd) { bd = z; best = i; } }
      return best;
    }

    function now(t) {
      raf = 0; if (dead || !B) return; place(); sc.fog.near = C.d + box[2] * 1.1; sc.fog.far = C.d + box[2] * 4.5;
      // Saha ortasındaki işaret bakan kişiye düz durur; arkası dönük tribün görüntüyü kapatmaz.
      if (B.mark) B.mark.rotation.y = -(Math.round(C.az / 90) * 90 - 90) * RAD; for (const s of B.stands) s.visible = (cam.position.x - s.position.x) * s.userData.n[0] + (cam.position.z - s.position.z) * s.userData.n[1] > 0;
      // Etiket uzakta da okunur: ekranda en az 10 piksellik daire; yakında figürü örtmez.
      const pxm = 2 * Math.tan(cam.fov / 2 * RAD) / HH, big = o.out ? Math.min(W, HH) / 46 : 10, one1 = (s, w, h, f) => { const d = s.position.distanceTo(cam.position), k = clamp(B.r * .3, big * pxm * d, big * 1.7 * pxm * d) * f / 36; s.scale.set(w * k, h * k, 1); };
      B.tags.forEach((s, k) => { s.visible = !(C.mode === 'eye' && B.pl[k] === C.eye); one1(s, 256, 128, 1); }); for (const [s, id] of B.notes || []) { s.visible = !(C.mode === 'eye' && id === C.eye); one1(s, 512, 72, 1); }
      R.render(sc, cam); if (o.after) o.after();
      // Telefon yetişemiyorsa önce çözünürlük, sonra gölge düşer.
      const dt = t - last; last = t; if (!o.out && cur.at % 1 > 0 && dt > 0 && dt < 250) { slow = slow * .93 + dt * .07; if (slow > 30) { slow = 14; if (dpr > 1) { dpr = Math.max(1, dpr - .5); R.setPixelRatio(dpr); R.setSize(W, HH, false); } else if (sun.castShadow) sun.castShadow = false; } }
    }
    function size(w, h) { const first = W === 1, flip = (w > h) !== (W > HH); W = w; HH = h; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, 0, o.out || o.edit ? 0 : 30, w, h); /* alttaki düğmelere yer */ if (first || flip) return true; C.d0 = reach(); paint(); return false; }
    /** Bakış açısı: dışa aktarma, ekranda görülen açıyı başka boyutta kurar. */
    const poseOf = () => ({ az: C.az, po: C.po, k: C.d / reach(), x: C.x, z: C.z, mode: C.mode, eye: C.eye, look: C.look, tilt: C.tilt });
    function setPose(p) { C.az = p.az; C.po = p.po; C.mode = null; C.d0 = reach(); C.d = C.d0 * p.k; C.x = p.x; C.z = p.z; if (p.mode === 'ball' || (p.mode === 'eye' && cur.items.some(i => i.id === p.eye))) Object.assign(C, { mode: p.mode, eye: p.eye, look: p.look || 0, tilt: p.tilt || 0, ea: null, snap: true }); if (cur) move(cur); paint(); }
    /** Kareyi hemen çizer; ardından tuval aynı anda kopyalanabilir. */
    function frame(doc, lazy) { if (B) update(doc, lazy); cancelAnimationFrame(raf); now(performance.now()); }
    function dispose() { if (dead) return; dead = true; cancelAnimationFrame(raf); cancelAnimationFrame(anim); for (const g of Object.values(G)) free(g); for (const g of Object.values(geo)) g.dispose(); for (const t of pills.values()) t.dispose(); ballTex.dispose(); if (sc.background) sc.background.dispose(); R.dispose(); R.forceContextLoss(); }
    return { set, sync, update, view, pose: poseOf, setPose, frame, size, dispose, orbit, pinch, lens, pick, cam: C, info: () => ({ calls: R.info.render.calls, tri: R.info.render.triangles, dpr, shadow: sun.castShadow }) };
  }
  root.btt3d = { create, VIEWS };
})(window);
