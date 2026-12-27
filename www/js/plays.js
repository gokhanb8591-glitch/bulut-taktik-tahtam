/* Bulut Taktik Tahtam: hazır idman ve maç hareketleri. Her biri yeni bir tahta kurar; hoca istediği oyuncuyu ve komutu değiştirir.
 * Yerler metredir; bizim takım sağa (x büyür) hücum eder, y yukarıdan aşağı sahanın enidir. */
(function (root) {
  'use strict';
  const T = root.bttCore || require('./orders.js');
  /** Adım adım tahta kurar. Oyuncular 'a7', 'b4' gibi takım ve numarayla anılır. */
  function build(type, orient, players, ball) {
    const d = T.newDoc({ type, orient }),
      id = {};
    for (const [key, x, y, gk] of players) {
      const it = {
        id: T.iid(),
        t: 'p',
        team: key[0],
        gk: !!gk,
        role: gk ? 'GK' : null,
        no: +key.slice(1),
        name: '',
        pid: null,
        photo: null,
        x,
        y,
        dir: null,
      };
      id[key] = it.id;
      d.items.push(it);
    }
    if (ball) T.giveBall(d, id[ball]);
    const o = {
      d,
      id,
      equip: (k, x, y, dir = 0, sc = 1) => {
        d.items.push({ id: T.iid(), t: 'e', k, x, y, dir, sc, color: T.EQUIP[k].color });
        return o;
      },
      face: (key, deg) => {
        d.items.find(i => i.id === id[key]).dir = deg;
        return o;
      },
      /** Bir adım: [kim, komut, hedef, ek]. Hedef oyuncu adı ya da [x, y]. */
      step: (...l) => {
        T.giveOrders(
          d,
          l.map(([who, k, to, ex]) => ({
            id: id[who],
            k,
            ...(typeof to === 'string' ? { tg: id[to] } : to ? { to } : {}),
            ...ex,
          })),
        );
        T.setFrame(d, d.fi + 1);
        return o;
      },
      team: (t, kind, ...more) => {
        const l = T.teamOrders(d, t, kind) || [],
          own = more.map(([who, k, to]) => ({ id: id[who], k, ...(typeof to === 'string' ? { tg: id[to] } : to ? { to } : {}) })),
          has = new Set(own.map(x => x.id));
        T.giveOrders(d, [...l.filter(x => !has.has(x.id)), ...own]);
        T.setFrame(d, d.fi + 1);
        return o;
      },
      done: meta => {
        T.setFrame(d, 0);
        d.meta = T.cleanMeta(meta);
        return d;
      },
    };
    return o;
  }
  const PLAYS = [
    {
      k: 'rondo',
      cat: 'idman',
      name: tr("hz_rondo"),
      sub: tr("hz_rondo_alt"),
      make: () =>
        build(
          'blank',
          'h',
          [
            ['a1', 22, 12],
            ['a2', 38, 12],
            ['a3', 38, 28],
            ['a4', 22, 28],
            ['b5', 28, 17],
            ['b6', 32, 23],
          ],
          'a1',
        )
          .equip('disc', 20, 10)
          .equip('disc', 40, 10)
          .equip('disc', 40, 30)
          .equip('disc', 20, 30)
          .step(['a1', 'pas', 'a2'], ['b5', 'kos', [33.5, 15.5]], ['b6', 'kos', [33, 21]])
          .step(['a2', 'pas', 'a3'], ['b5', 'kos', [34, 19]], ['b6', 'pres', 'a3'])
          .step(['a3', 'pas', 'a1'], ['b5', 'kos', [28, 17]], ['b6', 'kos', [31, 22]])
          .step(['a1', 'pas', 'a4'], ['b5', 'pres', 'a4'], ['b6', 'kos', [29, 21]])
          .done({
            topics: [tr("pas"), tr("dar_alan")],
            min: 12,
            area: '16 x 16 m',
            goal: tr("hz_rondo_hedef"),
            notes:
              tr("hz_rondo_not"),
          }),
    },
    {
      k: 'duvar',
      cat: 'idman',
      name: tr("hz_duvar"),
      sub: tr("hz_duvar_alt"),
      make: () =>
        build(
          'half',
          'v',
          [
            ['a8', 72, 40],
            ['a9', 86, 32],
            ['b1', 103, 34, 1],
          ],
          'a8',
        )
          .equip('dummy', 80, 38)
          .equip('cone', 72, 43)
          .step(['a8', 'pas', 'a9'], ['b1', 'bekle'])
          .step(['a9', 'pas', 'a8'], ['a8', 'depar', [89, 42], { m: [79, 44] }])
          .step(['a8', 'sut'], ['b1', 'kos', [103.5, 36]], ['a9', 'kos', [96, 31]])
          .done({
            topics: [tr("pas"), tr("bitiricilik")],
            min: 15,
            area: '35 x 40 m',
            goal: tr("hz_duvar_hedef"),
            notes: tr("hz_duvar_not"),
          }),
    },
    {
      k: 'ucuncu',
      cat: 'idman',
      name: tr("hz_ucuncu"),
      sub: tr("hz_ucuncu_alt"),
      make: () =>
        build(
          'half',
          'v',
          [
            ['a6', 62, 34],
            ['a9', 80, 34],
            ['a7', 72, 52],
            ['b1', 103, 34, 1],
            ['b4', 85, 33],
          ],
          'a6',
        )
          .step(['a6', 'pas', 'a9'], ['b4', 'pres', 'a9'], ['a7', 'kos', [77, 49]])
          .step(['a9', 'pas', 'a6'], ['a6', 'kos', [70, 38]], ['a7', 'kos', [81, 48]])
          .step(['a6', 'pas', 'a7'], ['a7', 'depar', [93, 44]], ['b4', 'kos', [91, 38]])
          .step(['a7', 'sut'], ['b1', 'uc'])
          .done({
            topics: [tr("pas"), tr("cikis")],
            min: 15,
            goal: tr("hz_ucuncu_hedef"),
            notes:
              tr("hz_ucuncu_not"),
          }),
    },
    {
      k: 'birebir',
      cat: 'idman',
      name: tr("hz_birebir"),
      sub: tr("hz_birebir_alt"),
      make: () =>
        build(
          'half',
          'v',
          [
            ['a7', 68, 34],
            ['b4', 86, 34],
            ['b1', 103, 34, 1],
          ],
          'a7',
        )
          .equip('disc', 68, 24)
          .equip('disc', 68, 44)
          .equip('disc', 100, 20)
          .equip('disc', 100, 48)
          .step(['a7', 'sur', [77, 34]], ['b4', 'kos', [85, 34]])
          .step(['a7', 'sur', [86, 42], { m: [80, 40] }], ['b4', 'kos', [87, 36.5]])
          .step(['a7', 'sur', [92, 41]], ['b4', 'pres', 'a7'])
          .step(['a7', 'sut', [105.8, 36.8]], ['b1', 'uc'])
          .done({
            topics: [tr("top_surme"), tr("savunma")],
            min: 12,
            goal: tr("hz_birebir_hedef"),
            notes:
              tr("hz_birebir_not"),
          }),
    },
    {
      k: 'bindirme',
      cat: 'mac',
      name: tr("hz_bindirme"),
      sub: tr("hz_bindirme_alt"),
      make: () =>
        build(
          'half',
          'v',
          [
            ['a7', 78, 57],
            ['a2', 64, 59],
            ['a9', 86, 36],
            ['a11', 84, 16],
            ['a10', 74, 38],
            ['a8', 68, 26],
            ['b1', 103, 34, 1],
            ['b3', 86, 54],
            ['b4', 92, 41],
            ['b5', 92, 30],
            ['b2', 90, 17],
            ['b6', 81, 42],
          ],
          'a7',
        )
          .step(
            ['a7', 'sur', [81, 50]],
            ['a2', 'depar', [84, 63], { m: [74, 63] }],
            ['b3', 'pres', 'a7'],
            ['a9', 'kos', [89, 37]],
          )
          .step(
            ['a7', 'pas', 'a2'],
            ['a2', 'depar', [96, 61]],
            ['b3', 'kos', [92, 56]],
            ['a9', 'kos', [94, 38]],
            ['a11', 'kos', [94, 24]],
            ['b4', 'kos', [96, 41]],
            ['b2', 'tut', 'a11'],
          )
          .step(
            ['a2', 'orta', 'a9'],
            ['a9', 'depar', [99, 36]],
            ['a11', 'kos', [98, 28]],
            ['a10', 'kos', [88, 37]],
            ['b5', 'kos', [95, 33]],
            ['b2', 'kos', [99.5, 24]],
          )
          .step(['a9', 'kafa', [106, 31.4]], ['b4', 'pres', 'a9'])
          .done({
            topics: [tr("cikis"), tr("bitiricilik")],
            goal: tr("hz_bindirme_hedef"),
            notes:
              tr("hz_bindirme_not"),
          }),
    },
    {
      k: 'kontra',
      cat: 'mac',
      name: tr("hz_kontra"),
      sub: tr("hz_kontra_alt"),
      make: () =>
        build(
          'full',
          'v',
          [
            ['a1', 5, 34, 1],
            ['a6', 32, 36],
            ['a4', 22, 28],
            ['a5', 22, 42],
            ['a10', 43, 30],
            ['a7', 46, 54],
            ['a9', 52, 36],
            ['b1', 100, 34, 1],
            ['b8', 40, 38],
            ['b10', 35, 25],
            ['b4', 68, 28],
            ['b5', 68, 42],
            ['b3', 64, 50],
            ['b9', 28, 34],
          ],
          'b8',
        )
          .step(['a6', 'kay', 'b8'], ['a10', 'kos', [47, 28]])
          .step(['a6', 'pas', 'a10'], ['a7', 'depar', [58, 57]], ['a9', 'kos', [60, 32]], ['b3', 'don'])
          .step(
            ['a10', 'pas', 'a7'],
            ['a7', 'depar', [76, 52]],
            ['a9', 'depar', [76, 32]],
            ['b5', 'kos', [78, 42]],
            ['b4', 'kos', [82, 32.5]],
            ['b3', 'kos', [70, 48]],
          )
          .step(
            ['a7', 'sur', [89, 46]],
            ['a9', 'depar', [91, 33]],
            ['b5', 'pres', 'a7'],
            ['b4', 'tut', 'a9'],
            ['b1', 'kos', [101.5, 37]],
          )
          .step(['a7', 'pas', 'a9'], ['a9', 'kos', [94, 27]])
          .step(['a9', 'sut', [106, 36.4]], ['b1', 'kos', [103, 33.5]])
          .done({
            topics: [tr("gecis"), tr("bitiricilik")],
            goal: tr("hz_kontra_hedef"),
            notes:
              tr("hz_kontra_not"),
          }),
    },
    {
      k: 'pres',
      cat: 'mac',
      name: tr("hz_pres"),
      sub: '4-3-3 ile topu kenara zorla ve kap',
      make: () =>
        build(
          'full',
          'v',
          [
            ['a1', 22, 34, 1],
            ['a2', 52, 58],
            ['a4', 46, 42],
            ['a5', 46, 26],
            ['a3', 52, 10],
            ['a6', 60, 34],
            ['a8', 68, 44],
            ['a10', 68, 24],
            ['a7', 80, 54],
            ['a9', 84, 34],
            ['a11', 80, 14],
            ['b1', 101, 34, 1],
            ['b4', 93, 26],
            ['b5', 93, 42],
            ['b2', 86, 10],
            ['b3', 86, 58],
            ['b6', 80, 30],
            ['b8', 72, 51],
            ['b10', 62, 27],
            ['b7', 64, 9],
            ['b11', 64, 60],
            ['b9', 52, 34],
          ],
          'b5',
        )
          .team('a', 'press', ['b5', 'bekle'])
          .team('a', 'press', ['b5', 'pas', 'b3'], ['a7', 'pres', 'b3'], ['a9', 'kos', [90, 46]])
          .team('a', 'press', ['b3', 'sur', [80, 61]], ['a7', 'pres', 'b3'], ['a2', 'tut', 'b11'])
          .step(['a7', 'kay', 'b3'], ['a9', 'kos', [88, 36]], ['a8', 'kos', [80, 48]], ['a11', 'kos', [88, 24]])
          .step(['a7', 'pas', 'a9'], ['a9', 'depar', [95, 33]])
          .step(['a9', 'sut', [106, 36.6]])
          .done({
            topics: [tr("pres"), tr("savunma")],
            goal: tr("hz_pres_hedef"),
            notes:
              tr("hz_pres_not"),
          }),
    },
    {
      k: 'cikis',
      cat: 'mac',
      name: tr("hz_cikis"),
      sub: tr("hz_cikis_alt"),
      make: () =>
        build(
          'full',
          'v',
          [
            ['a1', 5, 34, 1],
            ['a4', 16, 40],
            ['a5', 16, 28],
            ['a2', 26, 58],
            ['a3', 26, 10],
            ['a6', 30, 34],
            ['a8', 42, 46],
            ['a10', 44, 22],
            ['a7', 60, 60],
            ['a9', 64, 34],
            ['a11', 60, 8],
            ['b9', 34, 39],
            ['b10', 30, 26],
            ['b7', 40, 12],
            ['b11', 40, 56],
            ['b6', 48, 40],
            ['b8', 48, 27],
            ['b1', 100, 34, 1],
          ],
          'a1',
        )
          .step(
            ['a4', 'kos', [12, 52]],
            ['a5', 'kos', [12, 16]],
            ['a6', 'kos', [22, 34]],
            ['a2', 'kos', [36, 63]],
            ['a3', 'kos', [36, 5]],
          )
          .step(['a1', 'pas', 'a4'], ['b9', 'kos', [20, 47]], ['b11', 'kos', [36, 58]])
          .step(['a4', 'pas', 'a6'], ['a6', 'kos', [23, 40]], ['b9', 'pres', 'a4'], ['b10', 'kos', [27, 32]])
          .step(['a6', 'pas', 'a2'], ['b11', 'pres', 'a2'], ['a8', 'kos', [48, 53]])
          .step(['a2', 'pas', 'a8'], ['a7', 'depar', [74, 60]], ['b6', 'pres', 'a8'])
          .step(['a8', 'pas', 'a7'], ['a7', 'depar', [86, 56]], ['a9', 'depar', [84, 36]], ['a11', 'depar', [82, 14]])
          .done({
            topics: [tr("cikis"), tr("pas")],
            goal: tr("hz_cikis_hedef"),
            notes:
              tr("hz_cikis_not"),
          }),
    },
    {
      k: 'korner',
      cat: 'mac',
      name: tr("hz_korner"),
      sub: tr("hz_korner_alt"),
      make: () =>
        build(
          'box',
          'v',
          [
            ['a7', 104, 59],
            ['a9', 92, 40],
            ['a4', 90, 34],
            ['a5', 90, 29],
            ['a10', 86, 24],
            ['a8', 84, 42],
            ['b1', 103.5, 34, 1],
            ['b4', 95, 39],
            ['b5', 96, 33],
            ['b6', 95, 28],
            ['b2', 103, 38.5],
            ['b8', 99, 53],
          ],
          'a7',
        )
          .face('a7', -100)
          .step(['a9', 'kos', [94, 45]], ['a4', 'kos', [92, 37]], ['b4', 'tut', 'a9'])
          .step(
            ['a7', 'orta', 'a4'],
            ['a4', 'depar', [99.5, 40.5]],
            ['a9', 'kos', [96, 49]],
            ['a5', 'depar', [99, 31]],
            ['a10', 'kos', [96, 23]],
            ['b4', 'pres', 'a9'],
            ['b6', 'kos', [98, 25.5]],
            ['b5', 'kos', [98, 35]],
          )
          .step(['a4', 'kafa', [106, 32]], ['a5', 'kos', [101.5, 31]], ['b5', 'pres', 'a4'])
          .done({
            topics: [tr("duran_top")],
            goal: tr("hz_korner_hedef"),
            notes:
              tr("hz_korner_not"),
          }),
    },
  ];
  /** Core'daki kısa oyunlar (verkaç, korner, serbest vuruş …) da aynı listededir. */
  const READY = [
    ...PLAYS,
    ...T.PLAYS.map((p, i) => ({
      k: 'oyun' + i,
      cat: p.sp ? 'duran' : 'mac',
      name: p.n,
      sub: tr("adim", p.steps.length),
      sp: p.sp,
      make: () => T.buildPlay(p, 'v'),
    })),
  ];
  Object.assign(T, { READY });
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
