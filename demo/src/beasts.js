// Le forme delle specie: corporatura, proporzioni, colori e parti. Ogni colore ha due facce: [tinta in Autumn, materiale negli aspetti cupi].
// La sagoma viene prima di tutto: ognuna deve distinguersi a 20-30 pixel, anche senza colore.
const T = 2 * Math.PI, S = Math.sin, C = Math.cos
export const BEASTS = {
  // ================= Autumn Woods
  cervo: {                                                               // cervo di sorbo: palchi enormi carichi di foglie
    rig: 'quadrupede', o: { h: .78, nk: [0, 1.0, .42], tl: [0, .95, -.5], fz: .34, bz: -.36, lx: .15 },
    pal: { a: [0x8a5a3a, 'fur'], b: [0xc98a52, 'leather'], c: [0x5a3b2c, 'bark'], d: [0xd9482f, 'tabard'], e: [0xffe08a, 'e_eye'] },
    parts(b) {
      b.ball('corpo', 'a', [0, .92, .02], [.24, .27, .52]).ball('corpo', 'b', [0, 1.0, .36], [.2, .26, .2]).tube('testa', 'a', [[0, .98, .4], [0, 1.28, .62], [0, 1.42, .72]], [.16, .11, .1]).box('testa', 'b', [0, 1.4, .86], [.16, .15, .34], { rx: .25, taper: .8 }).ball('coda', 'd', [0, .98, -.58], [.09, .12, .1], { rows: 3 })
      for (const [z, x, y] of [['z1', .15, .34], ['z2', -.15, .34], ['z3', .15, -.36], ['z4', -.15, -.36]]) b.tube(z, 'c', [[x, .85, y], [x, .42, y + .03], [x, 0, y]], [.09, .05, .055], 4)
      b.pair(q => { b.ball('testa', 'e', [.075 * q, 1.47, .84], .035, { rows: 3, seg: 4 }).tube('testa', 'c', [[.06 * q, 1.5, .7], [.3 * q, 1.75, .6], [.5 * q, 2.05, .66], [.46 * q, 2.35, .74]], [.045, .04, .03, .01], 4).tube('testa', 'c', [[.3 * q, 1.75, .6], [.62 * q, 1.82, .48]], [.035, .01], 4).tube('testa', 'c', [[.48 * q, 2.02, .66], [.78 * q, 2.2, .6]], [.03, .01], 4); for (const [x, y, z] of [[.5, 2.34, .74], [.8, 2.2, .6], [.64, 1.84, .48], [.34, 1.84, .62]]) b.ball('testa', 'd', [x * q, y, z], [.13, .1, .13], { seg: 5, rows: 3 }) })
    }
  },
  falena: {                                                              // falena lanterna: ali larghissime, ventre acceso
    rig: 'volante', o: { h: 1.25, wx: .1, beat: .9 },
    pal: { a: [0xa89a86, 'fur'], b: [0xd8c08a, 'gown'], c: [0x5a4648, 'hair'], d: [0x8a4a3a, 'tabard'], e: [0xffd46a, 'e_lamp'] },
    parts(b) {
      b.ball('corpo', 'a', [0, 1.28, .12], [.17, .17, .22]).ball('testa', 'a', [0, 1.36, .36], .13).ball('coda', 'e', [0, 1.12, -.2], [.16, .17, .3]).tube('coda', 'c', [[0, 1.2, -.02], [0, 1.16, -.06]], [.17, .17], 6)
      b.pair(q => {
        b.ball('testa', 'e', [.07 * q, 1.39, .46], .045, { seg: 4, rows: 3 }).tube('testa', 'c', [[.05 * q, 1.46, .4], [.16 * q, 1.7, .52], [.34 * q, 1.78, .5]], [.02, .03, .008], 3)
        const w = q > 0 ? 'aS' : 'aD'; b.fin(w, 'b', [[.08 * q, 1.34, .1], [.4 * q, 1.4, .5], [1.02 * q, 1.42, .46], [1.1 * q, 1.4, .1], [.7 * q, 1.36, -.12]]).fin(w, 'a', [[.08 * q, 1.32, .02], [.7 * q, 1.35, -.1], [.78 * q, 1.32, -.5], [.44 * q, 1.3, -.72], [.14 * q, 1.3, -.3]]).ball(w, 'd', [.76 * q, 1.42, .2], [.13, .02, .13], { rows: 2, seg: 6 }).ball(w, 'c', [.76 * q, 1.44, .2], [.06, .02, .06], { rows: 2, seg: 5 }).ball(w, 'd', [.5 * q, 1.34, -.4], [.09, .02, .09], { rows: 2, seg: 5 })
      })
    }
  },
  // ================= Drowned Moor
  rospo: {                                                               // rospo di palude: quasi solo bocca, dorso di torba e canne
    rig: 'ammasso', o: { h: .5, jaw: [0, .5, -.2], sw: .52, sh: .35 },
    pal: { a: [0x5f7a4a, 'skin'], b: [0x3f5a44, 'cloth'], c: [0xc8c98a, 'bone'], d: [0x8a2f3a, 'tabard'], e: [0xffe45a, 'e_eye'], f: [0x8a7a4a, 'string'] },
    parts(b) {
      b.ball('corpo', 'a', [0, .4, 0], [.68, .36, .62], { seg: 8 }).ball('bocca', 'b', [0, .62, -.02], [.66, .3, .62], { seg: 8 }).ball('corpo', 'd', [0, .52, .16], [.5, .12, .42], { rows: 3 })
      b.pair(q => { b.ball('bocca', 'c', [.34 * q, .92, .2], .15).ball('bocca', 'e', [.36 * q, .95, .3], .085, { rows: 3 }).ball(q > 0 ? 'bS' : 'bD', 'a', [.6 * q, .16, .32], [.16, .16, .24]).ball('corpo', 'b', [.62 * q, .22, -.3], [.22, .24, .34]) })
      for (let i = 0; i < 5; i++) b.tube('bocca', 'f', [[-.3 + i * .15, .8, -.25 - (i % 2) * .15], [-.38 + i * .19, 1.15 + (i % 2) * .22, -.36]], [.025, .012], 3); for (let i = 0; i < 6; i++) b.tube('bocca', 'c', [[-.4 + i * .16, .56, .5 - Math.abs(i - 2.5) * .05], [-.4 + i * .16, .42, .52 - Math.abs(i - 2.5) * .05]], [.035, .004], 3)
    }
  },
  canneto: {                                                             // uomo-canna: altissimo e sottile, ventaglio di canne in testa
    rig: 'bipede', o: { hip: .95, sh: 1.62, sw: .2, lx: .1, hd: 1.72, el: 1.2, sway: .5, cast: 'lancio' },
    pal: { a: [0xa3ad62, 'root'], b: [0x7a8c4e, 'cloth'], c: [0xb0793a, 'fur'], d: [0xcdbf7a, 'string'], e: [0xbfffd0, 'e_lamp'] },
    parts(b) {
      b.tube('corpo', 'a', [[0, .92, 0], [0, 1.3, .03], [0, 1.7, 0]], [.11, .15, .12]).tube('corpo', 'b', [[0, 1.12, 0], [0, .72, 0]], [.15, .3], 7).ball('testa', 'b', [0, 1.82, .05], [.13, .17, .15]).box('testa', 'e', [0, 1.84, .19], [.2, .045, .03])
      b.pair(q => { const [u, l, g] = q > 0 ? ['bS', 'aS', 'gS'] : ['bD', 'aD', 'gD']; b.tube(g, 'a', [[.1 * q, .95, 0], [.12 * q, .5, .06], [.1 * q, 0, 0]], [.07, .045, .05], 4).tube(u, 'a', [[.2 * q, 1.62, 0], [.24 * q, 1.2, 0]], [.055, .045], 4).tube(l, 'a', [[.24 * q, 1.2, 0], [.25 * q, .74, .04]], [.045, .03], 4) })
      b.tube('aD', 'd', [[-.25, .5, .02], [-.25, 1.95, .1]], [.025, .02], 4).tube('aD', 'd', [[-.25, 1.95, .1], [-.25, 2.2, .12]], [.06, .004], 4)
      for (let i = 0; i < 7; i++) { const x = (i - 3) * .11, y = 2.55 - Math.abs(i - 3) * .12; b.tube('testa', 'd', [[x * .4, 1.92, -.02], [x * 1.5, y, -.08]], [.02, .015], 3); if (i % 2) b.tube('testa', 'c', [[x * 1.25, y - .24, -.07], [x * 1.55, y + .04, -.08]], [.05, .045], 5) }
    }
  },
  sagrestano: {                                                          // sagrestano annegato: gobbo, campana enorme sulla schiena
    rig: 'bipede', o: { hip: .5, sh: 1.12, sw: .32, lx: .15, hd: 1.2, el: .78, lean: .22 },
    pal: { a: [0x3f5560, 'robe'], b: [0x8aa39a, 'skin'], c: [0xa8843a, 'gold'], d: [0x2c3a42, 'cloth'], e: [0x9fffe0, 'e_lamp'], f: [0x6a5236, 'wood'] },
    parts(b) {
      b.tube('corpo', 'a', [[0, .18, -.02], [0, .7, 0], [0, 1.2, .02]], [.42, .32, .25], 8).ball('testa', 'b', [0, 1.38, .22], [.15, .17, .16]).tube('testa', 'd', [[0, 1.36, .1], [0, 1.55, .12], [0, 1.68, .02]], [.2, .17, .03], 6)
      b.pair(q => { const [u, l, g] = q > 0 ? ['bS', 'aS', 'gS'] : ['bD', 'aD', 'gD']; b.ball('testa', 'e', [.06 * q, 1.4, .36], .035, { seg: 4, rows: 3 }).box(g, 'd', [.15 * q, .14, .05], [.18, .3, .3]).tube(u, 'a', [[.32 * q, 1.14, 0], [.4 * q, .78, .02]], [.12, .1], 5).tube(l, 'b', [[.4 * q, .8, .02], [.4 * q, .48, .1]], [.07, .06], 5) })
      b.tube('corpo', 'c', [[0, .95, -.5], [0, 1.12, -.5], [0, 1.5, -.48], [0, 1.72, -.46], [0, 1.8, -.46]], [.5, .42, .3, .24, .06], 9).tube('corpo', 'f', [[-.5, 1.84, -.42], [.5, 1.84, -.42]], [.05, .05], 4).ball('corpo', 'c', [0, .92, -.5], .12, { rows: 3 }).tube('aD', 'f', [[-.4, .2, .14], [-.4, 1.25, .16]], [.035, .035], 4).ball('aD', 'c', [-.4, 1.3, .16], .13)
    }
  },
  mignatta: {                                                            // groviglio di sanguisughe: tre code e una ventosa davanti
    rig: 'strisciante', o: { n: 6, step: .26, h: .24, front: .5, wave: .15, rear: .5 },
    pal: { a: [0x4a2f3f, 'leather'], b: [0x7a3a4a, 'skin'], c: [0xd9566a, 'tabard'], d: [0xe8d8b8, 'bone'] },
    parts(b) {
      const r = [.2, .27, .29, .25, .19, .12]; r.forEach((k, i) => b.ball('s' + i, i % 2 ? 'b' : 'a', [0, k + .02, .5 - i * .26], [k, k, .22]))
      b.ball('s0', 'c', [0, .24, .66], [.19, .19, .07]); for (let i = 0; i < 7; i++) { const a = i / 7 * T; b.tube('s0', 'd', [[S(a) * .16, .24 + C(a) * .16, .7], [S(a) * .07, .24 + C(a) * .07, .82]], [.03, .003], 3) }
      b.pair(q => b.tube('s4', 'a', [[.1 * q, .2, -.5], [.4 * q, .22, -.8], [.5 * q, .1, -1.1]], [.12, .1, .02], 5).tube('s2', 'b', [[.2 * q, .3, 0], [.48 * q, .42, .2], [.6 * q, .28, .48]], [.11, .09, .03], 5).ball('s2', 'c', [.6 * q, .28, .5], .07, { rows: 3 })).tube('s5', 'a', [[0, .14, -.8], [0, .1, -1.15]], [.1, .01], 5)
    }
  },
  torba: {                                                               // cumulo di torba: zolla larga, crepe accese, ciuffi d'erba
    rig: 'ammasso', o: { h: .7, jaw: [0, .8, .1], sw: .62, sh: .8 },
    pal: { a: [0x4a3a30, 'bark'], b: [0x6a523c, 'root'], c: [0x7f9a4a, 'cloth'], d: [0x2f2622, 'sock'], e: [0xc8ff7a, 'e_lamp'] },
    parts(b) {
      b.ball('corpo', 'a', [0, .5, 0], [.66, .52, .56], { seg: 7 }).ball('corpo', 'b', [-.16, .95, -.06], [.46, .4, .42], { seg: 6 }).ball('bocca', 'a', [.1, 1.24, .02], [.32, .26, .3], { seg: 5 }).box('corpo', 'd', [0, .72, .5], [.52, .16, .1])
      b.pair(q => { const u = q > 0 ? 'bS' : 'bD'; b.ball(u, 'b', [.72 * q, .62, .06], [.22, .4, .24], { seg: 5 }).ball(u, 'a', [.78 * q, .2, .12], [.26, .2, .28], { seg: 5 }).ball('bocca', 'e', [.13 * q + .08, 1.28, .28], .055, { seg: 4, rows: 3 }) })
      for (let i = 0; i < 8; i++) { const a = i / 8 * T, r = .25; b.tube(i % 2 ? 'corpo' : 'bocca', 'c', [[S(a) * r, 1.25, C(a) * r - .05], [S(a) * r * 1.9, 1.62, C(a) * r * 1.8 - .05]], [.05, .004], 3) }
    }
  },
  candela: {                                                             // candela di palude: cera colata che galleggia, fiamma in testa, tre moccoli attorno
    rig: 'fluttuante', o: { h: .8, sh: 1.1, sw: .2, hd: 1.4 },
    pal: { a: [0xe8dcc0, 'bone'], b: [0xbfae90, 'string'], c: [0x4a4256, 'robe'], e: [0x9fe8ff, 'e_lamp'], f: [0xe8ffff, 'e_magic'] },
    parts(b) {
      b.tube('corpo', 'a', [[0, .5, 0], [0, .9, 0], [0, 1.35, 0]], [.16, .23, .19], 7).tube('orlo', 'b', [[0, .85, 0], [0, .5, 0], [0, .16, -.06]], [.24, .2, .02], 6).tube('testa', 'e', [[0, 1.4, 0], [0, 1.58, 0], [0, 1.98, -.03]], [.07, .15, .005], 6).box('corpo', 'c', [0, 1.14, .2], [.2, .06, .06])
      b.pair(q => b.ball('corpo', 'c', [.075 * q, 1.24, .17], [.04, .06, .04], { seg: 4, rows: 3 }).tube(q > 0 ? 'bS' : 'bD', 'b', [[.2 * q, 1.1, 0], [.36 * q, .86, .06], [.34 * q, .6, .12]], [.06, .045, .02], 4))
      for (let i = 0; i < 3; i++) { const a = i / 3 * T, x = S(a) * .62, z = C(a) * .62; b.tube('corona', 'a', [[x, .74, z], [x, .98, z]], [.08, .075], 5).tube('corona', 'f', [[x, 1.0, z], [x, 1.08, z], [x, 1.26, z]], [.03, .06, .003], 4) }
    }
  },
  // ================= Ember Quarry
  scoria: {                                                              // portatore di scorie: un masso fuso sulle spalle, gambe corte
    rig: 'bruto', o: { hip: .5, sh: 1.2, sw: .58, hd: 1.15, el: .72, lean: .12 },
    pal: { a: [0x4a4048, 'stone'], b: [0x8a5a48, 'skin'], c: [0x2f2a30, 'sock'], d: [0x6a4a34, 'leather'], e: [0xff7a2a, 'e_magic'] },
    parts(b) {
      b.ball('corpo', 'b', [0, .92, 0], [.5, .46, .36], { seg: 7 }).tube('corpo', 'd', [[0, .62, 0], [0, .38, 0]], [.42, .46], 7).ball('testa', 'b', [0, 1.12, .38], [.17, .17, .17]).box('testa', 'c', [0, 1.2, .5], [.28, .08, .1])
      b.ball('corpo', 'a', [0, 1.78, -.16], [.72, .56, .6], { seg: 6 }).ball('corpo', 'a', [.4, 1.55, .1], .3, { seg: 5, rows: 3 }).tube('corpo', 'e', [[-.5, 1.95, .28], [-.1, 1.72, .46], [.26, 1.98, .4]], [.05, .07, .04], 4).tube('corpo', 'e', [[-.1, 1.72, .46], [-.16, 1.42, .38]], [.06, .03], 4).tube('corpo', 'e', [[.3, 2.2, -.1], [.52, 1.9, .22]], [.05, .05], 4)
      b.pair(q => { const [u, l, g] = q > 0 ? ['bS', 'aS', 'gS'] : ['bD', 'aD', 'gD']; b.box(g, 'd', [.24 * q, .24, 0], [.3, .5, .34]).box(g, 'c', [.24 * q, .07, .06], [.32, .14, .42]).ball('testa', 'e', [.07 * q, 1.13, .54], .035, { seg: 4, rows: 3 }).tube(u, 'b', [[.58 * q, 1.24, 0], [.68 * q, .72, .04]], [.2, .17], 6).tube(l, 'b', [[.68 * q, .74, .04], [.66 * q, .34, .12]], [.16, .19], 6) })
    }
  },
  zecca: {                                                               // zecca di brace: piccola, sacca enorme e incandescente
    rig: 'ragno', o: { h: .3, legs: 6, lx: .12, span: .46 },
    pal: { a: [0x3a2a2a, 'sock'], b: [0x7a4030, 'leather'], c: [0xffb04a, 'e_lamp'], e: [0xff5a1e, 'e_magic'] },
    parts(b) {
      b.ball('corpo', 'b', [0, .32, .1], [.17, .13, .2]).ball('addome', 'e', [0, .48, -.24], [.31, .3, .34], { seg: 7 }).pair(q => b.ball('testa', 'c', [.06 * q, .36, .32], .04, { seg: 4, rows: 3 }))
      for (const [y, r] of [[.38, .335], [.58, .305]]) b.tube('addome', 'a', [[0, y - .025, -.24], [0, y + .025, -.24]], [r, r], 7)
      for (let i = 0; i < 3; i++) b.pair(q => { const z = .23 * (1 - i), n = 'z' + i + (q > 0 ? 'S' : 'D'); b.tube(n, 'a', [[.12 * q, .3, z * .5], [.42 * q, .46, z * 1.5], [.6 * q, 0, z * 2.2]], [.045, .035, .015], 4) })
    }
  },
  vespa: {                                                               // vespa di fornace: vitino, pungiglione lungo, ali strette
    rig: 'volante', o: { h: 1.35, wx: .08, wz: .08, beat: 1.1 },
    pal: { a: [0x2f2428, 'sock'], b: [0xe08a2a, 'gold'], c: [0xe8d8b0, 'string'], e: [0xffc84a, 'e_eye'], f: [0xff6a1e, 'e_magic'] },
    parts(b) {
      b.ball('corpo', 'a', [0, 1.38, .1], [.17, .17, .2]).box('testa', 'b', [0, 1.4, .4], [.24, .2, .16], { taper: 1.3 }).tube('coda', 'a', [[0, 1.34, -.1], [0, 1.3, -.2]], [.05, .06], 5).tube('coda', 'b', [[0, 1.3, -.2], [0, 1.18, -.42]], [.1, .21], 6).tube('coda', 'a', [[0, 1.18, -.42], [0, 1.04, -.58]], [.215, .2], 6).tube('coda', 'b', [[0, 1.04, -.58], [0, .84, -.7]], [.2, .12], 6).tube('coda', 'f', [[0, .84, -.7], [0, .48, -.66]], [.07, .004], 4)
      b.pair(q => { const w = q > 0 ? 'aS' : 'aD'; b.ball('testa', 'e', [.11 * q, 1.45, .46], [.055, .08, .05], { seg: 4, rows: 3 }).tube('testa', 'a', [[.06 * q, 1.5, .44], [.14 * q, 1.66, .66]], [.022, .012], 3).fin(w, 'c', [[.08 * q, 1.5, .12], [.5 * q, 1.56, .34], [1.05 * q, 1.58, .22], [.98 * q, 1.56, .06], [.4 * q, 1.52, 0]]).fin(w, 'c', [[.08 * q, 1.5, .04], [.62 * q, 1.52, -.08], [.7 * q, 1.5, -.26], [.3 * q, 1.5, -.18]]); for (let i = 0; i < 2; i++) b.tube('corpo', 'a', [[.1 * q, 1.28, .16 - i * .14], [.26 * q, 1.08, .18 - i * .16], [.2 * q, .84, .12 - i * .16]], [.025, .02, .008], 3) })
    }
  },
  bocca: {                                                               // bocca di fornace: forno di mattoni con grata, camino fumante e zampette
    rig: 'ammasso', o: { h: .7, jaw: [0, .98, -.2], sw: .5, sh: .3 },
    pal: { a: [0x8a4a3a, 'stone'], b: [0x5a4a50, 'metal'], c: [0x3a2c2c, 'sock'], e: [0xff8a2a, 'e_magic'], f: [0xffd27a, 'e_lamp'] },
    parts(b) {
      b.box('corpo', 'a', [0, .62, 0], [1.05, .9, .9], { taper: .86 }).box('corpo', 'e', [0, .6, .44], [.66, .44, .06]).box('corpo', 'b', [0, .34, .48], [.86, .1, .1]).box('bocca', 'b', [0, .88, .46], [.86, .12, .12]).box('bocca', 'a', [0, 1.14, -.02], [.94, .2, .8], { taper: .8 })
      for (let i = 0; i < 4; i++) b.tube('bocca', 'b', [[-.27 + i * .18, .86, .5], [-.27 + i * .18, .5, .52]], [.045, .008], 4)
      b.tube('bocca', 'b', [[.2, 1.2, -.18], [.2, 1.72, -.2]], [.15, .13], 6).tube('bocca', 'b', [[.2, 1.7, -.2], [.2, 1.8, -.2]], [.2, .2], 6).ball('bocca', 'e', [.2, 1.82, -.2], [.12, .07, .12], { rows: 3 }).pair(q => { b.ball('bocca', 'f', [.24 * q, 1.12, .38], .07, { seg: 4, rows: 3 }); for (const z of [.3, -.32]) b.box(q > 0 ? 'bS' : 'bD', 'c', [.42 * q, .1, z], [.24, .24, .26]) })
    }
  },
  geometra: {                                                            // capocava: elmetto con lume, piccone in spalla, cappotto corto
    rig: 'bipede', o: { hip: .55, sh: 1.18, sw: .34, lx: .15, hd: 1.3, el: .84, lean: .1 },
    pal: { a: [0x8a6a4a, 'leather'], b: [0x4a3e40, 'cloth'], c: [0xb0a4a0, 'skin'], d: [0x9aa0a8, 'edge'], e: [0xffe28a, 'e_lamp'], f: [0x6a4a30, 'wood'], g: [0xc8963c, 'gold'] },
    parts(b) {
      b.box('corpo', 'a', [0, .92, 0], [.62, .7, .4], { taper: 1.12 }).box('corpo', 'b', [0, .62, 0], [.66, .14, .44]).ball('testa', 'c', [0, 1.42, .04], [.15, .17, .16]).tube('testa', 'b', [[0, 1.32, .14], [0, 1.2, .18]], [.13, .02], 5).tube('testa', 'g', [[0, 1.48, .03], [0, 1.52, .03]], [.3, .28], 8).tube('testa', 'g', [[0, 1.52, .03], [0, 1.7, .03]], [.2, .1], 7).ball('testa', 'e', [0, 1.6, .22], .085, { rows: 3 })
      b.pair(q => { const [u, l, g] = q > 0 ? ['bS', 'aS', 'gS'] : ['bD', 'aD', 'gD']; b.box(g, 'b', [.15 * q, .3, 0], [.2, .52, .22]).box(g, 'f', [.15 * q, .06, .05], [.22, .12, .34]).tube(u, 'a', [[.34 * q, 1.2, 0], [.4 * q, .84, 0]], [.11, .09], 5).tube(l, 'a', [[.4 * q, .86, 0], [.38 * q, .56, .08]], [.09, .07], 5).ball(l, 'c', [.38 * q, .52, .1], .08, { rows: 3 }) })
      b.tube('aD', 'f', [[-.38, .3, .04], [-.38, 1.62, .2]], [.035, .035], 4).tube('aD', 'd', [[-.38, 1.42, -.34], [-.38, 1.64, -.06], [-.38, 1.68, .24], [-.38, 1.56, .54], [-.38, 1.34, .78]], [.01, .06, .08, .06, .008], 4)
    }
  },
  velo: {                                                                // velo di cenere: lenzuolo strappato senza volto, dita lunghe
    rig: 'fluttuante', o: { h: .95, sh: 1.45, sw: .26, hd: 1.55 },
    pal: { a: [0x8f8a90, 'robe'], b: [0x5c565f, 'cloth'], c: [0x2a2428, 'void'], e: [0xff9a4a, 'e_eye'], f: [0xc8c0b8, 'bone'] },
    parts(b) {
      b.tube('corpo', 'a', [[0, .8, 0], [0, 1.25, 0], [0, 1.55, 0]], [.32, .27, .2], 8).ball('testa', 'a', [0, 1.72, .02], [.21, .24, .22]).ball('testa', 'c', [0, 1.7, .12], [.14, .16, .13]).pair(q => b.ball('testa', 'e', [.055 * q, 1.73, .24], .035, { seg: 4, rows: 3 }))
      for (let i = 0; i < 8; i++) { const a = i / 8 * T, k = i % 2 ? .1 : .34; b.tube('orlo', i % 2 ? 'a' : 'b', [[S(a) * .24, .95, C(a) * .24], [S(a) * .36, .62, C(a) * .34 - .04], [S(a) * .46, k, C(a) * .44 - .16]], [.15, .11, .006], 3) }
      b.pair(q => { const u = q > 0 ? 'bS' : 'bD'; b.tube(u, 'a', [[.24 * q, 1.48, 0], [.5 * q, 1.2, .08], [.6 * q, .94, .2]], [.12, .13, .15], 5); for (let i = 0; i < 3; i++) b.tube(u, 'f', [[.6 * q + (i - 1) * .06, .94, .22], [.62 * q + (i - 1) * .11, .62, .34]], [.025, .006], 3) })
    }
  },
  // ================= Bone Flats
  costola: {                                                             // millepiedi di costole: basso, arcate che spuntano dal dorso
    rig: 'strisciante', o: { n: 7, step: .27, h: .2, front: .62, wave: .14, rear: .6 },
    pal: { a: [0xe0d4b4, 'bone'], b: [0xa8906a, 'string'], c: [0x6a4a3a, 'leather'], e: [0xff6a3a, 'e_eye'] },
    parts(b) {
      b.ball('s0', 'a', [0, .3, .68], [.2, .18, .28]).box('s0', 'b', [0, .17, .82], [.22, .07, .26]).pair(q => b.ball('s0', 'e', [.09 * q, .36, .88], .045, { seg: 4, rows: 3 }).tube('s0', 'a', [[.12 * q, .2, .86], [.24 * q, .14, 1.06], [.08 * q, .1, 1.2]], [.045, .035, .004], 4))
      for (let i = 1; i < 7; i++) { const z = .62 - i * .27, k = 1 - Math.abs(i - 2.6) * .13; b.ball('s' + i, i % 2 ? 'c' : 'b', [0, .24, z], [.14 * k, .12 * k, .17], { rows: 3 }).tube('s' + i, 'a', [[0, .34 * k, z], [0, .5 * k, z - .1]], [.05, .005], 3).pair(q => b.tube('s' + i, 'a', [[.08 * q, .3, z], [.36 * k * q, .56 * k, z], [.52 * k * q, .3, z + .02], [.44 * k * q, .0, z + .05]], [.045, .04, .035, .008], 4)) }
      b.tube('s6', 'a', [[0, .2, -1.05], [0, .34, -1.3], [0, .6, -1.36]], [.06, .045, .004], 4)
    }
  },
  nibbio: {                                                              // nibbio saprofago: collo nudo, ali a brandelli, artigli
    rig: 'volante', o: { h: 1.45, wx: .14, beat: .75, nk: [0, 1.5, .28] },
    pal: { a: [0x6e5a66, 'hair'], b: [0x9c8072, 'fur'], c: [0xd08a7a, 'skin'], d: [0xe6d4a4, 'bone'], e: [0xffe05a, 'e_eye'] },
    parts(b) {
      b.ball('corpo', 'a', [0, 1.45, 0], [.2, .19, .36]).ball('corpo', 'd', [0, 1.52, .26], [.2, .13, .13], { rows: 3 }).tube('testa', 'c', [[0, 1.5, .3], [0, 1.44, .52], [0, 1.58, .66]], [.08, .06, .07], 5).ball('testa', 'c', [0, 1.62, .72], [.09, .09, .11]).tube('testa', 'd', [[0, 1.62, .8], [0, 1.6, .96], [0, 1.5, 1.0]], [.055, .04, .004], 4)
      b.fin('coda', 'b', [[0, 1.46, -.28], [.24, 1.44, -.82], [.08, 1.42, -.74], [0, 1.44, -.9], [-.08, 1.42, -.74], [-.24, 1.44, -.82]])
      b.pair(q => { const w = q > 0 ? 'aS' : 'aD'; b.ball('testa', 'e', [.06 * q, 1.66, .78], .03, { seg: 4, rows: 3 }).tube(w, 'a', [[.14 * q, 1.52, .1], [.62 * q, 1.62, .24], [1.2 * q, 1.56, .12]], [.07, .055, .02], 4).fin(w, 'a', [[.12 * q, 1.5, .1], [.62 * q, 1.6, .24], [.72 * q, 1.52, -.4], [.4 * q, 1.48, -.26], [.14 * q, 1.46, -.3]]).fin(w, 'b', [[.62 * q, 1.6, .24], [1.24 * q, 1.56, .14], [1.36 * q, 1.5, -.22], [1.06 * q, 1.52, -.12], [1.04 * q, 1.5, -.42], [.84 * q, 1.52, -.2], [.72 * q, 1.52, -.4]]).tube('corpo', 'd', [[.1 * q, 1.32, -.06], [.12 * q, 1.08, .02]], [.045, .03], 4); for (let i = -1; i < 2; i++) b.tube('corpo', 'd', [[.12 * q, 1.08, .02], [.12 * q + i * .06, .96, .12]], [.025, .004], 3) })
    }
  },
  arciere: {                                                             // arciere di midollo: scheletro sottile, arco più alto di lui
    rig: 'bipede', o: { hip: .72, sh: 1.38, sw: .26, lx: .11, hd: 1.5, el: 1.0, cast: 'lancio' },
    pal: { a: [0xe8dcc0, 'bone'], b: [0x7a5a48, 'leather'], c: [0x3a2c30, 'sock'], d: [0xc0a070, 'string'], e: [0xff7a4a, 'e_eye'], f: [0x8a3a34, 'tabard'] },
    parts(b) {
      b.tube('corpo', 'a', [[0, .72, 0], [0, 1.4, 0]], [.055, .05], 4).ball('corpo', 'a', [0, .74, 0], [.17, .09, .11], { rows: 3 }); for (const y of [1.04, 1.18, 1.32]) b.tube('corpo', 'a', [[-.2, y, -.02], [-.16, y - .02, .14], [0, y - .03, .18], [.16, y - .02, .14], [.2, y, -.02]], [.03, .032, .03, .032, .03], 3)
      b.ball('testa', 'a', [0, 1.62, .03], [.15, .17, .17]).box('testa', 'a', [0, 1.5, .1], [.16, .08, .14]).tube('testa', 'f', [[0, 1.66, 0], [0, 1.72, 0]], [.19, .17], 6).tube('testa', 'f', [[0, 1.68, -.14], [.1, 1.5, -.42], [.12, 1.2, -.5]], [.06, .07, .01], 4)
      b.pair(q => { const [u, l, g] = q > 0 ? ['bS', 'aS', 'gS'] : ['bD', 'aD', 'gD']; b.ball('testa', 'e', [.06 * q, 1.62, .17], .035, { seg: 4, rows: 3 }).tube(g, 'a', [[.11 * q, .72, 0], [.12 * q, .38, .05], [.11 * q, .04, 0]], [.055, .045, .04], 4).box(g, 'b', [.11 * q, .05, .06], [.14, .1, .28]).ball(u, 'b', [.28 * q, 1.42, 0], [.12, .09, .12], { rows: 3 }).tube(u, 'a', [[.27 * q, 1.4, 0], [.3 * q, 1.0, 0]], [.045, .04], 4).tube(l, 'a', [[.3 * q, 1.02, 0], [.3 * q, .66, .08]], [.04, .035], 4) })
      b.tube('aS', 'b', [[.3, -.02, .02], [.3, .3, .3], [.3, .66, .36], [.3, 1.02, .34], [.3, 1.4, .1]], [.012, .04, .05, .04, .012], 4).tube('aS', 'd', [[.3, 0, .02], [.3, 1.38, .1]], [.01, .01], 3).box('corpo', 'b', [-.1, 1.12, -.2], [.18, .5, .14], { rz: .3 }); for (let i = 0; i < 3; i++) b.tube('corpo', 'd', [[-.16 + i * .05, 1.3, -.2], [-.24 + i * .05, 1.6, -.2]], [.02, .03], 3)
    }
  },
  bue: {                                                                 // bue di sale: gobba di cristalli, corna larghissime, testa bassa
    rig: 'quadrupede', o: { h: .7, nk: [0, .85, .55], tl: [0, .95, -.75], fz: .42, bz: -.46, lx: .26, sway: .5 },
    pal: { a: [0xa89890, 'fur'], b: [0xf0e8e0, 'edge'], c: [0x5a4c4a, 'leather'], d: [0xd8c49a, 'bone'], e: [0xff8a5a, 'e_eye'] },
    parts(b) {
      b.ball('corpo', 'a', [0, .95, .1], [.46, .48, .7], { seg: 7 }).ball('corpo', 'c', [0, .8, -.42], [.38, .38, .42]).ball('testa', 'a', [0, .78, .86], [.24, .24, .3]).box('testa', 'c', [0, .62, 1.08], [.26, .2, .2])
      for (const [x, y, z, h, r] of [[0, 1.3, .2, .55, .16], [.22, 1.24, .02, .4, .13], [-.22, 1.24, .1, .44, .13], [.05, 1.22, -.22, .36, .12], [-.12, 1.2, .42, .3, .1]]) b.tube('corpo', 'b', [[x, y - .1, z], [x * 1.4, y + h * .6, z - .08], [x * 1.6, y + h, z - .14]], [r, r * .8, .01], 4)
      b.pair(q => { b.ball('testa', 'e', [.16 * q, .84, 1.08], .045, { seg: 4, rows: 3 }).tube('testa', 'd', [[.18 * q, .92, .86], [.52 * q, .96, .84], [.78 * q, 1.14, .96], [.8 * q, 1.4, 1.06]], [.1, .085, .055, .006], 5) }).tube('coda', 'c', [[0, .95, -.78], [0, .6, -.95]], [.04, .05], 4)
      for (const [z, x, y] of [['z1', .26, .42], ['z2', -.26, .42], ['z3', .26, -.46], ['z4', -.26, -.46]]) b.tube(z, 'c', [[x, .75, y], [x, .35, y], [x, .02, y]], [.15, .11, .12], 5)
    }
  },
  mucchio: {                                                             // cumulo di teschi: piramide ballonzolante che ti guarda da ogni lato
    rig: 'ammasso', o: { h: .5, jaw: [0, .95, 0], sw: .5, sh: .5 },
    pal: { a: [0xe2d6b8, 'bone'], b: [0xb8a480, 'string'], c: [0x2c2226, 'void'], e: [0xb8ff8a, 'e_lamp'] },
    parts(b) {
      const sk = (n, x, y, z, r, yaw, lit) => { const s = S(yaw), c = C(yaw), at = (u, v, w) => [x + c * u * r + s * w * r, y + v * r, z - s * u * r + c * w * r]; b.ball(n, lit ? 'a' : 'b', [x, y, z], [r, r * .95, r * 1.05], { ry: yaw }).box(n, lit ? 'a' : 'b', at(0, -.72, .42), [r * 1.05, r * .6, r * .8], { ry: yaw }); for (const q of [1, -1]) b.ball(n, lit ? 'e' : 'c', at(.42 * q, .02, .86), r * .27, { seg: 4, rows: 3 }) }
      for (let i = 0; i < 5; i++) { const a = i / 5 * T; sk('corpo', S(a) * .48, .24, C(a) * .48, .25, a, false) } for (let i = 0; i < 3; i++) { const a = i / 3 * T; sk('corpo', S(a) * .26, .64, C(a) * .26, .25, a, i === 0) } sk('bocca', 0, 1.12, .04, .32, 0, true)
      b.pair(q => b.tube(q > 0 ? 'bS' : 'bD', 'a', [[.4 * q, .55, 0], [.78 * q, .74, .1], [.92 * q, .34, .3]], [.07, .06, .05], 4))
    }
  },
  cantore: {                                                             // cantore delle fosse: mitra altissima, libro aperto, tunica a campana
    rig: 'fluttuante', o: { h: .7, sh: 1.25, sw: .26, hd: 1.4 },
    pal: { a: [0x5a3f5c, 'gown'], b: [0xe0d0a8, 'bone'], c: [0xc89a3c, 'gold'], d: [0x3a2c40, 'cloth'], e: [0xffe8a0, 'e_lamp'], f: [0xe8dcc0, 'string'] },
    parts(b) {
      b.tube('corpo', 'a', [[0, .62, 0], [0, 1.0, 0], [0, 1.36, 0]], [.36, .27, .2], 8).tube('orlo', 'a', [[0, .66, 0], [0, .12, -.04]], [.36, .54], 8).tube('orlo', 'c', [[0, .18, -.04], [0, .1, -.04]], [.55, .56], 8).ball('testa', 'b', [0, 1.5, .04], [.14, .16, .15]).box('testa', 'd', [0, 1.45, .17], [.13, .1, .04])
      b.tube('testa', 'a', [[0, 1.6, .02], [0, 1.9, 0], [0, 2.34, -.02]], [.17, .25, .01], 4).tube('testa', 'c', [[0, 1.58, .02], [0, 1.66, .02]], [.2, .2], 6).box('testa', 'c', [0, 1.92, .17], [.06, .4, .04]).box('testa', 'c', [0, 1.94, .18], [.22, .06, .04])
      b.pair(q => { const u = q > 0 ? 'bS' : 'bD'; b.ball('testa', 'e', [.055 * q, 1.53, .18], .03, { seg: 4, rows: 3 }).tube(u, 'a', [[.24 * q, 1.28, 0], [.34 * q, 1.0, .16], [.26 * q, .92, .38]], [.11, .12, .14], 5).ball(u, 'b', [.2 * q, .94, .46], .06, { rows: 3 }) }); b.box('corpo', 'f', [.13, 1.0, .5], [.26, .03, .34], { rz: .35, rx: .5 }).box('corpo', 'f', [-.13, 1.0, .5], [.26, .03, .34], { rz: -.35, rx: .5 })
    }
  },
  // ================= Pale Hollow
  lince: {                                                               // lince di brina: orecchie a pennello, collare di ghiaccioli, coda mozza
    rig: 'quadrupede', o: { h: .56, nk: [0, .72, .42], tl: [0, .7, -.5], fz: .34, bz: -.36, lx: .15, sway: .85 },
    pal: { a: [0xb8c4d4, 'fur'], b: [0x7f8fa8, 'leather'], c: [0xeaf6ff, 'edge'], d: [0x3f4a5c, 'hair'], e: [0x7fe8ff, 'e_eye'] },
    parts(b) {
      b.ball('corpo', 'a', [0, .66, -.02], [.21, .22, .54]).ball('corpo', 'b', [0, .74, -.3], [.2, .2, .26]).ball('testa', 'a', [0, .84, .64], [.2, .18, .2]).box('testa', 'c', [0, .77, .84], [.15, .11, .13])
      for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 3.6; b.tube('testa', 'c', [[S(a) * .18, .74 + C(a) * .14, .5], [S(a) * .42, .72 + C(a) * .34, .34]], [.08, .004], 3) }
      b.pair(q => b.ball('testa', 'e', [.09 * q, .88, .81], .04, { seg: 4, rows: 3 }).tube('testa', 'a', [[.12 * q, .96, .62], [.19 * q, 1.2, .56]], [.085, .03], 3).tube('testa', 'd', [[.185 * q, 1.18, .56], [.23 * q, 1.42, .5]], [.035, .004], 3)).tube('coda', 'd', [[0, .72, -.52], [0, .84, -.68]], [.08, .06], 4)
      for (const [z, x, y] of [['z1', .15, .34], ['z2', -.15, .34], ['z3', .15, -.36], ['z4', -.15, -.36]]) b.tube(z, 'a', [[x, .62, y], [x, .3, y + .02], [x, .06, y]], [.1, .065, .07], 4).box(z, 'b', [x, .05, y + .05], [.15, .1, .22])
    }
  },
  tessitrice: {                                                          // tessitrice di ghiaccioli: zampe altissime, corpo piccolo, stalattiti sotto
    rig: 'ragno', o: { h: .95, legs: 8, lx: .14, span: .5 },
    pal: { a: [0x8fa8c8, 'metal'], b: [0xd8ecff, 'edge'], c: [0x4a5878, 'cloth'], e: [0xff7ab0, 'e_eye'] },
    parts(b) {
      b.ball('corpo', 'c', [0, .98, .1], [.2, .16, .24]).ball('addome', 'a', [0, 1.1, -.34], [.3, .26, .36], { seg: 7 }); for (const [x, z, h] of [[0, -.3, .5], [.15, -.42, .34], [-.15, -.42, .34], [0, -.56, .28]]) b.tube('addome', 'b', [[x, .95, z], [x, .95 - h, z]], [.075, .004], 4); for (const [x, z] of [[0, -.3], [.12, -.44], [-.12, -.44]]) b.tube('addome', 'b', [[x, 1.3, z], [x * 1.6, 1.62, z - .12]], [.07, .004], 4)
      for (const [x, y] of [[.06, 1.06], [-.06, 1.06], [.12, 1.0], [-.12, 1.0]]) b.ball('testa', 'e', [x, y, .32], .035, { seg: 4, rows: 3 }); b.pair(q => b.tube('testa', 'b', [[.06 * q, .92, .32], [.08 * q, .72, .4]], [.035, .004], 3))
      for (let i = 0; i < 4; i++) b.pair(q => { const z = .5 * (1 - 2 * i / 3) * .5, n = 'z' + i + (q > 0 ? 'S' : 'D'); b.tube(n, 'c', [[.14 * q, .95, z * .4], [.6 * q, 1.5, z * 2]], [.05, .04], 4).tube(n, 'b', [[.6 * q, 1.5, z * 2], [.98 * q, 0, z * 3.6]], [.045, .008], 4) })
    }
  },
  maschera: {                                                            // maschera cava: un volto gigante che galleggia, mani staccate dal corpo
    rig: 'fluttuante', o: { h: 1.1, sh: 1.0, sw: .55, hd: 1.2 },
    pal: { a: [0xf0ecea, 'bone'], b: [0x3a3448, 'void'], c: [0x8a7ab0, 'gown'], d: [0xb8b0c8, 'string'], e: [0xc89aff, 'e_magic'] },
    parts(b) {
      b.ball('testa', 'a', [0, 1.28, .1], [.42, .58, .16], { seg: 8, rows: 5 }).ball('testa', 'b', [0, .98, .24], [.13, .19, .06], { rows: 3 }).box('testa', 'c', [0, 1.62, .2], [.08, .3, .06]).pair(q => b.ball('testa', 'b', [.17 * q, 1.38, .22], [.1, .07, .06], { rows: 3 }).ball('testa', 'e', [.17 * q, 1.38, .27], .035, { seg: 4, rows: 3 }).tube('testa', 'c', [[.17 * q, 1.28, .24], [.18 * q, .96, .2]], [.025, .008], 3))
      for (let i = 0; i < 7; i++) { const x = (i - 3) * .12; b.tube('orlo', i % 2 ? 'c' : 'd', [[x, 1.5, -.06], [x * 1.3, .9, -.24], [x * 1.7, .24 + Math.abs(i - 3) * .09, -.4]], [.1, .09, .006], 3) }
      b.pair(q => { const u = q > 0 ? 'bS' : 'bD'; b.box(u, 'a', [.78 * q, .9, .3], [.17, .2, .08]); for (let i = 0; i < 4; i++) b.tube(u, 'a', [[.71 * q + i * .048 * q, .98, .3], [.7 * q + i * .062 * q, 1.2 - Math.abs(i - 1.5) * .03, .32]], [.028, .016], 3) })
    }
  },
  gorgo: {                                                               // gorgo di neve: verme bianco, bocca a petali larga più del corpo
    rig: 'strisciante', o: { n: 6, step: .32, h: .3, front: .5, wave: .12, rear: .75 },
    pal: { a: [0xdce6f0, 'fur'], b: [0xa8b8cc, 'leather'], c: [0x7a3f5a, 'tabard'], d: [0xf6fbff, 'edge'], e: [0x8fd8ff, 'e_magic'] },
    parts(b) {
      const r = [.34, .36, .33, .28, .21, .13]; r.forEach((k, i) => b.ball('s' + i, i % 2 ? 'b' : 'a', [0, k + .02, .5 - i * .32], [k, k, .26]))
      b.ball('s0', 'c', [0, .4, .74], [.28, .28, .06]).ball('s0', 'e', [0, .4, .78], .1, { rows: 3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * T, x = S(a), y = C(a); b.tube('s0', 'a', [[x * .24, .4 + y * .24, .7], [x * .52, .42 + y * .5, .9], [x * .5, .42 + y * .48, 1.12]], [.13, .09, .005], 4).tube('s0', 'd', [[x * .3, .4 + y * .3, .82], [x * .14, .4 + y * .14, .98]], [.03, .003], 3) }
      for (let i = 1; i < 5; i++) b.tube('s' + i, 'd', [[0, r[i] * 1.9, .5 - i * .32], [0, r[i] * 1.9 + .26, .36 - i * .32]], [.09, .004], 4)
    }
  },
  gigante: {                                                             // gigante di brina: spalle di neve, testa minuscola, barba di ghiaccio
    rig: 'bruto', o: { hip: .72, sh: 1.86, sw: .66, lx: .28, hd: 1.95, el: 1.2, lean: .14, sway: .5 },
    pal: { a: [0x8fa4bc, 'skin'], b: [0xf0f6fc, 'fur'], c: [0x4a5468, 'cloth'], d: [0xcfeaff, 'edge'], e: [0x6fdcff, 'e_eye'] },
    parts(b) {
      b.ball('corpo', 'a', [0, 1.36, 0], [.6, .64, .42], { seg: 7 }).ball('corpo', 'b', [0, 1.86, -.12], [.86, .3, .46], { seg: 8 }).tube('corpo', 'c', [[0, .95, 0], [0, .52, 0]], [.46, .5], 7).ball('testa', 'a', [0, 1.98, .34], [.17, .18, .18]); for (let i = 0; i < 5; i++) b.tube('testa', 'd', [[-.13 + i * .065, 1.9, .46], [-.18 + i * .09, 1.55 - (2 - Math.abs(i - 2)) * .07, .5]], [.05, .004], 3)
      b.pair(q => { const [u, l, g] = q > 0 ? ['bS', 'aS', 'gS'] : ['bD', 'aD', 'gD']; b.ball('testa', 'e', [.07 * q, 2.03, .5], .04, { seg: 4, rows: 3 }).tube(g, 'a', [[.28 * q, .74, 0], [.3 * q, .06, .02]], [.2, .17], 6).box(g, 'c', [.3 * q, .09, .08], [.36, .18, .48]).tube(u, 'a', [[.7 * q, 1.86, 0], [.78 * q, 1.2, .02]], [.22, .17], 6).tube(l, 'a', [[.78 * q, 1.22, .02], [.76 * q, .66, .12]], [.17, .22], 6).ball(l, 'd', [.76 * q, .52, .14], [.27, .24, .27], { seg: 5 }).tube('corpo', 'd', [[.6 * q, 2.02, -.1], [.82 * q, 2.4, -.16]], [.11, .005], 4) })
    }
  },
  airone: {                                                              // airone di vetro: zampe a stecco, collo a S, becco lungo, ali a lame
    rig: 'bipede', o: { hip: .95, sh: 1.2, sw: .16, lx: .09, hd: 1.3, el: 1.1, sway: .55, cast: 'croce' },
    pal: { a: [0x9fd8f4, 'metal'], b: [0xf0fbff, 'edge'], c: [0x4a86c0, 'gown'], d: [0xe0b060, 'gold'], e: [0xffffff, 'e_magic'] },
    parts(b) {
      b.ball('corpo', 'a', [0, 1.14, -.08], [.25, .25, .44]).tube('corpo', 'c', [[0, 1.14, -.4], [0, 1.0, -.95]], [.18, .01], 4).tube('testa', 'b', [[0, 1.2, .2], [0, 1.42, .44], [0, 1.68, .3], [0, 1.94, .42]], [.14, .1, .085, .085], 5).ball('testa', 'b', [0, 1.98, .46], [.12, .115, .15]).tube('testa', 'd', [[0, 1.98, .54], [0, 1.88, 1.06]], [.055, .004], 4).tube('testa', 'c', [[0, 2.04, .4], [0, 2.14, .06]], [.04, .004], 3)
      b.pair(q => { const [u, g] = q > 0 ? ['bS', 'gS'] : ['bD', 'gD']; b.ball('testa', 'e', [.07 * q, 2.0, .52], .03, { seg: 4, rows: 3 }).tube(g, 'd', [[.09 * q, 1.0, -.04], [.1 * q, .5, -.1], [.09 * q, .02, 0]], [.035, .028, .03], 4).fin(g, 'd', [[.09 * q, .03, -.08], [.0 * q, .03, .2], [.09 * q, .03, .16], [.2 * q, .03, .2]]); for (let i = 0; i < 4; i++) b.fin(u, i % 2 ? 'a' : 'b', [[.17 * q, 1.24 - i * .03, .14 - i * .1], [(.24 + i * .02) * q, 1.16 - i * .02, .1 - i * .1], [.3 * q, .72 - i * .05, -.3 - i * .14], [.2 * q, .84, -.3 - i * .1]]) })
    }
  },
  // ================= Boss delle altre terre
  sommersa: {                                                            // madre annegata: gonna di alghe e corpi, sei braccia sottili, velo di rete
    rig: 'fluttuante', o: { h: 1.1, sh: 2.25, sw: .4, hd: 2.5 },
    pal: { a: [0x3f5a58, 'gown'], b: [0x9ab8ac, 'skin'], c: [0x2a3c40, 'cloth'], d: [0xcfc49a, 'string'], e: [0x8affd8, 'e_lamp'], f: [0x6a7a4a, 'root'] },
    parts(b) {
      b.tube('corpo', 'a', [[0, .5, 0], [0, 1.2, 0], [0, 1.8, 0], [0, 2.4, 0]], [1.0, .72, .42, .3], 9).ball('testa', 'b', [0, 2.72, .06], [.22, .28, .24]).tube('testa', 'c', [[0, 2.96, 0], [0, 2.8, -.12], [0, 2.1, -.42], [0, 1.2, -.7]], [.12, .3, .42, .5], 7).box('testa', 'c', [0, 2.6, .27], [.16, .1, .05])
      for (let i = 0; i < 11; i++) { const a = i / 11 * T; b.tube('orlo', i % 2 ? 'f' : 'a', [[S(a) * .7, 1.0, C(a) * .7], [S(a) * 1.05, .4, C(a) * 1.05], [S(a) * 1.35, .03, C(a) * 1.35]], [.2, .16, .03], 4) }
      b.pair(q => { const u = q > 0 ? 'bS' : 'bD'; b.ball('testa', 'e', [.09 * q, 2.76, .27], .055, { seg: 4, rows: 3 }); for (let i = 0; i < 3; i++) { b.tube(u, 'b', [[.32 * q, 2.3 - i * .24, 0], [(.8 + i * .1) * q, 2.3 - i * .42, .2], [(1.0 + i * .08) * q, 1.8 - i * .4, .62]], [.1, .075, .055], 5); for (let j = -1; j < 2; j++) b.tube(u, 'b', [[(1.0 + i * .08) * q, 1.8 - i * .4, .62], [(1.02 + i * .08) * q + j * .1, 1.56 - i * .4, .82]], [.03, .005], 3) } })
      for (let i = 0; i < 5; i++) { const a = i / 5 * T; b.ball('corona', 'e', [S(a) * .62, 3.0, C(a) * .62], .07, { rows: 3 }).tube('corona', 'd', [[S(a) * .62, 2.98, C(a) * .62], [S(a) * .3, 2.9, C(a) * .3]], [.02, .02], 3) }
    }
  },
  fornace: {                                                             // forno che cammina: due camini, ventre a grata, magli al posto dei pugni
    rig: 'bruto', o: { hip: .8, sh: 2.2, sw: 1.05, lx: .42, hd: 2.4, el: 1.4, lean: .06, sway: .45 },
    pal: { a: [0x5a4a50, 'metal'], b: [0x8a4a3a, 'stone'], c: [0x2f2628, 'sock'], d: [0xc8963c, 'gold'], e: [0xff7a22, 'e_magic'], f: [0xffd27a, 'e_lamp'] },
    parts(b) {
      b.tube('corpo', 'b', [[0, .8, 0], [0, 1.3, 0], [0, 2.1, 0], [0, 2.5, 0]], [.72, .95, .95, .6], 9).tube('corpo', 'a', [[0, 1.0, 0], [0, 1.12, 0]], [.93, .97], 9).tube('corpo', 'a', [[0, 2.1, 0], [0, 2.24, 0]], [.99, .93], 9).box('corpo', 'e', [0, 1.6, .86], [.9, .66, .2]); for (let i = 0; i < 5; i++) b.box('corpo', 'a', [-.36 + i * .18, 1.6, .98], [.07, .74, .07]); b.box('corpo', 'd', [0, 2.0, .94], [1.1, .1, .14])
      b.tube('testa', 'a', [[0, 2.42, .2], [0, 2.8, .24]], [.34, .26], 6).box('testa', 'c', [0, 2.62, .46], [.36, .1, .08]).pair(q => b.ball('testa', 'f', [.1 * q, 2.62, .5], .055, { seg: 4, rows: 3 }))
      b.pair(q => { const [u, l, g] = q > 0 ? ['bS', 'aS', 'gS'] : ['bD', 'aD', 'gD']; b.tube('corpo', 'a', [[.5 * q, 2.3, -.45], [.62 * q, 3.3, -.55]], [.2, .17], 6).tube('corpo', 'a', [[.62 * q, 3.26, -.55], [.63 * q, 3.42, -.56]], [.25, .25], 6).ball('corpo', 'e', [.63 * q, 3.44, -.56], [.17, .08, .17], { rows: 3 }).tube(g, 'a', [[.42 * q, .9, 0], [.46 * q, .1, 0]], [.26, .22], 6).box(g, 'c', [.46 * q, .12, .12], [.5, .24, .66]).ball(u, 'd', [1.05 * q, 2.24, 0], [.32, .3, .32]).tube(u, 'a', [[1.08 * q, 2.2, 0], [1.2 * q, 1.4, .04]], [.22, .2], 6).tube(l, 'b', [[1.2 * q, 1.42, .04], [1.2 * q, .95, .14]], [.22, .24], 6).box(l, 'a', [1.2 * q, .72, .18], [.5, .5, .76]).box(l, 'd', [1.2 * q, .72, .5], [.54, .54, .12]) })
    }
  },
  centocoste: {                                                          // centocoste: serpente di costole alto due uomini, teschio di ariete
    rig: 'strisciante', o: { n: 10, step: .48, h: .4, front: 1.1, wave: .3, rear: 1.0 },
    pal: { a: [0xe8dcbc, 'bone'], b: [0xa88c64, 'string'], c: [0x5a3f38, 'leather'], d: [0x7a4a3a, 'tabard'], e: [0xff7a2e, 'e_eye'] },
    parts(b) {
      const lift = i => Math.max(0, 1.5 - i * .5)                       // la parte davanti sta eretta
      b.ball('s0', 'a', [0, 2.2, 1.3], [.36, .34, .5], { seg: 7 }).box('s0', 'a', [0, 2.0, 1.72], [.36, .26, .5], { taper: .8 }).box('s0', 'b', [0, 1.78, 1.6], [.32, .1, .6]).tube('s0', 'd', [[0, 2.0, .8], [0, 2.1, 1.2]], [.26, .22], 6).pair(q => { b.ball('s0', 'e', [.2 * q, 2.26, 1.64], .085, { rows: 3 }).tube('s0', 'b', [[.24 * q, 2.42, 1.2], [.66 * q, 2.7, .9], [.98 * q, 2.3, .9], [.94 * q, 1.92, 1.3], [.76 * q, 1.96, 1.6]], [.15, .15, .12, .08, .01], 5) })
      for (let i = 1; i < 10; i++) { const z = 1.1 - i * .48 + (i < 4 ? .1 : 0), k = 1.15 - Math.abs(i - 3.5) * .11, y = .45 + lift(i); b.ball('s' + i, i % 2 ? 'c' : 'd', [0, y, z], [.27 * k, .3 * k, .34]).tube('s' + i, 'a', [[0, y + .2 * k, z], [0, y + .62 * k, z - .2]], [.1, .006], 4).pair(q => b.tube('s' + i, 'a', [[.16 * q, y + .1, z], [.66 * k * q, y + .32 * k, z], [.86 * k * q, Math.max(.3, y - .2), z + .05], [.62 * k * q, Math.max(0, y - .55), z + .16]], [.085, .08, .065, .01], 4)) }
      b.tube('s9', 'a', [[0, .4, -3.3], [0, .7, -3.8], [0, 1.2, -3.8]], [.12, .09, .006], 4)
    }
  },
  ascolto: {                                                             // colui che ascolta: torre pallida, orecchie-corno enormi, nessun occhio
    rig: 'fluttuante', o: { h: 1.2, sh: 2.4, sw: .45, hd: 2.7 },
    pal: { a: [0xe8ecf2, 'robe'], b: [0xb8c4d8, 'skin'], c: [0x5a6284, 'gown'], d: [0xf6f0e4, 'bone'], e: [0xbfe8ff, 'e_magic'], f: [0x2f3248, 'void'] },
    parts(b) {
      b.tube('corpo', 'a', [[0, 1.0, 0], [0, 1.8, 0], [0, 2.6, 0]], [.52, .4, .34], 8).tube('corpo', 'c', [[0, 1.5, .1], [0, .5, .2]], [.36, .42], 5).ball('testa', 'd', [0, 2.98, .1], [.26, .38, .26], { seg: 7, rows: 5 }).box('testa', 'f', [0, 2.8, .33], [.05, .26, .05]).ball('corpo', 'e', [0, 2.2, .36], [.12, .18, .08])
      b.pair(q => { const u = q > 0 ? 'bS' : 'bD'; b.tube('testa', 'd', [[.2 * q, 3.0, .06], [.56 * q, 3.16, .04], [1.08 * q, 3.5, .16]], [.1, .2, .42], 7).ball('testa', 'f', [1.1 * q, 3.52, .17], [.34, .34, .1], { rz: -.6 * q }).tube(u, 'a', [[.42 * q, 2.44, 0], [.86 * q, 1.9, .16], [.98 * q, 1.3, .36]], [.18, .2, .28], 6); for (let i = 0; i < 4; i++) b.tube(u, 'b', [[.98 * q + (i - 1.5) * .1, 1.32, .4], [1.0 * q + (i - 1.5) * .16, .78, .6]], [.04, .006], 3) })
      for (let i = 0; i < 9; i++) { const a = i / 9 * T; b.tube('orlo', i % 2 ? 'a' : 'c', [[S(a) * .4, 1.1, C(a) * .4], [S(a) * .62, .6, C(a) * .6], [S(a) * .84, .1, C(a) * .8 - .1]], [.24, .18, .01], 4) } for (let i = 0; i < 4; i++) { const a = i / 4 * T; b.tube('corona', 'e', [[S(a) * 1.15, 1.5, C(a) * 1.15], [S(a) * 1.15, 1.95, C(a) * 1.15], [S(a) * 1.15, 2.15, C(a) * 1.15]], [.004, .1, .004], 4) }
    }
  }
}
