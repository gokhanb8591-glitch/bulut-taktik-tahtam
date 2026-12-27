/* Bulut Taktik Tahtam ekranları: tahta listesi ve çizim ekranı. */
(() => {
  'use strict';
  const T = window.bttCore,
    ST = window.bttStore,
    S = ST.S,
    app = document.getElementById('app');
  const $ = (q, r) => (r || document).querySelector(q),
    $$ = (q, r) => [...(r || document).querySelectorAll(q)];
  const esc = s =>
    String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const TEAM = { a: tr("bizim_takim"), b: tr("rakip") },
    POS = { goalkeeper: tr("kaleci"), defender: tr("defans"), midfielder: tr("orta_saha"), forward: tr("forvet") };
  // Uygulamaya özgü çizilmiş simgeler (24×24).
  const IC = {
    wa: '<path d="M4 20l1.200-4A8.300 8.300 0 1 1 8.300 18.900z"/><path d="M9 8.300c-.6 2.800 3.700 7 6.500 6.300l.6-1.700-2-1-.9.900c-1-.4-2-1.400-2.300-2.300l.9-.9-1-2z"/>',
    cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    live: '<circle cx="12" cy="12" r="2.6"/><path d="M7 7a7 7 0 000 10M17 7a7 7 0 010 10M4 4.200a11 11 0 000 15.600M20 4.200a11 11 0 010 15.600"/>',
    dist: '<path d="M4 8v8M20 8v8M4 12h16"/>',
    lens: '<path d="M3 20l5-7 4 4 8-12"/><circle cx="8" cy="13" r="1.6"/><circle cx="12" cy="17" r="1.6"/><path d="M15 5h5v5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    more: '<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 010 11h-3"/>',
    redo: '<path d="M16 5l4 4-4 4"/><path d="M20 9H10a5.5 5.5 0 000 11h3"/>',
    sel: '<path d="M6 3l12 9-5.5 1.2L10 19z"/>',
    draw: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/><path d="M14 6.5l3.500 3.500"/>',
    erase: '<path d="M9 19l-5-5L14 4l6 6-9 9z"/><path d="M9 9l6 6M8 20h12"/>',
    form: '<circle cx="12" cy="20" r="1.6"/><circle cx="5" cy="14" r="1.600"/><circle cx="12" cy="14" r="1.600"/><circle cx="19" cy="14" r="1.600"/><circle cx="8" cy="8" r="1.600"/><circle cx="16" cy="8" r="1.600"/><circle cx="12" cy="3.500" r="1.600"/>',
    squad: '<path d="M8 4L3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 01-8 0z"/>',
    pitch:
      '<rect x="4" y="2.500" width="16" height="19" rx="1"/><path d="M4 12h16M9 2.500v3.500h6V2.500M9 21.500V18h6v3.500"/><circle cx="12" cy="12" r="2.500"/>',
    free: '<path d="M4 17c2-9 5-10 6-6s-1 7 2 6 3-9 8-10"/>',
    line: '<path d="M5 19L19 5"/>',
    pass: '<path d="M4 20L19 5M11 5h8v8"/>',
    run: '<path d="M4 20l3-3M9.500 14.500l3-3M15 9l4-4M12 5h7v7"/>',
    dribble: '<path d="M4 20c0-4 4-1 4-4.500S12 14 12 10.500 16 9 19 5M13 5h6v6"/>',
    curve: '<path d="M4 19C5 9 11 6 19 7M14 3l5 4-4 5"/>',
    circle: '<circle cx="12" cy="12" r="8"/>',
    rect: '<rect x="4" y="6" width="16" height="12"/>',
    poly: '<path d="M5 9l8-5 7 7-4 9H7z"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.500-2"/>',
    align: '<path d="M4 3v18M8 6h11v4H8zM8 14h7v4H8z"/>',
    edit: '<path d="M4 20h16M6 16l1-4 8-8 3 3-8 8z"/>',
    swap: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
    multi: '<rect x="3" y="3" width="11" height="11" stroke-dasharray="3 2.500"/><path d="M12 18l3 3 6-7"/>',
    bench: '<path d="M3 13h18M5 13v6M19 13v6M5 9h14"/>',
    folder: '<path d="M3 6h7l2 3h9v11H3z"/>',
    star: '<path d="M12 3l2.600 5.800 6.400.700-4.800 4.300 1.400 6.200L12 16.800 6.400 20l1.400-6.200L3 9.500l6.400-.700z"/>',
    open: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    restore: '<path d="M4 5v5h5"/><path d="M4.500 10a8 8 0 111 6"/>',
    rot: '<path d="M19 12a7 7 0 11-2-5M19 3v5h-5"/>',
    all: '<path d="M4 12l4 4L17 6M11 16l1 1L21 8"/>',
    paste: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 12h6M9 16h4"/>',
    clear: '<path d="M4 20h16M6 15L15 4l5 4-8 10H8z"/>',
  };
  Object.assign(IC, {
    wand: '<path d="M4 20L15 9M13 7l4 4"/><path d="M18 3v4M16 5h4M6 4v3M4.500 5.500h3M19 14v3M17.500 15.500h3"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 113.700 2.200c-.8.400-1.200 1-1.200 1.800M12 16.800h.01"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/>',
    whistle: '<circle cx="9" cy="14" r="5.500"/><path d="M9 8.500h12v4h-6.800"/><path d="M9 14h.01" stroke-width="3"/>',
    card: '<rect x="7" y="3.500" width="10" height="17" rx="1.500"/>',
    flag: '<path d="M6 21V3.500l12 4.500-12 4.500"/>',
    task: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>',
    cmd: '<circle cx="9" cy="5" r="2.500"/><path d="M9 8v6l-3 6M9 14l4 2 3-2M5 11l4-2 5 2"/><circle cx="18.500" cy="16.500" r="2"/>',
    cube: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/>',
    equip: '<path d="M7 19L11 5h2l4 14M4 19h16M8.800 13h6.400"/>',
    anim: '<circle cx="6" cy="17" r="2.500"/><path d="M8 14c1-5 4-8 9-8M14 3l4 3-3 4"/><path d="M12 18h2M17 18h2"/>',
    play: '<path d="M7 4.500l12 7.500-12 7.500z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    prev: '<path d="M17 5l-8 7 8 7M6 5v14"/>',
    next: '<path d="M7 5l8 7-8 7M18 5v14"/>',
    loop: '<path d="M5 11a6 6 0 016-5h7M15 3l3 3-3 3M19 13a6 6 0 01-6 5H6M9 21l-3-3 3-3"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
    ball: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8.500l3.300 2.400-1.300 3.900h-4l-1.300-3.900zM12 3.500v5M15.300 10.900l4.700-1.500M14 14.800l3 4M10 14.800l-3 4M8.700 10.900L4 9.400"/>',
    cone: '<path d="M7 19L11 5h2l4 14M4 19h16M8.800 13h6.400"/>',
    disc: '<ellipse cx="12" cy="13" rx="9" ry="5"/><ellipse cx="12" cy="12" rx="3" ry="1.500"/>',
    pole: '<path d="M12 3v16M8 20h8M12 7h.010"/>',
    hurdle: '<path d="M4 8h16M6 8v11M18 8v11M4 19h4M16 19h4"/>',
    ladder: '<path d="M8 3v18M16 3v18M8 7h8M8 12h8M8 17h8"/>',
    ring: '<circle cx="12" cy="12" r="8"/>',
    dummy: '<circle cx="12" cy="5" r="2.500"/><path d="M7 11q0-2 2-2h6q2 0 2 2l-2 9H9zM7 21h10"/>',
    goal: '<path d="M3 19V6h18v13M3 6l3 4h12l3-4M6 10v9M18 10v9M10 10v9M14 10v9M6 14.500h12"/>',
    mini: '<path d="M6 18V9h12v9M9 9v9M12 9v9M15 9v9M6 13.500h12"/>',
    vest: '<path d="M8 4v4c0 2-2 3-2 5v7h12v-7c0-2-2-3-2-5V4M8 4c0 6 8 6 8 0"/>',
    book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11"/>',
    info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 7.500h.010"/>',
    up: '<path d="M6 14l6-6 6 6"/>',
    down: '<path d="M6 10l6 6 6-6"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  });
  Object.assign(IC, {
    cube: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>',
    share:
      '<circle cx="6" cy="12" r="2.500"/><circle cx="17" cy="5.500" r="2.500"/><circle cx="17" cy="18.500" r="2.500"/><path d="M8.200 10.800l6.600-4M8.200 13.200l6.600 4"/>',
    link: '<path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1"/>',
    img: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="10" r="1.600"/><path d="M4 17l5-4 3 2.500 4-4.500 5 5"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  });
  Object.assign(IC, {
    cmd: '<circle cx="9" cy="14.500" r="5"/><path d="M12.500 11L20.500 8.500v4L14 14M9 14.500h.010M9 6.500V3.500M4.500 8L3 6"/>',
    cross: '<path d="M4 19C5 5 15 3 19 14M14.500 11.500L19 14l2-5"/>',
    shoot: '<path d="M4 5h16v11M4 5v11"/><circle cx="12" cy="13" r="2.500"/><path d="M8 20l2-3M16 20l-2-3"/>',
    header: '<circle cx="9" cy="13" r="4.500"/><circle cx="17" cy="6" r="2.500"/><path d="M4 21c1-3 9-3 10 0"/>',
    sprint: '<path d="M4 6l6 6-6 6M11 6l6 6-6 6M20 6v12"/>',
    press: '<circle cx="17" cy="12" r="3.500"/><path d="M3 12h8M8 8.500l3.500 3.500L8 15.500M3 6h4M3 18h4"/>',
    mark: '<circle cx="8" cy="12" r="3.500"/><circle cx="16" cy="12" r="3.500"/><path d="M3 5h4M3 5v4M21 19h-4M21 19v-4"/>',
    tackle: '<path d="M3 18l8-3 5 1M11 15L8 9M4 21h16"/><circle cx="19" cy="15" r="2.500"/><circle cx="7" cy="6" r="2"/>',
    save: '<path d="M6 20v-8M6 12V7a1.500 1.500 0 013 0v4M9 11V5a1.500 1.500 0 013 0v6M12 11V6a1.500 1.500 0 013 0v6M15 12V9a1.500 1.500 0 013 0v6c0 4-2 6-5 6H9l-3-2"/>',
    back: '<path d="M9 6L4 11l5 5M4 11h10a5 5 0 010 10h-3"/>',
    hold: '<circle cx="12" cy="12" r="8.500"/><path d="M10 9v6M14 9v6"/>',
    team: '<circle cx="7" cy="8" r="2.500"/><circle cx="17" cy="8" r="2.500"/><circle cx="12" cy="6" r="2.500"/><path d="M3 18c0-6 8-6 8 0M13 18c0-6 8-6 8 0"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.010M4 12h.010M4 18h.010"/>',
    note: '<path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8 8h8M8 12h5"/>',
  });
  Object.assign(IC, { whistle: IC.cmd, kart: '<rect x="7" y="4" width="10" height="16" rx="1.500"/>' });
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
  const mctx = document.createElement('canvas').getContext('2d');
  T.setMeasure(mctx);
  const say = () => {};

  // ---------- Fotoğraflar ----------
  const imgs = new Map();
  function photo(url) {
    let o = imgs.get(url);
    if (!o) {
      o = { im: new Image(), ok: false };
      imgs.set(url, o);
      o.p = new Promise(ok => {
        o.im.onload = () => {
          o.ok = true;
          paint();
          ok();
        };
        o.im.onerror = ok;
      });
      o.im.src = url;
    }
    return o.ok ? o.im : null;
  }
  const photoReady = url => {
    photo(url);
    return imgs.get(url).p;
  };

  /** Düğme dokunuşu. Sahada hızlı sürüklemeden hemen sonra tarayıcı ilk "click"i yutabiliyor; bu yüzden parmak kalkınca işlenir. */
  let eat = null;
  addEventListener(
    'click',
    e => {
      const o = eat;
      eat = null;
      if (o && Date.now() - o.t < 500 && Math.hypot(e.clientX - o.x, e.clientY - o.y) < 14) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  ); // aynı dokunuş yeni açılan ekrandaki düğmeye de basmasın
  function onTap(box, q, fn) {
    let d = null,
      last = 0;
    const run = b => {
      if (!b.disabled) fn(b);
    };
    box.addEventListener('pointerdown', e => {
      const b = e.target.closest(q);
      d = b && !e.button ? { b, x: e.clientX, y: e.clientY } : null;
    });
    box.addEventListener('pointercancel', () => {
      d = null;
    });
    box.addEventListener('pointerup', e => {
      const o = d;
      d = null;
      if (!o || Math.hypot(e.clientX - o.x, e.clientY - o.y) > 12) return;
      last = Date.now();
      eat = { t: last, x: e.clientX, y: e.clientY };
      run(o.b);
    });
    box.addEventListener('click', e => {
      if (Date.now() - last < 700) return;
      const b = e.target.closest(q);
      if (b) run(b);
    });
  }

  // ---------- Pencereler ----------
  let sheetEl = null,
    toastEl = null,
    toastT = 0;
  function toast(text, label, fn) {
    if (toastEl) toastEl.remove();
    clearTimeout(toastT);
    toastEl = document.createElement('div');
    toastEl.className = 'ts';
    toastEl.setAttribute('role', 'status');
    toastEl.innerHTML = `<span>${esc(text)}</span>${label ? `<button type="button">${esc(label)}</button>` : ''}`;
    if (label)
      $('button', toastEl).onclick = () => {
        toastEl.remove();
        fn();
      };
    document.body.append(toastEl);
    toastT = setTimeout(() => toastEl && toastEl.remove(), label ? 7000 : 3200);
  }
  function closeSheet() {
    if (!sheetEl) return;
    const s = sheetEl;
    sheetEl = null;
    s.remove();
    if (s._close) s._close();
  }
  /** Alttan (yatayda sağdan) açılan pencere. center: kısa sorular ortada. */
  function sheet(title, html, { footer = '', center = false, onClose } = {}) {
    closeSheet();
    const b = document.createElement('div');
    b.className = 'bk' + (center ? ' c' : '');
    b.innerHTML = `<div class="sh" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><b>${esc(title)}</b><button type="button" class="ib" data-x aria-label="${tr("uy_kapat")}">${ic('close')}</button></header><div class="bd">${html}</div>${footer ? `<footer>${footer}</footer>` : ''}</div>`;
    // Pencereyi açan dokunuşun ardından gelen tıklama, yeni pencerenin arka planına ya da düğmesine düşmesin.
    let down = false;
    b.addEventListener(
      'pointerdown',
      () => {
        down = true;
      },
      true,
    );
    b.addEventListener(
      'click',
      e => {
        if (!down && e.detail) {
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true,
    );
    b._close = onClose;
    b.onclick = e => {
      if (e.target === b || e.target.closest('[data-x]')) closeSheet();
    };
    document.body.append(b);
    sheetEl = b;
    return b;
  }
  /** Seçenek listesi: [simge, yazı, işlev, tehlikeli mi]. */
  function menu(title, rows) {
    rows = rows.filter(Boolean);
    const s = sheet(
      title,
      rows
        .map(
          (r, i) =>
            `<button type="button" class="mi ${r[3] ? 'd' : ''}" data-i="${i}">${ic(r[0])}<span>${esc(r[1])}</span></button>`,
        )
        .join(''),
    );
    $$('[data-i]', s).forEach(
      b =>
        (b.onclick = () => {
          closeSheet();
          rows[+b.dataset.i][2]();
        }),
    );
  }
  function ask(title, label, value, ok, { area = false, btn = 'Kaydet', max = 100, empty = false } = {}) {
    const s = sheet(
      title,
      `<label class="fd"><span>${esc(label)}</span>${area ? `<textarea maxlength="${max}" style="min-height:90px">${esc(value)}</textarea>` : `<input maxlength="${max}" value="${esc(value)}" enterkeyhint="done">`}</label>`,
      {
        center: true,
        footer: `<button type="button" class="btn g" data-x>${tr("uy_vazgec")}</button><button type="button" class="btn" data-ok>${esc(btn)}</button>`,
      },
    );
    const f = $('input,textarea', s),
      go = () => {
        const v = f.value.trim();
        if (!v && !empty) {
          f.focus();
          return;
        }
        closeSheet();
        ok(v);
      };
    $('[data-ok]', s).onclick = go;
    if (!area)
      f.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          go();
        }
      };
    f.focus();
    if (!area) f.select();
  }
  function confirmBox(title, text, btn, ok) {
    const s = sheet(title, `<p class="note" style="font-size:15px">${esc(text)}</p>`, {
      center: true,
      footer: `<button type="button" class="btn g" data-x>${tr("uy_vazgec")}</button><button type="button" class="btn d" data-ok>${esc(btn)}</button>`,
    });
    $('[data-ok]', s).onclick = () => {
      closeSheet();
      ok();
    };
  }
  const fail = e => toast(e.message || tr("islem_tamamlanamadi"));

  // ================= LİSTE =================
  const L = { tab: 'boards', folder: null, q: '' };
  const KIND = { board: tr("tahta"), match: tr("hz_mac"), session: tr("seans"), drill: tr("kutuphane_calismasi") };
  const recs = k => [...S.items.values()].filter(r => r.kind === k);
  const spText = r => {
    const n = r.data.items.filter(i => i.job).length;
    return `${T.SETPIECES[r.data.sp]} · ${n ? tr("gorev", n) : tr("gorev_yok")}`;
  };
  const byDate = (a, b) => b.updated - a.updated,
    when = ms => new Date(ms).toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' }),
    leftDays = r => Math.max(0, Math.ceil(ST.TRASH - (Date.now() - r.deleted) / ST.DAY));
  const folders = () =>
    recs('folder')
      .filter(r => !r.deleted)
      .sort((a, b) => a.name.localeCompare(b.name, BTT_LC));
  function shown() {
    const q = L.q.toLocaleLowerCase(BTT_LC),
      m = r => !q || r.name.toLocaleLowerCase(BTT_LC).includes(q);
    if (L.tab === 'mac') return MD.shown();
    if (L.tab === 'plan') return [];
    if (L.tab === 'ses' || L.tab === 'lib') return PL.shown(L.tab, m);
    if (L.tab === 'trash')
      return [...S.items.values()].filter(r => KIND[r.kind] && r.deleted && m(r)).sort((x, y) => y.deleted - x.deleted);
    if (L.tab === 'sp')
      return recs('board')
        .filter(r => m(r) && !r.deleted && !r.tpl && r.data && T.SETPIECES[r.data.sp] && (!L.sp || r.data.sp === L.sp))
        .sort((a, b) => (a.data.sp > b.data.sp) - (a.data.sp < b.data.sp) || byDate(a, b));
    return recs('board')
      .filter(m)
      .filter(r => !r.deleted && !!r.tpl === (L.tab === 'tpl') && (L.tab === 'tpl' || !L.folder || r.folder === L.folder))
      .sort(byDate);
  }
  const stateText = () => (S.state === 'error' ? S.message || tr("cihaza_kaydedilemedi_2") : window.bttSync.text());
  const NEW = { boards: tr("yeni_tahta"), mac: tr("mg_yeni"), tpl: tr("yeni_tahta"), sp: tr("yeni_duran_top"), ses: tr("yeni_seans"), lib: tr("calisma_ekle_2") };
  function renderList() {
    if (E || SUB()) return;
    const tabs = [
      ['boards', tr("tahtalar")],
      ['mac', tr("mg_maclar")],
      ['ses', tr("seanslar")],
      ['plan', tr("sezon")],
      ['lib', tr("kutuphane")],
      ['sp', tr("duran_toplar")],
      ['tpl', tr("sablonlar")],
      ['trash', tr("cop_kutusu")],
    ].filter(Boolean);
    app.innerHTML = `<div class="ls"><div class="lh"><div class="r"><img src="img/logo.png" alt=""><h1>${tr("bulut_taktik_tahtam")}</h1><button type="button" class="ib" data-state aria-label="${tr("kayit_durumu")}"><i class="dot"></i></button><button type="button" class="ib cb" data-club aria-label="${tr("kulup_ve_ayarlar")}">${CLUB.badge()}</button></div><div class="tabs">${tabs.map(([k, t]) => `<button type="button" data-tab="${k}" class="${L.tab === k ? 'on' : ''}">${t}</button>`).join('')}</div></div><div class="lb"><div data-warn></div>${L.tab === 'plan' ? '' : `<input class="srch" type="search" placeholder="${tr("ara")}" aria-label="${tr("ara")}" value="${esc(L.q)}">`}<div data-list></div>${CLUB.maker()}</div>${NEW[L.tab] ? `<button type="button" class="btn fab" data-new>${ic('plus')} ${NEW[L.tab]}</button>` : ''}</div>`;
    $('[data-club]').onclick = () => CLUB.menu();
    $('[data-state]').onclick = () => toast(stateText());
    $$('[data-tab]').forEach(
      b =>
        (b.onclick = () => {
          L.tab = b.dataset.tab;
          renderList();
        }),
    );
    if ($('.srch'))
      $('.srch').oninput = e => {
        L.q = e.target.value.trim();
        fillList();
      };
    const n = $('[data-new]');
    if (n)
      n.onclick = () =>
        (({ mac: MD.newMatch, ses: PL.newSession, lib: PL.addToLib, sp: newSetPiece })[L.tab] || newSheet)();
    const t = $('.tabs .on');
    if (t && t.scrollIntoView) t.parentNode.scrollLeft = t.offsetLeft - 60;
    fillList();
  }
  function fillList() {
    const box = $('[data-list]');
    if (!box) return;
    const rows = shown(),
      fs = folders();
    $('.lh .dot').className = 'dot ' + window.bttSync.dot();
    $('[data-warn]').innerHTML = S.memory
      ? `<div class="warn">${tr("bu_cihaz_kayda_izin_vermiyor_uygulamayi")}</div>`
      : S.state === 'error'
        ? `<div class="warn">${esc(S.message)}</div>`
        : '';
    {
      const b = $('[data-warn]');
      b.insertAdjacentHTML('beforeend', MD.liveBar());
      MD.bindBar(b);
    }
    if (L.tab === 'mac') return MD.fill(box, rows);
    if (L.tab === 'plan') {
      if (box._t !== 'plan' || !box.contains(document.activeElement) || document.activeElement.tagName === 'BUTTON') SZ.fill(box);
      return;
    }
    if (L.tab === 'ses') {
      PL.fillSessions(box, rows);
      const b = $('[data-yok]', box);
      if (b) b.onclick = () => YK.open();
      return;
    }
    const empty = {
      sp:
        L.sp || L.q
          ? tr("bu_bolumde_duran_top_yok")
          : tr("defter_bos_yeni_duran_top_ile"),
      lib:
        PL.filtered() || L.q
          ? tr("aramana_uyan_calisma_yok")
          : tr("kutuphane_bos_sik_kullandigin_calismalari_bi"),
      boards: L.q ? tr("aramana_uyan_tahta_yok") : L.folder ? tr("bu_klasorde_tahta_yok") : tr("henuz_tahtan_yok_yeni_tahta_ile"),
      tpl: tr("sablon_yok_bir_tahtanin_menusunden_sablon"),
      trash: tr("cop_kutusu_bos_silinen_tahtalar_burada"),
    }[L.tab];
    const mine = L.tab !== 'lib',
      small = r =>
        L.tab === 'trash'
          ? tr("gun_kaldi", KIND[r.kind], leftDays(r))
          : L.tab === 'lib'
            ? PL.cardText(r)
            : L.tab === 'sp'
              ? spText(r)
              : ((r.data || {}).frames ? `${tr("kare", r.data.frames.length)} ` : '') + when(r.updated);
    const html =
      (L.tab === 'lib' ? PL.filters() : '') +
      (L.tab === 'sp'
        ? `<div class="fold"><button type="button" class="ch ${L.sp ? '' : 'on'}" data-sp="">${tr("hepsi")}</button>${Object.entries(
            T.SETPIECES,
          )
            .map(([k, t]) => `<button type="button" class="ch ${L.sp === k ? 'on' : ''}" data-sp="${k}">${t}</button>`)
            .join('')}</div>`
        : '') +
      (L.tab === 'boards'
        ? `<div class="fold"><button type="button" class="ch ${L.folder ? '' : 'on'}" data-f="">${tr("hepsi")}</button>${fs.map(f => `<button type="button" class="ch ${L.folder === f.uid ? 'on' : ''}" data-f="${f.uid}">${ic('folder')}${esc(f.name)}</button>`).join('')}<button type="button" class="ch" data-nf>${ic('plus')}${tr("klasor")}</button></div>`
        : '') +
      (L.tab === 'trash' && rows.length ? `<p class="note">${tr("silinen_tahtalar_30_gun_sonra_kalici")}</p>` : '') +
      (rows.length
        ? `<div class="gr">${rows.map(r => `<div class="cd"><button type="button" class="op" data-u="${r.uid}">${r.kind === 'session' || r.kind === 'match' ? '' : `<canvas data-t="${r.uid}" data-l="${r.lv || r.rev}"></canvas>`}<span class="nm" style="display:block"><b>${esc(r.name)}</b><small>${small(r)}</small></span></button>${!mine && L.tab !== 'lib' ? '' : `<button type="button" class="ib" data-m="${r.uid}" aria-label="${tr("secenekleri", esc(r.name))}">${ic('more')}</button>`}</div>`).join('')}</div>`
        : `<div class="emp">${empty}</div>`);
    // Kayıt durumu gibi küçük değişikliklerde kartlar yerinde güncellenir; liste yeniden kurulursa o anki dokunuş boşa gider.
    if (box._h === html) return;
    box._h = html;
    const tp = document.createElement('template');
    tp.innerHTML = html;
    const ids = x =>
      $$('[data-u],[data-f],[data-sp]', x)
        .map(e => e.dataset.u || 'f' + (e.dataset.f ?? e.dataset.sp) + e.className + e.textContent)
        .join();
    if (box._t === L.tab && rows.length && box.firstChild && ids(box) === ids(tp.content)) {
      const nw = $$('.cd', tp.content);
      $$('.cd', box).forEach((c, i) => {
        const o = $('.nm', c),
          f = $('.nm', nw[i]),
          m = $('[data-m]', c),
          k = $('canvas', c);
        if (o.innerHTML !== f.innerHTML) o.innerHTML = f.innerHTML;
        if (m) m.setAttribute('aria-label', $('[data-m]', nw[i]).getAttribute('aria-label'));
        if (k && k.dataset.l !== $('canvas', nw[i]).dataset.l) {
          k.dataset.l = $('canvas', nw[i]).dataset.l;
          PL.data(k.dataset.t).then(x => x && thumb(k, x));
        }
      });
      return;
    }
    box._t = L.tab;
    box.replaceChildren(tp.content);
    $$('[data-f]', box).forEach(b => {
      b.onclick = () => {
        if (b.dataset.f && L.folder === b.dataset.f) return folderMenu(S.items.get(b.dataset.f));
        L.folder = b.dataset.f || null;
        fillList();
      };
    });
    $$('[data-sp]', box).forEach(b => {
      b.onclick = () => {
        L.sp = b.dataset.sp || null;
        fillList();
      };
    });
    const nf = $('[data-nf]', box);
    if (nf) nf.onclick = () => newFolder();
    $$('[data-u]', box).forEach(
      b =>
        (b.onclick = () =>
          L.tab === 'lib'
            ? PL.openDrill(b.dataset.u)
            : L.tab === 'trash'
              ? recMenu(S.items.get(b.dataset.u))
              : L.tab === 'tpl'
                ? fromTemplate(S.items.get(b.dataset.u))
                : openEditor(S.items.get(b.dataset.u))),
    );
    $$('[data-m]', box).forEach(
      b => (b.onclick = () => (L.tab === 'lib' ? PL.drillMenu(b.dataset.m) : recMenu(S.items.get(b.dataset.m)))),
    );
    if (L.tab === 'lib') PL.bindFilters(box);
    const io = new IntersectionObserver(
      es =>
        es.forEach(e => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          PL.data(e.target.dataset.t).then(x => x && thumb(e.target, x));
        }),
      { rootMargin: '200px' },
    );
    $$('canvas[data-t]', box).forEach(c => io.observe(c));
  }
  function thumb(c, data) {
    const ph = data.pitch && data.pitch.type === 'photo' && data.pitch.photo;
    if (ph && !SH.get(ph)) SH.load(ph).then(i => i && c.isConnected && thumb(c, data));
    const w = c.clientWidth || 160,
      h = c.clientHeight || 160,
      k = Math.min(2, devicePixelRatio || 1);
    c.width = w * k;
    c.height = h * k;
    const g = c.getContext('2d');
    g.scale(k, k);
    // Boş alandaki çalışma karta büyük sığsın: oyuncu ve malzemenin olduğu yer yakınlaşır. Komut yazıları küçük resimde görünmez.
    const d = T.cover(data);
    d.quiet = true;
    let cam = null;
    if (d.pitch.type === 'blank' && d.items.length) {
      const o = T.makeView(d, w, h, { z: 1, x: 0, y: 0 }),
        q = d.items.flatMap(i => (i.t === 's' ? i.p : i.tr || [[i.x, i.y]])).map(p => T.toV(o, p[0], p[1])),
        X = q.map(p => p[0]),
        Y = q.map(p => p[1]),
        x0 = Math.min(...X),
        x1 = Math.max(...X),
        y0 = Math.min(...Y),
        y1 = Math.max(...Y),
        z = T.clamp(Math.min(w / (x1 - x0 + 24), h / (y1 - y0 + 24)), 1, 2.6);
      cam = { z, x: (w / 2 - (x0 + x1) / 2) * z, y: (h / 2 - (y0 + y1) / 2) * z };
    }
    const v = T.makeView(d, w, h, cam);
    T.drawPitch(g, d, v);
    T.drawItems(g, d, v);
  }
  const newFolder = done =>
    ask(
      tr("yeni_klasor"),
      tr("klasor_adi"),
      '',
      async n => {
        const f = await ST.create({ kind: 'folder', name: n });
        if (done) done(f);
        else {
          L.folder = f.uid;
          fillList();
        }
      },
      { max: 60 },
    );
  const folderMenu = f =>
    menu(f.name, [
      [
        'edit',
        tr("adini_degistir"),
        () => ask(tr("klasor_adi"), tr("klasor_adi"), f.name, n => ST.put(f.uid, { name: n }).then(fillList), { max: 60 }),
      ],
      [
        'del',
        tr("klasoru_sil"),
        () =>
          confirmBox(tr("klasoru_sil"), tr("icindeki_tahtalar_silinmez_hepsi_altinda_kal"), tr("klasoru_sil"), async () => {
            for (const r of recs('board').filter(r => r.folder === f.uid)) await ST.put(r.uid, { folder: null });
            await ST.put(f.uid, { deleted: Date.now() });
            L.folder = null;
            fillList();
          }),
        true,
      ],
    ]);
  const copyRec = (r, o) =>
    ST.create({
      kind: r.kind === 'session' ? 'session' : 'board',
      name: ST.copyName(r.name),
      folder: S.items.has(r.folder) ? r.folder : null,
      tpl: false,
      data: noGame(r.data),
      ...o,
    });
  const noGame = d => {
    const c = T.clone(d);
    if (c) {
      delete c.voice;
    }
    return c;
  };
  const fromTemplate = async r => openEditor(await ST.create({ name: r.name, folder: L.folder, data: noGame(r.data) }));
  const moveSheet = (r, done) => {
    const s = sheet(
        tr("klasore_tasi"),
        `<button type="button" class="mi" data-g="">${ic('close')}<span>${tr("klasorsuz")}</span></button>${folders()
          .map(
            f =>
              `<button type="button" class="mi" data-g="${f.uid}">${ic('folder')}<span>${esc(f.name)}${r.folder === f.uid ? ` ${tr("su_an_burada")}` : ''}</span></button>`,
          )
          .join('')}<button type="button" class="mi" data-n>${ic('plus')}<span>${tr("yeni_klasor")}</span></button>`,
      ),
      go = async u => {
        closeSheet();
        await done(u || null);
        toast(tr("tasindi"));
      };
    $$('[data-g]', s).forEach(b => (b.onclick = () => go(b.dataset.g)));
    $('[data-n]', s).onclick = () => newFolder(f => go(f.uid));
  };
  const trash = async r => {
    await ST.put(r.uid, { deleted: Date.now() });
    toast(tr("cop_kutusuna_tasindi"), tr("geri_al"), () => ST.put(r.uid, { deleted: null }));
  };
  function recMenu(r) {
    if (r.deleted)
      return menu(r.name, [
        ['restore', tr("geri_al"), () => ST.put(r.uid, { deleted: null }).then(() => toast(tr("geri_alindi")))],
        [
          'del',
          tr("kalici_olarak_sil"),
          () =>
            confirmBox(tr("kalici_olarak_sil"), tr("bir_daha_geri_getirilemez", r.name), tr("kalici_sil"), () =>
              ST.purge(r.uid).catch(fail),
            ),
          true,
        ],
      ]);
    menu(r.name, [
      r.tpl ? ['open', tr("bu_sablondan_tahta_ac"), () => fromTemplate(r)] : ['open', tr("ac"), () => openEditor(r)],
      r.tpl && ['edit', tr("sablonu_duzenle"), () => openEditor(r)],
      ['text', tr("adini_degistir"), () => ask(tr("tahta_adi"), tr("ad"), r.name, n => ST.put(r.uid, { name: n }))],
      ['copy', tr("kopyasini_cikar"), () => copyRec(r, { tpl: r.tpl }).then(() => toast(tr("kopya_olusturuldu")))],
      !r.tpl && ['folder', tr("klasore_tasi"), () => moveSheet(r, u => ST.put(r.uid, { folder: u }))],
      !r.tpl && [
        'star',
        tr("sablon_olarak_sakla"),
        () => copyRec(r, { name: r.name, tpl: true, folder: null }).then(() => toast(tr("sablonlara_eklendi"))),
      ],
      !r.tpl && ['book', tr("kutuphaneye_ekle"), () => PL.publish(r)],
      ['del', tr("sil"), () => trash(r), true],
    ]);
  }
  /** Duran top defteri: hazır örnekle ya da boş yarı sahayla başlar. */
  function newSetPiece() {
    menu(
      tr("hangi_duran_top"),
      Object.entries(T.SETPIECES).map(([k, t]) => [
        'flag',
        t,
        () => {
          const orient = innerWidth > innerHeight ? 'h' : 'v',
            pl = T.PLAYS.filter(p => p.sp === k),
            make = (name, d) => {
              d.sp = k;
              d.show.jobs = true;
              return ST.create({ name, data: d }).then(r => {
                openEditor(r);
                toast(tr("oyunculara_gorev_yazmak_icin_ustteki_menuden"));
              });
            },
            blank = () => {
              const d = T.newDoc({ type: 'half', orient });
              return make(t, d);
            };
          pl.length
            ? menu(t, [
                ...pl.map(p => ['anim', tr("ornek", p.n), () => make(p.n, T.buildPlay(p, orient))]),
                ['plus', tr("bos_yari_sahayla_basla"), blank],
              ])
            : blank();
        },
      ]),
    );
  }
  function setPieceSheet() {
    const d = E.doc;
    menu(tr("duran_top_defteri"), [
      ...Object.entries(T.SETPIECES).map(([k, t]) => [
        d.sp === k ? 'star' : 'flag',
        t + (d.sp === k ? ` ${tr("secili")}` : ''),
        () => {
          d.sp = k;
          d.show.jobs = true;
          commit();
          toast(tr("bolumune_eklendi", t));
        },
      ]),
      d.sp && [
        'del',
        tr("defterden_cikar"),
        () => {
          delete d.sp;
          commit();
        },
        true,
      ],
    ]);
  }
  /** Golden sonra 3D'de ve videoda oynayacak sevinç. */
  function celeSheet() {
    const s = sheet(
      tr("gol_sevinci"),
      `<p class="note">${tr("hareket_golle_bitince_3d_gorunumde_ve")}</p>${SH.celeList(E.doc, 'data-ce="')
        .replace(/<h5>/g, '<h4>')
        .replace(/<\/h5>/g, '</h4>')
        .replace(/<p>/g, '<div class="og">')
        .replace(/<\/p>(?=<h4>|$)/g, '</div>')}`,
    );
    on(s, 'ce', k => {
      E.doc.cele = k;
      commit();
      closeSheet();
      toast(tr("gol_sevinci_2", T.CELES[k][0]));
    });
  }
  /** Kim ne yapacak: bizim oyuncular tek listede. */
  function jobsSheet(id) {
    const ps = field('a').sort((a, b) => (a.no ?? 99) - (b.no ?? 99));
    if (!ps.length) return toast(tr("once_sahaya_oyuncu_koy"));
    const IDEA = [
      tr("topu_kullanir"),
      tr("on_direk"),
      tr("arka_direk"),
      tr("penalti_noktasi"),
      tr("kaleciyi_perdeler"),
      tr("ceza_yayi"),
      tr("ikinci_topu_toplar"),
      tr("geride_emniyet"),
      tr("barajda_durur"),
      tr("kisa_pas_secenegi"),
    ];
    const s = sheet(
      tr("gorevler"),
      `<datalist id="tk-jobs">${IDEA.map(t => `<option value="${t}">`).join('')}</datalist>${ps.map(p => `<label class="fd jb"><span>${esc(p.no ?? '')} ${esc(p.name || tr("oyuncu_2"))}</span><input data-j="${p.id}" maxlength="80" list="tk-jobs" placeholder="${tr("ornek", IDEA[(p.no || 0) % IDEA.length])}" value="${esc(p.job || '')}"></label>`).join('')}<label class="ck"><input type="checkbox" data-sj ${E.doc.show.jobs ? 'checked' : ''}> ${tr("gorevleri_sahada_goster")}</label>`,
      {
        footer:
          `<button type="button" class="btn g" data-x>${tr("uy_vazgec")}</button><button type="button" class="btn" data-ok>${tr("kaydet")}</button>`,
      },
    );
    $('[data-ok]', s).onclick = () => {
      $$('[data-j]', s).forEach(i => {
        const p = E.doc.items.find(x => x.id === i.dataset.j),
          v = i.value.trim();
        if (!p) return;
        if (v) p.job = v;
        else delete p.job;
      });
      E.doc.show.jobs = $('[data-sj]', s).checked;
      closeSheet();
      commit();
      toast(tr("gorevler_kaydedildi"));
    };
    const f = id && $(`[data-j="${id}"]`, s);
    if (f) {
      f.scrollIntoView({ block: 'center' });
      f.focus();
    }
  }
  function voiceMenu() {
    const go = () => {
      presentHere(E.doc.pitch.type !== 'photo');
      toast(tr("mikrofon_dugmesine_bas_ve_anlat_en"));
    };
    if (!E.doc.voice) return go();
    menu(tr("sesli_anlatim"), [
      ['play', tr("dinle"), () => presentHere(E.doc.pitch.type !== 'photo')],
      ['mic', tr("yeniden_kaydet"), go],
      [
        'del',
        tr("anlatimi_sil"),
        () => {
          const a = S.items.get(E.doc.voice.a);
          delete E.doc.voice;
          commit();
          if (a) ST.put(a.uid, { deleted: Date.now() });
          toast(tr("anlatim_silindi"));
        },
        true,
      ],
    ]);
  }
  function newSheet(done) {
    const made = r => (done ? done(r) : openEditor(r));
    const tpls = recs('board')
        .filter(r => r.tpl && !r.deleted)
        .sort(byDate),
      P = [
        [tr("bos_saha"), null, 'full'],
        [tr("11_e_11"), '4-4-2', 'full'],
        [tr("8_e_8"), '3-3-1', 'full'],
        [tr("7_ye_7"), '2-3-1', 'full'],
        [tr("yari_saha"), null, 'half'],
        [tr("futsal"), '1-2-1', 'futsal'],
      ];
    const s = sheet(
      tr("yeni_tahta"),
      `<div class="pt">${P.map((p, i) => `<button type="button" data-p="${i}"><canvas></canvas>${p[0]}</button>`).join('')}</div>${done ? '' : `<button type="button" class="mi" data-aib>${ic('wand')}<span>${tr("yazarak_idman_hazirlat_yas_sayi_konu")}</span></button>`}${done ? '' : `<button type="button" class="mi" data-hz>${ic('book')}<span>${tr("hazir_calismalar_yasa_gore_calisma", window.bttHazir.recs.length)}</span></button>`}${done ? '' : `<button type="button" class="mi" data-ft>${ic('cam')}<span>${tr("ft_menu")}</span></button>`}<button type="button" class="mi" data-ph>${ic('img')}<span>${tr("fotograf_ustune_ciz")}</span></button>${done ? '' : `<button type="button" class="mi" data-vi>${ic('video')}<span>${tr("mac_videosu_ustune_ciz")}</span></button>`}<button type="button" class="mi" data-pl>${ic('cmd')}<span>${tr("hazir_harekete_basla_oyun_3d_hareketli", T.READY.length)}</span></button>${tpls.length ? `<h4>${tr("sablonlarim")}</h4>${tpls.map(r => `<button type="button" class="mi" data-t="${r.uid}">${ic('star')}<span>${esc(r.name)}</span></button>`).join('')}` : ''}`,
    );
    const orient = innerWidth > innerHeight ? 'h' : 'v',
      mk = p => {
        const d = T.newDoc({ type: p[2], orient });
        if (p[1]) T.applyFormation(d, 'a', p[1], 'half');
        return d;
      };
    if (!done) {
      $('[data-hz]', s).onclick = () => {
        closeSheet();
        PL.showReady();
      };
      $('[data-ft]', s).onclick = () => {
        closeSheet();
        FT.open();
      };
      $('[data-aib]', s).onclick = () => AI.open();
      $('[data-vi]', s).onclick = () => {
        closeSheet();
        VI.choose();
      };
    }
    $('[data-pl]', s).onclick = () =>
      playsSheet(done ? null : L.folder, r => {
        made(r);
        if (!done) setTool('cmd');
      });
    $('[data-ph]', s).onclick = () =>
      OUT.pickPhoto(async f => {
        closeSheet();
        const d = T.newDoc({ orient });
        T.setPitch(d, 'photo', f);
        made(
          await ST.create({
            name: tr("fotograf_2", new Date().toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long' })),
            folder: done ? null : L.folder,
            data: d,
          }),
        );
      });
    $$('[data-p]', s).forEach(b => {
      const p = P[+b.dataset.p];
      thumb($('canvas', b), Object.assign(mk(p), { show: { names: false, dirs: false } }));
      b.onclick = async () => {
        closeSheet();
        made(
          await ST.create({
            name: tr("tahta_2", new Date().toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long' })),
            folder: done ? null : L.folder,
            data: mk(p),
          }),
        );
      };
    });
    $$('[data-t]', s).forEach(
      b =>
        (b.onclick = async () => {
          closeSheet();
          const r = S.items.get(b.dataset.t);
          done ? done(await ST.create({ name: r.name, data: T.clone(r.data) })) : fromTemplate(r);
        }),
    );
  }

  // ================= TAHTA =================
  let E = null,
    clip = null;
  const pen = { k: 'pass', color: '#FFFFFF', w: 2, fill: 1, size: 2, ek: 'cone', ec: {}, sp: 1, loop: 0 };
  try {
    Object.assign(pen, JSON.parse(localStorage.getItem('btt_pen') || '{}'));
  } catch (_) {}
  const savePen = () => {
    try {
      localStorage.setItem('btt_pen', JSON.stringify(pen));
    } catch (_) {}
  };

  /** guest: başka hocanın canlı tahtası; bu telefona yazılmaz. */
  function openEditor(rec, ro, guest) {
    if (!rec) return;
    closeSheet();
    E = {
      rec,
      ro: !!ro,
      guest: !!guest,
      doc: T.normalize(T.clone(rec.data)),
      sel: new Set(),
      tool: 'sel',
      multi: false,
      undo: [],
      redo: [],
      cam: { z: 1, x: 0, y: 0 },
      poly: null,
      G: null,
      ptr: new Map(),
      chain: Promise.resolve(),
      queued: false,
    };
    T.setFrame(E.doc, 0);
    if (ro && E.doc.frames) E.tool = 'anim';
    E.snap = JSON.stringify(E.doc);
    if (!history.state || !history.state.ed) history.pushState({ ed: 1 }, '');
    app.innerHTML = `<div class="ed"><div class="top"><button type="button" class="ib" data-a="back" aria-label="${tr("tahta_listesine_don")}">${ic('back')}</button><button type="button" class="nm" data-a="name"><i class="dot"></i><b></b></button>${ro ? `<button type="button" class="btn g" data-a="copyro">${tr("kopyasini_al")}</button><button type="button" class="ib" data-a="share" aria-label="${tr("paylas_ve_sun")}">${ic('share')}</button>` : `<button type="button" class="ib" data-a="undo" aria-label="${tr("geri_al")}">${ic('undo')}</button><button type="button" class="ib" data-a="redo" aria-label="${tr("yinele")}">${ic('redo')}</button><button type="button" class="ib" data-a="share" aria-label="${tr("paylas_ve_sun")}">${ic('share')}</button><button type="button" class="ib" data-a="more" aria-label="${tr("tahta_secenekleri")}">${ic('more')}</button>`}</div><div class="cv"><canvas></canvas></div><div class="bn" hidden></div><div class="sb"></div>${ro ? '' : '<div class="tl"></div>'}</div>`;
    E.cv = $('.cv canvas');
    E.g = E.cv.getContext('2d');
    onTap($('.top'), '[data-a]', b => topAct(b.dataset.a));
    if (!ro) onTap($('.tl'), '[data-tool]', b => setTool(b.dataset.tool));
    onTap($('.sb'), '[data-s]', b => subAct(b.dataset.s));
    E.ro_ = new ResizeObserver(size);
    E.ro_.observe($('.cv'));
    bind(E.cv);
    size();
    bars();
    tools3();
    if (pen.d3 && E.doc.pitch.type !== 'photo') enter3();
  }
  function closeEditor() {
    if (!E) return;
    stop();
    finishPoly(true);
    CL.leave(E);
    E.ro_.disconnect();
    leave3();
    E = null;
    closeSheet();
    SUB() ? SUB().render() : renderList();
  }
  /** Tahtayı listeye dönmeden kapatır; yerine maç ekranı açılacak. */
  function leave() {
    if (!E) return;
    stop();
    finishPoly(true);
    CL.leave(E);
    E.ro_.disconnect();
    leave3();
    E = null;
    history.replaceState({ se: 1 }, '');
  }
  const goBack = () => {
    if (history.state && (history.state.ed || history.state.se)) history.back();
    else if (E) closeEditor();
    else if (SUB()) SUB().close();
  };
  addEventListener('popstate', () => {
    if (VI.isOpen()) {
      sheetEl ? closeSheet() : VI.back();
      history.pushState({}, '');
      return;
    }
    if (SHOW && !sheetEl) {
      SHOW.close();
      history.pushState(E ? { ed: 1 } : SUB() ? { se: 1 } : {}, '');
      return;
    }
    if (!E && !SUB()) return;
    if (sheetEl) {
      closeSheet();
      history.pushState(E ? { ed: 1 } : { se: 1 }, '');
      return;
    }
    E ? closeEditor() : SUB().close();
  });
  /** Uygulamadaki geri tuşu: işlendi ise true. */
  window.bttBack = () => {
    if (TN.showing()) return TN.close(), true;
    if (VI.isOpen() && !sheetEl) {
      VI.back();
      return true;
    }
    const v = $('.vd');
    if (v) {
      v.remove();
      return true;
    }
    if (sheetEl) {
      closeSheet();
      return true;
    }
    if (SHOW) {
      SHOW.close();
      return true;
    }
    if (E || SUB()) {
      goBack();
      return true;
    }
    return false;
  };

  function size() {
    if (!E) return;
    const b = E.cv.parentNode.getBoundingClientRect(),
      k = Math.min(2.5, devicePixelRatio || 1);
    E.W = b.width;
    E.H = b.height;
    E.k = k;
    E.cv.width = Math.round(b.width * k);
    E.cv.height = Math.round(b.height * k);
    if (E.d3 && E.d3.size(E.W, E.H)) E.d3.view(E.v3, false, eyeId());
    cam();
    draw();
  }
  let raf = 0;
  const paint = () => {
    if (E && !raf) raf = requestAnimationFrame(draw);
  };
  function cam() {
    // Yakınken saha ekrandan kaçmasın.
    const c = E.cam,
      w = T.makeView(E.doc, E.W, E.H, { z: c.z, x: 0, y: 0 }),
      mx = Math.max(0, (w.vw * w.s - E.W) / 2),
      my = Math.max(0, (w.vh * w.s - E.H) / 2);
    c.x = T.clamp(c.x, -mx, mx);
    c.y = T.clamp(c.y, -my, my);
    const f = $('.cv .fl');
    if (E.d3) {
      if (f) f.remove();
      return;
    }
    if (c.z > 1.02 && !f) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fl';
      b.textContent = tr("sigdir");
      b.onclick = () => {
        E.cam = { z: 1, x: 0, y: 0 };
        cam();
        paint();
      };
      $('.cv').append(b);
    } else if (c.z <= 1.02 && f) f.remove();
  }
  const ext = it => {
    const w = E.view,
      v = w.d3 ? { ...w, s: w.at(it.x, it.y) } : w;
    return it.t === 'e' ? Math.max(...T.equipBox(E.doc, it, v)) : T.radius(E.doc) * v.s;
  };
  /** Hareket ekranında önceki kareden gelen yollar: soluk çıkış yeri ve kesik iz. */
  function trails(g, d, w) {
    g.save();
    g.strokeStyle = g.fillStyle = d.pitch.theme === 'light' ? '#0F1728' : '#FFFFFF';
    g.lineWidth = 2.5;
    for (const i of d.items) {
      const t = T.trail(d, i);
      if (!t) continue;
      const c = t.m && T.ctrl(t.a, t.m, t.b),
        a = T.toV(w, ...t.a);
      g.globalAlpha = 0.8;
      g.setLineDash([3, 6]);
      g.beginPath();
      for (let k = 0; k <= 20; k++)
        g.lineTo(
          ...T.toV(
            w,
            ...(c ? T.quad(t.a, c, t.b, k / 20) : [t.a[0] + ((t.b[0] - t.a[0]) * k) / 20, t.a[1] + ((t.b[1] - t.a[1]) * k) / 20]),
          ),
        );
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 0.3;
      g.beginPath();
      g.arc(a[0], a[1], i.t === 'e' ? 7 : T.radius(d) * w.s * 0.9, 0, 7);
      g.fill();
    }
    g.restore();
  }
  /** Açık karedeki komutların sonucu: topun ve komutlu oyuncunun sonraki karede gideceği yer. */
  function nexts(g, d, w) {
    const k = d.fi;
    if (!d.frames || k > d.frames.length - 2 || !d.items.some(i => i.ac && i.ac[k])) return;
    g.save();
    g.strokeStyle = g.fillStyle = '#FFD43B';
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (const i of d.items) {
      if (!i.tr || !(i.t === 'e' || (i.ac && i.ac[k]))) continue;
      const e = i.tr[k + 1],
        b = T.toV(w, e[0], e[1]),
        a = T.toV(w, i.x, i.y),
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 14) continue;
      const x = (b[0] - a[0]) / l,
        y = (b[1] - a[1]) / l;
      g.globalAlpha = 0.9;
      g.setLineDash([2, 7]);
      g.beginPath();
      g.moveTo(...a);
      if (e.length > 3) {
        const m = T.toV(w, e[3], e[4]);
        g.quadraticCurveTo(2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2, ...b);
      } else g.lineTo(...b);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(b[0] + x * 4, b[1] + y * 4);
      g.lineTo(b[0] - x * 9 - y * 6, b[1] - y * 9 + x * 6);
      g.lineTo(b[0] - x * 9 + y * 6, b[1] - y * 9 - x * 6);
      g.fill();
    }
    g.restore();
  }
  /** Son idmana gelmeyen oyuncunun üstünde küçük işaret: yalnız hocanın düzenleme ekranında, sunumda ve çıktıda yok. */
  function absMarks(g, d, w) {
    if (!S.roster || !S.roster.groups) return;
    const M = new Map();
    for (const x of S.roster.groups)
      if (x.ses)
        for (const p of x.players) {
          const c = (p.tr || [])[0];
          if (c === 'a' || c === 'e' || c === 'i') M.set(p.id, c);
        }
    if (!M.size) return;
    const R = T.radius(d) * w.s,
      r = Math.max(7, R * 0.42);
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${Math.round(r * 1.25)}px ${T.FONT}`;
    for (const i of d.items)
      if (i.t === 'p' && M.has(i.pid)) {
        const [x, y] = T.toV(w, i.x, i.y),
          c = M.get(i.pid);
        g.beginPath();
        g.arc(x + R * 0.85, y - R * 0.85, r, 0, 7);
        g.fillStyle = c === 'a' ? '#D93A3A' : '#E08A1E';
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = '#fff';
        g.stroke();
        g.fillStyle = '#fff';
        g.fillText(KD.ST[c][1], x + R * 0.85, y - R * 0.85 + 1);
      }
    g.restore();
  }
  const selItems = () => E.doc.items.filter(i => E.sel.has(i.id));
  function draw() {
    raf = 0;
    if (!E) return;
    const ph = E.doc.pitch.photo;
    if (ph && !SH.get(ph)) SH.load(ph).then(i => i && paint());
    const g = E.g,
      d = E.play ? E.play.pl.doc : E.doc;
    const pk = E.sel.size === 1 && !E.play ? [...E.sel][0] : null;
    T.pins(d);
    T.lens.id = pk;
    if (E.d3) {
      legend();
      return E.d3.frame(d, !!(E.G && E.G.dirty));
    }
    /* üstündeki seçim ve tutamaçları over3 çizer */ g.setTransform(E.k, 0, 0, E.k, 0, 0);
    const w = (E.view = T.makeView(d, E.W, E.H, E.cam));
    if (d.show.pas || d.show.open || d.show.off) legend(d);
    else legend();
    T.drawPitch(g, d, w);
    if (E.play) {
      T.drawItems(g, d, w, photo);
      return;
    }
    if (E.tool === 'anim') trails(g, d, w);
    if (!E.ro) nexts(g, d, w);
    T.drawItems(g, d, w, photo);
    over(g, d, w);
  }
  /** Tahtanın üstüne gelenler: seçim, tutamaçlar, sürüklenen komut. İki görünümde de aynı. */
  function over(g, d, w) {
    CL.marks(g, d, w);
    if (!E.ro) absMarks(g, d, w);
    if (E.poly) {
      const p = E.poly.p.map(q => T.toV(w, ...q));
      g.strokeStyle = g.fillStyle = E.poly.color;
      g.lineWidth = 2.5;
      g.beginPath();
      p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
      g.stroke();
      p.forEach((q, i) => {
        g.beginPath();
        g.arc(q[0], q[1], i ? 5 : 9, 0, 7);
        g.fill();
        g.strokeStyle = '#17323A';
        g.lineWidth = 1.5;
        g.stroke();
      });
    }
    const sel = selItems();
    for (const it of sel) {
      g.save();
      g.setLineDash([6, 4]);
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(12,34,38,.55)';
      const ring = () => {
        g.beginPath();
        if (it.t !== 's' && w.d3) {
          const R = T.figure(d) * (it.t === 'p' ? 0.8 : 0.7);
          for (let i = 0; i <= 32; i++)
            g.lineTo(...T.toV(w, it.x + R * Math.cos((i * Math.PI) / 16), it.y + R * Math.sin((i * Math.PI) / 16)));
        } else if (it.t !== 's') {
          const c = T.toV(w, it.x, it.y);
          g.arc(c[0], c[1], ext(it) + 6, 0, 7);
        } else if (it.k === 'text') {
          const b = T.textBox(g, d, it, w);
          g.rect(b.x - 6, b.y - 4, b.w + 12, b.h + 8);
        } else {
          const b = T.bbox(it),
            p = T.toV(w, b[0], b[1]),
            q = T.toV(w, b[2], b[3]);
          g.rect(Math.min(p[0], q[0]) - 8, Math.min(p[1], q[1]) - 8, Math.abs(p[0] - q[0]) + 16, Math.abs(p[1] - q[1]) + 16);
        }
        g.stroke();
      };
      ring();
      g.lineWidth = 2;
      g.strokeStyle = '#FFFFFF';
      ring();
      g.restore();
      if (it.lock) {
        const c = T.toV(w, ...T.center(it));
        T.drawLock(g, c[0], c[1] - (it.t !== 's' ? ext(it) + 6 : 0));
      }
    }
    if (!E.ro && (E.tool === 'sel' || E.tool === 'anim'))
      for (const h of handles()) {
        g.beginPath();
        g.arc(h.v[0], h.v[1], h.k === 'rot' ? 11 : 9, 0, 7);
        g.fillStyle = h.k === 'mid' || h.k === 'bend' ? '#FFD43B' : '#FFFFFF';
        g.fill();
        g.strokeStyle = '#07858F';
        g.lineWidth = 3;
        g.stroke();
        if (h.k === 'rot') {
          g.lineWidth = 2;
          g.beginPath();
          g.arc(h.v[0], h.v[1], 4.5, 0.6, 5.2);
          g.stroke();
        }
        if (h.k === 'scale') {
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(h.v[0] - 4, h.v[1] + 4);
          g.lineTo(h.v[0] + 4, h.v[1] - 4);
          g.stroke();
        }
      }
    if (E.G && E.G.type === 'order' && E.G.moved) {
      const o = quick(E.G),
        col = T.colorOf(o.k),
        a = T.toV(w, E.G.it.x, E.G.it.y),
        b = E.G.p,
        c = T.ACTS[o.k];
      g.lineCap = 'round';
      for (const [s, l] of [
        ['rgba(8,22,30,.55)', 8],
        [col, 4],
      ]) {
        g.strokeStyle = s;
        g.lineWidth = l;
        g.setLineDash(T.needsBall(o.k) ? [] : [9, 9]);
        g.beginPath();
        g.moveTo(...a);
        g.lineTo(...b);
        g.stroke();
      }
      g.setLineDash([]);
      g.beginPath();
      g.arc(b[0], b[1], 11, 0, 7);
      g.lineWidth = 3;
      g.stroke();
      T.pill(g, c.l, b[0], b[1] - 44, 15, col);
    }
    if (E.G && E.G.type === 'marquee') {
      const [a, b] = [E.G.p0, E.G.p];
      g.fillStyle = 'rgba(22,199,217,.18)';
      g.strokeStyle = '#fff';
      g.lineWidth = 1.5;
      g.setLineDash([5, 4]);
      g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      g.setLineDash([]);
    }
  }
  /** Tek seçili öğenin tutamaçları: oyuncuda yön, çizimde uçlar ve kıvrım. */
  function handles() {
    const s = selItems();
    if (s.length !== 1 || s[0].lock) return [];
    const it = s[0],
      w = E.view,
      d = E.doc;
    const tr = E.tool === 'anim' && T.trail(d, it),
      bend = tr ? [{ k: 'bend', it, v: T.toV(w, ...(tr.m || [(tr.a[0] + tr.b[0]) / 2, (tr.a[1] + tr.b[1]) / 2])) }] : [];
    if (it.t === 'e') {
      const c = T.toV(w, it.x, it.y),
        up = T.EQUIP[it.k].up,
        a = T.equipAngle(w, it) - (up ? Math.PI / 2 : 0),
        R = Math.max(40, ext(it) + 26),
        at = (k, q) => ({ k, it, v: [c[0] + Math.cos(q) * R, c[1] + Math.sin(q) * R] });
      return [...bend, at('rot', a), at('scale', a + 1.9)];
    }
    if (it.t === 'p') {
      if (!d.show.dirs) return bend;
      const a = T.viewAngle(w, T.dirOf(it), w.d3 ? it.x : 0, w.d3 ? it.y : 0),
        c = T.toV(w, it.x, it.y),
        R = ext(it) * (w.d3 ? 0.9 : 1.6) + 24;
      return [...bend, { k: 'rot', it, v: [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R] }];
    }
    if (it.k === 'free' || it.k === 'text') return [];
    const o = it.p.map((q, i) => ({ k: 'pt', i, it, v: T.toV(w, ...q) }));
    if (T.ARROW.includes(it.k))
      o.push({ k: 'mid', it, v: T.toV(w, ...(it.m || [(it.p[0][0] + it.p[1][0]) / 2, (it.p[0][1] + it.p[1][1]) / 2])) });
    return o;
  }

  // ---------- Geçmiş ve kayıt ----------
  function commit() {
    T.syncFrames(E.doc);
    const s = JSON.stringify(E.doc);
    if (s === E.snap) return;
    E.undo.push(E.snap);
    if (E.undo.length > 100) E.undo.shift();
    E.redo = [];
    E.snap = s;
    save();
    bars();
    paint();
    CL.poke();
  }
  // ---------- Oynatma ----------
  const frames = () => (E.doc.frames || []).length;
  function stop() {
    if (!E || !E.play) return;
    cancelAnimationFrame(E.play.raf);
    E.play = null;
  }
  /** Açık kareyi değiştirir; bu bir düzenleme değildir, geri al listesine girmez. */
  function goFrame(k) {
    stop();
    T.setFrame(E.doc, k);
    E.snap = JSON.stringify(E.doc);
    if (!E.ro) bars();
    else timeline();
    paint();
  }
  function playPause() {
    if (E.play && E.play.on) {
      E.play.on = false;
      cancelAnimationFrame(E.play.raf);
      return timeline();
    }
    if (frames() < 2) return;
    if (!E.play) {
      const f = E.doc.fi;
      E.play = { pl: T.player(E.doc), t: f >= frames() - 1 ? 0 : f };
    } else if (E.play.t >= frames() - 1) E.play.t = 0;
    const P = E.play;
    P.on = true;
    P.last = 0;
    timeline();
    let shownAt = -1;
    const tick = now => {
      if (!E || E.play !== P || !P.on) return;
      const dt = P.last ? Math.min(0.1, (now - P.last) / 1000) : 0;
      P.last = now;
      const n = P.pl.n;
      P.hold = P.hold || 0;
      if (P.until && P.t >= P.until) {
        P.on = false;
        return goFrame(P.until - 1);
      }
      if (P.t >= n - 1) {
        if (!pen.loop) {
          P.on = false;
          P.t = n - 1;
          return goFrame(n - 1);
        }
        P.hold += dt;
        if (P.hold > 0.6) {
          P.t = 0;
          P.hold = 0;
        }
      } // döngüde son kare kısa bir an görünür
      else P.t = Math.min(P.until || n - 1, P.t + (dt * (P.until ? 1 : pen.sp)) / P.pl.doc.frames[Math.floor(P.t) + 1].s);
      P.pl.at(P.t);
      draw();
      const f = Math.floor(P.t);
      if (f !== shownAt) {
        shownAt = f;
        $$('.sb [data-s^="f:"]').forEach((b, i) => b.classList.toggle('on', i === f));
      }
      P.raf = requestAnimationFrame(tick);
    };
    P.raf = requestAnimationFrame(tick);
  }
  function timeline() {
    if (E.tool === 'cmd') return cmdBar();
    const sb = $('.sb'),
      n = frames(),
      b = (k, i, t, c = '') => `<button type="button" data-s="${k}" class="${c}">${i.startsWith('<') ? i : ic(i)}${t}</button>`,
      cur = E.play ? Math.floor(E.play.t) : E.doc.fi,
      x = sb.scrollLeft,
      y = sb.scrollTop,
      on = E.play && E.play.on;
    sb.innerHTML =
      n < 2
        ? E.ro
          ? ''
          : `<p>${tr("kare_ekle_sonra_oyunculari_ve_topu")}</p>${b('fadd', 'plus', tr("kare_ekle"), 'st')}`
        : b('play', on ? 'pause' : 'play', on ? tr("durdur") : tr("oynat"), 'pl0') +
          b('spd', `<i class="fr sp">${String(pen.sp).replace('.', ',')}x</i>`, tr("hiz")) +
          b('loop', 'loop', tr("dongu"), pen.loop ? 'on' : '') +
          (!E.ro && selItems().some(i => i.t === 'p') ? b('cmd', 'cmd', tr("km")) : '') +
          b('fprev', 'prev', tr("onceki")) +
          b('fnext', 'next', tr("sonraki")) +
          E.doc.frames
            .map((f, i) =>
              b(
                'f:' + i,
                `<i class="fr">${i + 1}</i>`,
                i ? tr("sn", String(f.s).replace('.', ',')) : tr("basla"),
                i === cur ? 'on' : '',
              ),
            )
            .join('') +
          (E.ro
            ? ''
            : b('fmenu', 'clock', tr("sure")) + b('fdel', 'del', tr("kareyi_sil"), 'st s2 d') + b('fadd', 'plus', tr("kare_ekle"), 'st'));
    sb.scrollLeft = x;
    sb.scrollTop = y;
    const c = $('[data-s="f:' + cur + '"]', sb);
    if (!c || on) return;
    // Açık kare, yapışık düğmelerin altında kalmadan görünsün (dikeyde yana, yatayda aşağı kayar).
    if (c.offsetLeft < sb.scrollLeft + 60 || c.offsetLeft + c.offsetWidth > sb.scrollLeft + sb.clientWidth - 140)
      sb.scrollLeft = c.offsetLeft - sb.clientWidth / 2;
    if (c.offsetTop < sb.scrollTop + 154 || c.offsetTop + c.offsetHeight > sb.scrollTop + sb.clientHeight)
      sb.scrollTop = c.offsetTop - sb.clientHeight / 2;
  }
  function delFrame() {
    const k = E.doc.fi;
    T.delFrame(E.doc, k);
    E.sel.clear();
    commit();
    toast(tr("kare_silindi_geri_al_ile_doner", k + 1));
  }
  function frameMenu() {
    const k = E.doc.fi,
      s = sheet(
        `${k + 1}. kare`,
        `${k
            ? `<h4>${tr("bu_kareye_gecis_suresi")}</h4>${seg(
                'd',
                [
                  [0.5, '0,5'],
                  [1, '1'],
                  [1.5, '1,5'],
                  [2, '2'],
                  [3, '3'],
                  [5, '5 sn'],
                ],
                E.doc.frames[k].s,
              )}`
            : `<p class="note">${tr("ilk_kare_baslangic_yeridir_sure_sonraki")}</p>`}<button type="button" class="mi" data-a1>${ic('clock')}<span>${tr("bu_sureyi_butun_karelere_uygula")}</span></button><button type="button" class="mi d" data-a2>${ic('del')}<span>${tr("bu_kareyi_sil")}</span></button><button type="button" class="mi d" data-a3>${ic('clear')}<span>${tr("butun_hareketi_kaldir")}</span></button>`,
      );
    on(s, 'd', v => {
      E.doc.frames[k].s = +v;
      delete E.doc.frames[k].a;
      commit();
      frameMenu();
    });
    $('[data-a1]', s).onclick = () => {
      closeSheet();
      const v = E.doc.frames[k || 1].s;
      E.doc.frames.forEach(f => {
        f.s = v;
        delete f.a;
      });
      commit();
    };
    $('[data-a2]', s).onclick = () => {
      closeSheet();
      delFrame();
    };
    $('[data-a3]', s).onclick = () => {
      closeSheet();
      T.setFrame(E.doc, 0);
      delete E.doc.frames;
      commit();
      toast(tr("hareket_kaldirildi_ilk_kare_kaldi"));
    };
  }
  function ytBadge() {
    const o = $('.cv .yb');
    if (!E.doc.yt) {
      if (o) o.remove();
      return;
    }
    const b = o || document.createElement('button');
    b.type = 'button';
    b.className = 'fb yb';
    b.innerHTML = ic('video') + (E.doc.yt.length > 1 ? tr("video_3", E.doc.yt.length) : tr("video"));
    b.onclick = () => {
      stop();
      if (!E.ro) timelineIf();
      E.doc.yt.length > 1 ? OUT.yt(E.doc, commit, E.ro) : SH.video(E.doc.yt[0]);
    };
    if (!o) $('.cv').append(b);
  }
  const timelineIf = () => {
    if (E.tool === 'anim') timeline();
  };
  // ---------- Sunum ----------
  let SHOW = null;
  /** Sunum ekranı: seanstaysa seansın tahtaları, değilse aynı klasördeki tahtalar; açık olandan başlar. */
  function present(list, start, d3, order, quiz) {
    stop();
    closeSheet();
    SHOW = SH.show(list, {
      start,
      d3,
      share: (it, doc, pose) => {
        const r = S.items.get(it.id);
        OUT.boardMenu(r || { uid: it.id, name: it.name }, doc, { ro: !r, pose, show: true });
      },
      full: true,
      order,
      quiz,
      voice: quiz ? null : { ok: it => !!E && !E.ro && !E.guest && !!it && it.id === E.rec.uid && !it.lib, save: saveVoice },
      players: photo,
      warm: OUT.warm,
      onClose: () => {
        SHOW = null;
        if (E) {
          size();
          bars();
        }
      },
    });
  }
  /** Anlatım ayrı kayıt olur, tahta yalnız kimliğini ve zaman çizgisini taşır. */
  async function saveVoice(src, v) {
    const r = await ST.create({ kind: 'audio', name: tr("ses"), data: { src } }),
      old = E.doc.voice && S.items.get(E.doc.voice.a);
    E.doc.voice = { a: r.uid, d: v.d, tl: v.tl };
    commit();
    if (old && !old.deleted) ST.put(old.uid, { deleted: Date.now() });
    return E.doc.voice;
  }
  /** Doğru yer sorusu: tahtada tek dokunuşla nokta seçtirir. */
  function pickSpot(k, text, done) {
    if (frames() > 1) goFrame(k);
    const d = document.createElement('div');
    d.className = 'pick';
    d.innerHTML = `<div class="am" role="status"><span><b>${esc(text)}</b></span><button type="button" aria-label="${tr("uy_vazgec")}">${ic('close')}</button></div>`;
    const end = p => {
      d.remove();
      done(p);
    };
    $('button', d).onclick = e => {
      e.stopPropagation();
      end(null);
    };
    d.onclick = e => {
      const r = $('.cv').getBoundingClientRect(),
        p = T.fromV(E.view, e.clientX - r.left, e.clientY - r.top),
        [x, y, w, h] = T.area(E.doc);
      end([T.round(T.clamp(p[0], x, x + w)), T.round(T.clamp(p[1], y, y + h))]);
    };
    $('.cv').append(d);
  }
  function presentHere(d3) {
    const me = { id: E.rec.uid, name: E.rec.name, sub: '', load: () => Promise.resolve(T.clone(E.doc)) },
      slot = r => ({ id: r.uid, name: r.name, sub: '', load: () => Promise.resolve(r.data) });
    let l = E.ro
      ? [me]
      : PL.open()
        ? PL.slides()
        : recs('board')
            .filter(r => !r.deleted && !r.tpl && (r.folder || null) === (E.rec.folder || null))
            .sort(byDate)
            .map(slot);
    let i = l.findIndex(x => x.id === me.id);
    if (i < 0) {
      l = [me, ...l];
      i = 0;
    } else l[i] = { ...l[i], load: me.load };
    present(
      l,
      i,
      d3 === true,
      E.ro
        ? null
        : {
            ok: it => !!E && it.id === E.rec.uid,
            open: (pid, k, pick) => {
              goFrame(k);
              orderSheet(
                E.doc.items.filter(x => x.id === pid),
                pick,
              );
            },
            aim: (pid, key) => {
              const a = T.ACTS[key],
                p = E.doc.items.find(x => x.id === pid);
              return a && (needsPlace(a) || (a.to === 'goal' && !T.goalFor(E.doc, p)))
                ? { text: AIM(key), label: a.l, place: a.k === 'carry' || a.k === 'run' }
                : null;
            },
            run: (pid, key, to) => (runOrder([pid], key, to) ? T.clone(E.doc) : null),
            cele: k => {
              E.doc.cele = k;
              commit();
              return T.clone(E.doc);
            },
          },
    );
  }
  function badge() {
    const o = $('.cv .fb:not(.yb)'),
      show = !E.ro && frames() > 1 && E.tool !== 'anim' && E.tool !== 'cmd';
    if (!show) {
      if (o) o.remove();
      return;
    }
    const b = o || document.createElement('button');
    b.type = 'button';
    b.className = 'fb';
    b.textContent = tr("kare_2", E.doc.fi + 1, frames());
    b.onclick = () => setTool('anim');
    if (!o) $('.cv').append(b);
  }

  function step(from, to) {
    stop();
    if (E.poly) {
      if (from === E.undo) {
        E.poly.p.pop();
        if (!E.poly.p.length) E.poly = null;
        bars();
        paint();
      }
      return;
    }
    if (!from.length) return;
    to.push(E.snap);
    E.snap = from.pop();
    const o = E.doc.pitch;
    E.doc = T.normalize(JSON.parse(E.snap));
    if (o.type !== E.doc.pitch.type || o.orient !== E.doc.pitch.orient) E.cam = { z: 1, x: 0, y: 0 };
    const ids = new Set(E.doc.items.map(i => i.id));
    E.sel = new Set([...E.sel].filter(i => ids.has(i)));
    cam();
    save();
    bars();
    paint();
    CL.poke();
  }
  const revert = () => {
    E.doc = T.normalize(JSON.parse(E.snap));
  };
  function save(extra) {
    // Yazmalar sıraya girer; beklerken gelen yeni hâl eskisinin yerine geçer.
    const e = E;
    if (e.ro || e.guest) return;
    e.extra = { ...e.extra, ...extra };
    if (e.queued) return;
    e.queued = true;
    e.chain = e.chain
      .then(async () => {
        e.queued = false;
        const x = e.extra;
        e.extra = null;
        const r = await ST.put(e.rec.uid, { data: JSON.parse(e.snap), ...x }, e.rec.lv);
        e.rec = r.rec;
        if (r.forked) toast(tr("tahta_baska_yerde_de_degisti_senin"));
        if (E === e) title();
      })
      .catch(() => toast(tr("cihaza_kaydedilemedi_telefonda_bos_yer_oldug")));
  }
  let listT = 0;
  ST.on(e => {
    if (e.status) return;
    if (e.conflict && (!E || E.rec.uid !== e.uid))
      toast(tr("bir_tahta_iki_pencerede_degismisti_ikisi"));
    if (E && !E.ro) {
      if (e.uid === E.rec.uid && (e.remote || e.conflict)) {
        const cur = S.items.get(E.rec.uid);
        if (e.conflict && e.copy) {
          const x = E;
          x.chain = x.chain.then(() => {
            if (x.rec.uid === e.uid) x.rec = e.copy;
          });
          toast(tr("tahta_baska_pencerede_de_degismis_senin"));
        } else if (cur && cur.lv !== E.rec.lv && !E.queued && !E.G && !E.poly) {
          const nd = T.normalize(T.clone(cur.data));
          T.setFrame(nd, E.doc.fi || 0);
          const s = JSON.stringify(nd);
          E.rec = cur;
          if (s !== E.snap) {
            stop();
            E.undo.push(E.snap);
            E.snap = s;
            E.redo = [];
            revert();
            E.sel.clear();
            cam();
            bars();
            paint();
            toast(tr("diger_penceredeki_son_hali_yuklendi"));
          }
        }
      }
      title();
    } else if (!E && SUB()) SUB().event(e);
    else if (!E && S.me && $('.ls') && e.sync) {
      clearTimeout(listT);
      listT = setTimeout(() => {
        if (!E && !SUB() && $('[data-list]')) fillList();
      }, 80);
    } // eşitlemede çok kayıt art arda gelir
    else if (!E && S.me && $('.ls')) {
      if (!$('[data-list]')) renderList();
      else fillList();
    }
  });

  // ---------- Çubuklar ----------
  function title() {
    const r = E.rec,
      n = $('.top .nm b');
    if (!n) return;
    n.textContent = r.name;
    const d = $('.top .dot');
    d.className = 'dot ' + window.bttSync.dot();
    d.hidden = E.ro || E.guest;
    d.title = stateText();
  }
  const TOOLS = [
    ['sel', tr("sec"), 'sel'],
    ['cmd', tr("km"), 'cmd'],
    ['draw', tr("ciz"), 'draw'],
    ['equip', tr("malzeme"), 'equip'],
    ['anim', tr("hareket"), 'anim'],
    ['form', tr("dizilis"), 'form'],
    ['squad', tr("kadro"), 'squad'],
    ['lens', tr("analiz"), 'lens'],
    ['pitch', tr("saha"), 'pitch'],
  ];
  function bars() {
    title();
    benchBar();
    const sb = $('.sb');
    ytBadge();
    if (!!$('.cv .t3') === (E.doc.pitch.type === 'photo')) tools3();
    if (E.ro) {
      timeline();
      return;
    }
    badge();
    $('[data-a=undo]').disabled = !E.undo.length && !E.poly;
    $('[data-a=redo]').disabled = !E.redo.length || !!E.poly;
    $('.tl').innerHTML = TOOLS.map(
      ([k, t, i]) =>
        `<button type="button" data-tool="${k}" class="${E.tool === k || (k === 'draw' && E.tool === 'erase') ? 'on' : ''}" aria-pressed="${E.tool === k}">${ic(i)}${t}</button>`,
    ).join('');
    const b = (k, i, t, c = '') =>
        `<button type="button" data-s="${k}" class="${c}">${i.startsWith('<') ? i : ic(i)}${t}</button>`,
      sel = selItems(),
      one = sel.length === 1 ? sel[0] : null;
    let h = '';
    steps();
    if (E.tool === 'anim') return timeline();
    if (E.tool === 'cmd') return cmdBar();
    if (E.tool === 'equip')
      h =
        Object.entries(T.EQUIP)
          .map(([k, t]) => b('e:' + k, k, t.label, pen.ek === k ? 'on' : ''))
          .join('') +
        (pen.ek === 'ball' ? '' : b('style', `<i class="sw" style="background:${eqColor(pen.ek)}"></i>`, tr("renk_2"), 'st'));
    else if (E.tool === 'draw' || E.tool === 'erase')
      h =
        (E.poly
          ? b('polyok', 'all', tr("bolgeyi_bitir"), 'on') + b('polyno', 'close', tr("uy_vazgec"))
          : b('erase', 'erase', tr("silgi"), E.tool === 'erase' ? 'on' : '') +
            Object.entries(T.DRAW)
              .map(([k, t]) => b('k:' + k, k, t, E.tool === 'draw' && pen.k === k ? 'on' : ''))
              .join('')) + b('style', `<i class="sw" style="background:${pen.color}"></i>`, tr("stil"), 'st');
    else if (E.tool === 'sel' && (sel.length || E.multi)) {
      const lk = sel.length && sel.every(i => i.lock),
        two = sel.length === 2 && sel.every(i => i.t === 'p') && sel[0].team === sel[1].team;
      h =
        (sel.some(i => i.t === 'p') && T.PITCH[E.doc.pitch.type] ? b('cmd', 'cmd', tr("km")) : '') +
        (sel.some(i => T.stepOf(E.doc, i)) ? b('still', 'erase', tr("hareketi_sil")) : '') +
        b('multi', 'multi', tr("coklu_sec"), E.multi ? 'on' : '') +
        (one && one.t === 'p'
          ? b('edit', 'edit', tr("duzenle_2")) + b('tobench', 'bench', tr("yedege_al"))
          : '') +
        (one && one.k === 'text' ? b('edit', 'edit', tr("yaziyi_degistir")) : '') +
        (sel.some(i => i.t === 'p') ? b('vest', 'vest', tr("yelek")) : '') +
        (sel.some(i => i.t === 's' || (i.t === 'e' && i.k !== 'ball')) ? b('style', 'draw', tr("stil")) : '') +
        (sel.some(i => i.t === 'p') ? b('link', 'link', sel.every(i => T.linkOf(E.doc, i.id)) ? tr("bag") : tr("bagla")) : '') +
        (sel.length === 2 && sel.every(i => i.t !== 's') && T.PITCH[E.doc.pitch.type].world !== 'photo'
          ? b('dist', 'dist', tr("mesafe"))
          : '') +
        (two ? b('swap', 'swap', tr("yer_degistir")) : '') +
        (sel.length > 1 ? b('align', 'align', tr("hizala")) : '') +
        (sel.length
          ? b('copy', 'copy', tr("kopyala")) +
            b('lock', lk ? 'unlock' : 'lock', lk ? tr("kilidi_ac") : tr("kilitle")) +
            b('del', 'del', tr("sil"), 'd')
          : '');
    }
    // Çubuk boşken de yerini korur: seçim yapınca saha kayıp parmağın altından kaçmasın.
    const x = sb.scrollLeft;
    sb.innerHTML = h || `<p>${tr("tasimak_icin_surukle_secenekler_icin_uzun")}</p>`;
    if (h) sb.scrollLeft = x;
  }
  function benchBar() {
    const n = $('.bn'),
      bs = E.doc.bench,
      all = [...bs.a.map((p, i) => ['a', i, p]), ...bs.b.map((p, i) => ['b', i, p])];
    n.hidden = !all.length;
    if (!all.length) {
      n.innerHTML = '';
      return;
    }
    const x = n.scrollLeft;
    n.innerHTML = `<small>${tr("yedek")}</small>${all
      .map(([t, i, p]) => {
        const c = E.doc.teams[t].color;
        return `<button type="button" class="bc" data-b="${t}:${i}"><i style="background:${c};color:${T.inkOn(c)}">${esc(p.no ?? '')}</i>${esc(p.name || tr("oyuncu_2"))}</button>`;
      })
      .join('')}`;
    n.scrollLeft = x;
    n.classList.toggle('fit', n.scrollWidth <= n.clientWidth + 1); // sığıyorsa çip her yöne sürüklenebilir
    if (!E.ro) $$('.bc', n).forEach(bindBench);
  }
  function setTool(k) {
    if (k === 'form') return formSheet();
    if (k === 'squad') return squadSheet();
    if (k === 'pitch') return pitchSheet();
    if (k === 'lens') return lensSheet();
    finishPoly(true);
    stop();
    E.ask = null;
    E.tool = k;
    if (k === 'cmd') {
      const s = selItems().filter(i => i.t === 'p');
      E.multi = false;
      E.sel = new Set(s.length === 1 ? [s[0].id] : []);
      hint('cmd', tr("km_ilk"));
    } else if (k !== 'sel') {
      E.sel.clear();
      E.multi = false;
    }
    if (k === 'equip') hint('equip', tr("malzemeyi_sec_sahada_istedigin_yere_dokun"));
    if (k === 'erase') hint('erase', tr("silmek_istedigin_cizimin_ya_da_malzemenin"));
    bars();
    paint();
  }
  const hinted = new Set();
  function hint(k, t) {
    if (hinted.has(k)) return;
    hinted.add(k);
    toast(t);
  }
  const eqColor = k => pen.ec[k] || T.EQUIP[k].color;
  function topAct(a) {
    if (a === 'back') return goBack();
    if (a === 'undo') return step(E.undo, E.redo);
    if (a === 'redo') return step(E.redo, E.undo);
    if (a === 'copyro')
      return copyRec(E.rec, { folder: null }).then(r => {
        openEditor(r);
        toast(tr("kopya_senin_tahtalarina_eklendi"));
      });
    if (a === 'share') {
      if (E.play) {
        stop();
        timelineIf();
        paint();
      }
      return OUT.boardMenu(E.rec, E.doc, {
        ro: E.ro,
        present: presentHere,
        d3: () => presentHere(true),
        match: m => {
          if (E.ro || !E) return;
          E.doc.match = m;
          commit();
        },
        play: !E.ro && !SUB() && (() => MD.fromBoard(E.doc)),
      });
    }
    if (E.ro) return;
    if (E.guest)
      return a === 'name'
        ? CL.info()
        : menu(E.rec.name, [
            ['live', tr("ct_baslik"), CL.info],
            ['task', tr("gorevler_kim_ne_yapacak"), () => jobsSheet()],
            ['copy', tr("ct_kopya"), () => copyRec({ ...E.rec, data: E.doc, folder: null }).then(() => toast(tr("kopya_olusturuldu")))],
            ['all', tr("hepsini_sec"), selectAll],
          ]);
    const rename = () => ask(tr("tahta_adi"), tr("ad"), E.rec.name, n => save({ name: n }));
    if (a === 'name') return rename();
    stop();
    menu(E.rec.name, [
      E.doc.pitch.type !== 'photo' && ['star', tr("gol_sevinci_3", T.CELES[T.celeOf(E.doc)][0]), celeSheet],
      ['task', tr("gorevler_kim_ne_yapacak"), () => jobsSheet()],
      E.rec.kind === 'board' &&
        E.doc.pitch.type !== 'photo' && ['quiz', tr("taktik_sorulari_takima_izlet_ve_sor"), () => GO.open({ rec: E.rec, doc: E.doc, commit })],
      E.rec.kind === 'board' && E.doc.pitch.type !== 'photo' && window.bttUye.enabled() && ['share', tr("od_menu"), () => OD.send({ rec: E.rec, doc: E.doc })],
      E.rec.kind === 'board' &&
        E.doc.pitch.type !== 'photo' &&
        window.bttUye.enabled() && ['live', CL.active(E) ? tr("ct_menu_acik") : tr("ct_menu"), () => (CL.active(E) ? CL.info() : CL.start(E))],
      ['mic', E.doc.voice ? tr("sesli_anlatim_var") : tr("sesli_anlatim_kaydet"), voiceMenu],
      ['flag', E.doc.sp ? tr("duran_top_defteri_2", T.SETPIECES[E.doc.sp]) : tr("duran_top_defterine_ekle"), setPieceSheet],
      ['text', tr("adini_degistir"), rename],
      ['copy', tr("kopyasini_cikar"), () => copyRec({ ...E.rec, data: E.doc }).then(() => toast(tr("kopya_olusturuldu")))],
      ['folder', tr("klasore_tasi"), () => moveSheet(E.rec, u => save({ folder: u }))],
      [
        'star',
        tr("sablon_olarak_sakla"),
        () =>
          copyRec({ ...E.rec, data: E.doc }, { name: E.rec.name, tpl: true, folder: null }).then(() =>
            toast(tr("sablonlara_eklendi")),
          ),
      ],
      [
        'info',
        tr("calisma_bilgileri_ve_notlar"),
        () =>
          PL.metaSheet(E.doc.meta, m => {
            if (m) E.doc.meta = m;
            else delete E.doc.meta;
            commit();
            toast(tr("bilgiler_kaydedildi"));
          }),
      ],
      ['video', 'YouTube videosu', () => OUT.yt(E.doc, commit)],
      E.rec.kind === 'board' && ['book', tr("kutuphaneye_ekle"), () => PL.publish({ ...E.rec, data: E.doc })],
      ['all', tr("hepsini_sec"), selectAll],
      [
        'clear',
        tr("cizimleri_temizle"),
        () => {
          E.doc.items = E.doc.items.filter(i => i.t !== 's' || i.lock);
          E.sel.clear();
          commit();
        },
      ],
      [
        'del',
        tr("tahtayi_sil"),
        async () => {
          const r = E.rec;
          await E.chain;
          goBack();
          trash(r);
        },
        true,
      ],
    ]);
  }
  const selectAll = () => {
    E.tool = 'sel';
    E.multi = true;
    E.sel = new Set(E.doc.items.filter(i => !i.lock && T.visible(E.doc, i)).map(i => i.id));
    bars();
    paint();
  };
  function subAct(a) {
    const s0 = selItems().filter(i => i.t === 'p');
    if (a.startsWith('k:')) {
      finishPoly(true);
      pen.k = a.slice(2);
      savePen();
      E.tool = 'draw';
      return bars();
    }
    if (a.startsWith('e:')) {
      pen.ek = a.slice(2);
      savePen();
      return bars();
    }
    if (a.startsWith('f:')) return goFrame(+a.slice(2));
    if (a === 'erase') return setTool('erase');
    if (a === 'cmd') return cmdFor(s0);
    if (a.startsWith('o:')) return askOrder(a.slice(2));
    if (a.startsWith('c:')) return cmdAct(a.slice(2));
    const s = selItems();
    ({
      still: () => stillSel(s),
      vest: () => vestSheet(s),
      play: playPause,
      fprev: () => goFrame((E.play ? Math.ceil(E.play.t) : E.doc.fi) - 1),
      fnext: () => goFrame((E.play ? Math.floor(E.play.t) : E.doc.fi) + 1),
      fmenu: () => {
        goFrame(E.play ? Math.floor(E.play.t) : E.doc.fi);
        frameMenu();
      },
      fdel: () => {
        goFrame(E.play ? Math.floor(E.play.t) : E.doc.fi);
        delFrame();
      },
      spd: () => {
        pen.sp = { 0.5: 1, 1: 2, 2: 0.5 }[pen.sp] || 1;
        savePen();
        timeline();
      },
      loop: () => {
        pen.loop = pen.loop ? 0 : 1;
        savePen();
        timeline();
      },
      fadd: () => {
        goFrame(E.play ? Math.floor(E.play.t) : E.doc.fi || 0);
        if (!T.addFrame(E.doc)) return toast(tr("en_cok_kare_olur", T.MAX_FRAMES));
        commit();
        hint('fr', tr("simdi_oyunculari_ve_topu_yeni_yerlerine"));
      },
      style: styleSheet,
      polyok: () => finishPoly(),
      polyno: () => finishPoly(true),
      multi: () => {
        E.multi = !E.multi;
        if (!E.multi) E.sel.clear();
        bars();
        paint();
      },
      edit: () => editItem(s[0]),
      swap: () => {
        swap(s[0], s[1]);
        commit();
      },
      align: alignSheet,
      dist: () => {
        const it = { id: T.iid(), t: 's', k: 'dist', p: s.map(i => [i.x, i.y]), pin: s.map(i => i.id), color: '#FFFFFF', w: 2 };
        E.doc.items.push(it);
        commit();
        toast(tr("mesafe_eklendi_oyuncularla_birlikte_degisir", LN.metre(Math.hypot(s[0].x - s[1].x, s[0].y - s[1].y))));
      },
      link: () => linkUp(s),
      copy: () => dup(s),
      lock: () => {
        const l = !s.every(i => i.lock);
        s.forEach(i => {
          i.lock = l;
        });
        commit();
        toast(l ? tr("kilitlendi_yanlislikla_kaymaz") : tr("kilit_acildi"));
      },
      del: () => remove(s),
      tobench: () => toBench(s[0]),
    })[a]();
  }
  // ---------- Oyuncuya komut ----------
  /** Komut penceresi. Birden çok oyuncuda yalnız hedef istemeyen topsuz komutlar çıkar. */
  function orderSheet(ps, pick) {
    const k = E.doc.fi || 0,
      one = ps.length === 1 ? ps[0] : null,
      cur = one && one.ac && one.ac[k],
      gr = one ? (one.gk ? ['el', 'ayak', 'top', 'bos'] : ['ayak', 'top', 'bos', 'el']) : ['bos'],
      name = one ? one.name || `${tr("oyuncu_2")} ` + (one.no ?? '') : tr("oyuncu", ps.length);
    const s = sheet(
      name + ': komut',
      `<p class="note">${tr("komut_adim_oynarken_yapilir_3d_de", k + 1)}${cur ? ` <b>${tr("iptal_icin_sari_komuta_yeniden_bas")}</b>` : ''}</p>${ps.some(p => p.ac && p.ac[k]) ? `<button type="button" class="mi d" data-o="">${ic('del')}<span>${tr("komutu_kaldir", cur && T.ACTS[cur] ? ': ' + T.ACTS[cur].l : '')}</span></button>` : ''}${gr
        .map(
          g =>
            `<h4>${T.ACT_GROUPS[g]}</h4><div class="og">${Object.entries(T.ACTS)
              .filter(([key, a]) => a.g === g && (one ? key !== 'don' || !!k : !a.to))
              .map(([key, a]) => `<button type="button" class="${key === cur ? 'on' : ''}" data-o="${key}">${a.l}</button>`)
              .join('')}</div>`,
        )
        .join('')}`,
    );
    on(s, 'o', key => {
      closeSheet();
      if (key && key !== cur) return pick(key);
      const l = cur && T.ACTS[cur] ? T.ACTS[cur].l : tr("km");
      pick(null);
      toast(`${l}: iptal edildi.`, SHOW ? '' : tr("geri_al"), () => {
        if (E && !SHOW) step(E.undo, E.redo);
      });
    });
  }
  const needsPlace = a => a.to === 'any' || a.to === 'opp',
    AIM = key => {
      const a = T.ACTS[key];
      return a.to === 'opp'
        ? tr("kimi_rakibe_dokun")
        : a.to === 'goal'
          ? tr("nereye_topun_gidecegi_yere_dokun")
          : a.k === 'carry' || a.k === 'run'
            ? tr("nereye_sahada_gidecegi_yere_dokun")
            : tr("kime_oyuncuya_ya_da_bos_yere");
    };
  /** Seçili oyunculara komut: tek oyuncuda komut moduna geçer, birden çoksa hepsine birlikte verilir. */
  function cmdFor(ps) {
    if (E.doc.pitch.type === 'photo') return toast(tr("fotograf_ustunde_komut_verilmez"));
    if (ps.length < 2) return setTool('cmd');
    if (E.play) goFrame(Math.floor(E.play.t));
    orderSheet(ps, key => {
      if (
        runOrder(
          ps.map(p => p.id),
          key,
          null,
        ) &&
        key
      )
        toast(tr("oyuncuya_komut_verildi", ps.length, T.ACTS[key].l));
    });
  }
  /** Komutu tahtaya işler. Dönen: oldu mu. */
  function runOrder(ids, key, to) {
    let r = null;
    for (const id of ids) {
      r = T.command(E.doc, id, key, to);
      if (r.err) break;
    }
    if (r.err) {
      revert();
      T.setFrame(E.doc, E.doc.fi || 0);
      toast(
        r.err === 'max'
          ? tr("en_cok_kare_olur_komut_vermek", T.MAX_FRAMES)
          : tr("bu_komut_icin_baska_bir_yere"),
      );
      bars();
      paint();
      return false;
    }
    commit();
    return true;
  }
  // ---------- Oyuncuları bağlama ----------
  function linkUp(s) {
    const ps = s.filter(i => i.t === 'p'),
      ls = new Set(ps.map(i => T.linkOf(E.doc, i.id))),
      only = ls.size === 1 && [...ls][0];
    if (only) return linkSheet(only);
    if (ps.length < 2) {
      E.multi = true;
      bars();
      return toast(tr("baglanacak_oteki_oyunculara_da_dokun_sonra"));
    }
    // Bağlı bir oyuncu seçiliyse yeni oyuncular o bağa katılır.
    const l = T.link(
      E.doc,
      T.movers(E.doc, ps).filter(i => i.t === 'p'),
    );
    E.multi = false;
    E.sel = new Set(l.ids);
    commit();
    toast(tr("oyuncu_baglandi_birini_surukleyince_hepsi_bi", l.ids.length));
  }
  function linkSheet(l) {
    const get = () => E.doc.links.find(x => x.id === l.id),
      s = sheet(
        tr("oyuncu_bagli", l.ids.length),
        `<h4>${tr("birlikte_hareket")}</h4>${seg(
          'mv',
          [
            [1, tr("birlikte")],
            [0, tr("ayri_ayri")],
          ],
          l.move,
        )}<p class="note">${l.move ? tr("birini_surukleyince_hepsi_birlikte_kayar") : tr("oyuncular_ayri_ayri_oynar_aradaki_cizgi")}</p>${l.ids.length > 2
            ? `<h4>${tr("cizgi")}</h4>${seg(
                'lp',
                [
                  [0, tr("hat_ucu_acik")],
                  [1, tr("kapali_sekil")],
                ],
                l.loop,
              )}`
            : ''}<button type="button" class="mi d" data-un>${ic('del')}<span>${tr("bagi_coz")}</span></button>`,
      );
    on(s, 'mv', v => {
      get().move = +v;
      commit();
      linkSheet(get());
    });
    on(s, 'lp', v => {
      get().loop = +v;
      commit();
      linkSheet(get());
    });
    $('[data-un]', s).onclick = () => {
      E.doc.links = E.doc.links.filter(x => x.id !== l.id);
      closeSheet();
      commit();
      toast(tr("bag_cozuldu"));
    };
  }
  // ---------- Komutlar ----------
  /* Komut, açık karedeki yerlerden başlar ve sonraki adımda oynar. Oyuncuya dokun + komut seç + hedef; kısa yolu oyuncudan sürüklemek. */
  const players = t => E.doc.items.filter(i => i.t === 'p' && (!t || i.team === t)),
    nameOf = i => [i.no, i.name].filter(x => x !== null && x !== undefined && x !== '').join(' ');
  /** Çubukta ilk görünen komutlar: [top ondayken, topsuzken]; kalanı “Tümü”nde. */
  const SHORT = {
      p: [
        ['kos', 'depar', 'pres', 'tut', 'kontrol', 'kafa', 'kay', 'blok', 'iste', 'don'],
        ['pas', 'sut', 'sur', 'calim', 'orta', 'hava', 'plase', 'topuk', 'sakla', 'kos'],
      ],
      gk: [
        ['uc', 'yakala', 'zipal', 'egil', 'yumruk', 'kos', 'don'],
        ['elat', 'yuvarla', 'degaj', 'pas', 'koy', 'sur'],
      ],
    },
    CI = {
      pas: 'pass',
      topuk: 'pass',
      elat: 'pass',
      yuvarla: 'pass',
      hava: 'cross',
      orta: 'cross',
      degaj: 'cross',
      uzak: 'cross',
      sut: 'shoot',
      plase: 'shoot',
      kafa: 'header',
      kafapas: 'header',
      sur: 'dribble',
      calim: 'dribble',
      depar: 'sprint',
      pres: 'press',
      kay: 'press',
      tut: 'mark',
      don: 'restore',
      kontrol: 'ball',
      sakla: 'ball',
      koy: 'ball',
      uc: 'save',
      yakala: 'save',
      zipal: 'save',
      egil: 'save',
      yumruk: 'save',
      blok: 'lock',
      iste: 'live',
    };
  function cmdBar() {
    const sb = $('.sb'),
      s = selItems(),
      it = s.length === 1 && s[0].t === 'p' ? s[0] : null,
      f = E.doc.fi || 0,
      b = (k, i, t, c = '') => `<button type="button" data-s="${k}" class="${c}">${ic(i)}${t}</button>`;
    steps();
    let h = '';
    if (E.ask) {
      const K = T.ACTS[E.ask.k];
      h = `<p class="w"><b>${K.l}.</b> ${AIM(E.ask.k)}</p>${b('c:no', 'close', tr("uy_vazgec"), 'st')}`;
    } else if (it) {
      const o = T.orderAt(E.doc, f, it.id),
        has = !!T.ballOf(E.doc, it.id, f),
        l = [...new Set([...(o ? [o.k] : []), ...(it.gk ? SHORT.gk : SHORT.p)[has ? 1 : 0]])].filter(k => k !== 'don' || f);
      h =
        (o ? b('c:del', 'del', tr("km_kaldir"), 'd') + b('c:note', 'note', tr("km_not")) : '') +
        l.map(k => b('o:' + k, CI[k] || 'run', T.ACTS[k].l, o && o.k === k ? 'on' : '')).join('') +
        b('c:all', 'list', tr("tumu"), 'st');
    } else
      h =
        `${(b('c:team', 'team', tr("km_takim")) +
        b('c:plays', 'book', tr("km_hazir")) +
        b('c:list', 'list', tr("km_liste")))}<p class="w">${tr("km_oyuncu_sec")}</p>`;
    const key = (it ? it.id : '') + !!E.ask,
      x = sb.dataset.key === key ? sb.scrollLeft : 0;
    sb.innerHTML = h;
    sb.dataset.key = key;
    sb.scrollLeft = x;
  }
  /** Adım çubuğu: sahanın üstünde durur. */
  function steps() {
    let o = $('.cv .stp');
    if (E.tool !== 'cmd') {
      if (o) o.remove();
      return;
    }
    const n = frames(),
      f = E.play ? Math.min(Math.floor(E.play.t), n - 2) : E.doc.fi || 0,
      on = E.play && E.play.on,
      b = (k, i, t, dis) => `<button type="button" data-s="${k}" aria-label="${t}" ${dis ? 'disabled' : ''}>${ic(i)}</button>`;
    if (!o) {
      o = document.createElement('div');
      o.className = 'stp';
      $('.cv').append(o);
      onTap(o, '[data-s]', x => subAct(x.dataset.s));
    }
    o.innerHTML =
      b('fprev', 'prev', tr("km_adim_geri"), !f) +
      `<b>${f && f === n - 1 ? tr("km_adim_yeni") : tr("km_adim", f + 1, Math.max(n - 1, 1))}</b>` +
      b('fnext', 'next', tr("km_adim_ileri"), f >= n - 1) +
      b('play', on ? 'pause' : 'play', on ? tr("durdur") : tr("km_adim_oynat"), n < 2);
  }
  /** Komutu açık adıma yazar; oyuncunun notu korunur. */
  function putOrder(o) {
    E.ask = null;
    const f = E.doc.fi || 0,
      old = T.orderAt(E.doc, f, o.id);
    if (T.needsBall(o.k) && !hasBall(o)) return;
    const r = T.giveOrders(E.doc, [o]);
    if (r.err) {
      revert();
      T.setFrame(E.doc, f);
      bars();
      paint();
      return toast(r.err === 'max' ? tr("en_cok_kare_olur", T.MAX_FRAMES) : tr("bu_komut_icin_baska_bir_yere"));
    }
    if (old && old.n) T.setNote(E.doc, f, o.id, old.n);
    commit();
    bars();
    paint();
  }
  /** Top bu oyuncuda mı? Tahtada top yoksa ayağına konur; başkasındaysa sorulur. */
  function hasBall(o) {
    const f = E.doc.fi || 0;
    if (T.ballOf(E.doc, o.id, f)) return true;
    if (!E.doc.items.some(i => i.t === 'e' && i.k === 'ball')) {
      T.giveBall(E.doc, o.id);
      return true;
    }
    const it = E.doc.items.find(i => i.id === o.id);
    // Önceki adımda bu oyuncuya gelen top (vole, kafa) ya da havada geçen top için sormaya gerek yok.
    if (T.ACTS[o.k].h > 0.6 && !T.ACTS[o.k].hand && f) return true;
    bars();
    paint();
    toast(tr("km_top_yok", nameOf(it)), tr("km_top_ona"), () => {
      if (!E) return;
      T.giveBall(E.doc, o.id);
      commit();
      o.to || o.tg ? putOrder(o) : askOrder(o.k);
    });
    return false;
  }
  function askOrder(k) {
    const it = selItems()[0];
    if (!it) return;
    stop();
    const K = T.ACTS[k],
      f = E.doc.fi || 0,
      cur = T.orderAt(E.doc, f, it.id),
      o = { id: it.id, k };
    if (cur && cur.k === k) return cmdAct('del');
    if (T.needsBall(k) && !hasBall(o)) return;
    if (!needsPlace(K) && !(K.to === 'goal' && !T.goalFor(E.doc, it))) return putOrder(o);
    if (K.to === 'opp' && !players(it.team === 'a' ? 'b' : 'a').length)
      return toast(tr("km_rakip_yok"));
    E.ask = { k, id: it.id };
    bars();
    paint();
  }
  function aimAt(p) {
    const { k, id } = E.ask,
      K = T.ACTS[k],
      me = E.doc.items.find(i => i.id === id),
      x = pickAt(p, 'p'),
      to = inField(T.fromV(E.view, ...p));
    if (!me) {
      E.ask = null;
      return bars();
    }
    if (K.to === 'opp') return x && x.team !== me.team ? putOrder({ id, k, tg: x.id }) : toast(`${K.l}: hangi rakip? Rakibe dokun`);
    if (K.k === 'kick' && x && x.id !== id) return putOrder({ id, k, tg: x.id });
    putOrder({ id, k, to });
  }
  const inField = q => {
    const [x, y, w, h] = T.area(E.doc),
      m = h * 0.035;
    return [T.round(T.clamp(q[0], x - m, x + w + m)), T.round(T.clamp(q[1], y - m, y + h + m))];
  };
  /** Oyuncudan sürükleyince: top ondaysa arkadaşa pas, kaleye şut, boşluğa top sürme; değilse rakibe pres, boşluğa koşu. */
  function quick(G) {
    const it = G.it,
      x = pickAt(G.p, 'p'),
      to = inField(T.fromV(E.view, ...G.p)),
      o = { id: it.id },
      g = T.goalFor(E.doc, it);
    if (T.ballOf(E.doc, it.id, E.doc.fi || 0)) {
      if (x && x !== it && x.team === it.team) return { ...o, k: 'pas', tg: x.id };
      if (g && Math.abs(to[0] - g[0]) < 3 && Math.abs(to[1] - g[1]) < g[2] * 1.4)
        return {
          ...o,
          k: 'sut',
          to: [T.round(g[0] + g[3] * g[2] * 0.22), T.round(T.clamp(to[1], g[1] - g[2] * 0.8, g[1] + g[2] * 0.8))],
        };
      return { ...o, k: 'sur', to };
    }
    return x && x !== it && x.team !== it.team ? { ...o, k: 'pres', tg: x.id } : { ...o, k: 'kos', to };
  }
  function cmdAct(a) {
    const it = selItems()[0],
      f = E.doc.fi || 0;
    if (a === 'no') {
      E.ask = null;
      bars();
      return paint();
    }
    if (a === 'all')
      return orderSheet([it], key => (key ? askOrder(key) : runOrder([it.id], null, null)));
    if (a === 'team') return teamSheetCmd();
    if (a === 'list') return orderList();
    if (a === 'plays') return playsSheet(E.rec.folder || null, r => swapTo(r));
    if (a === 'del') {
      T.cancelOrder(E.doc, f, it.id);
      commit();
      return toast(tr("km_hepsi_silindi"));
    }
    if (a === 'note') {
      const o = T.orderAt(E.doc, f, it.id);
      ask(
        tr("km_not_ekle"),
        tr("km_not_ornek"),
        o.n || '',
        v => {
          if (!T.orderAt(E.doc, f, it.id)) return;
          T.setNote(E.doc, f, it.id, v);
          commit();
        },
        { max: 60, empty: true },
      );
    }
  }
  const TC = {
    up: 'up',
    down: 'down',
    left: 'back',
    right: 'open',
    narrow: 'align',
    wide: 'swap',
    press: 'press',
    mark: 'mark',
    home: 'restore',
  };
  function teamSheetCmd() {
    stop();
    const s = sheet(
      tr("km_takim"),
      `${seg(
        't',
        [
          ['a', TEAM.a],
          ['b', TEAM.b],
        ],
        F.team,
      )}<div class="kg">${Object.entries(T.TEAMS)
        .map(([k, t]) => `<button type="button" data-tc="${k}">${ic(TC[k])}${t}</button>`)
        .join('')}</div>`,
    );
    on(s, 't', v => {
      F.team = v;
      teamSheetCmd();
    });
    on(s, 'tc', k => {
      const l = T.teamOrders(E.doc, F.team, k);
      closeSheet();
      if (l === null) return toast(tr("km_pres_top"));
      if (!l.length)
        return toast(
          players(F.team).length ? tr("km_rakip_yok") : tr("km_takim_yok"),
        );
      const r = T.giveOrders(E.doc, l);
      if (r.err) {
        revert();
        return toast(tr("en_cok_kare_olur", T.MAX_FRAMES));
      }
      E.sel.clear();
      commit();
      toast(`${T.TEAMS[k]}: ${l.length} oyuncuya komut verildi`);
    });
  }
  function orderList() {
    const l = (E.doc.frames || []).map((f, k) => [k + 1, T.ordersOf(E.doc, k)]).filter(x => x[1].length),
      s = sheet(
        tr("km_liste"),
        l.length
          ? `<p class="note">${tr("km_liste_notu")}</p>${l.map(([k, c]) => `<h4>${tr("km_adim", k, frames() - 1)}</h4>${c.map(o => `<div class="pl"><button type="button" class="n" data-og="${k}:${o.id}"><b>${esc(T.orderText(E.doc, o, k - 1))}</b></button>${E.ro ? '' : `<button type="button" class="ib" data-od="${k}:${o.id}" aria-label="${tr("km_kaldir")}">${ic('del')}</button>`}</div>`).join('')}`).join('')}`
          : `<p class="note">${tr("km_liste_bos")}</p>`,
      ),
      at = v => {
        const i = v.indexOf(':');
        return [+v.slice(0, i), v.slice(i + 1)];
      };
    on(s, 'od', v => {
      const [k, id] = at(v);
      T.cancelOrder(E.doc, k - 1, id);
      commit();
      orderList();
    });
    on(s, 'og', v => {
      const [k, id] = at(v);
      closeSheet();
      goFrame(k - 1);
      E.sel = new Set([id]);
      bars();
      paint();
    });
  }
  /** Hazır idman ve maç hareketleri; seçilen, yeni tahta olarak açılır. */
  function playsSheet(folder, done) {
    const s = sheet(
      tr("hz_ac"),
      `<p class="note">${tr("hz_notu")}</p>${[
        ['idman', tr("hz_idman")],
        ['mac', tr("hz_mac")],
        ['duran', tr("duran_top")],
      ]
        .map(
          ([c, t]) =>
            `<h4>${t}</h4>${T.READY.filter(p => p.cat === c)
              .map(
                p =>
                  `<button type="button" class="mi" data-hp="${p.k}"><canvas class="mt"></canvas><span>${esc(p.name)}<br><small>${esc(p.sub)}</small></span></button>`,
              )
              .join('')}`,
        )
        .join('')}`,
    );
    $$('[data-hp]', s).forEach(b => {
      const p = T.READY.find(x => x.k === b.dataset.hp);
      thumb($('canvas', b), p.make());
      b.onclick = async () => {
        closeSheet();
        try {
          done(await ST.create({ name: p.name, folder, data: p.make() }));
        } catch (e) {
          fail(e);
        }
      };
    });
  }
  /** Açık tahtadan başka tahtaya geçer. */
  function swapTo(r) {
    const e = E;
    stop();
    finishPoly(true);
    e.chain.then(() => {
      if (E !== e) return;
      CL.leave(E);
      E.ro_.disconnect();
      leave3();
      openEditor(r);
      setTool('cmd');
    });
  }

  // ---------- 3D'de çalışma ----------
  /* 3D sahne düz tahtanın altındaki ayrı bir tuvaldedir; üstteki saydam tuval dokunmayı alır, seçimi ve tutamaçları çizer. Bütün araçlar aynı kalır. */
  function pickAt(p, only) {
    if (!E.d3) return T.hit(E.g, E.doc, E.view, p, only);
    const x = only === 's' ? null : E.d3.pick(p, only);
    if (x || only === 'p') return x;
    const m = E.d3.pick(p);
    if (only === 's' && m && m.t === 'e') return m;
    return T.hit(E.g, { ...E.doc, items: E.doc.items.filter(i => i.t === 's') }, E.view, p);
  }
  const eyeId = () => {
    const s = selItems();
    return s.length === 1 && s[0].t === 'p' ? s[0].id : null;
  };
  function over3() {
    if (!E || !E.d3) return;
    const g = E.g,
      w = (E.view = E.d3.lens()),
      d = E.play ? E.play.pl.doc : E.doc;
    g.setTransform(E.k, 0, 0, E.k, 0, 0);
    g.clearRect(0, 0, E.W, E.H);
    if (E.play) return;
    if (E.tool === 'anim') trails(g, d, w);
    if (E.G && E.G.dirty) {
      const s = E.G.it && E.G.it.t === 's' ? [E.G.it] : selItems().filter(i => i.t === 's');
      for (const i of s) T.drawShape(g, d, i, w);
    }
    over(g, d, w);
  }
  async function enter3() {
    if (!E || E.d3 || E.wait3) return;
    if (E.doc.pitch.type === 'photo') return toast(tr("u3_foto"));
    const e = E;
    e.wait3 = true;
    tools3();
    let K;
    try {
      K = await SH.load3();
    } catch (_) {
      if (E === e) {
        e.wait3 = false;
        tools3();
        toast(tr("3d_gorunumu_acilamadi_yeniden_dene"));
      }
      return;
    }
    e.wait3 = false;
    if (E !== e) return;
    const c = document.createElement('canvas');
    c.className = 'c3';
    e.cv.before(c);
    try {
      const api = K.create(c, {
        edit: true,
        players: photo,
        after: over3,
        onLost: () => {
          if (E !== e) return;
          leave3();
          tools3();
          toast(tr("telefonun_bellegi_yetmedigi_icin_duz_gorunum"));
        },
      });
      e.d3 = api;
      e.c3 = c;
      api.size(e.W, e.H);
      api.set(E.play ? E.play.pl.doc : e.doc);
      e.v3 = e.W > e.H ? 'side' : 'goal';
      api.view(e.v3);
      $('.ed').classList.add('is3');
      pen.d3 = 1;
      savePen();
      hint('d3', tr("u3_ipucu"));
    } catch (_) {
      if (e.d3) leave3();
      else c.remove();
      toast(tr("bu_cihaz_3d_gorunumu_desteklemiyor"));
    }
    cam();
    tools3();
    paint();
  }
  /** 3D'yi kapatır; tahta düz görünümde kaldığı yerden sürer. */
  function leave3() {
    if (!E || !E.d3) return;
    const a = E.d3;
    E.d3 = null;
    a.dispose();
    E.c3.remove();
    const r = $('.ed');
    if (r) r.classList.remove('is3');
    E.view = T.makeView(E.doc, E.W, E.H, E.cam);
  }
  function tools3() {
    if (!E) return;
    let o = $('.cv .t3');
    if (E.doc.pitch.type === 'photo') {
      if (o) o.remove();
      return;
    }
    if (!o) {
      o = document.createElement('div');
      o.className = 't3';
      $('.cv').append(o);
      onTap(o, '[data-v]', b => {
        const v = b.dataset.v;
        if (v === 'on') {
          if (E.d3) {
            leave3();
            pen.d3 = 0;
            savePen();
            cam();
            tools3();
            paint();
          } else enter3();
          return;
        }
        if (E.d3 && E.d3.view(v, true, eyeId())) {
          E.v3 = v;
          tools3();
        }
      });
    }
    o.innerHTML = `<button type="button" class="t0 ${E.d3 ? 'on' : ''}" data-v="on" aria-pressed="${!!E.d3}" aria-label="${E.d3 ? tr("u3_kapat") : tr("u3_ac")}" ${E.wait3 ? 'disabled' : ''}>${ic('cube')}${E.wait3 ? tr("u3_aciliyor") : '3D'}</button>${
      E.d3
        ? `<div>${Object.entries(window.btt3d.VIEWS)
            .map(([k, v]) => `<button type="button" data-v="${k}" class="${E.v3 === k ? 'on' : ''}">${v.label}</button>`)
            .join('')}</div>`
        : ''
    }`;
  }
  // ---------- Öğe işlemleri ----------
  function remove(s) {
    const d = s.filter(i => !i.lock);
    if (!d.length) return toast(tr("kilitli_oge_silinmez_once_kilidini_ac"));
    const x = new Set(d.map(i => i.id));
    E.doc.items = E.doc.items.filter(i => !x.has(i.id));
    E.sel.clear();
    commit();
  }
  function add(items, off) {
    const c = T.clone(items).map(i => ({ ...i, id: T.iid(), lock: false }));
    if (off)
      c.forEach(i => {
        T.move(i, off[0], off[1]);
        if (i.tr) i.tr = i.tr.map(q => q.map((v, k) => (k === 2 ? v : T.round(v + off[k % 3 ? 1 : 0]))));
      });
    c.forEach(i => {
      if (i.t === 'p') {
        i.pid = null;
        i.photo = null;
      }
    });
    E.doc.items.push(...c);
    E.sel = new Set(c.map(i => i.id));
    E.tool = 'sel';
    commit();
  }
  function dup(s) {
    clip = T.clone(s).map(i => {
      delete i.tr;
      delete i.fr;
      delete i.ac;
      return i;
    });
    const r = T.radius(E.doc) * 2;
    add(s, T.clampMove(E.doc, s, -r, r));
    toast(tr("kopyalandi_baska_tahtada_bos_yere_uzun"));
  }
  const ID = ['no', 'an', 'name', 'pid', 'photo'];
  const tidy = p => {
    if (!p.an) delete p.an;
  };
  function swap(a, b) {
    for (const k of ID) [a[k], b[k]] = [b[k], a[k]];
    tidy(a);
    tidy(b);
  }
  function toBench(it) {
    if (it.lock) return toast(tr("oyuncu_kilitli"));
    if (it.name) E.doc.bench[it.team].push(T.person(it));
    const role = it.role,
      gk = it.gk;
    if (it.name) Object.assign(it, { name: '', pid: null, photo: null, role, gk });
    else E.doc.items = E.doc.items.filter(i => i !== it);
    commit();
  }
  const isOn = pid => ({
    field: E.doc.items.find(i => i.t === 'p' && i.pid === pid),
    bench: E.doc.bench.a.findIndex(p => p.pid === pid),
  });
  const field = t => E.doc.items.filter(i => i.t === 'p' && i.team === t);
  function addPlayer(team, at, gk) {
    const used = new Set(field(team).map(p => Number(p.no)));
    let n = 1;
    while (used.has(n)) n++;
    const [cx, cy, w, h] = T.area(E.doc),
      p = at || [cx + w / 2, cy + h / 2];
    const it = {
      id: T.iid(),
      t: 'p',
      team,
      gk: !!gk,
      role: gk ? 'GK' : null,
      no: n,
      name: '',
      pid: null,
      photo: null,
      x: T.round(p[0]),
      y: T.round(p[1]),
      dir: null,
    };
    E.doc.items.push(it);
    E.tool = 'sel';
    E.sel = new Set([it.id]);
    commit();
  }
  function finishPoly(cancel) {
    if (!E || !E.poly) return;
    const p = E.poly;
    E.poly = null;
    if (p.p.length > 2) {
      E.doc.items.push(p);
      commit();
    } else if (!cancel) toast(tr("bolge_icin_en_az_uc_koseye"));
    bars();
    paint();
  }
  function vestSheet(its) {
    its = its.filter(i => i.t === 'p');
    const s = sheet(
        tr("yelek_rengi"),
        `<p class="note">${tr("yelek_forma_renginin_ustune_gecer_gruplari")}</p>${swatches(T.TEAM_COLORS, its[0].vest, 'c')}<p><button type="button" class="btn g" data-no>${tr("yelegi_cikar")}</button></p>`,
      ),
      set = v => {
        its.forEach(i => {
          if (v) i.vest = v;
          else delete i.vest;
        });
        closeSheet();
        commit();
      };
    on(s, 'c', set);
    $('[data-no]', s).onclick = () => set(null);
  }
  function editItem(it) {
    if (it.t === 'p') return playerSheet(it);
    if (it.k === 'text')
      ask(
        tr("yaziyi_degistir"),
        tr("yazi"),
        it.text,
        v => {
          it.text = v;
          commit();
        },
        { area: true, max: 200 },
      );
  }

  // ---------- Dokunma ----------
  function bind(c) {
    const pos = e => {
      const b = c.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    c.oncontextmenu = e => e.preventDefault();
    c.onpointerdown = e => {
      if (e.pointerType === 'mouse' && e.button) return;
      e.preventDefault();
      try {
        c.setPointerCapture(e.pointerId);
      } catch (_) {}
      E.ptr.set(e.pointerId, pos(e));
      if (E.ptr.size === 1) begin(pos(e));
      else if (E.ptr.size === 2) pinch();
    };
    c.onpointermove = e => {
      if (!E || !E.ptr.has(e.pointerId)) return;
      E.ptr.set(e.pointerId, pos(e));
      if (E.G && E.G.type === 'pinch') return pinchMove();
      if (E.G && E.ptr.size === 1) {
        const l = e.getCoalescedEvents && E.G.type === 'free' ? e.getCoalescedEvents() : null;
        if (l && l.length > 1) l.forEach(x => moveTo(pos(x)));
        else moveTo(pos(e));
      }
    };
    c.onpointerup = e => {
      if (!E || !E.ptr.has(e.pointerId)) return;
      E.ptr.delete(e.pointerId);
      if (E.G && E.G.type === 'pinch') {
        if (!E.ptr.size) E.G = null;
        return;
      }
      if (E.G) end(pos(e));
    };
    c.onpointercancel = e => {
      if (!E) return;
      E.ptr.delete(e.pointerId);
      if (E.G && E.G.type !== 'pinch') cancel();
      if (!E.ptr.size) E.G = null;
    };
    c.onwheel = e => {
      e.preventDefault();
      if (E.d3) return E.d3.pinch(Math.exp(e.deltaY * 0.001), 0, 0);
      zoomAt(pos(e), E.cam.z * Math.exp(-e.deltaY * 0.0015));
    };
  }
  function cancel() {
    clearTimeout(E.G.lp);
    if (E.G.dirty) {
      const ids = E.sel;
      revert();
      E.sel = ids;
    }
    E.G = null;
    paint();
  }
  function pinch() {
    if (E.G) cancel();
    const [a, b] = [...E.ptr.values()];
    E.G = { type: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z: E.cam.z };
  }
  function zoomAt(p, z, from) {
    // p noktasının altındaki saha yeri sabit kalır.
    const c = E.cam,
      k = T.clamp(z, 1, 5),
      f = from || p,
      r = k / c.z;
    c.x = p[0] - E.W / 2 - (f[0] - E.W / 2 - c.x) * r;
    c.y = p[1] - E.H / 2 - (f[1] - E.H / 2 - c.y) * r;
    c.z = k;
    cam();
    paint();
  }
  function pinchMove() {
    if (E.ptr.size < 2) return;
    const [a, b] = [...E.ptr.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]),
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      G = E.G;
    if (E.d3) E.d3.pinch(G.d / (d || 1), m[0] - G.m[0], m[1] - G.m[1]);
    else zoomAt(m, (E.cam.z * d) / G.d, G.m);
    G.d = d || 1;
    G.m = m;
  }

  function begin(p) {
    if (E.d3 && (E.play || E.ro)) {
      E.G = { p0: p, p, moved: false, type: 'orbit' };
      return;
    } // 3D'de oynarken de saha döndürülür
    if (E.play) {
      const k = Math.round(E.play.t);
      goFrame(k);
      E.G = { p0: p, p, moved: false, type: E.ro ? 'pan' : 'none' };
      return;
    }
    const w = E.view,
      G = (E.G = { p0: p, p, moved: false, type: 'none' }),
      wp = T.fromV(w, ...p);
    if (E.ro) {
      G.type = 'pan';
      return;
    }
    if (E.tool === 'draw') {
      if (pen.k === 'poly' || pen.k === 'text') {
        G.type = 'tap';
        return;
      }
      const q = wp.map(T.round);
      G.type = pen.k === 'free' ? 'free' : 'shape';
      G.it = {
        id: T.iid(),
        t: 's',
        k: pen.k,
        p: pen.k === 'free' ? [q] : [q, q],
        color: pen.color,
        w: pen.w,
        ...(['circle', 'rect'].includes(pen.k) ? { fill: pen.fill } : {}),
      };
      return;
    }
    if (E.tool === 'erase') {
      G.type = 'erase';
      eraseAt(p);
      return;
    }
    if (E.tool === 'cmd') {
      const it = pickAt(p, 'p');
      G.it = it;
      G.w0 = wp;
      G.type = it && !E.ask ? 'order' : 'empty';
      if (it && !E.ask)
        G.lp = setTimeout(() => {
          if (E && E.G === G && !G.moved) {
            E.G = null;
            if (navigator.vibrate) navigator.vibrate(12);
            longPress(it, wp);
          }
        }, 480);
      return;
    }
    let h = null,
      hd = 24;
    for (const x of handles()) {
      const d = Math.hypot(x.v[0] - p[0], x.v[1] - p[1]);
      if (d < hd) {
        hd = d;
        h = x;
      }
    }
    let it = pickAt(p);
    // 3D'de forma rozeti sahanın üstünde durur; malzeme koyarken rozetin arkasındaki boş yere dokunuş oyuncuyu seçmesin.
    if (E.d3 && E.tool === 'equip' && it && it.t === 'p' && Math.hypot(it.x - wp[0], it.y - wp[1]) > T.radius(E.doc)) it = null;
    // Tutamaç başka oyuncunun üstüne denk gelirse yakın olan kazanır.
    if (h && !(it && it.t === 'p' && it !== h.it && Math.hypot(...T.toV(w, it.x, it.y).map((v, i) => v - p[i])) < hd)) {
      G.type = 'handle';
      G.h = h;
      return;
    }
    G.it = it;
    G.w0 = wp;
    G.type = it ? 'item' : E.tool === 'equip' ? 'place' : 'empty';
    G.lp = setTimeout(() => {
      if (E && E.G === G && !G.moved) {
        E.G = null;
        if (navigator.vibrate) navigator.vibrate(12);
        longPress(it, wp);
      }
    }, 480);
  }
  function moveTo(p) {
    const G = E.G,
      w = E.view;
    if (!G.moved) {
      if (Math.hypot(p[0] - G.p0[0], p[1] - G.p0[1]) < (G.type === 'free' ? 3 : 7)) return;
      G.moved = true;
      clearTimeout(G.lp);
      start(G);
    }
    const prev = G.p,
      q = T.fromV(w, ...p);
    G.p = p;
    if (G.type === 'orbit') E.d3 && E.d3.orbit(p[0] - prev[0], p[1] - prev[1]);
    else if (G.type === 'pan') {
      E.cam.x += p[0] - prev[0];
      E.cam.y += p[1] - prev[1];
      cam();
    } else if (G.type === 'free') {
      const l = G.it.p[G.it.p.length - 1];
      if (Math.hypot(q[0] - l[0], q[1] - l[1]) * w.s > 2) G.it.p.push(q.map(T.round));
    } else if (G.type === 'shape') G.it.p[1] = q.map(T.round);
    else if (G.type === 'erase') {
      const n = Math.ceil(Math.hypot(p[0] - prev[0], p[1] - prev[1]) / 8);
      for (let i = 1; i <= n; i++) eraseAt([prev[0] + ((p[0] - prev[0]) * i) / n, prev[1] + ((p[1] - prev[1]) * i) / n]);
    } else if (G.type === 'drag') {
      const [dx, dy] = T.clampMove(E.doc, G.its0, q[0] - G.w0[0], q[1] - G.w0[1]);
      G.its.forEach((it, i) => {
        const o = T.clone(G.its0[i]);
        T.move(o, dx, dy);
        Object.assign(it, o);
      });
    } else if (G.type === 'handle') {
      const h = G.h,
        it = E.doc.items.find(i => i.id === h.it.id);
      G.dirty = true;
      delete it.pin;
      if (h.k === 'rot' && it.t === 'e' && T.EQUIP[it.k].up && !w.d3) {
        const c = T.toV(w, it.x, it.y);
        it.dir = Math.round(((Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI + 90) / 5) * 5;
      } else if (h.k === 'scale') {
        const c = T.toV(w, it.x, it.y),
          d = Math.hypot(p[0] - c[0], p[1] - c[1]);
        if (!G.d0) {
          G.d0 = Math.hypot(G.p0[0] - c[0], G.p0[1] - c[1]) || 1;
          G.s0 = it.sc || 1;
        }
        it.sc = Math.round(T.clamp((G.s0 * d) / G.d0, 0.5, 4) * 20) / 20;
      } else if (h.k === 'bend')
        bend(it, Math.hypot(...T.toV(w, ...mid2(it)).map((v, i) => v - p[i])) < 10 ? null : q.map(T.round));
      else if (h.k === 'rot') {
        let a = Math.round((Math.atan2(q[1] - it.y, q[0] - it.x) * 180) / Math.PI / 5) * 5;
        it.dir = a;
      } else if (h.k === 'pt') {
        const m = it.m;
        if (m) {
          const o = [(it.p[0][0] + it.p[1][0]) / 2, (it.p[0][1] + it.p[1][1]) / 2];
          it.p[h.i] = q.map(T.round);
          const n = [(it.p[0][0] + it.p[1][0]) / 2, (it.p[0][1] + it.p[1][1]) / 2];
          it.m = [T.round(m[0] + n[0] - o[0]), T.round(m[1] + n[1] - o[1])];
        } else it.p[h.i] = q.map(T.round);
      } else {
        const c = [(it.p[0][0] + it.p[1][0]) / 2, (it.p[0][1] + it.p[1][1]) / 2];
        it.m = Math.hypot(q[0] - c[0], q[1] - c[1]) * w.s < 10 && it.k !== 'curve' ? null : q.map(T.round);
      }
    }
    paint();
  }
  const mid2 = it => {
    const a = it.tr[E.doc.fi - 1];
    return [(a[0] + it.x) / 2, (a[1] + it.y) / 2];
  };
  /** Yolu büker; ayağında top olan oyuncunun topu da aynı yoldan gider. */
  function bend(it, m) {
    const k = E.doc.fi,
      put = (i, q) => {
        i.tr[k] = [...i.tr[k].slice(0, 3), ...(q || [])];
      },
      c = mid2(it),
      R = T.radius(E.doc) * 2.6;
    put(it, m);
    if (it.t === 'p')
      for (const b of E.doc.items)
        if (
          b.t === 'e' &&
          b.tr &&
          Math.hypot(b.x - it.x, b.y - it.y) < R &&
          Math.hypot(b.tr[k - 1][0] - it.tr[k - 1][0], b.tr[k - 1][1] - it.tr[k - 1][1]) < R &&
          T.trail(E.doc, b)
        ) {
          const o = mid2(b);
          put(b, m && [T.round(m[0] - c[0] + o[0]), T.round(m[1] - c[1] + o[1])]);
        }
  }
  function placeEquip(q) {
    const k = pen.ek,
      crop = T.area(E.doc),
      it = {
        id: T.iid(),
        t: 'e',
        k,
        x: T.round(q[0]),
        y: T.round(q[1]),
        dir: ['goal', 'mini'].includes(k) && q[0] > crop[0] + crop[2] / 2 ? 180 : 0,
        sc: 1,
        color: eqColor(k),
      };
    const d = T.clampMove(E.doc, [it], 0, 0);
    T.move(it, d[0], d[1]);
    E.doc.items.push(it);
    commit();
  }
  /** Parmak ilk kez kımıldadığında ne yapılacağı kesinleşir. */
  function start(G) {
    if (G.type === 'free' || G.type === 'shape') {
      E.doc.items.push(G.it);
      G.dirty = true;
    } else if (G.type === 'item') {
      if (G.it.lock) {
        G.type = 'none';
        toast(tr("kilitli_acmak_icin_uzun_bas"));
        return;
      }
      if (!E.sel.has(G.it.id)) {
        if (!E.multi) E.sel.clear();
        E.sel.add(G.it.id);
        bars();
      }
      G.type = 'drag';
      G.dirty = true;
      G.its = T.movers(E.doc, selItems()).filter(i => !i.lock);
      G.its.forEach(i => {
        delete i.pin;
      });
      G.its0 = T.clone(G.its);
    } else if (G.type === 'empty') G.type = E.d3 ? 'orbit' : E.tool === 'cmd' ? 'none' : 'marquee';
  }
  function end(p) {
    const G = E.G,
      w = E.view;
    clearTimeout(G.lp);
    E.G = null;
    if (G.type === 'item') {
      if (E.multi) E.sel.has(G.it.id) ? E.sel.delete(G.it.id) : E.sel.add(G.it.id);
      else E.sel = new Set([G.it.id]);
      if (E.tool === 'equip') E.tool = 'sel';
      bars();
    } else if (G.type === 'place' && !G.moved) placeEquip(T.fromV(w, ...p));
    else if (G.type === 'order') {
      if (G.moved) {
        E.sel = new Set([G.it.id]);
        putOrder(quick(G));
      } else {
        E.sel = E.sel.has(G.it.id) ? new Set() : new Set([G.it.id]);
        bars();
      }
    } else if (G.type === 'empty' && E.ask) aimAt(p);
    else if (G.type === 'empty') {
      if (!E.multi) E.sel.clear();
      bars();
    } else if (G.type === 'marquee') {
      const a = G.p0,
        b = G.p,
        x0 = Math.min(a[0], b[0]),
        x1 = Math.max(a[0], b[0]),
        y0 = Math.min(a[1], b[1]),
        y1 = Math.max(a[1], b[1]);
      if (!E.multi) E.sel.clear();
      for (const it of E.doc.items)
        if (!it.lock && T.visible(E.doc, it)) {
          const c = T.toV(w, ...T.center(it));
          if (c[0] >= x0 && c[0] <= x1 && c[1] >= y0 && c[1] <= y1) E.sel.add(it.id);
        }
      bars();
    } else if (G.type === 'tap') {
      const q = T.fromV(w, ...p).map(T.round);
      pen.k === 'text' ? textAt(q) : polyTap(p, q);
    } else if (G.type === 'free' && G.moved) {
      G.it.p = T.simplify(G.it.p, 1.1 / w.s);
      commit();
    } else if (G.type === 'shape' && G.moved) {
      snap(G.it);
      if (G.it.k === 'dist') T.pinTo(E.doc, G.it);
      if (Math.hypot(...T.toV(w, ...G.it.p[0]).map((v, i) => v - T.toV(w, ...G.it.p[1])[i])) < 10) revert();
      else {
        if (G.it.k === 'curve') {
          const [a, b] = G.it.p,
            d = [b[0] - a[0], b[1] - a[1]];
          G.it.m = [T.round((a[0] + b[0]) / 2 + d[1] * 0.22), T.round((a[1] + b[1]) / 2 - d[0] * 0.22)];
        }
        commit();
      }
    } else if (G.type === 'erase') {
      if (G.dirty) commit();
    } else if (G.type === 'drag' || G.type === 'handle') {
      for (const i of G.its || [E.doc.items.find(x => x.id === G.h.it.id)]) if (i && i.k === 'dist') T.pinTo(E.doc, i);
      commit();
    }
    paint();
  }
  /** Ok oyuncudan başlar ve oyuncunun kenarında biter; uç oyuncunun altında kaybolmaz. */
  function snap(it) {
    if (!T.ARROW.includes(it.k) || it.k === 'line') return;
    const R = T.radius(E.doc),
      near = q =>
        E.doc.items
          .filter(i => i.t === 'p')
          .map(i => [Math.hypot(i.x - q[0], i.y - q[1]), i])
          .filter(x => x[0] < R * 1.5)
          .sort((a, b) => a[0] - b[0])[0];
    const a = near(it.p[0]),
      b = near(it.p[1]);
    if (a) it.p[0] = [a[1].x, a[1].y];
    if (b && (!a || a[1] !== b[1])) {
      const dx = b[1].x - it.p[0][0],
        dy = b[1].y - it.p[0][1],
        l = Math.hypot(dx, dy);
      if (l > R * 2.4) it.p[1] = [T.round(b[1].x - (dx / l) * R * 1.3), T.round(b[1].y - (dy / l) * R * 1.3)];
    }
  }
  function eraseAt(p) {
    const it = pickAt(p, 's');
    if (it && !it.lock) {
      E.doc.items = E.doc.items.filter(i => i !== it);
      E.G.dirty = true;
      paint();
    }
  }
  function polyTap(p, q) {
    if (!E.poly) E.poly = { id: T.iid(), t: 's', k: 'poly', p: [], color: pen.color, w: pen.w, fill: 1 };
    else if (E.poly.p.length > 2) {
      const f = T.toV(E.view, ...E.poly.p[0]);
      if (Math.hypot(f[0] - p[0], f[1] - p[1]) < 24) return finishPoly();
    }
    E.poly.p.push(q);
    bars();
    paint();
  }
  const textAt = q =>
    ask(
      tr("yazi_ekle"),
      tr("yazi"),
      '',
      v => {
        E.doc.items.push({ id: T.iid(), t: 's', k: 'text', p: [q], text: v, color: pen.color, size: pen.size });
        commit();
      },
      { area: true, max: 200, btn: tr("ekle") },
    );
  /** Kareyi silmeden yalnız seçilenlerin bu karedeki hareketini siler. */
  function stillSel(s) {
    if (E.play) goFrame(Math.floor(E.play.t));
    const m = s.map(i => E.doc.items.find(x => x.id === i.id)).filter(i => i && T.stepOf(E.doc, i));
    if (!m.length) return;
    const j = Math.max(...m.map(i => T.stepOf(E.doc, i))),
      l = m.filter(i => T.stepOf(E.doc, i) === j);
    if (l.some(i => i.lock)) return toast(tr("kilitli_oge_degismez_once_kilidini_ac"));
    T.still(E.doc, l, j);
    commit();
    toast(
      `${l.length > 1 ? tr("ogenin", l.length) : l[0].t === 'p' ? (l[0].name || `${tr("oyuncu_2")} ` + (l[0].no ?? '')) + ':' : tr("topun")} ${j}. kareden ${j + 1}. kareye hareketi silindi.`,
      tr("geri_al"),
      () => {
        if (E && !SHOW) step(E.undo, E.redo);
      },
    );
  }
  function longPress(it, wp) {
    if (it) {
      if (!E.sel.has(it.id)) {
        E.sel = new Set([it.id]);
        bars();
        paint();
      }
      const s = selItems(),
        one = s.length === 1,
        p = one && it.t === 'p';
      return menu(
        p ? it.name || tr("oyuncu_3", it.no ?? '') : one ? (it.t === 'e' ? T.EQUIP[it.k].label : T.DRAW[it.k]) : tr("oge", s.length),
        [
          s.some(i => i.t === 'p') && E.doc.pitch.type !== 'photo' && ['cmd', tr("komut_ver"), () => cmdFor(s.filter(i => i.t === 'p'))],
          s.some(i => T.stepOf(E.doc, i)) && ['erase', tr("bu_karedeki_hareketini_sil"), () => stillSel(s)],
          p && ['edit', tr("duzenle_2"), () => editItem(it)],
          p && it.team === 'a' && ['task', it.job ? tr("gorevi", it.job) : tr("gorev_yaz"), () => jobsSheet(it.id)],
          p && it.team === 'a' && ['squad', tr("kadrodan_oyuncu_ata"), () => pickSheet(it)],
          p && ['bench', tr("yedege_al"), () => toBench(it)],
          one && it.k === 'text' && ['edit', tr("yaziyi_degistir"), () => editItem(it)],
          s.some(i => i.t === 'p') && ['vest', tr("yelek_rengi"), () => vestSheet(s)],
          s.some(i => i.t === 's' || (i.t === 'e' && i.k !== 'ball')) && ['draw', tr("renk_ve_kalinlik"), styleSheet],
          frames() > 1 &&
            s.every(i => i.t === 's') &&
            (it.fr === undefined
              ? [
                  'anim',
                  tr("yalniz_karede_goster", E.doc.fi + 1),
                  () => {
                    s.forEach(i => {
                      i.fr = E.doc.fi;
                    });
                    commit();
                  },
                ]
              : [
                  'anim',
                  tr("butun_karelerde_goster"),
                  () => {
                    s.forEach(i => {
                      delete i.fr;
                    });
                    commit();
                  },
                ]),
          one &&
            it.tr &&
            E.doc.fi > 0 &&
            it.tr[E.doc.fi].length > 3 && [
              'line',
              tr("yolu_duzelt"),
              () => {
                bend(it, null);
                commit();
              },
            ],
          s.some(i => i.t === 'p') && [
            'link',
            one && !T.linkOf(E.doc, it.id)
              ? tr("baska_oyuncuya_bagla")
              : s.every(i => T.linkOf(E.doc, i.id))
                ? tr("bag_ayarlari")
                : tr("birbirine_bagla"),
            () => linkUp(s),
          ],
          !one && ['align', tr("hizala_ve_diz"), alignSheet],
          ['copy', tr("kopyala"), () => dup(s)],
          [
            'lock',
            it.lock ? tr("kilidi_ac") : tr("kilitle"),
            () => {
              const l = !it.lock;
              s.forEach(i => {
                i.lock = l;
              });
              commit();
            },
          ],
          one && [
            'multi',
            tr("coklu_secime_basla"),
            () => {
              E.multi = true;
              bars();
            },
          ],
          ['del', tr("sil"), () => remove(s), true],
        ],
      );
    }
    menu(tr("bos_alan"), [
      ['plus', tr("buraya_bizim_oyuncu"), () => addPlayer('a', wp)],
      ['plus', tr("buraya_rakip_oyuncu"), () => addPlayer('b', wp)],
      ['text', tr("buraya_yazi"), () => textAt(wp.map(T.round))],
      clip && [
        'paste',
        tr("yapistir"),
        () => {
          const c = clip.map(T.center),
            m = [0, 1].map(k => c.reduce((s, q) => s + q[k], 0) / c.length);
          add(clip, [wp[0] - m[0], wp[1] - m[1]]);
        },
      ],
      [
        'multi',
        tr("coklu_secime_basla"),
        () => {
          E.multi = true;
          bars();
        },
      ],
      ['all', tr("hepsini_sec"), selectAll],
    ]);
  }
  /** Yedek çipi: dokununca menü, yukarı sürükleyince sahaya ya da bir oyuncunun yerine. */
  function bindBench(b) {
    const [t, i] = b.dataset.b.split(':'),
      me = E.doc.bench[t][+i];
    let p0 = null,
      gh = null;
    b.onpointerdown = e => {
      p0 = [e.clientX, e.clientY];
    };
    b.onpointermove = e => {
      if (!p0) return;
      if (!gh && p0[1] - e.clientY > 8) {
        gh = b.cloneNode(true);
        gh.className = 'bc ghost';
        document.body.append(gh);
        try {
          b.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
      if (gh) {
        gh.style.left = e.clientX + 'px';
        gh.style.top = e.clientY + 'px';
      }
    };
    const off = () => {
      p0 = null;
      if (gh) {
        gh.remove();
        gh = null;
        return true;
      }
      return false;
    };
    b.onpointercancel = off;
    b.onpointerup = e => {
      if (!off()) return;
      b._drag = true;
      setTimeout(() => {
        b._drag = false;
      }, 50);
      const r = E.cv.getBoundingClientRect(),
        p = [e.clientX - r.left, e.clientY - r.top];
      if (p[0] < 0 || p[1] < 0 || p[0] > r.width || p[1] > r.height) return;
      fromBench(t, me, p);
    };
    b.onclick = () => {
      if (b._drag) return;
      menu(me.name || tr("yedek_2"), [
        [
          'open',
          tr("sahaya_al"),
          () => {
            E.doc.bench[t].splice(+i, 1);
            T.placePlayer(E.doc, t, me);
            commit();
          },
        ],
        [
          'swap',
          tr("biriyle_degistir"),
          () => {
            const s = field(t).filter(x => !x.lock);
            if (!s.length) return toast(tr("sahada_oyuncu_yok"));
            menu(
              tr("kimin_yerine"),
              s.map(x => ['squad', `${x.no ?? ''} ${x.name || tr("adsiz")}`, () => benchSwap(t, me, x)]),
            );
          },
        ],
        [
          'del',
          tr("yedekten_cikar"),
          () => {
            E.doc.bench[t].splice(+i, 1);
            commit();
          },
          true,
        ],
      ]);
    };
  }
  function benchSwap(t, me, x) {
    const k = E.doc.bench[t].indexOf(me),
      old = T.person(x);
    for (const f of ID) x[f] = me[f];
    tidy(x);
    if (old.name) E.doc.bench[t][k] = old;
    else E.doc.bench[t].splice(k, 1);
    commit();
  }
  function fromBench(t, me, p) {
    const x = pickAt(p, 'p');
    if (x && x.team === t && !x.lock) return benchSwap(t, me, x);
    const q = T.fromV(E.view, ...p);
    E.doc.bench[t].splice(E.doc.bench[t].indexOf(me), 1);
    const it = { id: T.iid(), t: 'p', team: t, gk: false, x: T.round(q[0]), y: T.round(q[1]), dir: null, ...me };
    const d = T.clampMove(E.doc, [it], 0, 0);
    T.move(it, d[0], d[1]);
    E.doc.items.push(it);
    commit();
  }

  // ---------- Pencereler: stil, hizala, diziliş, kadro, saha ----------
  const swatches = (list, cur, name) =>
    `<div class="cs">${list.map(c => `<button type="button" data-${name}="${c}" class="${c === cur ? 'on' : ''}" style="background:${c}" aria-label="${tr("renk", c)}"></button>`).join('')}</div>`;
  const seg = (name, rows, cur) =>
    `<div class="sg">${rows.map(([k, t]) => `<button type="button" data-${name}="${k}" class="${String(k) === String(cur) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const on = (s, name, f) => $$(`[data-${name}]`, s).forEach(b => (b.onclick = () => f(b.dataset[name], b)));
  function styleSheet() {
    // çizimde renk ve kalınlık, malzemede yalnız renk

    const its = selItems().filter(i => i.t === 's' || (i.t === 'e' && i.k !== 'ball')),
      eq = its.length ? its.every(i => i.t === 'e') : E.tool === 'equip',
      cur = its[0] || (eq ? { color: eqColor(pen.ek) } : pen),
      text = eq ? false : its.length ? its.some(i => i.k === 'text') : pen.k === 'text',
      area = eq
        ? false
        : its.length
          ? its.some(i => ['circle', 'rect', 'poly'].includes(i.k))
          : ['circle', 'rect'].includes(pen.k),
      line = eq ? false : its.length ? its.some(i => i.t === 's' && i.k !== 'text') : pen.k !== 'text';
    const s = sheet(
      tr("stil"),
      `<h4>${tr("renk_2")}</h4>${swatches(T.COLORS, cur.color, 'c')}${line
          ? `<h4>${tr("kalinlik")}</h4>${seg(
              'w',
              [
                [1, tr("ince")],
                [2, tr("orta")],
                [3, tr("kalin")],
              ],
              cur.w || 2,
            )}`
          : ''}${area
          ? `<h4>${tr("bolge")}</h4>${seg(
              'l',
              [
                [1, tr("boyali")],
                [0, tr("yalniz_cizgi")],
              ],
              cur.fill ? 1 : 0,
            )}`
          : ''}${text
          ? `<h4>${tr("yazi_boyu")}</h4>${seg(
              'z',
              [
                [1, tr("kucuk")],
                [2, tr("orta")],
                [3, tr("buyuk")],
              ],
              cur.size || 2,
            )}`
          : ''}`,
    );
    const set = (k, v, ok = () => true) => {
      if (eq) pen.ec = { ...pen.ec, [its.length ? its[0].k : pen.ek]: v };
      else pen[k] = v;
      savePen();
      if (its.length) {
        its.filter(ok).forEach(i => {
          i[k] = v;
        });
        commit();
      }
      bars();
      styleSheet();
    };
    on(s, 'c', v => set('color', v));
    on(s, 'w', v => set('w', +v, i => i.t === 's' && i.k !== 'text'));
    on(s, 'l', v => set('fill', +v, i => ['circle', 'rect', 'poly'].includes(i.k)));
    on(s, 'z', v => set('size', +v, i => i.k === 'text'));
  }
  function alignSheet() {
    const go = m => () => {
      const s = selItems().filter(i => !i.lock);
      if (s.length < 2) return toast(tr("en_az_iki_kilitsiz_oge_sec"));
      T.align(s, m, E.doc.pitch.orient);
      commit();
    };
    menu(tr("hizala_ve_diz"), [
      ['align', tr("sola_hizala"), go('left')],
      ['align', tr("saga_hizala"), go('right')],
      ['align', tr("uste_hizala"), go('top')],
      ['align', tr("alta_hizala"), go('bottom')],
      ['align', tr("ayni_dikey_hatta_ortala"), go('cx')],
      ['align', tr("ayni_yatay_hatta_ortala"), go('cy')],
      ['form', tr("yatayda_esit_aralikla_diz"), go('dx')],
      ['form', tr("dikeyde_esit_aralikla_diz"), go('dy')],
    ]);
  }
  const F = { team: 'a', spread: 'half' };
  function formSheet() {
    const cur = E.doc.teams[F.team].form,
      has = field(F.team).length,
      s = sheet(
        tr("dizilis"),
        `${seg(
          't',
          [
            ['a', TEAM.a],
            ['b', TEAM.b],
          ],
          F.team,
        )}${['half', 'box'].includes(E.doc.pitch.type)
            ? ''
            : seg(
                'r',
                [
                  ['half', tr("kendi_yarisinda")],
                  ['full', tr("sahaya_yayilmis")],
                ],
                F.spread,
              )}${T.FORMS.map(([t, fs]) => `<h4>${t}</h4><div class="cx">${fs.map(f => `<button type="button" class="ch ${has && cur === f ? 'on' : ''}" data-f="${f}">${f}</button>`).join('')}</div>`).join('')}<h4>${tr("tek_tek")}</h4><div class="cx"><button type="button" class="ch" data-one="0">${ic('plus')}${tr("oyuncu_2")}</button><button type="button" class="ch" data-one="1">${ic('plus')}${tr("kaleci")}</button>${has ? `<button type="button" class="ch" data-rm>${tr("takimi_kaldir")}</button>` : ''}</div>`,
      );
    on(s, 't', v => {
      F.team = v;
      formSheet();
    });
    on(s, 'r', v => {
      F.spread = v;
      formSheet();
    });
    on(s, 'f', f => {
      const n = T.applyFormation(E.doc, F.team, f, F.spread);
      E.sel.clear();
      closeSheet();
      commit();
      if (n) toast(tr("oyuncu_yedege_gecti", n));
    });
    on(s, 'one', v => {
      closeSheet();
      addPlayer(F.team, null, v === '1');
    });
    on(s, 'rm', () => {
      E.doc.items = E.doc.items.filter(i => !(i.t === 'p' && i.team === F.team));
      E.doc.bench[F.team] = [];
      E.sel.clear();
      closeSheet();
      commit();
    });
  }
  const KD = window.bttKadro,
    Q = { tab: 'a', group: null, q: '', ses: 0, at: 0 },
    groups = () => (S.roster && [...S.roster.groups, ...(S.roster.extra || [])]) || [];
  const low = s => String(s).toLocaleLowerCase(BTT_LC);
  function groupOpts() {
    const o = l =>
        l
          .map(g => `<option value="${g.id}" ${String(g.id) === String(Q.group) ? 'selected' : ''}>${esc(g.name)}</option>`)
          .join(''),
      { groups: own, extra = [] } = S.roster;
    return own.length && extra.length
      ? `<optgroup label="${tr("kendi_gruplarin")}">${o(own)}</optgroup><optgroup label="${tr("diger_gruplar")}">${o(extra)}</optgroup>`
      : o([...own, ...extra]);
  }
  function rosterHtml(pick) {
    const gs = groups();
    if (!gs.length)
      return `<p class="note">${tr("henuz_kadro_eklemedin_grup_ve_oyuncularini")}</p><button type="button" class="btn" data-rost style="width:100%">${ic('squad')} ${tr("kadroyu_duzenle")}</button>`;
    if (!gs.some(g => String(g.id) === String(Q.group))) Q.group = gs[0].id;
    return `${gs.length > 1 ? `<label class="fd"><span>${tr("grup")}</span><select data-g>${groupOpts()}</select></label>` : `<h4>${esc(gs[0].name)}</h4>`}<input class="srch" type="search" data-q placeholder="${tr("butun_gruplarda_oyuncu_ara")}" aria-label="${tr("oyuncu_ara")}" value="${esc(Q.q)}"><div data-rows></div>`;
  }
  function rosterBind(s, again, rows) {
    const rb = $('[data-rost]', s);
    if (rb)
      rb.onclick = () => {
        closeSheet();
        CLUB.roster();
      };
    const g = $('[data-g]', s);
    if (g)
      g.onchange = () => {
        Q.group = g.value;
        again();
      };
    const q = $('[data-q]', s);
    if (q) {
      q.oninput = () => {
        Q.q = q.value;
        rows();
      };
      rows();
    }
  }
  /** Arama boşken seçili grup; arama yazılınca önce seçili grup, sonra öteki gruplar (oyuncu bir kez). */
  const rosterRows = () => {
    const q = Q.q.trim(),
      at = g => String(g.id) === String(Q.group),
      gs = groups(),
      cur = gs.filter(at);
    if (!q) return cur.length ? cur[0].players : [];
    const seen = new Set();
    return [...cur, ...gs.filter(g => !at(g))].flatMap(g =>
      g.players
        .filter(p => (low(p.name).includes(low(q)) || String(p.no) === q) && !seen.has(p.id) && seen.add(p.id))
        .map(p => (at(g) ? p : { ...p, gn: g.name, g })),
    );
  };
  const av = p =>
      `<span class="av">${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : esc(T.num(p.no) ?? p.name[0])}</span>`,
    meta = p => [p.gn, T.num(p.no) ? tr("no", p.no) : '', POS[p.pos] || ''].filter(Boolean).join(' · ') || tr("mevki_girilmemis");
  const curGroup = () => groups().find(g => String(g.id) === String(Q.group)) || null,
    trOf = p => KD.stat(p.g || curGroup(), p, p.g ? 0 : Q.ses);
  /** Oyuncunun son idman durumu: cümle ve son beş idman (en yenisi sağda, çerçeveli). */
  const trHtml = p => {
    const st = trOf(p);
    return st
      ? `<small class="yt${st.warn ? ' w' : ''}" title="${esc(st.full)}">${KD.dots(p.g || curGroup(), st)}${esc(st.text)}</small>`
      : '';
  };
  function trPanel() {
    const g = curGroup();
    if (!g || !g.ses)
      return g && (S.roster.groups || []).includes(g)
        ? `<p class="note">${tr("bu_grupta_alinmis_yoklama_yok_yoklama")}</p><p><button type="button" class="btn g" data-yok>${ic('all')} ${tr("yoklama_al")}</button></p>`
        : '';
    if (!g.ses[Q.ses]) Q.ses = 0;
    const n = g.players.filter(p => KD.came((p.tr || [])[Q.ses])).length;
    return `<div class="yp"><div class="cx">${g.ses.map((s, i) => `<button type="button" class="ch ${i === Q.ses ? 'on' : ''}" data-se="${i}">${KD.dayName(s)}${s.live ? ` ${tr("suruyor")}` : ''}</button>`).join('')}</div><button type="button" class="btn" data-fill ${n ? '' : 'disabled'}>${ic('squad')} ${tr("yalniz_gelenleri_diz", n)}</button> <button type="button" class="btn g" data-yok>${ic('all')} ${tr("yk_baslik")}</button></div>`;
  }
  function squadSheet() {
    const top = seg(
      't',
      [
        ['a', TEAM.a],
        ['b', TEAM.b],
      ],
      Q.tab,
    );
    if (Q.tab === 'b') return oppSheet(top);
    const s = sheet(tr("kadro"), top + `<p class="note" data-cnt></p><div data-tr></div>` + rosterHtml());
    if (groups().length) {
      const x = $('[data-tr]', s);
      x.innerHTML = trPanel();
      $('[data-q]', s).before(x);
    }
    on(s, 'se', i => {
      Q.ses = +i;
      squadSheet();
    });
    const yb = $('[data-yok]', s);
    if (yb) yb.onclick = () => YK.open(curGroup().id, squadSheet);
    const fb = $('[data-fill]', s);
    if (fb)
      fb.onclick = () => {
        const r = KD.fill(E.doc, curGroup(), Q.ses);
        if (!r) return;
        E.sel.clear();
        commit();
        squadSheet();
        toast(
          tr("gelen_oyuncudan_isim_sahada_isim_yedekte", r.came, r.field, r.bench, r.gone ? ` ${tr("gelmeyen_oyuncu_cikarildi", r.gone)}` : '', r.empty ? ` ${tr("yer_bos", r.empty)}` : ''),
          tr("geri_al"),
          () => {
            if (E) step(E.undo, E.redo);
          },
        );
      };
    on(s, 't', v => {
      Q.tab = v;
      squadSheet();
    });
    const rows = () => {
      const f = field('a').filter(p => p.name).length;
      $('[data-cnt]', s).textContent = tr("sahada_isimli_oyuncu_yedekte_oyuncu", f, E.doc.bench.a.length);
      const l = rosterRows();
      $('[data-rows]', s).innerHTML = l.length
        ? l
            .map(p => {
              const o = isOn(p.id),
                st = trOf(p);
              return `<div class="pl${st && st.warn ? ` ${tr("yok")}` : ''}">${av(p)}<span class="n" style="padding-top:4px"><b>${esc(p.name)}</b><small>${esc(meta(p))}</small>${trHtml(p)}</span><button type="button" class="s ${o.field ? 'on' : ''}" data-in="${p.id}" aria-pressed="${!!o.field}">${tr("saha")}</button><button type="button" class="s ${o.bench >= 0 ? 'on' : ''}" data-be="${p.id}" aria-pressed="${o.bench >= 0}">${tr("yedek_2")}</button></div>`;
            })
            .join('')
        : `<p class="note">${tr("oyuncu_bulunamadi")}</p>`;
      const find = id => l.find(p => String(p.id) === id),
        out = (p, o) => {
          if (o.field) Object.assign(o.field, { name: '', pid: null, photo: null });
          if (o.bench >= 0) E.doc.bench.a.splice(o.bench, 1);
        };
      on(s, 'in', id => {
        const p = find(id),
          o = isOn(p.id),
          was = !!o.field;
        out(p, o);
        if (!was) {
          T.placePlayer(E.doc, 'a', p);
          absent(p);
        }
        commit();
        rows();
      });
      on(s, 'be', id => {
        const p = find(id),
          o = isOn(p.id),
          was = o.bench >= 0;
        out(p, o);
        if (!was) {
          const b = T.person({ ...p, pid: p.id, role: T.POS_ROLE[p.pos] });
          E.doc.bench.a.push(b);
          T.giveNo(E.doc, 'a', b, p.no);
          absent(p);
        }
        commit();
        rows();
      });
    };
    rosterBind(s, squadSheet, rows);
  }
  const absent = p => {
    const st = trOf(p);
    if (st && st.warn)
      toast(
        tr("idmani", p.name, KD.dayName((p.g || curGroup()).ses[p.g ? 0 : Q.ses]), KD.ST[st.c][0].toLocaleLowerCase(BTT_LC)),
      );
  };
  function pickSheet(it) {
    const s = sheet(tr("oyuncu_ata"), rosterHtml()),
      rows = () => {
        const l = rosterRows();
        $('[data-rows]', s).innerHTML =
          l
            .map(
              p =>
                `<button type="button" class="mi" data-id="${p.id}">${av(p).replace('class="av"', 'class="av" style="width:40px;height:40px;border-radius:50%;overflow:hidden;background:var(--t0);display:grid;place-items:center;flex:none"').replace('<img', '<img style="width:100%;height:100%;object-fit:cover"')}<span>${esc(p.name)}<br><small style="color:var(--mute)">${esc(meta(p))}</small>${trHtml(p)}</span></button>`,
            )
            .join('') || `<p class="note">${tr("oyuncu_bulunamadi")}</p>`;
        on(s, 'id', id => {
          const p = l.find(x => String(x.id) === id),
            o = isOn(p.id);
          closeSheet();
          if (o.field && o.field !== it) swap(o.field, it);
          else if (!o.field) {
            if (o.bench >= 0) E.doc.bench.a.splice(o.bench, 1);
            if (it.name) E.doc.bench.a.push(T.person(it));
            Object.assign(it, { name: p.name, pid: p.id, photo: p.photo || null });
            T.giveNo(E.doc, it.team, it, p.no);
            absent(p);
          }
          commit();
        });
      };
    rosterBind(s, () => pickSheet(it), rows);
  }
  const teams = () =>
    recs('team')
      .filter(r => !r.deleted)
      .sort((a, b) => a.name.localeCompare(b.name, BTT_LC));
  function oppSheet(top) {
    const t = E.doc.teams.b,
      l = teams(),
      s = sheet(
        tr("kadro"),
        `${top}<p class="note">${tr("tahtadaki_rakip")} <b>${esc(t.name)}</b></p><h4>${tr("kayitli_rakipler")}</h4>${l.length ? l.map(r => `<div class="pl"><span class="av" style="background:${esc(r.data.color)};color:${T.inkOn(r.data.color)}">${r.data.players.length}</span><button type="button" class="n" data-use="${r.uid}"><b>${esc(r.name)}</b><small>${tr("sahaya_koymak_icin_dokun")}</small></button><button type="button" class="ib" data-ed="${r.uid}" aria-label="${tr("duzenle", esc(r.name))}">${ic('edit')}</button></div>`).join('') : `<p class="note">${tr("kayitli_rakip_yok_bir_kez_kaydet")}</p>`}<p><button type="button" class="btn" data-add>${ic('plus')} ${tr("rakip_takim_ekle")}</button></p>`,
      );
    on(s, 't', v => {
      Q.tab = v;
      squadSheet();
    });
    on(s, 'use', u => useTeam(S.items.get(u)));
    on(s, 'ed', u => teamSheet(S.items.get(u)));
    $('[data-add]', s).onclick = () => teamSheet(null);
  }
  function useTeam(r) {
    const d = E.doc,
      D = r.data;
    if (!field('b').length) T.applyFormation(d, 'b', { futsal: '1-2-1' }[d.pitch.type] || '4-4-2', 'half');
    Object.assign(d.teams.b, { name: r.name, color: D.color, gk: d.teams.b.gk === D.color ? '#FFD43B' : d.teams.b.gk });
    const f = field('b');
    f.forEach((p, i) => {
      const q = D.players[i];
      if (q) {
        Object.assign(p, { name: q.name, no: T.num(q.no) ?? p.no, pid: null, photo: null });
        if (T.num(q.no)) delete p.an;
        else p.an = 1;
      } else p.name = '';
    });
    d.bench.b = D.players.slice(f.length).map(T.person);
    for (const p of [...f, ...d.bench.b]) if (!T.num(p.no) || p.an) T.giveNo(d, 'b', p);
    closeSheet();
    commit();
    toast(tr("tahtaya_kondu", r.name));
  }
  /** Rakip kadro: her satıra "10 Ad Soyad". İlk satırlar sahaya, kalanlar yedeğe geçer. */
  function teamSheet(r) {
    const cur = r ? r.data.players : [...field('b').filter(p => p.name), ...E.doc.bench.b],
      color = r ? r.data.color : E.doc.teams.b.color;
    let col = color;
    const s = sheet(
      r ? tr("rakibi_duzenle") : tr("rakip_takim_ekle"),
      `<label class="fd"><span>${tr("takim_adi")}</span><input data-n maxlength="100" list="tk-clubs" value="${esc(r ? r.name : E.doc.teams.b.name === tr("rakip") ? '' : E.doc.teams.b.name)}"></label><datalist id="tk-clubs">${((S.roster && S.roster.clubs) || []).map(c => `<option value="${esc(c)}">`).join('')}</datalist><h4>${tr("forma_rengi")}</h4>${swatches(T.TEAM_COLORS, col, 'c')}<label class="fd"><span>${tr("oyuncular_istege_bagli_her_satira_bir")}</span><textarea data-p maxlength="4000" placeholder="${tr("1_mehmet_kaya_4_ali_demir_2")}">${esc(cur.map(p => `${p.no ?? ''} ${p.name}`.trim()).join('\n'))}</textarea></label><p class="note">${tr("basa_forma_numarasini_yaz_ilk_satir")}</p>${r ? `<button type="button" class="btn d" data-del>${ic('del')} ${tr("bu_rakibi_sil")}</button>` : ''}`,
      {
        footer: `<button type="button" class="btn g" data-x>${tr("uy_vazgec")}</button><button type="button" class="btn" data-ok>${tr("kaydet")}</button>`,
      },
    );
    on(s, 'c', (c, b) => {
      col = c;
      $$('[data-c]', s).forEach(x => x.classList.toggle('on', x === b));
    });
    $('[data-ok]', s).onclick = async () => {
      const name = $('[data-n]', s).value.trim();
      if (!name) return $('[data-n]', s).focus();
      const players = $('[data-p]', s)
        .value.split('\n')
        .map(l => l.trim())
        .filter(Boolean)
        .slice(0, 40)
        .map(l => {
          const m = l.match(/^(\d{1,3})[\s.\-)]*(.*)$/);
          return m ? { no: +m[1], name: m[2].trim().slice(0, 60) } : { no: null, name: l.slice(0, 60) };
        })
        .filter(p => p.name);
      const data = { color: col, players };
      const x = r ? (await ST.put(r.uid, { name, data })).rec : await ST.create({ kind: 'team', name, data });
      r ? (squadSheet(), toast(tr("rakip_kaydedildi"))) : useTeam(x);
    };
    const d = $('[data-del]', s);
    if (d)
      d.onclick = () =>
        confirmBox(tr("rakibi_sil"), tr("kayitli_rakiplerden_silinsin_mi_tahtalardaki", r.name), tr("sil"), () =>
          ST.put(r.uid, { deleted: Date.now() }).then(squadSheet),
        );
  }
  function playerSheet(it) {
    const s = sheet(
      tr("oyuncu_2"),
      `<div class="two"><label class="fd"><span>${tr("numara")}</span><input data-no inputmode="numeric" maxlength="3" value="${esc(it.no ?? '')}"></label><label class="fd"><span>${tr("isim")}</span><input data-n maxlength="60" value="${esc(it.name)}"></label></div>${it.team === 'a' ? `<button type="button" class="btn g" data-pick>${ic('squad')} ${tr("kadrodan_sec")}</button>` : ''}<label class="ck"><input type="checkbox" data-gk ${it.gk ? 'checked' : ''}> ${tr("kaleci_formasi")}</label><h4>${tr("takim")}</h4>${seg(
        't',
        [
          ['a', TEAM.a],
          ['b', TEAM.b],
        ],
        it.team,
      )}${Number.isFinite(it.dir) ? `<button type="button" class="btn g" data-d0>${ic('rot')} ${tr("yonu_basa_al")}</button>` : ''}`,
      {
        footer: `<button type="button" class="btn g" data-x>${tr("uy_vazgec")}</button><button type="button" class="btn" data-ok>${tr("kaydet")}</button>`,
      },
    );
    let team = it.team,
      dir = it.dir;
    on(s, 't', (v, b) => {
      team = v;
      $$('[data-t]', s).forEach(x => x.classList.toggle('on', x === b));
    });
    const p = $('[data-pick]', s);
    if (p) p.onclick = () => pickSheet(it);
    const d0 = $('[data-d0]', s);
    if (d0)
      d0.onclick = () => {
        dir = null;
        d0.disabled = true;
      };
    $('[data-ok]', s).onclick = () => {
      const n = $('[data-no]', s).value.replace(/\D/g, ''),
        name = $('[data-n]', s).value.trim();
      if (name !== it.name) {
        it.pid = null;
        it.photo = null;
      }
      if (n === '' || +n !== it.no) delete it.an;
      Object.assign(it, { no: n === '' ? null : +n, name, gk: $('[data-gk]', s).checked, team, dir });
      if (n !== '' && !+n) T.giveNo(E.doc, team, it);
      closeSheet();
      commit();
    };
  }
  // ---------- Analiz: pas menzili, boş alan, ofsayt, mesafe ----------
  const LN = window.bttOlcu;
  function lensSheet() {
    const d = E.doc;
    if (!LN.real(d)) return toast(tr("fotograf_ustunde_olcu_alinamaz_bir_saha"));
    const foot = T.PITCH[d.pitch.type].world === 'foot';
    const s = sheet(
      tr("analiz"),
      `<h4>${tr("pas_menzili")}</h4>${seg(
        'pr',
        [
          [0, tr("uy_kapali")],
          [15, '15 m'],
          [25, '25 m'],
          [40, '40 m'],
        ],
        d.show.pas || 0,
      )}<p class="note">${tr("topu_olan_oyuncunun_kime_pas_verebilecegini")} <b>${tr("yesil_duz")}</b> ${tr("acik")} <b>${tr("sari_kesik")}</b> ${tr("riskli")} <b>${tr("kirmizi_noktali")}</b> ${tr("kapali")}</p>\n      <label class="ck"><input type="checkbox" data-ln="open" ${d.show.open ? 'checked' : ''}> ${tr("bos_alan")}</label><p class="note">${tr("turkuaz_yere_once_biz_turuncu_yere")}</p>\n      ${foot ? `<label class="ck"><input type="checkbox" data-ln="off" ${d.show.off ? 'checked' : ''}> ${tr("ofsayt_cizgisi")}</label><p class="note">${tr("savunma_hareket_ettikce_cizgi_de_gider")}</p>` : ''}\n      <button type="button" class="mi" data-ds>${ic('dist')}<span>${tr("mesafe_olc")}<br><small style="color:var(--mute)">${tr("iki_oyuncu_arasina_surukle_oyuncular_kayinca")}</small></span></button><p class="note">${tr("hesap_oyuncularin_yerine_ve_ortalama_hiza")}</p>`,
    );
    on(s, 'pr', v => {
      d.show.pas = +v;
      if (!+v) delete d.show.pas;
      commit();
      lensSheet();
      if (+v && !LN.carrier(E.doc)) toast(tr("topu_bir_oyuncunun_yanina_koy_ya"));
    });
    $$('[data-ln]', s).forEach(
      c =>
        (c.onchange = () => {
          if (c.checked) d.show[c.dataset.ln] = true;
          else delete d.show[c.dataset.ln];
          commit();
        }),
    );
    $('[data-ds]', s).onclick = () => {
      closeSheet();
      finishPoly(true);
      stop();
      pen.k = 'dist';
      savePen();
      E.tool = 'draw';
      E.sel.clear();
      bars();
      paint();
      toast(tr("bir_oyuncudan_otekine_surukle"));
    };
  }
  /** Tahtanın köşesinde açık analizleri gösteren düğme; dokununca pencere açılır. */
  function legend(d) {
    const o = $('.cv .lg');
    if (!d || E.ro) {
      if (o) o.remove();
      return;
    }
    const t = [d.show.pas && tr("pas_m", d.show.pas), d.show.open && tr("bos_alan"), d.show.off && tr("ofsayt")]
      .filter(Boolean)
      .join(' · ');
    if (o) {
      if (o.lastChild.textContent !== t) o.lastChild.textContent = t;
      return;
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lg';
    b.innerHTML = ic('lens') + '<span></span>';
    b.lastChild.textContent = t;
    b.onclick = lensSheet;
    $('.cv').append(b);
  }
  function pitchSheet() {
    const d = E.doc,
      s = sheet(
        tr("saha_ve_gorunum"),
        `<div class="pt">${Object.entries(T.PITCH)
          .filter(([k]) => k !== 'photo')
          .map(
            ([k, p]) =>
              `<button type="button" data-p="${k}" class="${d.pitch.type === k ? 'on' : ''}"><canvas></canvas>${p.label}</button>`,
          )
          .join(
            '',
          )}</div><button type="button" class="mi" data-ph>${ic('img')}<span>${d.pitch.type === 'photo' ? tr("fotografi_degistir") : tr("fotograf_ustune_ciz")}</span></button>${d.pitch.type === 'photo'
            ? ''
            : `<h4>${tr("yon")}</h4>${seg(
                'o',
                [
                  ['v', tr("dikey")],
                  ['h', tr("yatay")],
                ],
                d.pitch.orient,
              )}`}<h4>${tr("saha_rengi")}</h4><div class="cx">${Object.entries(T.THEMES)
          .map(
            ([k, t]) =>
              `<button type="button" class="ch ${d.pitch.theme === k ? 'on' : ''}" data-h="${k}"><i class="sw" style="background:${t.a}"></i>${t.label}</button>`,
          )
          .join('')}</div><h4>${tr("oyuncu_boyu")}</h4>${seg(
          'z',
          [
            [0.8, tr("kucuk")],
            [1, tr("orta")],
            [1.25, tr("buyuk")],
          ],
          d.size,
        )}\n      <label class="ck"><input type="checkbox" data-sh="names" ${d.show.names ? 'checked' : ''}> ${tr("isimleri_goster")}</label><label class="ck"><input type="checkbox" data-sh="jobs" ${d.show.jobs ? 'checked' : ''}> ${tr("gorevleri_goster")}</label><label class="ck"><input type="checkbox" data-sh="dirs" ${d.show.dirs ? 'checked' : ''}> ${tr("vucut_yonunu_goster")}</label><label class="ck"><input type="checkbox" data-sh="cmds" ${d.show.cmds !== false ? 'checked' : ''}> ${tr("km_goster")}</label><label class="ck"><input type="checkbox" data-sh="photos" ${d.show.photos ? 'checked' : ''}> ${tr("oyuncu_fotograflarini_goster")}</label>\n      ${['a', 'b'].map(t => `<h4>${tr("forma_rengi_2", TEAM[t])}</h4>${swatches(T.TEAM_COLORS, d.teams[t].color, 'c' + t)}<h4>${tr("kaleci_rengi", TEAM[t])}</h4>${swatches([...T.TEAM_COLORS, '#7ED957'], d.teams[t].gk, 'g' + t)}`).join('')}`,
      );
    $$('[data-p]', s).forEach(b => thumb($('canvas', b), T.newDoc({ type: b.dataset.p, orient: 'h' })));
    const re = () => {
      const y = $('.bd', s).scrollTop;
      commit();
      pitchSheet();
      $('.bd', sheetEl).scrollTop = y;
    };
    on(s, 'p', k => {
      const from = T.area(d),
        n = T.setPitch(d, k);
      E.cam = { z: 1, x: 0, y: 0 };
      cam();
      re();
      if (n) {
        closeSheet();
        toast(tr("oge_gorunen_alanin_disinda_kaldi", n), tr("sahaya_sigdir"), () => {
          T.fit(E.doc, from, T.area(E.doc));
          commit();
        });
      }
    });
    $('[data-ph]', s).onclick = () =>
      OUT.pickPhoto(f => {
        if (!E) return;
        leave3();
        T.setPitch(E.doc, 'photo', f);
        E.cam = { z: 1, x: 0, y: 0 };
        cam();
        closeSheet();
        commit();
        toast(tr("fotograf_kondu_ciz_ile_ok_ve"));
      });
    on(s, 'o', v => {
      d.pitch.orient = v;
      E.cam = { z: 1, x: 0, y: 0 };
      cam();
      re();
    });
    on(s, 'h', v => {
      d.pitch.theme = v;
      re();
    });
    on(s, 'z', v => {
      d.size = +v;
      re();
    });
    $$('[data-sh]', s).forEach(
      c =>
        (c.onchange = () => {
          d.show[c.dataset.sh] = c.checked;
          commit();
        }),
    );
    for (const t of ['a', 'b']) {
      on(s, 'c' + t, v => {
        d.teams[t].color = v;
        re();
      });
      on(s, 'g' + t, v => {
        d.teams[t].gk = v;
        re();
      });
    }
  }
  addEventListener('keydown', e => {
    if (SHOW || !E || E.ro || sheetEl || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const c = e.ctrlKey || e.metaKey,
      k = e.key.toLowerCase();
    if (c && k === 'z') {
      e.preventDefault();
      e.shiftKey ? step(E.redo, E.undo) : step(E.undo, E.redo);
    } else if (c && k === 'y') {
      e.preventDefault();
      step(E.redo, E.undo);
    } else if ((k === 'delete' || k === 'backspace') && E.sel.size) {
      e.preventDefault();
      remove(selItems());
    }
  });

  // ---------- Seanslar ve kütüphane (taktik-plan.js) ----------
  const SH = window.bttShow;
  SH.logo.then(() => paint());
  SH.setSource(uid => ST.photo(uid));
  const OUT = window.bttOut({
    T,
    ST,
    S,
    $,
    $$,
    esc,
    ic,
    toast,
    sheet,
    closeSheet,
    menu,
    fail,
    seg,
    on,
    say,
    app,
    photo,
    photoReady,
  });
  const CLUB = window.bttClubUi({
    T,
    ST,
    S,
    SH,
    OUT,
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
    app,
    paint: () => paint(),
    attend: () => YK.open(),
    tour: () => tour(),
    tasks: () => OD.results(),
    join: () => CL.joinSheet(),
    karne: g => KR.open(g),
    list: () => {
      if (!E && !SUB()) renderList();
    },
  });
  const OZET = window.bttOzet({ T, S, $, $$, esc, toast, sheet, closeSheet, seg, on, recs, fail, out: OUT });
  const GO = window.bttGorev({
    T,
    ST,
    S,
    $,
    $$,
    esc,
    ic,
    toast,
    sheet,
    closeSheet,
    confirmBox,
    fail,
    seg,
    on,
    when,
    out: OUT,
    pick: pickSpot,
    present: (l, quiz) => {
      present(l, 0, true, null, quiz);
      return () => SHOW;
    },
  });
  const AI = window.bttAi({ S, ST, $, $$, esc, ic, toast, sheet, closeSheet, L, openEditor: r => openEditor(r) });
  const VI = window.bttVideo({
    T,
    $,
    $$,
    esc,
    ic,
    toast,
    ask,
    menu,
    confirmBox,
    sheet,
    closeSheet,
    fail,
    out: OUT,
    toBoard: async b => {
      const f = await OUT.addPhoto(b),
        d = T.newDoc({ orient: innerWidth > innerHeight ? 'h' : 'v' });
      T.setPitch(d, 'photo', f);
      openEditor(
        await ST.create({
          name: tr("pozisyon", new Date().toLocaleDateString(BTT_LOCALE, { day: 'numeric', month: 'long' })),
          folder: L.folder,
          data: d,
        }),
      );
    },
  });
  const PL = window.bttPlan({
    out: OUT,
    present,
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
    openEditor,
    renderList,
    fillList,
    newSheet,
    copyRec,
    trash,
    goBack,
    app,
    stateText,
    recs,
    byDate,
    when,
  });
  const MD = window.bttMatchDay({
    out: OUT,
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
    openEditor,
    renderList,
    trash,
    goBack,
    leave,
    app,
    stateText,
    recs,
    byDate,
    ozet: x => OZET.open(x),
  });
  /** Listenin üstünde açık duran ekran: seans ya da maç. */
  const SUB = () => (MD.open() ? MD : PL.open() ? PL : null);
  const YK = window.bttYoklama({ S, ST, $, $$, esc, ic, toast, sheet, closeSheet, confirmBox, on, fail, roster: () => CLUB.roster() });
  const SZ = window.bttSezon({ S, ST, $, $$, esc, ic, toast, sheet, closeSheet, confirmBox, seg, on, menu, recs, PL, fail, karne: (g, p) => KR.open(g, p) });
  const KR = window.bttKarne({ S, ST, OUT, $, esc, ic, toast, sheet, closeSheet, seg, on, fail, recs, coach: () => SH.coach() });
  const FT = window.bttFoto({ $, $$, ic, esc, toast, sheet, closeSheet, seg, on, fail, club: () => S.club, make: d => ST.create({ kind: 'board', name: tr("ft_ad", when(Date.now())), data: d, folder: L.folder || null }).then(openEditor).catch(fail) });
  const OD = window.bttOdev({ S, U: window.bttUye, $, $$, esc, ic, toast, sheet, closeSheet, confirmBox, fail, seg, on, when, coach: () => SH.coach(), send: OUT.sendText });
  const CL = window.bttCanli({
    ST,
    U: window.bttUye,
    $,
    esc,
    ic,
    toast,
    sheet,
    closeSheet,
    fail,
    send: OUT.sendText,
    ed: () => E,
    busy: () => !!sheetEl || !!SHOW,
    close: goBack,
    paint: () => paint(),
    open: r => {
      openEditor(r, false, true);
      return E;
    },
    /** Karşıdan gelen değişiklik. Geri al listesindeki hâllere de işlenir: benim geri almam öbür hocanın yaptığını silmez. */
    put(e, d, whole, ops) {
      if (E !== e) return;
      const up = l => l.slice(-25).map(x => JSON.stringify(window.bttCanli.G.apply(JSON.parse(x), ops)));
      if (whole) {
        e.undo.push(e.snap);
        e.redo = [];
      } else {
        e.undo = up(e.undo);
        e.redo = up(e.redo);
      }
      const p = e.doc.pitch;
      e.doc = d;
      e.snap = JSON.stringify(d);
      if (p.type !== d.pitch.type || p.orient !== d.pitch.orient) e.cam = { z: 1, x: 0, y: 0 };
      const has = new Set(d.items.map(i => i.id));
      e.sel = new Set([...e.sel].filter(i => has.has(i)));
      cam();
      save();
      bars();
      paint();
    },
  });
  const TN = window.bttTanitim({ T, $, $$, ic, photo });
  /** Tanıtımın sonunda seçilen ilk iş. */
  const tour = () =>
    TN.open(a => {
      if (a === 'plays')
        playsSheet(null, r => {
          openEditor(r);
          setTool('cmd');
        });
      else if (a === 'new') newSheet();
      else if (a === 'squad') CLUB.roster();
      else CLUB.offer();
    });

  // ---------- Başlat ----------
  history.replaceState({}, '');
  const home = () => {
    renderList();
    if (ST.foreign()) toast(tr("ye_baska_hesap"));
    CLUB.offer();
  };
  window.bttUye
    .gate()
    .then(() => ST.start(window.bttUye.uid()))
    .then(() => window.bttSync.begin())
    .then(() => CLUB.load())
    .then(() =>
      S.club
        ? home()
        : CLUB.setup(() => {
            if (TN.seen()) return home();
            renderList();
            tour();
          }),
    )
    .catch(e => {
      app.innerHTML = `<div class="tk-msg"><b>${tr("uygulama_acilamadi")}</b><p>${esc(e.message || tr("cihazdaki_kayitlar_okunamadi"))}</p><button type="button" class="btn" data-re>${tr("uy_yeniden_dene")}</button></div>`;
      $('[data-re]').onclick = () => location.reload();
    });
})();
