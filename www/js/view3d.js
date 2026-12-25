/* Taktik Tahtası 3 boyutlu görünüm (yalnız izleme). Kitaplık taktik-three.js'tedir; ikisi de 3D ilk açılınca yüklenir.
 * Saha, çizimler, yazılar, merdiven ve çember düz tahtanın kendi çizimidir ve yere kaplanır; böylece iki görünüm birbirinden ayrılmaz.
 * Dünya: tahtanın x'i sağa (X), y'si öne (Z), yükseklik Y; hepsi metre. */
(root => {
  'use strict';
  const T = root.bttCore, H = root.bttThree, RAD = Math.PI / 180, FLAT = ['ladder', 'ring'];
  const VIEWS = { side: { label: tr("tribun"), az: 90, po: 52 }, goal: { label: tr("kale_arkasi"), az: 180, po: 52 }, top: { label: tr("tepeden"), az: 90, po: 2 } };
  const mat = c => new H.MeshLambertMaterial({ color: c }), m4 = new H.Matrix4(), q4 = new H.Quaternion(), v3 = new H.Vector3(), s3 = new H.Vector3(), UP = new H.Vector3(0, 1, 0);

  /** Birim figür (yarıçap 1, boy ~2.3): bacaklar, gövde ve kollar, baş. +X yönüne bakar. */
  function figure() {
    const at = (g, x, y, z, rx = 0) => { if (rx) g.rotateX(rx); return g.translate(x, y, z); }, join = l => H.mergeGeometries(l.map(g => g.toNonIndexed()));
    return {
      legs: join([at(new H.CapsuleGeometry(.17, .55, 3, 8), 0, .45, .2), at(new H.CapsuleGeometry(.17, .55, 3, 8), 0, .45, -.2), at(new H.BoxGeometry(.46, .16, .26), .1, .08, .2), at(new H.BoxGeometry(.46, .16, .26), .1, .08, -.2)]),
      body: join([at(new H.CylinderGeometry(.42, .34, .85, 12), 0, 1.3, 0), at(new H.CapsuleGeometry(.12, .5, 3, 8), 0, 1.32, .5, -.22), at(new H.CapsuleGeometry(.12, .5, 3, 8), 0, 1.32, -.5, .22)]),
      head: at(new H.SphereGeometry(.29, 14, 10), 0, 2.05, 0),
    };
  }

  /** o: { players: adres → hazır görsel, onLost: görüntü düşerse, tap: tek dokunuş, out: dışa aktarma (sabit boyut, düğme payı yok) } */
  function create(cv, o = {}) {
    const R = new H.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'low-power' }), sc = new H.Scene(), cam = new H.PerspectiveCamera(40, 1, .5, 900), fig = figure();
    sc.add(new H.HemisphereLight('#FFFFFF', '#7FA08C', 2.1)); const sun = new H.DirectionalLight('#FFFFFF', 1.7); sun.position.set(-.5, 1, .6); sc.add(sun);
    const C = { az: 90, po: 52, d: 100, x: 0, z: 0, d0: 100 }; let W = 1, HH = 1, dpr = o.out ? 1 : Math.min(2, root.devicePixelRatio || 1), box = [0, 0, 105, 68], grp = null, B = null, raf = 0, dead = false, slow = 0, last = 0, anim = 0;
    const free = g => g.traverse(m => { if (m.geometry) m.geometry.dispose(); for (const k of [].concat(m.material || [])) { if (k.map) k.map.dispose(); k.dispose(); } if (m.isInstancedMesh) m.dispose(); });
    const paint = () => { if (!raf && !dead) raf = requestAnimationFrame(now); };
    const tex = c => { const t = new H.CanvasTexture(c); t.colorSpace = H.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return t; };

    // ---------- Yer ----------
    function ground(doc) {
      const [, , w, h] = T.area(doc), c = B.gc, g = c.getContext('2d'), d = { ...doc, pitch: { ...doc.pitch, orient: 'h' }, mark: false, items: doc.items.filter(i => i.t === 's' || (i.t === 'e' && FLAT.includes(i.k))) };
      const v = T.render(g, d, c.width, c.height); B.fi = doc.fi; B.gt.needsUpdate = true; return { v, w, h };
    }
    // ---------- Oyuncu etiketi: düz tahtadaki daire, numara ve ad ----------
    function label(doc, it, name) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), d = { ...doc, show: { ...doc.show, dirs: false } }, w = { v: false, s: 36 / T.radius(doc), crop: [it.x, it.y, 1, 1], ox: 128, oy: 44 };
      const run = p => { g.clearRect(0, 0, 256, 128); T.drawPlayer(g, d, it, w, name, p); }; run(doc.show.photos && it.photo && o.players ? o.players(it.photo) : null); try { g.getImageData(0, 0, 1, 1); } catch (_) { c.width = 256; run(null); }
      const s = new H.Sprite(new H.SpriteMaterial({ map: tex(c), depthTest: false, transparent: true })); s.center.set(.5, .16); s.renderOrder = 5; return s;
    }
    const rod = (a, b, r, m) => { const p = new H.Vector3(...a), q = new H.Vector3(...b), e = new H.Mesh(new H.CylinderGeometry(r, r, p.distanceTo(q), 8), m); e.position.copy(p).lerp(q, .5); e.quaternion.setFromUnitVectors(UP, q.sub(p).normalize()); return e; };
    /** Kale: ağzı +X'e bakar. d derinlik, w yarı genişlik, h yükseklik. */
    function goal(d, w, h, r, color, x0 = -d / 2) {
      const g = new H.Group(), m = mat(color), x1 = x0 + d, l = [];
      g.add(rod([x1, 0, -w], [x1, h, -w], r, m), rod([x1, 0, w], [x1, h, w], r, m), rod([x1, h, -w], [x1, h, w], r, m)); const seg = (a, b) => l.push(...a, ...b), n = 8, top = x0 + d * .35;
      for (let i = 0; i <= n; i++) { const z = -w + 2 * w * i / n; seg([x1, h, z], [top, h, z]); seg([top, h, z], [x0, 0, z]); const f = i / n, bx = top + (x0 - top) * f, by = h * (1 - f); seg([bx, by, -w], [bx, by, w]); seg([bx, by, -w], [x1, by, -w]); seg([bx, by, w], [x1, by, w]); }
      const e = new H.BufferGeometry(); e.setAttribute('position', new H.Float32BufferAttribute(l, 3)); g.add(new H.LineSegments(e, new H.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .55 }))); return g;
    }
    function equip(it, U) {
      const g = new H.Group(), c = it.color || T.EQUIP[it.k].color, add = (geo, col, y, x = 0) => { const e = new H.Mesh(geo, mat(col)); e.position.set(x, y, 0); g.add(e); };
      if (it.k === 'cone') { add(new H.CylinderGeometry(.5, .55, .1, 14), c, .05); add(new H.ConeGeometry(.4, 1.2, 14), c, .7); add(new H.CylinderGeometry(.2, .28, .24, 14), '#FFFFFF', .72); }
      else if (it.k === 'disc') add(new H.CylinderGeometry(.2, .55, .22, 16, 1), c, .11);
      else if (it.k === 'pole') { add(new H.CylinderGeometry(.3, .34, .12, 12), '#3B4A4E', .06); add(new H.CylinderGeometry(.07, .07, 2.3, 8), c, 1.2); }
      else if (it.k === 'hurdle') { const m = mat(c); g.add(rod([0, .62, -.92], [0, .62, .92], .08, m)); for (const z of [-.92, .92]) g.add(rod([0, 0, z], [0, .62, z], .07, m), rod([-.3, .05, z], [.3, .05, z], .07, m)); }
      else if (it.k === 'dummy') { add(new H.CylinderGeometry(.45, .5, .1, 14), '#3B4A4E', .05); add(new H.CylinderGeometry(.42, .2, 1.6, 12), c, .9); add(new H.SphereGeometry(.28, 12, 9), c, 1.98); }
      else if (it.k === 'goal' || it.k === 'mini') g.add(it.k === 'goal' ? goal(.9, 1.5, 1.35, .06, '#FFFFFF') : goal(.55, .7, .7, .05, '#FFFFFF'));
      g.scale.setScalar(U * (it.sc || 1)); g.position.set(it.x, 0, it.y); g.rotation.y = -(it.dir || 0) * RAD; return g;
    }
    /** Kulüp panosu: kulübün ana renginde zemin, logo ve kulüp adı. +Z'ye bakar. */
    function sign(h) {
      const cl = T.club(), on = T.lum(cl.c1) > .62 ? '#0F1728' : '#FFFFFF', mk = T.clubMark(on); if (!mk) return null; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = cl.c1; g.fillRect(0, 0, 1024, 512); g.fillStyle = cl.c2; g.globalAlpha = .22; for (let i = -1; i < 6; i += 2) { g.beginPath(); g.moveTo(i * 200, 512); g.lineTo(i * 200 + 200, 512); g.lineTo(i * 200 + 420, 0); g.lineTo(i * 200 + 220, 0); g.fill(); } g.globalAlpha = 1; g.strokeStyle = cl.c2; g.lineWidth = 14; g.strokeRect(7, 7, 1010, 498); g.drawImage(mk, 276, 28, 472, 472);
      const s = new H.Group(), p = new H.Mesh(new H.PlaneGeometry(h * 2, h), new H.MeshBasicMaterial({ map: tex(c), side: H.DoubleSide })); p.position.y = h * .62; s.add(p); for (const x of [-.8, .8]) s.add(rod([x * h, 0, -.05], [x * h, h * .13, -.05], h * .03, mat('#FFFFFF'))); return s;
    }
    const inst = (geo, material, n) => { const e = new H.InstancedMesh(geo, material, Math.max(1, n)); e.count = n; e.frustumCulled = false; grp.add(e); return e; };

    /** Yeni tahta: bütün nesneler baştan kurulur. */
    function set(doc) {
      if (grp) { sc.remove(grp); free(grp); } grp = new H.Group(); sc.add(grp); box = T.area(doc); const [bx, by, bw, bh] = box, m = bh * .045, GW = Math.min(2048, R.capabilities.maxTextureSize), gc = document.createElement('canvas'); gc.width = GW; gc.height = Math.round(GW * (bh + 2 * m) / (bw + 2 * m));
      B = { gc, signs: [], gt: null, fi: 0, pl: doc.items.filter(i => i.t === 'p').map(i => i.id), balls: doc.items.filter(i => i.t === 'e' && i.k === 'ball').map(i => i.id), multi: doc.items.some(i => i.t === 's' && i.fr !== undefined) }; B.gt = tex(gc); ground(doc);
      const th = T.THEMES[doc.pitch.theme] || T.THEMES.green, out = new H.Color(th.b).multiplyScalar(.82); sc.background = new H.Color(th.b).lerp(new H.Color('#DDF3F5'), .72); const pg = new H.PlaneGeometry(bw + 2 * m, bh + 2 * m).rotateX(-Math.PI / 2), pm = new H.Mesh(pg, new H.MeshBasicMaterial({ map: B.gt })); pm.position.set(bx + bw / 2, 0, by + bh / 2); grp.add(pm);
      const far = new H.Mesh(new H.CircleGeometry(bw * 4, 40).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: out })); far.position.set(pm.position.x, -.12 * bh / 68, pm.position.z); grp.add(far); sc.fog = new H.Fog(sc.background, bw * 1.6, bw * 4);
      const r = T.radius(doc), U = T.unit(doc), world = T.PITCH[doc.pitch.type].world, gl = world === 'foot' ? [[0, 34, 3.66, 105], [105, 34, 3.66, 105]] : world === 'futsal' ? [[0, 10, 1.6, 40], [40, 10, 1.6, 40]] : []; B.r = r; B.U = U;
      for (const [x, y, w] of gl) if (x >= bx - .1 && x <= bx + bw + .1) { const g = goal(w * .55, w, U * 1.45, U * .055, '#FFFFFF', -w * .55); g.position.set(x, 0, y); if (x) g.rotation.y = Math.PI; grp.add(g); }
      for (const it of doc.items) if (it.t === 'e' && it.k !== 'ball' && !FLAT.includes(it.k)) grp.add(equip(it, U));
      const mk = T.clubMark(th.line); B.mark = null;
      if (mk) {
        const z = bh * .3; B.mark = new H.Mesh(new H.PlaneGeometry(z, z).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ map: tex(mk), transparent: true, opacity: .5, depthWrite: false })); B.mark.position.set(bx + bw / 2, .015 * r, by + bh / 2); grp.add(B.mark);
        const h = U * 4.4, off = m + U * 1.5; for (const [x, y, a] of [[bx + bw / 2, by - off, 0], [bx + bw + off + U, by + bh / 2, -90], [bx + bw / 2, by + bh + off, 180], [bx - off - U, by + bh / 2, 90]]) { const s = sign(h); s.position.set(x, 0, y); s.rotation.y = a * RAD; s.userData.n = [Math.sin(a * RAD), Math.cos(a * RAD)]; grp.add(s); B.signs.push(s); }
      }
      const n = B.pl.length, white = () => mat('#FFFFFF'); B.legs = inst(fig.legs.clone(), white(), n); B.body = inst(fig.body.clone(), white(), n); B.head = inst(fig.head.clone(), mat('#E3B48F'), n); B.ball = inst(new H.SphereGeometry(.34, 16, 12), white(), B.balls.length); B.bx = inst(new H.IcosahedronGeometry(.352, 0), new H.MeshLambertMaterial({ color: '#17262A', wireframe: true }), B.balls.length);
      B.sh = inst(new H.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: '#06251A', transparent: true, opacity: .3, depthWrite: false }), n + B.balls.length); B.sh.renderOrder = 1; B.dir = doc.show.dirs ? inst(new H.CircleGeometry(.34, 3).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .9, depthWrite: false }), n) : null; if (B.dir) B.dir.renderOrder = 2;
      B.link = inst(new H.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new H.MeshBasicMaterial({ color: T.LINK, transparent: true, opacity: .9, depthWrite: false }), T.linkSegs(doc).length); B.link.renderOrder = 2;
      const lab = T.labels(doc), col = new H.Color(); B.tags = doc.items.filter(i => i.t === 'p').map((it, k) => { const t = doc.teams[it.team] || doc.teams.a, c = it.vest || (it.gk ? t.gk : t.color); B.body.setColorAt(k, col.set(c)); B.legs.setColorAt(k, col.set(T.lum(c) > .75 ? '#28474E' : '#F2F6F7')); if (B.dir) B.dir.setColorAt(k, col.set(c)); const s = label(doc, it, lab(it)); grp.add(s); return s; });
      sync(doc);
    }
    /** Oynatırken yalnız yerler ve yönler yenilenir; bir kareye ait çizim varsa yer de kare değişince çizilir. */
    function sync(doc) {
      if (!B) return; if (B.multi && B.fi !== doc.fi) ground(doc); const r = B.r, by = new Map(doc.items.map(i => [i.id, i])); let sh = 0; const put = (e, k, x, y, z, a, s) => e.setMatrixAt(k, m4.compose(v3.set(x, y, z), q4.setFromAxisAngle(UP, a), s3.setScalar(s)));
      B.pl.forEach((id, k) => { const i = by.get(id), a = -T.dirOf(i) * RAD, u = r * .98; for (const e of [B.legs, B.body, B.head]) put(e, k, i.x, 0, i.y, a, u); put(B.sh, sh++, i.x, .03 * r, i.y, 0, r * .72); if (B.dir) put(B.dir, k, i.x + Math.cos(a) * r * 1.12, .04 * r, i.y - Math.sin(a) * r * 1.12, a, r); B.tags[k].position.set(i.x, r * 2.45, i.y); });
      B.balls.forEach((id, k) => { const i = by.get(id), u = B.U * (i.sc || 1), roll = (i.x + i.y) / (u * .34); m4.compose(v3.set(i.x, .34 * u, i.y), q4.setFromAxisAngle(s3.set(.6, 0, -.8), roll), s3.setScalar(u)); B.ball.setMatrixAt(k, m4); B.bx.setMatrixAt(k, m4); put(B.sh, sh++, i.x, .03 * r, i.y, 0, u * .36); });
      T.linkSegs(doc).forEach(([a, b], k) => B.link.setMatrixAt(k, m4.compose(v3.set((a.x + b.x) / 2, .035 * r, (a.y + b.y) / 2), q4.setFromAxisAngle(UP, -Math.atan2(b.y - a.y, b.x - a.x)), s3.set(Math.hypot(b.x - a.x, b.y - a.y), 1, r * .2))));
      for (const e of [B.legs, B.body, B.head, B.sh, B.link, B.ball, B.bx, B.dir]) if (e) e.instanceMatrix.needsUpdate = true; paint();
    }

    // ---------- Kamera ----------
    function place() { const p = C.po * RAD, a = C.az * RAD, R0 = C.d * Math.sin(p); cam.position.set(C.x + R0 * Math.cos(a), C.d * Math.cos(p), C.z + R0 * Math.sin(a)); cam.up.set(0, 1, 0); cam.lookAt(C.x, 0, C.z); cam.updateMatrixWorld(); }
    /** Sahanın dört köşesi de ekrana sığacak en yakın uzaklık. */
    function reach() {
      const k = { ...C }, [x, y, w, h] = box, pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]; let a = 5, b = 800; C.x = x + w / 2; C.z = y + h / 2;
      for (let i = 0; i < 22; i++) { C.d = (a + b) / 2; place(); const ok = pts.every(([u, v]) => [0, B ? B.r * 2.6 : 5].every(t => { v3.set(u, t, v).project(cam); return Math.abs(v3.x) < .98 && v3.y < (o.out ? .94 : 1 - 124 / HH) && v3.y > (o.out ? -.94 : -1 + 244 / HH) && v3.z < 1; })); if (ok) b = C.d; else a = C.d; }
      const d = b; Object.assign(C, k); return d;
    }
    function view(name, soft) {
      const V = VIEWS[name], az = name === 'top' && HH > W ? 180 : V.az, from = { ...C }, [x, y, w, h] = box; cancelAnimationFrame(anim); C.az = az; C.po = V.po; const to = { az, po: V.po, d: reach(), x: x + w / 2, z: y + h / 2 }; C.d0 = to.d; if (!soft) { Object.assign(C, to); return paint(); }
      const da = ((to.az - from.az) % 360 + 540) % 360 - 180, t0 = performance.now(), step = t => { if (dead) return; const u = Math.min(1, (t - t0) / 450), e = u * u * (3 - 2 * u); C.az = from.az + da * e; for (const k of ['po', 'd', 'x', 'z']) C[k] = from[k] + (to[k] - from[k]) * e; paint(); if (u < 1) anim = requestAnimationFrame(step); }; Object.assign(C, from); anim = requestAnimationFrame(step);
    }
    /** Ekranda (a, b) piksel kaydırma → yerde kaydırma. */
    function pan(a, b) { const k = 2 * C.d * Math.tan(cam.fov / 2 * RAD) / HH, s = C.az * RAD, fx = -Math.cos(s), fz = -Math.sin(s), [x, y, w, h] = box, q = b * k / Math.max(.35, Math.cos(C.po * RAD)); C.x = T.clamp(C.x + fz * a * k + fx * q, x, x + w); C.z = T.clamp(C.z - fx * a * k + fz * q, y, y + h); }
    function zoom(f) { C.d = T.clamp(C.d * f, C.d0 * .18, C.d0 * 1.4); }
    const pts = new Map(); let moved = 0, multi = false; const mid = () => { const [a, b] = [...pts.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
    cv.addEventListener('pointerdown', e => { cancelAnimationFrame(anim); try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (!pts.size) { moved = 0; multi = false; } if (pts.size < 2) pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) multi = true; });
    cv.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (pts.size > 1) { const a = mid(); pts.set(e.pointerId, [e.clientX, e.clientY]); const b = mid(); if (a[2] > 10 && b[2] > 10) zoom(a[2] / b[2]); pan(b[0] - a[0], b[1] - a[1]); }
      else { moved += Math.hypot(dx, dy); pts.set(e.pointerId, [e.clientX, e.clientY]); if (moved < 8) return; C.az += dx * .35; C.po = T.clamp(C.po - dy * .3, 2, 84); } paint();
    });
    const up = e => { if (!pts.delete(e.pointerId)) return; if (e.type === 'pointerup' && !pts.size && !multi && moved < 8 && o.tap) o.tap(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); paint(); }, { passive: false });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead && o.onLost) o.onLost(); });

    function now(t) {
      raf = 0; if (dead || !B) return; place(); sc.fog.near = C.d + box[2] * .9; sc.fog.far = C.d + box[2] * 3.2;
      // Saha ortasındaki işaret bakan kişiye düz durur; arkası dönük pano görüntüyü kapatmaz.
      if (B.mark) B.mark.rotation.y = -(Math.round(C.az / 90) * 90 - 90) * RAD; for (const s of B.signs) s.visible = (cam.position.x - s.position.x) * s.userData.n[0] + (cam.position.z - s.position.z) * s.userData.n[1] > 0;
      // Etiket uzakta da okunur: ekranda en az 13 piksellik numara.
      const px = 2 * Math.tan(cam.fov / 2 * RAD) / HH; for (const s of B.tags) { const k = Math.max(B.r * .72, (o.out ? Math.min(W, HH) / 30 : 13) * px * s.position.distanceTo(cam.position)) / 36; s.scale.set(256 * k, 128 * k, 1); }
      R.render(sc, cam);
      // Telefon yetişemiyorsa çözünürlük bir kademe düşer.
      const dt = t - last; last = t; if (!o.out && dt > 0 && dt < 250) { slow = slow * .93 + dt * .07; if (slow > 30 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 16; R.setPixelRatio(dpr); R.setSize(W, HH, false); } }
    }
    function size(w, h) { const first = W === 1, turn = (w > h) !== (W > HH); W = w; HH = h; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, 0, o.out ? 0 : 30, w, h); /* alttaki düğmelere yer */ if (first || turn) return true; C.d0 = reach(); paint(); return false; }
    /** Bakış açısı: dışa aktarma, ekranda görülen açıyı başka boyutta kurar. */
    const pose = () => ({ az: C.az, po: C.po, k: C.d / reach(), x: C.x, z: C.z });
    function setPose(p) { C.az = p.az; C.po = p.po; C.d0 = reach(); C.d = C.d0 * p.k; C.x = p.x; C.z = p.z; paint(); }
    /** Kareyi hemen çizer; ardından tuval aynı anda kopyalanabilir. */
    function frame(doc) { sync(doc); cancelAnimationFrame(raf); now(performance.now()); }
    function dispose() { if (dead) return; dead = true; cancelAnimationFrame(raf); cancelAnimationFrame(anim); if (grp) free(grp); for (const g of Object.values(fig)) g.dispose(); R.dispose(); R.forceContextLoss(); }
    return { set, sync, view, pose, setPose, frame, size, dispose, cam: C, info: () => ({ calls: R.info.render.calls, tri: R.info.render.triangles, dpr }) };
  }
  root.btt3d = { create, VIEWS };
})(window);
