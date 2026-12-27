/* Bulut Taktik Tahtam: görsel, video, PDF, maç günü kartı, YouTube ve fotoğraf ekleme. taktik.js yardımcılarını (u) verir. */
window.bttOut = u => {
  'use strict';
  const { T, ST, S, $, $$, esc, ic, toast, sheet, closeSheet, menu, fail, seg, on, say, app } = u,
    SH = window.bttShow;
  const SIZE = { '16:9': [1920, 1080], '4:3': [1600, 1200], '1:1': [1440, 1440], '9:16': [1080, 1920] },
    VID = { '16:9': [1280, 720], '4:3': [960, 720], '1:1': [960, 960], '9:16': [720, 1280] },
    INK = '#0F1728',
    SIGN = tr("bulut_taktik_tahtam");
  // Çıktılar kulübün adı, logosu ve iki rengiyle çıkar. ON: ana rengin üstündeki yazı; TX: beyaz üstünde ana renkte yazı (renk çok açıksa koyu).
  const club = () => S.club || { name: '', c1: '#0F1728', c2: '#0CAEC8', logo: null },
    C1 = () => club().c1,
    C2 = () => club().c2,
    light = c => T.lum(c) > 0.62,
    ON = () => (light(C1()) ? INK : '#fff'),
    TX = () => (light(C1()) ? INK : C1());
  const F = { ratio: '16:9' },
    ratios = () =>
      seg(
        'ra',
        Object.keys(SIZE).map(k => [k, k]),
        F.ratio,
      ),
    font = (px, w = 700) => `${w} ${px}px ${T.FONT}`;
  const fileName = (n, x) =>
    (String(n)
      .toLocaleLowerCase(BTT_LC)
      .replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c])
      .normalize('NFD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'taktik') +
    '.' +
    x;
  let logoP = null,
    logoSrc = null;
  const logo = () => {
    const src = club().logo;
    if (src !== logoSrc) {
      logoSrc = src;
      logoP = null;
    }
    return (
      logoP ||
      (logoP = src
        ? new Promise(ok => {
            const i = new Image();
            i.onload = () => ok(i);
            i.onerror = () => {
              logoP = null;
              ok(null);
            };
            i.src = src;
          })
        : Promise.resolve(null))
    );
  };

  // ---------- Dosyayı ver ----------
  const b64 = blob =>
    new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result).split(',')[1]);
      r.onerror = no;
      r.readAsDataURL(blob);
    });
  /** Telefonda dosya uygulamanın geçici klasörüne yazılır ve paylaşma penceresi açılır; tarayıcıda paylaş ya da indir. */
  const NATIVE = () => {
    const c = window.Capacitor;
    return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.Filesystem && c.Plugins.Share
      ? c.Plugins
      : null;
  };
  /** to 'whatsapp': dosya doğrudan WhatsApp'ta açılır; yüklü değilse genel paylaşma penceresi gelir. */
  async function toApp(blob, name, to) {
    const P = NATIVE(),
      path = 'paylas/' + name;
    await P.Filesystem.writeFile({ path, data: await b64(blob), directory: 'CACHE', recursive: true });
    const { uri } = await P.Filesystem.getUri({ path, directory: 'CACHE' });
    if (to === 'whatsapp' && P.Paylas) {
      const r = await P.Paylas.whatsapp({ uri, type: blob.type.split(';')[0] }).catch(() => null);
      if (r && r.ok) return;
      toast(tr("wa_yok"));
    }
    try {
      await P.Share.share({ title: name, files: [uri] });
    } catch (e) {
      if (!/cancel/i.test(String(e && e.message))) throw e;
    }
  }
  /** Yazı ya da bağlantı: önce WhatsApp, yoksa genel paylaşma penceresi. */
  async function sendText(text) {
    const P = NATIVE();
    try {
      if (P) {
        const r = P.Paylas && (await P.Paylas.whatsapp({ text }).catch(() => null));
        if (!r || !r.ok) await P.Share.share({ text });
      } else if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast(tr("kopyalandi"));
      }
    } catch (e) {
      if (e.name !== 'AbortError' && !/cancel/i.test(String(e && e.message))) toast(tr("paylasilamadi"));
    }
  }
  const mb = b => (b.size / 1048576).toLocaleString(BTT_LOCALE, { maximumFractionDigits: 1 }) + ' MB';
  function give(blob, name, back, note = '', wa = false) {
    const url = URL.createObjectURL(blob),
      file = new File([blob], name, { type: blob.type.split(';')[0] }),
      inApp = !!NATIVE(),
      can = !inApp && navigator.canShare && navigator.canShare({ files: [file] });
    const pv = blob.type.startsWith('image')
      ? `<img class="ov" src="${url}" alt="${tr("onizleme")}">`
      : blob.type.startsWith('video')
        ? `<video class="ov" src="${url}" controls playsinline loop muted></video>`
        : `<p class="note">${ic('book')} ${esc(name)}</p>`;
    const s = sheet(
      tr("hazir"),
      `${pv}<p class="note">${mb(blob)}${note ? ' · ' + note : ''}</p>${back ? `<button type="button" class="btn g" data-bk2>${tr("degistir")}</button>` : ''}`,
      {
        onClose: () => setTimeout(() => URL.revokeObjectURL(url), 60000),
        footer: inApp
          ? `<button type="button" class="btn g" data-sh>${tr("paylas_ya_da_kaydet")}</button><button type="button" class="btn wa" data-wa>${ic('wa')} WhatsApp</button>`
          : can
            ? `<button type="button" class="btn g" data-dl>${tr("indir")}</button><button type="button" class="btn" data-sh>${tr("paylas")}</button>`
            : `<button type="button" class="btn" data-dl>${tr("indir")}</button>`,
      },
    );
    const d = $('[data-dl]', s),
      h = $('[data-sh]', s),
      k = $('[data-bk2]', s);
    if (d)
      d.onclick = () => {
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.append(a);
        a.click();
        a.remove();
      };
    if (k) k.onclick = back;
    const w = $('[data-wa]', s);
    if (w) {
      w.onclick = () => toApp(blob, name, 'whatsapp').catch(fail);
      if (wa) w.click();
    }
    if (h)
      h.onclick = () =>
        inApp
          ? toApp(blob, name).catch(fail)
          : navigator.share({ files: [file] }).catch(e => {
              if (e.name !== 'AbortError') toast(tr("paylasilamadi_indirip_gonderebilirsin"));
            });
  }
  const toBlob = (cv, type, q) =>
    new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error(tr("gorsel_olusturulamadi")))), type, q));
  /** Oyuncu fotoğrafları çizimden önce hazır olsun. */
  const warm = async d => {
    if (d.show.photos) await Promise.all(d.items.filter(i => i.photo).map(i => u.photoReady(i.photo)));
  };

  // ---------- Görsel ve video ----------
  // Görünüm: düz ya da 3D. Sunumdan gelindiyse ekrandaki açı (pose) da seçilebilir.
  const V3 = { d3: false, cam: '', pose: null },
    use3 = doc => V3.d3 && doc.pitch.type !== 'photo',
    tag = (doc, n) => n + (use3(doc) ? ' 3d' : '');
  const lookUi = doc =>
    doc.pitch.type === 'photo'
      ? ''
      : `<h4>${tr("gorunum")}</h4>${seg(
          'v3',
          [
            [0, tr("duz")],
            [1, '3D'],
          ],
          V3.d3 ? 1 : 0,
        )}${V3.d3 ? `<h4>${tr("bakis_acisi")}</h4>${seg('vc', [...(V3.pose ? [['cur', tr("ekrandaki")]] : []), ['side', tr("tribun")], ['tv', tr("yayin")], ['goal', tr("kale_arkasi")], ['top', tr("tepeden")], ['ball', tr("u3_top")], ['eye', tr("oyuncu_2")]], camOf())}` : ''}`;
  const camOf = () => V3.cam || (V3.pose ? 'cur' : SIZE[F.ratio][0] > SIZE[F.ratio][1] ? 'side' : 'goal'),
    lookOn = (s, again) => {
      on(s, 'v3', v => {
        V3.d3 = v === '1';
        again();
      });
      on(s, 'vc', v => {
        V3.cam = v;
        again();
      });
    };
  const foot = (W, H) => Math.round(Math.min(W, H) * 0.085);
  /** 3D sahneyi verilen boyutta görünmeyen bir tuvalde kurar; düz görünümde null. */
  async function scene(doc, W, H, first) {
    if (!use3(doc)) return null;
    let K;
    try {
      K = await SH.load3();
    } catch (_) {
      throw new Error(tr("3d_gorunum_yuklenemedi"));
    }
    const cv = document.createElement('canvas');
    let api;
    try {
      api = K.create(cv, { out: true, players: u.photo });
    } catch (_) {
      throw new Error(tr("bu_cihaz_3d_gorunumu_desteklemiyor"));
    }
    api.size(W, H - foot(W, H));
    if (!first.coach) first.coach = V3.who || '';
    api.set(first);
    const c = camOf();
    c === 'cur' ? api.setPose(V3.pose) : api.view(c);
    return { cv, api };
  }
  /** Saha + altta ad ve kulüp logosu şeridi. */
  function compose(g, W, H, doc, name, lg, pics, d3, fx) {
    const f = foot(W, H);
    if (d3) {
      d3.api.frame(doc);
      g.drawImage(d3.cv, 0, 0, W, H - f);
    } else {
      g.save();
      g.beginPath();
      g.rect(0, 0, W, H - f);
      g.clip();
      T.render(g, doc, W, H - f, pics);
      g.restore();
    }
    if (fx) SH.burst(g, W, H - f, fx.t, fx.sub);
    const CLUB = club().name;
    g.fillStyle = C1();
    g.fillRect(0, H - f, W, f);
    g.fillStyle = C2();
    g.fillRect(0, H - f, W, Math.max(3, f * 0.07));
    const z = lg ? f * 0.8 : 0;
    if (lg) g.drawImage(lg, W - z - f * 0.15, H - f + (f - z) / 2, z, z);
    g.fillStyle = ON();
    g.textBaseline = 'middle';
    g.textAlign = 'right';
    g.font = font(f * 0.34);
    g.fillText(CLUB, W - z - f * 0.35, H - f / 2);
    const cw = g.measureText(CLUB).width;
    sign(g, W - f * 0.2, f * 0.28, f * 0.2);
    g.textAlign = 'left';
    g.font = font(f * 0.42, 800);
    clipText(g, name, f * 0.35, H - f / 2, W - z - cw - f * 1.2);
  }
  /** Uygulama imzası: küçük, köşede. */
  function sign(g, x, y, px, col = '#fff') {
    g.save();
    g.globalAlpha = 0.72;
    g.font = font(px, 700);
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    if (col === '#fff') {
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = px * 0.35;
    }
    g.fillStyle = col;
    g.fillText(SIGN, x, y);
    g.restore();
  }
  function clipText(g, t, x, y, max) {
    t = String(t);
    if (g.measureText(t).width > max) {
      while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
      t = t.trimEnd() + '…';
    }
    g.fillText(t, x, y);
  }
  const canvas = (W, H) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  };
  async function still(doc, name, W, H) {
    await Promise.all([SH.ready(doc), warm(doc)]);
    const lg = await logo(),
      d = { ...SH.fitOrient(doc, W, H), mark: false },
      d3 = await scene(doc, W, H, d),
      run = p => {
        const c = canvas(W, H);
        compose(c.getContext('2d'), W, H, d, name, lg, p, d3);
        return toBlob(c, 'image/png');
      };
    if (d3)
      try {
        return await run();
      } finally {
        d3.api.dispose();
      }
    try {
      return await run(u.photo);
    } catch (e) {
      if (e.name !== 'SecurityError') throw e;
      return run(() => null);
    } // başka adresteki oyuncu fotoğrafı dışa aktarılamaz
  }
  function image(doc, name) {
    const s = sheet(
      tr("gorsel_olarak_cikar"),
      `${lookUi(doc)}<h4>${tr("boyut")}</h4>${ratios()}<p class="note">${doc.frames ? `${tr("acik_olan_kare_cikar", doc.fi + 1)} ` : ''}${V3.d3 ? '' : tr("saha_sectigin_boyuta_gore_kendiliginden_yata")}</p>`,
      { footer: `<button type="button" class="btn" data-ok>${tr("gorseli_hazirla")}</button>` },
    );
    lookOn(s, () => image(doc, name));
    on(s, 'ra', v => {
      F.ratio = v;
      image(doc, name);
    });
    $('[data-ok]', s).onclick = () => {
      const r = F.ratio;
      busy(tr("gorsel_hazirlaniyor"));
      still(doc, name, ...SIZE[r])
        .then(b => give(b, fileName(tag(doc, name), 'png'), () => image(doc, name)))
        .catch(e => {
          closeSheet();
          fail(e);
        });
    };
  }
  const busy = t => sheet(t, `<p class="note">${tr("birkac_saniye_surer")}</p>`, { center: true });
  const mime = snd =>
    [
      ...(snd
        ? [
            'video/mp4;codecs=avc1.4D401F,mp4a.40.2',
            'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
          ]
        : []),
      'video/mp4;codecs=avc1.4D401F',
      'video/mp4;codecs=avc1.42E01F',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
  const near = () => window.btt3d && window.btt3d.FX.near,
    secs = (doc, sp) =>
      (doc.frames.slice(1).reduce((a, f) => a + f.s, 0) +
        (use3(doc) && near() ? window.bttFigur.extra(window.bttFigur.script(T.player(doc).doc)) : 0)) /
        sp +
      0.5 +
      tail(doc);
  /** Son kareden sonra: golle bitiyorsa gol efekti, 3D'de gol sevinci de sığar. */
  const tail = doc =>
    !T.finale(doc)
      ? T.cues(doc).some(c => c.k === 'goal' && c.t === doc.frames.length - 1)
        ? SH.GOL
        : 0.9
      : use3(doc)
        ? T.CEL
        : SH.GOL;
  function movie(doc, name, sp = 1) {
    if (!mime() || !HTMLCanvasElement.prototype.captureStream)
      return toast(tr("bu_cihaz_video_hazirlamayi_desteklemiyor_gor"));
    const s = sheet(
      tr("video_olarak_cikar"),
      `${lookUi(doc)}<h4>${tr("boyut")}</h4>${ratios()}<h4>${tr("hiz")}</h4>${seg(
        'sp',
        [
          [0.5, '0,5x'],
          [1, '1x'],
          [2, '2x'],
        ],
        sp,
      )}<p class="note">${tr("video")} <span data-vs>${Math.round(secs(doc, sp))}</span> ${tr("saniye_surecek_ve_o_kadar_surede", SH.sound.on ? ` ${tr("vurus_ve_tribun_sesleri_videoya_girer")}` : '')}</p>`,
      { footer: `<button type="button" class="btn" data-ok>${tr("videoyu_hazirla")}</button>` },
    );
    if (use3(doc) && !window.btt3d)
      SH.load3()
        .then(() => {
          const e = $('[data-vs]', s);
          if (e) e.textContent = Math.round(secs(doc, sp));
        })
        .catch(() => {}); // ağır çekimin süresi 3D dosyaları inince belli olur
    lookOn(s, () => movie(doc, name, sp));
    on(s, 'ra', v => {
      F.ratio = v;
      movie(doc, name, sp);
    });
    on(s, 'sp', v => movie(doc, name, +v));
    $('[data-ok]', s).onclick = () => {
      SH.sound.wake();
      return record(doc, name, sp).catch(e => {
        closeSheet();
        fail(e);
      });
    };
  }
  async function record(doc, name, sp, wa) {
    busy(tr("video_hazirlaniyor"));
    const [W, H] = VID[F.ratio],
      c = canvas(W, H),
      g = c.getContext('2d', { alpha: false });
    await Promise.all([SH.ready(doc), warm(doc)]);
    const lg = await logo(),
      pl = T.player({ ...SH.fitOrient(T.cover(doc), W, H), mark: false }),
      n = pl.n,
      d3 = await scene(doc, W, H, pl.at(0));
    let pics = u.photo,
      gt = -1,
      sub = '',
      now0 = 0;
    const cu = T.cues(pl.doc),
      fin = T.finale(pl.doc);
    const put = () => compose(g, W, H, pl.doc, name, lg, pics, d3, gt >= 0 ? { t: now0 - gt, sub } : null),
      end = () => {
        if (d3) d3.api.dispose();
      };
    if (d3) d3.api.live(true);
    pl.at(0);
    put();
    try {
      g.getImageData(0, 0, 1, 1);
    } catch (_) {
      end();
      return record({ ...doc, show: { ...doc.show, photos: false } }, name, sp, wa);
    }
    let t = 0,
      cel = 0;
    const blob = await roll(c, secs(doc, sp), (dt, el, snd) => {
      now0 = el;
      if (el > 0 && t < n - 1) {
        const t0 = t;
        t = Math.min(n - 1, t + (dt * sp * (d3 ? d3.api.rate(pl.doc) : 1)) / pl.doc.frames[Math.floor(t) + 1].s);
        for (const q of cu)
          if ((q.t > t0 || (q.t === 0 && t0 === 0)) && q.t <= t) {
            if (snd) SH.sound.play(q.k);
            if (q.k === 'goal') {
              gt = el;
              sub = SH.scorer(pl.doc, q.p);
            }
          }
      } else if (t >= n - 1) cel += dt;
      pl.at(t, fin && d3 ? cel : 0);
      put();
      return t >= n - 1 && cel >= tail(doc);
    }).finally(end);
    if (blob) giveVideo(blob, tag(doc, name), () => movie(doc, name, sp), wa);
  }
  /** Tek dokunuş: soru sormadan dik video hazırlanır ve WhatsApp açılır. Hareket yoksa görsel gider. */
  function whatsapp(doc, name) {
    F.ratio = '9:16';
    V3.d3 = doc.pitch.type !== 'photo';
    V3.cam = V3.cam || (V3.pose ? 'cur' : 'goal');
    const er = e => {
      closeSheet();
      fail(e);
    };
    if (doc.frames && mime() && HTMLCanvasElement.prototype.captureStream) {
      SH.sound.wake();
      return record(doc, name, 1, true).catch(er);
    }
    busy(tr("gorsel_hazirlaniyor"));
    still(doc, name, 1080, 1440)
      .then(b => give(b, fileName(tag(doc, name), 'png'), () => image(doc, name), '', true))
      .catch(er);
  }
  const giveVideo = (blob, name, back, wa) => {
    const mp4 = blob.type === 'video/mp4';
    give(
      blob,
      fileName(name, mp4 ? 'mp4' : 'webm'),
      back,
      mp4 ? '' : tr("wa_webm"),
      wa && mp4,
    );
  };
  /** Tuvali videoya çeker: step(dt, geçen sn, ses var mı) her karede çizer, bitince true döner. Vazgeçilirse ya da ekran kapanırsa null. */
  async function roll(c, total, step) {
    let stop = false,
      rec = null;
    c.className = 'ov';
    const s = sheet(
      tr("video_hazirlaniyor"),
      `<div data-c></div><div class="pg"><i></i></div><p class="note">${tr("ekrani_kapatma_ve_baska_uygulamaya_gecme")}</p>`,
      {
        onClose: () => {
          stop = true;
          if (rec && rec.state !== 'inactive') rec.stop();
        },
      },
    );
    $('[data-c]', s).append(c);
    const snd = await SH.sound.capture(),
      type = mime(!!snd),
      st = c.captureStream(30),
      parts = [];
    if (snd) st.addTrack(snd.track);
    rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 5e6 });
    rec.ondataavailable = e => {
      if (e.data.size) parts.push(e.data);
    };
    const done = new Promise((ok, no) => {
      rec.onstop = ok;
      rec.onerror = () => no(new Error(tr("video_hazirlanamadi")));
    });
    const hid = () => {
      if (document.hidden && !stop) {
        stop = true;
        if (rec.state !== 'inactive') rec.stop();
        closeSheet();
        toast(tr("ekran_kapandigi_icin_video_yarida_kaldi"));
      }
    };
    document.addEventListener('visibilitychange', hid);
    const clean = () => {
      if (snd) snd.stop();
      document.removeEventListener('visibilitychange', hid);
      st.getTracks().forEach(t => t.stop());
    };
    try {
      if (!stop) {
        rec.start(1000);
        if (snd) SH.sound.crowd(true);
      }
      await new Promise((ok, no) => {
        let el = -0.5,
          last = 0;
        const tick = now => {
          if (stop) return ok();
          const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
          last = now;
          el += dt;
          let end;
          try {
            end = step(dt, el, !!snd);
          } catch (e) {
            return no(e);
          }
          const p = $('.pg i', s);
          if (p) p.style.width = Math.min(100, ((el + 0.5) / total) * 100) + '%';
          if (end) return ok();
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      if (stop) return null;
      stop = true;
      rec.stop();
      await done;
      return new Blob(parts, { type: type.split(';')[0] });
    } finally {
      clean();
    }
  }

  // ---------- PDF (seans planı) ----------
  /** Sayfa görsellerinden PDF. Türkçe harfler her cihazda aynı görünsün diye sayfalar resim olarak gömülür. */
  async function pdf(pages) {
    const enc = new TextEncoder(),
      out = [],
      off = [];
    let len = 0;
    const put = x => {
        const b = typeof x === 'string' ? enc.encode(x) : x;
        out.push(b);
        len += b.length;
      },
      obj = (n, f) => {
        off[n] = len;
        put(n + ' 0 obj\n');
        f();
        put('\nendobj\n');
      },
      N = pages.length;
    put('%PDF-1.4\n%\u00e2\u00e3\n');
    obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => put(`<< /Type /Pages /Count ${N} /Kids [${pages.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}] >>`));
    for (let i = 0; i < N; i++) {
      const p = 3 + i * 3,
        jpg = new Uint8Array(await (await toBlob(pages[i], 'image/jpeg', 0.9)).arrayBuffer()),
        cs = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
      obj(p, () =>
        put(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /I ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`,
        ),
      );
      obj(p + 1, () => put(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
      obj(p + 2, () => {
        put(
          `<< /Type /XObject /Subtype /Image /Width ${pages[i].width} /Height ${pages[i].height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`,
        );
        put(jpg);
        put('\nendstream');
      });
    }
    const x = len,
      k = 3 + N * 3;
    put(`xref\n0 ${k}\n0000000000 65535 f \n`);
    for (let i = 1; i < k; i++) put(String(off[i]).padStart(10, '0') + ' 00000 n \n');
    put(`trailer\n<< /Size ${k} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
    return new Blob(out, { type: 'application/pdf' });
  }
  function wrap(g, text, max) {
    const out = [];
    for (const para of String(text).split('\n')) {
      let l = '';
      for (let w of para.split(/\s+/)) {
        while (g.measureText(w).width > max && w.length > 1) {
          let k = w.length;
          while (k > 1 && g.measureText(w.slice(0, k)).width > max) k--;
          if (l) {
            out.push(l);
            l = '';
          }
          out.push(w.slice(0, k));
          w = w.slice(k);
        }
        const t = l ? l + ' ' + w : w;
        if (g.measureText(t).width > max) {
          out.push(l);
          l = w;
        } else l = t;
      }
      out.push(l);
    }
    return out;
  }
  /** ses: { name, d: seans verisi, longDay, secName, data(uid) } */
  async function sessionPages(x) {
    const W = 1240,
      H = 1754,
      M = 80,
      lg = await logo(),
      pages = [],
      CLUB = club().name,
      TQ = TX();
    let g = null,
      y = 0;
    const page = () => {
        const c = canvas(W, H);
        g = c.getContext('2d', { alpha: false });
        g.fillStyle = '#fff';
        g.fillRect(0, 0, W, H);
        pages.push(c);
        g.textBaseline = 'alphabetic';
        g.textAlign = 'left';
        if (pages.length > 1) {
          g.fillStyle = '#54696E';
          g.font = font(22, 600);
          clipText(g, x.name, M, 62, W - 2 * M);
          y = 100;
        }
      },
      room = h => {
        if (y + h > H - 90) page();
      };
    const para = (label, text, X = M, max = W - 2 * M) => {
      if (!text) return;
      room(80);
      g.fillStyle = TQ;
      g.font = font(23, 800);
      g.fillText(label, X, y + 24);
      y += 36;
      g.font = font(25, 500);
      for (const l of wrap(g, text, max)) {
        room(36);
        g.fillStyle = INK;
        g.font = font(25, 500);
        g.fillText(l, X, y + 24);
        y += 35;
      }
      y += 14;
    };
    page();
    const hx = lg ? M + 160 : M;
    g.fillStyle = C1();
    g.fillRect(0, 0, W, 190);
    g.fillStyle = C2();
    g.fillRect(0, 190, W, 10);
    if (lg) {
      const k = Math.min(130 / lg.naturalWidth, 130 / lg.naturalHeight),
        lw = lg.naturalWidth * k,
        lh = lg.naturalHeight * k;
      g.drawImage(lg, M + (130 - lw) / 2, 30 + (130 - lh) / 2, lw, lh);
    }
    g.fillStyle = ON();
    g.font = font(46, 800);
    clipText(g, x.name, hx, 88, W - M - hx);
    g.font = font(26, 600);
    clipText(g, [CLUB, x.d.date && x.longDay(x.d.date), x.d.time, x.d.group].filter(Boolean).join('  ·  '), hx, 136, W - M - hx);
    y = 236;
    const tot = x.d.parts.reduce((a, p) => a + (+p.min || 0), 0);
    g.fillStyle = INK;
    g.font = font(30, 800);
    g.fillText(tr("toplam_dakika_calisma", tot, x.d.parts.length), M, y + 28);
    y += 58;
    para(tr("seansin_hedefi"), x.d.goal);
    para(tr("genel_notlar"), x.d.notes);
    for (const sec of ['warm', 'main', 'game', 'cool']) {
      const l = x.d.parts.filter(p => p.sec === sec);
      if (!l.length) continue;
      room(520);
      g.fillStyle = '#EDF1EE';
      g.fillRect(M, y, W - 2 * M, 54);
      g.fillStyle = TQ;
      g.font = font(28, 800);
      g.fillText(x.secName(sec), M + 18, y + 37);
      g.textAlign = 'right';
      g.font = font(24);
      g.fillText(tr("mg_dakika_2", l.reduce((a, p) => a + (+p.min || 0), 0)), W - M - 18, y + 36);
      g.textAlign = 'left';
      y += 76;
      for (const p of l) {
        const data = p.board ? await x.data(p.board) : null,
          bw = 540,
          bh = 400;
        room(data ? bh + 24 : 130);
        const top = y,
          first = pages.length;
        if (data) {
          const d = { ...SH.fitOrient(T.cover(data), bw, bh), mark: false };
          await Promise.all([SH.ready(d), warm(d)]);
          const c = canvas(bw * 1.5, bh * 1.5),
            q = c.getContext('2d');
          let ok = true;
          T.render(q, d, bw * 1.5, bh * 1.5, u.photo);
          try {
            q.getImageData(0, 0, 1, 1);
          } catch (_) {
            ok = false;
          }
          if (!ok) {
            c.width = bw * 1.5;
            T.render(q, d, bw * 1.5, bh * 1.5, () => null);
          }
          g.drawImage(c, M, y, bw, bh);
        }
        const X = data ? M + bw + 30 : M,
          max = W - M - X;
        g.fillStyle = INK;
        g.font = font(30, 800);
        for (const t of wrap(g, p.title, max).slice(0, 2)) {
          g.fillText(t, X, y + 28);
          y += 38;
        }
        g.fillStyle = '#54696E';
        g.font = font(24, 600);
        for (const t of wrap(
          g,
          [tr("mg_dakika_2", +p.min || 0), p.players && tr("oyuncu", p.players), p.area].filter(Boolean).join('  ·  '),
          max,
        )) {
          g.fillText(t, X, y + 26);
          y += 34;
        }
        y += 14;
        if (p.goal) {
          g.fillStyle = TQ;
          g.font = font(23, 800);
          g.fillText(tr("hedef"), X, y + 24);
          y += 34;
          g.fillStyle = INK;
          g.font = font(24, 500);
          for (const t of wrap(g, p.goal, max).slice(0, data ? 7 : 99)) {
            g.fillText(t, X, y + 24);
            y += 33;
          }
        }
        if (data && pages.length === first) y = Math.max(y, top + bh);
        y += 20;
        para(tr("kocluk_notlari"), p.notes);
        y += 12;
      }
    }
    pages.forEach((c, i) => {
      const q = c.getContext('2d');
      q.fillStyle = '#54696E';
      q.font = font(20, 600);
      q.textAlign = 'center';
      q.fillText(`${CLUB}  ·  ${i + 1}/${pages.length}`, W / 2, H - 36);
      sign(q, W - M, H - 36, 17, '#54696E');
    });
    return pages;
  }
  const sessionPdf = x => {
    busy(tr("pdf_hazirlaniyor"));
    return sessionPages(x)
      .then(pdf)
      .then(b => give(b, fileName(x.name, 'pdf'), null))
      .catch(e => {
        closeSheet();
        fail(e);
      });
  };

  // ---------- Maç günü kartı ----------
  const ORD = { GK: 0, D: 1, M: 2, F: 3 };
  function squadOf(doc) {
    const on11 = doc.items
      .filter(i => i.t === 'p' && i.team === 'a')
      .sort((a, b) => (b.gk ? 1 : 0) - (a.gk ? 1 : 0) || (ORD[a.role] ?? 2) - (ORD[b.role] ?? 2) || (a.no ?? 99) - (b.no ?? 99));
    return { field: on11, bench: doc.bench.a };
  }
  function matchSheet(doc, saveMatch) {
    const m = doc.match || {},
      q = squadOf(doc),
      named = q.field.filter(p => p.name).length,
      opp = m.opp || (doc.teams.b.name === tr("rakip") ? '' : doc.teams.b.name),
      fd = (l, k, v, a = '') => `<label class="fd"><span>${l}</span><input data-k="${k}" value="${esc(v || '')}" ${a}></label>`;
    const s = sheet(
      tr("mac_gunu_karti"),
      `<p class="note">${tr("kadro_bu_tahtadan_gelir_sahada_yedekte", q.field.length, q.bench.length, named < q.field.length ? ` ${tr("oyuncunun_adi_yok_kadro_dan_ekleyebilirsin", q.field.length - named)}` : '')}</p>${fd(tr("baslik"), 'title', m.title, `maxlength="60" placeholder="${tr("u13_ligi_5_hafta")}"`)}${fd(tr("rakip"), 'opp', opp, 'maxlength="60"')}<div class="duo">${fd(tr("tarih"), 'date', m.date, 'type="date"')}${fd(tr("saat"), 'time', m.time, 'type="time"')}</div>${fd(tr("saha"), 'place', m.place, 'maxlength="80"')}<h4>${tr("boyut")}</h4>${ratios()}`,
      { footer: `<button type="button" class="btn" data-ok>${tr("karti_hazirla")}</button>` },
    );
    on(s, 'ra', (v, b) => {
      F.ratio = v;
      $$('[data-ra]', s).forEach(x => x.classList.toggle('on', x === b));
    });
    $('[data-ok]', s).onclick = () => {
      const o = {};
      $$('[data-k]', s).forEach(i => {
        o[i.dataset.k] = i.value;
      });
      const c = T.cleanMatch(o);
      if (!c || !c.opp) {
        toast(tr("rakibi_yaz"));
        return $('[data-k=opp]', s).focus();
      }
      saveMatch(c);
      busy(tr("kart_hazirlaniyor"));
      card(doc, c, ...SIZE[F.ratio])
        .then(b => give(b, fileName('mac-' + c.opp, 'png'), () => matchSheet({ ...doc, match: c }, saveMatch)))
        .catch(e => {
          closeSheet();
          fail(e);
        });
    };
  }
  async function card(doc, m, W, H) {
    const c = canvas(W, H),
      g = c.getContext('2d', { alpha: false }),
      lg = await logo(),
      CLUB = club().name,
      TQ = TX(),
      k = Math.min(W, H) / 1080,
      tall = H > W * 1.05,
      pad = 54 * k,
      q = squadOf(doc);
    g.fillStyle = C1();
    g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    g.fillStyle = C2();
    g.globalAlpha = 0.16;
    for (let i = -2; i < 14; i += 2) {
      g.beginPath();
      g.moveTo((W * i) / 12, H);
      g.lineTo((W * (i + 1)) / 12, H);
      g.lineTo((W * (i + 4)) / 12, 0);
      g.lineTo((W * (i + 3)) / 12, 0);
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 1;
    // Üst bölüm
    const lz = 150 * k;
    if (lg) {
      const s = Math.min(lz / lg.naturalWidth, lz / lg.naturalHeight),
        lw = lg.naturalWidth * s,
        lh = lg.naturalHeight * s;
      g.drawImage(lg, pad + (lz - lw) / 2, pad + (lz - lh) / 2, lw, lh);
    }
    const X = lg ? pad + lz + 30 * k : pad,
      mw = W - X - pad;
    g.fillStyle = ON();
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.font = font(30 * k, 800);
    clipText(g, tr("mac_gunu", m.title ? '  ·  ' + m.title : '').toLocaleUpperCase(BTT_LC), X, pad + 34 * k, mw);
    let px = 58 * k;
    const vs = `${CLUB} - ${m.opp}`;
    g.font = font(px, 800);
    while (px > 34 * k && g.measureText(vs).width > mw) {
      px -= 2 * k;
      g.font = font(px, 800);
    }
    clipText(g, vs, X, pad + 96 * k, mw);
    const dt = m.date
      ? new Date(m.date + 'T12:00').toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })
      : '';
    g.font = font(30 * k, 700);
    clipText(g, [dt, m.time, m.place].filter(Boolean).join('  ·  '), X, pad + 142 * k, mw);
    const y0 = pad + lz + 36 * k,
      box = (x, y, w, h) => {
        g.fillStyle = 'rgba(255,255,255,.96)';
        g.beginPath();
        g.roundRect ? g.roundRect(x, y, w, h, 26 * k) : g.rect(x, y, w, h);
        g.fill();
      };
    // Diziliş: herkes tahtadaki yerini korur, takım boydan boya sahaya yayılır (kaleci hep altta)
    const cover = T.cover(doc),
      ar = T.area(cover),
      d = T.newDoc({ type: 'full', orient: 'v' });
    d.items = cover.items.filter(i => i.t === 'p' && i.team === 'a').map(({ vest, tr, ...i }) => i);
    d.teams = cover.teams;
    d.show = { names: true, photos: false, dirs: false };
    d.size = 1.25;
    d.mark = false;
    if (d.items.length) {
      const xs = d.items.map(i => i.x),
        a = Math.min(...xs),
        b = Math.max(...xs),
        gk = d.items.find(i => i.gk),
        flip = gk ? gk.x > (a + b) / 2 : false;
      d.items.forEach(i => {
        const v = b - a > 1 ? (i.x - a) / (b - a) : 0.5,
          w = (i.y - ar[1]) / ar[3];
        i.x = 6 + (flip ? 1 - v : v) * 80;
        i.y = 4 + Math.max(0, Math.min(1, flip ? 1 - w : w)) * 60;
      });
    }
    const pitch = (x, y, w, h) => {
      g.save();
      g.beginPath();
      g.roundRect ? g.roundRect(x, y, w, h, 26 * k) : g.rect(x, y, w, h);
      g.clip();
      g.translate(x, y);
      T.render(g, d, w, h);
      g.restore();
    };
    const list = (t, ps, x, y, w, h, cols = 1) => {
      box(x, y, w, h);
      g.fillStyle = TQ;
      g.font = font(28 * k, 800);
      g.textAlign = 'left';
      g.fillText(t, x + 28 * k, y + 46 * k);
      const rows = Math.ceil(ps.length / cols) || 1,
        st = Math.min(46 * k, (h - 74 * k) / rows),
        fs = Math.min(29 * k, st * 0.72),
        cw = (w - 56 * k) / cols;
      ps.forEach((p, i) => {
        const cx = x + 28 * k + Math.floor(i / rows) * cw,
          cy = y + 66 * k + ((i % rows) + 0.5) * st;
        g.textBaseline = 'middle';
        g.fillStyle = TQ;
        g.font = font(fs, 800);
        g.textAlign = 'right';
        g.fillText(String(p.no ?? ''), cx + fs * 1.3, cy);
        g.textAlign = 'left';
        g.fillStyle = INK;
        g.font = font(fs, 700);
        clipText(g, p.name || tr("oyuncu_2"), cx + fs * 1.75, cy, cw - fs * 2.1);
      });
      g.textBaseline = 'alphabetic';
    };
    const nb = q.bench.length,
      bot = H - pad,
      gap = 24 * k;
    const eleven = q.field.length === 11 ? tr("ilk_11") : tr("ilk", q.field.length);
    if (tall) {
      const h1 = (74 + 46 * Math.ceil(q.field.length / 2) + 12) * k,
        h2 = nb ? (74 + 46 * Math.ceil(nb / 2) + 12) * k : 0,
        ph = Math.max(420 * k, bot - y0 - h1 - gap - (h2 ? Math.min(h2, 420 * k) + gap : 0));
      pitch(pad, y0, W - 2 * pad, ph);
      list(eleven, q.field, pad, y0 + ph + gap, W - 2 * pad, h1, 2);
      if (nb) list(tr("yedekler"), q.bench, pad, y0 + ph + gap + h1 + gap, W - 2 * pad, bot - (y0 + ph + gap + h1 + gap), 2);
    } else {
      const wide = W > H * 1.5,
        pw = wide ? (bot - y0) * 0.82 : (W - 2 * pad) * 0.5,
        lw = W - 2 * pad - pw - gap;
      if (wide && nb) {
        const a = (lw - gap) / 2;
        list(eleven, q.field, pad, y0, a, bot - y0);
        list(tr("yedekler"), q.bench, pad + a + gap, y0, a, bot - y0);
      } else {
        const h1 = nb ? ((bot - y0 - gap) * (q.field.length + 1.6)) / (q.field.length + nb + 3.2) : bot - y0;
        list(eleven, q.field, pad, y0, lw, h1);
        if (nb) list(tr("yedekler"), q.bench, pad, y0 + h1 + gap, lw, bot - y0 - h1 - gap);
      }
      pitch(W - pad - pw, y0, pw, bot - y0);
    }
    sign(g, W - pad, H - pad * 0.42, 17 * k, ON());
    return toBlob(c, 'image/png');
  }

  // ---------- Maç raporu ----------
  /** Maç sonu görseli: skor, goller, değişiklikler, oynanan dakikalar ve kartlar. */
  function matchReport(m, r) {
    busy(tr("mg_rapor_hazirlaniyor"));
    report(m, r)
      .then(b => give(b, fileName('mac-raporu-' + m.opp, 'png'), null))
      .catch(e => {
        closeSheet();
        fail(e);
      });
  }
  async function report(m, r) {
    const W = 1080,
      P = 54,
      lg = await logo(),
      two = Math.ceil(r.players.length / 2),
      gl = r.sides.map(x => r.goals[x[2]]),
      gn = Math.max(...gl.map(x => x.length)),
      row = 46,
      hg = gn ? gn * 40 + 40 : 0,
      hs = r.subs.length ? 74 + r.subs.length * 40 + 16 : 0,
      hp = 104 + two * row + 16,
      top = 330,
      H = top + hg + hp + 24 + (hs ? hs + 24 : 0) + 60,
      c = canvas(W, H),
      g = c.getContext('2d', { alpha: false });
    g.fillStyle = C1();
    g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic';
    g.fillStyle = ON();
    g.textAlign = 'center';
    const dt = m.date
      ? new Date(m.date + 'T12:00').toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })
      : '';
    g.font = font(28, 700);
    clipText(g, [m.title, dt, m.place].filter(Boolean).join('  ·  '), W / 2, P + 24, W - 2 * P);
    r.sides.forEach((s, i) => {
      const x = i ? W - 235 : 235,
        own = s[2] === 'a';
      if (own && lg) {
        const k = Math.min(104 / lg.naturalWidth, 104 / lg.naturalHeight);
        g.drawImage(
          lg,
          x - (lg.naturalWidth * k) / 2,
          104 + (104 - lg.naturalHeight * k) / 2,
          lg.naturalWidth * k,
          lg.naturalHeight * k,
        );
      }
      let px = 40;
      g.font = font(px, 800);
      while (px > 24 && g.measureText(s[0]).width > 360) {
        px -= 2;
        g.font = font(px, 800);
      }
      clipText(g, s[0], x, own && lg ? 256 : 190, 360);
    });
    g.font = font(120, 800);
    g.fillText(`${r.sides[0][1]} - ${r.sides[1][1]}`, W / 2, 212);
    g.font = font(28, 700);
    g.fillText(r.sub, W / 2, 262);
    g.font = font(27, 700);
    gl.forEach((l, i) => l.forEach((t, k) => clipText(g, t, i ? W - 285 : 285, top + 6 + k * 40, 450)));
    const box = (y, h, t) => {
      g.fillStyle = 'rgba(255,255,255,.96)';
      g.beginPath();
      g.roundRect ? g.roundRect(P, y, W - 2 * P, h, 26) : g.rect(P, y, W - 2 * P, h);
      g.fill();
      g.fillStyle = TX();
      g.textAlign = 'left';
      g.font = font(28, 800);
      g.fillText(t, P + 28, y + 46);
    };
    let y = top + hg;
    box(y, hp, tr("mg_oynayanlar"));
    const cw = (W - 2 * P - 56) / 2;
    r.players.forEach((p, i) => {
      const x = P + 28 + Math.floor(i / two) * cw,
        cy = y + 88 + (i % two) * row;
      g.textBaseline = 'middle';
      g.textAlign = 'right';
      g.fillStyle = TX();
      g.font = font(26, 800);
      g.fillText(String(p.no ?? ''), x + 38, cy);
      g.textAlign = 'left';
      g.fillStyle = INK;
      g.font = font(26, 700);
      let end = x + cw - 24;
      g.textAlign = 'right';
      g.fillText(`${p.min}'`, end, cy);
      g.textAlign = 'left';
      end -= 70;
      const chip = (col, n) => {
        end -= 22;
        g.fillStyle = col;
        g.fillRect(end, cy - 13, 18, 26);
        if (n > 1) {
          g.fillStyle = INK;
        }
      };
      if (p.red) chip('#D62828', 1);
      if (p.y) chip('#F4B400', 1);
      if (p.goal) {
        const t = p.goal > 1 ? tr("gol", p.goal) : tr("mg_gol");
        g.font = font(21, 800);
        const w = g.measureText(t).width + 18;
        end -= w + 6;
        g.fillStyle = C1();
        g.beginPath();
        g.roundRect ? g.roundRect(end, cy - 15, w, 30, 15) : g.rect(end, cy - 15, w, 30);
        g.fill();
        g.fillStyle = ON();
        g.fillText(t, end + 9, cy + 1);
      }
      g.fillStyle = INK;
      g.font = font(26, 700);
      clipText(g, p.name, x + 52, cy, end - x - 62);
      g.textBaseline = 'alphabetic';
    });
    y += hp + 24;
    if (hs) {
      box(y, hs, tr("mg_degisiklikler"));
      g.fillStyle = INK;
      g.font = font(26, 700);
      r.subs.forEach((t, i) => clipText(g, t, P + 28, y + 90 + i * 40, W - 2 * P - 56));
    }
    sign(g, W - P, H - 22, 18, ON());
    return toBlob(c, 'image/png');
  }

  // ---------- YouTube ----------
  function yt(doc, commit, ro) {
    const l = doc.yt || [];
    const s = sheet(
      'YouTube videosu',
      `${l.map((v, i) => `<div class="pl"><button type="button" class="n" data-pv="${i}"><b>${esc(v.n || tr("video_2", i + 1))}</b><small>${v.t ? tr("anindan_baslar", Math.floor(v.t / 60), String(v.t % 60).padStart(2, '0')) : tr("bastan_baslar")}</small></button>${ro ? '' : `<button type="button" class="ib" data-rv="${i}" aria-label="${tr("videoyu_kaldir")}">${ic('del')}</button>`}</div>`).join('') || `<p class="note">${tr("ornek_pozisyonu_gostermek_icin_youtube_bagla")}</p>`}${ro || l.length >= 5 ? '' : `<label class="fd"><span>${tr("youtube_baglantisi")}</span><input data-u inputmode="url" placeholder="${tr("https_youtu_be")}"></label><label class="fd"><span>${tr("aciklama_istege_bagli")}</span><input data-n maxlength="80"></label><button type="button" class="btn" data-ad>${tr("ekle")}</button>`}`,
    );
    on(s, 'pv', i => {
      closeSheet();
      SH.video(l[i]);
    });
    on(s, 'rv', i => {
      doc.yt = l.filter((_, k) => k !== +i);
      if (!doc.yt.length) delete doc.yt;
      commit();
      yt(doc, commit);
    });
    const a = $('[data-ad]', s);
    if (a)
      a.onclick = () => {
        const v = T.parseYt($('[data-u]', s).value);
        if (!v) return toast(tr("bu_bir_youtube_video_baglantisi_degil"));
        doc.yt = [...l, { ...v, n: $('[data-n]', s).value.trim() }];
        commit();
        yt(doc, commit);
        toast(tr("video_eklendi_belirli_bir_andan_baslamasi"));
      };
  }

  // ---------- Fotoğraf ----------
  function pickPhoto(done) {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/*';
    i.style.display = 'none';
    document.body.append(i);
    i.onchange = () => {
      const f = i.files[0];
      i.remove();
      if (f) addPhoto(f).then(done).catch(fail);
    };
    i.click();
  }
  /** Küçültüp JPEG'e çevirir (konum bilgisi de silinir), ayrı kayıt olarak saklar; tahta yalnız kimliğini taşır. */
  async function addPhoto(file) {
    const url = URL.createObjectURL(file),
      im = await new Promise((ok, no) => {
        const x = new Image();
        x.onload = () => ok(x);
        x.onerror = () => no(new Error(tr("bu_dosya_fotograf_olarak_acilamadi")));
        x.src = url;
      }),
      ar = im.naturalWidth / im.naturalHeight;
    if (!(ar > 0.25 && ar < 4)) throw new Error(tr("fotograf_cok_uzun_ya_da_cok"));
    let src = '';
    for (const [z, q] of [
      [1600, 0.82],
      [1600, 0.7],
      [1280, 0.7],
      [1024, 0.65],
      [800, 0.6],
    ]) {
      const k = Math.min(1, z / Math.max(im.naturalWidth, im.naturalHeight)),
        c = canvas(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k)),
        g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(im, 0, 0, c.width, c.height);
      src = c.toDataURL('image/jpeg', q);
      if (src.length < 600000) break;
    }
    URL.revokeObjectURL(url);
    const r = await ST.create({ kind: 'photo', name: tr("fotograf"), data: { src } });
    await SH.load(r.uid);
    return { uid: r.uid, ar: Math.round(ar * 1000) / 1000 };
  }

  // ---------- Menüler ----------
  /** Tahta ekranındaki paylaş düğmesi. */
  function boardMenu(rec, doc, { ro, present, d3, match, play, pose = null, show }) {
    Object.assign(V3, { d3: !!pose, pose, cam: '', who: doc.coach || SH.coach() });
    const flat = doc.pitch.type === 'photo';
    menu(pose ? tr("3d_paylas") : show ? tr("paylas") : tr("paylas_ve_sun"), [
      ['wa', doc.frames ? tr("wa_video") : tr("wa_gorsel"), () => whatsapp(doc, rec.name)],
      !show && ['play', tr("sunum_modu"), present],
      !show && !flat && ['cube', tr("3d_gorunum"), d3],
      ['img', tr("gorsel_olarak_cikar_png"), () => image(doc, rec.name)],
      doc.frames && ['anim', tr("video_olarak_cikar"), () => movie(doc, rec.name)],
      !show && doc.items.some(i => i.t === 'p' && i.team === 'a') && ['squad', tr("mac_gunu_karti"), () => matchSheet(doc, match)],
      !show && play && doc.items.some(i => i.t === 'p' && i.team === 'a') && ['cmd', tr("mg_bu_kadroyla"), play],
    ]);
  }
  return {
    sendText,
    give,
    pdf,
    wrap,
    fileName,
    giveVideo,
    roll,
    logo,
    VID,
    F,
    ratios,
    font,
    canvas,
    clipText,
    busy,
    can: () => !!mime() && !!HTMLCanvasElement.prototype.captureStream,
    mime,
    addPhoto,
    boardMenu,
    matchReport,
    sessionPdf,
    yt,
    pickPhoto,
    warm,
  };
};
