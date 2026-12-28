// Come combattono i boss delle terre 1-4 (Hollowcrown sta in main.js, dov'è nato). Stesse regole: ogni colpo si vede arrivare, sotto metà vita si accendono.
// Ognuno restituisce quanto vuole camminare: 1 verso l'eroe, 0 fermo. Il colpo parte quando e.at passa .66.
const P = Math.PI, S = Math.sin, C = Math.cos
export function bossMinds(W, F) {
  const { R } = W, { sign, field, along, TINT, to, gap } = F
  const set = (e, wind, act) => { e.at = .001; e.done = false; e.wd = wind; e.act = act || (() => { }); e.turnN = (e.turnN || 0) + 1; return wind * .66 }
  const call = (kind, e, n, d = 1.9) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * P + .4, [x, z] = along(e.x, e.z, a, d); if (W.foes().length < 40) W.spawn(kind, W.near(x, z, .4) ? e.x : x, W.near(x, z, .4) ? e.z : z) } }
  const smash = e => { const T = set(e, e.rage ? 1.25 : 1.5), [x, z] = along(e.x, e.z, to(e), 1.9); e.yaw = to(e); sign({ x, z, r: 2.4, T, dm: e.dm, o: e }) }
  return {
    // Mother Undertow: corsie d'acqua che si alternano, poi il risucchio
    sommersa: {
      rage: 'The water rises', turn(e) { call('mignatta', e, 3) },
      move(e, d) {
        const n = e.turnN || 0
        if (d < 3.2 && n % 3 === 1) return smash(e)
        if (n % 3 === 2) { set(e, 1.2, () => { sign({ x: e.x, z: e.z, r: 2.6, T: 1.8, dm: e.dm * 1.3, o: e }); field({ x: e.x, z: e.z, r: 7.5, t: 1.7, hue: 2, o: e, mo: ['pull', e.rage ? 3.5 : 3, 7.6, 1.2] }); F.ride(e, 1.8, t => { e.at = t < .94 ? .5 : .7 }, () => { e.at = .8 }) }); sign({ x: e.x, z: e.z, r: 7.5, T: .8, o: e, ghost: 1, calm: 1, col: TINT[2] }); return }
        const y = to(e), T = set(e, 1.7), waves = e.rage ? 3 : 2; e.yaw = y; for (let w = 0; w < waves; w++) for (let i = -2; i <= 2; i++) { const k = (i + (w % 2 ? .5 : 0)) * 2.5, [x, z] = along(e.x, e.z, y, -2); sign({ x: x + C(y) * k, z: z - S(y) * k, yaw: y, sh: 2, r: 14, a: .62, T: w ? .9 : T, wait: w ? T - .9 + w * .85 : 0, dm: e.dm * .9, o: e, col: TINT[2] }) }
      }
    },
    // Old Bellows: raggi di fuoco che girano, massi, e il fiato
    fornace: {
      rage: 'The grate bursts open', turn(e) { call('zecca', e, 4) },
      move(e, d) {
        const n = e.turnN || 0, y = to(e); e.yaw = y
        if (d < 3.4 && n % 4 === 1) return smash(e)
        if (n % 4 === 2) { const T = set(e, 1.6, () => { for (const a of e.rage ? [-.5, 0, .5] : [-.3, .3]) F.rock(e.x, e.z, y + a, e.dm) }); for (const a of e.rage ? [-.5, 0, .5] : [-.3, .3]) sign({ x: e.x, z: e.z, yaw: y + a, sh: 2, r: 11, a: .8, T, o: e, ghost: 1 }); return }
        if (n % 4 === 3) { const T = set(e, 1.5, () => { field({ x: e.x, z: e.z, yaw: e.yaw, sh: 3, r: 6.2, a: .42, t: 2.4, every: .4, dm: e.dm * .4, o: e, mo: ['cone', 1.1, 6] }); F.ride(e, 2.4, () => { e.at = .62 }, () => { e.at = .9 }) }); sign({ x: e.x, z: e.z, yaw: y, sh: 3, r: 6.2, a: .42, T, o: e, ghost: 1 }); return }
        const T = set(e, 1.7), k = e.rage ? 4 : 3, spokes = e.rage ? 6 : 5; for (let w = 0; w < k; w++) for (let i = 0; i < spokes; i++) sign({ x: e.x, z: e.z, yaw: y + i / spokes * 2 * P + w * P / spokes, sh: 2, r: 8.5, a: .42, T: w ? .8 : T, wait: w ? T - .8 + w * .75 : 0, dm: e.dm * .85, o: e })
      }
    },
    // Longrib: sotto terra e su di nuovo, gabbie di costole, schegge tutt'intorno
    centocoste: {
      rage: 'The flats begin to turn', turn(e) { call('costola', e, 2) },
      move(e, d) {
        const n = e.turnN || 0
        if (n % 3 === 1) { const { x, z } = F.tg(), T = set(e, 1.5, () => { field({ x, z, sh: 1, r: 3.2, a: 2.6, t: 3.4, every: .4, dm: e.dm * .5, hue: 4, on: ['slow', 1], mo: ['bars', 2.9] }); for (let i = 0; i < (e.rage ? 14 : 9); i++) W.shoot(e, { a: i / (e.rage ? 14 : 9) * 2 * P, sp: 5, t: 2.6, dm: e.dm * .5 }) }); sign({ x, z, sh: 1, r: 3.2, a: 2.6, T, dm: e.dm * .5, o: e }); return }
        if (n % 3 === 2 && d < 3.6) return smash(e)
        const times = e.rage ? 2 : 1; set(e, .8, () => dive(times)); sign({ x: e.x, z: e.z, r: 1.6, T: .5, o: e, ghost: 1 })
        const dive = left => { const x0 = e.x, z0 = e.z; let m = 0, x = 0, z = 0; F.ride(e, 2, (t, dt) => { e.under = t > .1 && t < .92; e.y = t < .12 ? -t / .12 * 4.5 : t < .92 ? -12 : -(1 - t) / .08 * 3.6; if (t < .45) { const k = t / .45; ({ x, z } = F.tg()); e.x = x0 + (x - x0) * k; e.z = z0 + (z - z0) * k; W.puff(e.x, .1, e.z, [.75, .66, .5], 3, 1.4, 3, .5, 2.5) } else if (!m) { m = 1; e.x = x; e.z = z; sign({ x, z, r: 2.1, T: 1, dm: e.dm * 1.2, o: e, fx: ['away', 1.6] }); sign({ x, z, sh: 1, a: 2.1, r: 4.2, T: .9, wait: .55, dm: e.dm * .8, o: e }) } e.at = t > .9 ? .7 : 0 }, () => { W.shake(.35); if (left > 1) dive(left - 1); else { e.at = 0; e.act = null; e.wd = 0; e.cd = 1.1 } }) }
      }
    },
    // The Pale Listener: silenzio ovunque tranne accanto a lui, poi lontano da lui; valanghe e riflessi
    ascolto: {
      rage: 'It has heard enough', turn(e) { call('airone', e, 2, 2.4) },
      move(e, d) {
        const n = e.turnN || 0, y = to(e); e.yaw = y
        if (n % 4 === 1) { const T = set(e, 1.9); for (let j = 0; j < 4; j++) { const hole = 1 + R() * 4 | 0; for (let i = 0; i < 6; i++) if (i !== hole) { const [x, z] = along(e.x, e.z, y, 2.4 + j * 2), k = (i - 2.5) * 1.8; sign({ x: x + C(y) * k, z: z - S(y) * k, r: .95, T: .95, wait: T - .95 + j * (e.rage ? .38 : .5), dm: e.dm, o: e, col: TINT[2] }) } } return }
        if (n % 4 === 2 && d < 3.4) return smash(e)
        const quiet = ['hush', 3.5], T = set(e, 2.4), near = n % 4 === 0
        sign(near ? { x: e.x, z: e.z, sh: 1, r: 10, a: 2.7, T, dm: e.dm * 1.1, o: e, fx: quiet } : { x: e.x, z: e.z, r: 5, T: T * .8, dm: e.dm * 1.1, o: e, fx: quiet })
        if (e.rage) sign(near ? { x: e.x, z: e.z, r: 2.7, T: .85, wait: T - .1, dm: e.dm, o: e } : { x: e.x, z: e.z, sh: 1, a: 5, r: 9, T: .85, wait: T * .8 - .1, dm: e.dm, o: e })
      }
    }
  }
}
