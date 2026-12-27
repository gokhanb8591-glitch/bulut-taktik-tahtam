/* Kolay başlangıç: yeni hocaya bir dakikalık tanıtım. Her sayfada gerçek tahta oynar; istenen yerde geçilir, sonunda ilk iş seçilir. Kulüp menüsünden yeniden açılır. */
window.bttTanitim = u => {
  'use strict';
  const { T, $, $$, ic, L } = u, KEY = 'btt_tanitim'; let el = null, raf = 0;
  const seen = () => { try { return !!localStorage.getItem(KEY); } catch (_) { return true; } }, mark = () => { try { localStorage.setItem(KEY, '1'); } catch (_) {} };
  const play = k => () => (T.READY.find(p => p.k === k) || T.READY[0]).make(), form = () => { const d = T.newDoc({ orient: 'v' }); T.applyFormation(d, 'a', '4-3-3', 'half'); T.addFrame(d); T.syncFrames(d); const p = d.items.filter(i => i.t === 'p')[9]; p.tr[1] = [p.x + 14, p.y - 9, null]; return T.normalize(d); };
  const PAGES = [['tn_1', form, 'team'], ['tn_2', play('duvar'), 'cmd'], ['tn_3', play('korner'), 'cube'], ['tn_4', null, 'squad'], ['tn_5', play('bindirme'), 'share']];
  function close() { cancelAnimationFrame(raf); if (el) el.remove(); el = null; mark(); }
  function open(done) {
    close(); let k = 0; el = document.createElement('div'); el.className = 'tn'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', tr("tn_baslik")); document.body.append(el);
    const end = a => { close(); done && done(a); }, me = el;
    const draw = () => {
      cancelAnimationFrame(raf); const last = k === PAGES.length, [t, mk, icon] = PAGES[k] || [];
      me.innerHTML = `<div class="tnh"><span class="tnd" aria-label="${tr("tn_sayfa", Math.min(k + 1, PAGES.length + 1), PAGES.length + 1)}">${Array.from({ length: PAGES.length + 1 }, (_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('')}</span>${last ? '' : `<button type="button" class="ln" data-skip>${tr("tn_gec")}</button>`}</div>${last ? `<div class="tnb"><h2>${tr("tn_son")}</h2><p>${tr("tn_son_notu")}</p><button type="button" class="mi" data-go="plays">${ic('cmd')}<span><b>${tr("tn_hazir")}</b><br><small>${tr("tn_hazir_notu")}</small></span></button><button type="button" class="mi" data-go="new">${ic('plus')}<span><b>${tr("tn_yeni")}</b><br><small>${tr("tn_yeni_notu")}</small></span></button><button type="button" class="mi" data-go="squad">${ic('squad')}<span><b>${tr("tn_kadro")}</b><br><small>${tr("tn_kadro_notu")}</small></span></button></div>` : `<div class="tnv">${mk ? '<canvas aria-hidden="true"></canvas>' : `<div class="tnl">${['tn_l1', 'tn_l2', 'tn_l3', 'tn_l4'].map(x => `<p>${ic('check')}<span>${tr(x)}</span></p>`).join('')}</div>`}</div><div class="tnt">${ic(icon)}<h2>${tr(t)}</h2><p>${tr(t + '_metin')}</p></div>`}<div class="tnf">${k ? `<button type="button" class="btn g" data-pr>${tr("geri")}</button>` : ''}${last ? `<button type="button" class="btn" data-skip>${tr("tn_kapat")}</button>` : `<button type="button" class="btn" data-nx>${tr("tn_ileri")}</button>`}</div>`;
      $$('[data-skip]', me).forEach(b => (b.onclick = () => end(null))); $$('[data-go]', me).forEach(b => (b.onclick = () => end(b.dataset.go))); const n = $('[data-nx]', me), p = $('[data-pr]', me); if (n) n.onclick = () => { k++; draw(); }; if (p) p.onclick = () => { k--; draw(); }; (n || $('[data-go]', me)).focus({ preventScroll: true });
      const c = $('canvas', me); if (!c) return; const box = c.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = box.width, H = box.height, g = c.getContext('2d'), pl = T.player({ ...window.bttShow.fitOrient(mk(), W, H), mark: false }); c.width = W * d; c.height = H * d; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let t0 = 0, x = 0, last0 = 0; const tick = now => { if (!me.isConnected) return; t0 = t0 || now; const dt = Math.min(0.1, (now - (last0 || now)) / 1000); last0 = now; if (now - t0 > 600 && x < pl.n - 1) x = Math.min(pl.n - 1, x + dt / pl.doc.frames[Math.floor(x) + 1].s); else if (x >= pl.n - 1) { if (now - t0 > 1e9) return; if (!tick.w) tick.w = now; if (now - tick.w > 1200) { x = 0; t0 = now; tick.w = 0; } } pl.at(calm ? pl.n - 1 : x); g.setTransform(d, 0, 0, d, 0, 0); T.render(g, pl.doc, W, H, u.photo); if (!calm) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
    };
    draw();
  }
  return { open, seen, mark, close, showing: () => !!el };
};
