// Quanto è duro il gioco: npm run durezza. Un giocatore automatico così così (si accorge dei segni a terra due volte su tre, decide ogni quarto di secondo)
// affronta branchi e boss con ogni classe, a quattro livelli, con oggetti e abilità presi a caso. Il tempo di gioco scorre veloce, quindi un minuto basta.
// Serve playwright-core (PLAYWRIGHT_CORE). Righe: secondi per branco, vita persa per branco (1 = una barra intera), morti; poi secondi, morti e pozioni col boss.
import { kit } from './bot-kit.mjs'
import { roll } from './src/items.js'
import { stow, wearBest } from './src/bag.js'
import { usable } from './src/arms.js'
import { WEBS, mendWeb, budget, takeNode, canTake } from './src/web.js'
let seme = 7; const caso = () => { seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; Math.random = caso
const ARMI = { falconiera: ['Willow Bow', 'Yew Bow', 'Recurve Bow'], boscaiolo: ['Woodland Axe', 'Twin Hatchet', 'Log Cleaver'], becchino: ['Worn Spade', 'Gravedigger’s Shovel', 'Bone Shovel'], campanaro: ['Bell Hammer', 'Bronze Maul', 'Bell Clapper'] }
const PUNTI = [[1, 0], [5, 0], [10, 1], [20, 3]], BRANCHI = +process.env.BRANCHI || 14, BOSS = +process.env.BOSS || 5
const eroe = (id, armi, lv, terra) => {
  const g = { lv, xp: 0, pts: budget(lv), eq: {}, bag: [], over: [] }; mendWeb(g, id); g.pts = budget(lv)
  for (let n = 0; n < 200 && g.pts > 0; n++) { const l = Object.keys(WEBS[id].by).filter(k => canTake(g, id, k)); if (!l.length) break; takeNode(g, id, l[caso() * l.length | 0]) }
  for (let i = 0; i < lv * .5; i++) { stow(g, roll(armi, true, undefined, undefined, terra)); wearBest(g, it => usable(it, armi)); g.bag = [] } return g
}
async function classe(ci, porta) {
  const k = await kit(porta, { dpr: 1 }), { id, n, armi } = await k.E(i => ({ id: __demo.CLS[i].id, n: __demo.CLS[i].n, armi: __demo.CLS[i].weapons }), ci), righe = []
  for (const [lv, terra] of PUNTI) {
    await k.E(([ci, id, g]) => { const D = __demo; D.gear(); D.setClass(ci); const m = D.mine(); for (const q in m) delete m[q]; Object.assign(m, g); D.web.mend(m, id); D.calc(); D.web.rearm?.() }, [ci, id, eroe(id, armi, lv, terra)])
    if (await k.E(() => __demo.state().mode === 'menu')) { await k.p.tap('#go'); await k.W(500) }
    const r = await k.E(async ([terra, lv, lontano, BRANCHI, BOSS]) => {
      const D = __demo, h = D.hero, dt = 1 / 60, G = () => D.state(), pausa = () => new Promise(r => setTimeout(r, 0)); D.opts.vol = 0
      const muovi = (x, z) => { const l = Math.hypot(x, z) || 1; D.input.x = (x - z) / l * .72; D.input.y = (x + z) / l * .72 }
      const scontro = (vivi, tetto) => {
        let t = 0, giu = 0, perse = 0, sorso = 0, prima = G().hp, schiva = null, tasto = 0, giro = Math.random() < .5 ? 1 : -1
        while (t < tetto) {
          const s = G(); if (s.hp < prima) giu += (prima - s.hp) / s.mxh; prima = s.hp; if (s.mode === 'dead' || s.hp <= 0) return { t, giu, morto: 1, sorso }
          const l = vivi(); if (!l.length) return { t, giu, morto: 0, sorso }
          if ((t * 60 | 0) % 15 === 0) {
            let e = l[0], m = 1e9; for (const q of l) { const d = Math.hypot(q.x - h.x, q.z - h.z); if (d < m) { m = d; e = q } }
            const dx = e.x - h.x, dz = e.z - h.z, seg = D.marks().find(q => Math.hypot(q.x - h.x, q.z - h.z) < (q.r || 2) + .4 && !q.ghost)
            if (seg && seg !== schiva?.q) schiva = { q: seg, si: Math.random() < .66 }
            if (seg && schiva.si) muovi(h.x - seg.x || giro, h.z - seg.z || .3)
            else if (m > (lontano ? 6 : 1.15 + (e.k.r || .4) * .6)) { const [x, z] = D.wd.nav().trail(e.x, e.z); muovi(x - h.x, z - h.z) }
            else if (lontano && m < 3.6) muovi(-dx + dz * .7 * giro, -dz - dx * .7 * giro)
            else D.input.x = D.input.y = 0
            if (Math.random() < .03) giro = -giro
            D.input.hit = m < (lontano ? 8 : 2.8)
            if (m < 6 && (tasto += .25) > 1) { tasto = 0; D.skill(Math.random() * 3 | 0) }
            if (s.hp < s.mxh * .4 && s.sap && s.mode === 'play') { D.scr; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' })); sorso++; prima = G().hp }
          }
          D.tick(dt); t += dt
        } return { t, giu, morto: 0, sorso, lungo: 1 }
      }
      const pronto = () => { if (D.state().mode === 'dead') D.rise(); D.set({ hp: G().mxh, mp: G().mxm, sap: 3, inv: 0 }); D.input.hit = false; D.input.x = D.input.y = 0 }
      const nuovo = seed => { if (D.state().mode === 'dead') D.rise(); D.setWorld({ zone: 1, land: terra, seed, df: 0 }); D.setHorde(20); D.tick(dt) }
      const br = [], bo = []; let seed = 1; const via = performance.now()
      while (br.length < BRANCHI) {
        nuovo(seed++); pronto(); const pks = [...new Set(D.foes().filter(e => e.pk && !e.dead).map(e => e.pk))].slice(0, 3); if (!pks.length) { if (seed > 40) break; continue }
        for (const pk of pks) { if (br.length >= BRANCHI) break; pronto(); const c = D.foes().find(e => e.pk === pk && !e.dead); if (!c) continue; let ok = false; for (let i = 0; i < 40 && !ok; i++) { const a = Math.random() * 6.28, r = 5 - i * .06, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (D.wd.nav().sees(x, z, c.x, c.z)) { D.put(x, z); D.tick(dt); ok = Math.hypot(h.x - x, h.z - z) < .3 } } if (!ok) continue; const lvl = D.mine().lv; br.push(scontro(() => D.foes().filter(e => !e.dead && !e.nap && !e.k.boss || e.pk === pk && !e.dead), 60)); if (D.mine().lv !== lvl || lvl !== lv) { D.mine().lv = lv; D.mine().xp = 0; D.calc() } D.mine().xp = 0; await pausa(); if (D.state().mode === 'dead') break }
      }
      while (bo.length < BOSS) { nuovo(seed++); pronto(); const b = D.boss(); if (!b) break; for (const e of D.foes()) if (e !== b) e.dead = true; D.put(b.x, b.z + 5); b.wake = true; bo.push(scontro(() => b.dead || b.hp <= 0 ? [] : [b], 150)); D.mine().lv = lv; D.mine().xp = 0; D.calc(); await pausa() }
      const m = (l, f) => l.length ? l.reduce((a, q) => a + f(q), 0) / l.length : NaN
      return [m(br, q => q.t), m(br, q => q.giu), m(br, q => q.morto), m(br, q => q.lungo || 0), m(bo, q => q.t), m(bo, q => q.morto), m(bo, q => q.sorso), m(bo, q => q.lungo || 0), (performance.now() - via) / 1000]
    }, [terra, lv, [0, 2, 4].includes(ci), BRANCHI, BOSS])
    righe.push(`${n.padEnd(12)} liv ${String(lv).padStart(2)} terra ${terra} | branco ${r[0].toFixed(1).padStart(5)} s  vita ${r[1].toFixed(2)}  morti ${(r[2] * 100).toFixed(0).padStart(3)}%  mai finiti ${(r[3] * 100).toFixed(0).padStart(3)}% | boss ${r[4].toFixed(0).padStart(4)} s  morti ${(r[5] * 100).toFixed(0).padStart(3)}%  pozioni ${r[6].toFixed(1)}  mai finiti ${(r[7] * 100).toFixed(0)}%  [${r[8].toFixed(0)} s]`)
  }
  const er = k.er; k.er.length = 0; await k.done(); return { righe, er: er.slice(0, 2) }
}
const T0 = Date.now(), base = +process.env.PORT || 9300
const tutte = await Promise.all([0, 1, 2, 3, 4].map(i => classe(i, base + i).catch(e => ({ righe: ['classe ' + i + ': ' + e.message.slice(0, 400)] })))); for (const c of tutte) console.log(c.righe.join('\n')); console.log(((Date.now() - T0) / 1000).toFixed(0) + ' s'); process.exit(0)
