// Abilità in gioco: cosa fa ognuna delle trenta e come la cambiano le varianti della rete. Nomi, costi e testi in web.js. W è il mondo prestato da main.js, Q sono i ruoli (roles.js).
import { SKILLS } from './web.js'
const P = Math.PI, H = Math.hypot, S = Math.sin, C = Math.cos, FIRE = [1, .5, .16], ICE = [.6, .9, 1], GOLD = [1, .85, .42], LEAF = [.55, 1, .6], hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
export function arts(W, Q) {
  const { hero, R, puff, snd } = W, { own, st, later } = Q, rk = i => W.G().W.rk[i], foes = () => W.foes().filter(e => !e.dead && !e.under), within = (x, z, r) => foes().filter(e => H(e.x - x, e.z - z) < r + e.k.r)
  const ends = [], coopers = () => W.mates().length || Q.kinfolk().length; let life = null
  // Colpo dall'eroe. fx: effetto su chi viene preso · end: quando il colpo finisce, con la sua posizione
  const send = (o, fx, end) => { W.bolt({ ...o, arm: fx || o.arm ? { push: .6, mp: 1.2, size: 1, ...o.arm, fx } : null }); const b = W.bolts().at(-1); if (end) ends.push([b, end]); return b }
  const fly = o => { const b = { sp: 12, t: 1, m: 1, pierce: 1, home: 0, boom: 0, big: 0, arm: null, hit: new Set(), ...o }; W.bolts().push(b); return b }
  const spot = (r, ahead) => { const e = W.face(r); return e ? { x: e.x, z: e.z, e } : { x: hero.x + S(hero.yaw) * ahead, z: hero.z + C(hero.yaw) * ahead, e: null } }
  const zone = o => { const z = { kind: 'arte', k: 0, every: .5, m: 0, r: 2, t: 3, ...o }; W.zones().push(z); return z }
  const flames = z => { for (let i = 0; i < 2; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * z.r; puff(z.x + C(a) * r, .1, z.z + S(a) * r, R() < .4 ? [1, .8, .35] : FIRE, 1, .3, 2.4, .5, 1.7, -1) } }
  const burn = (x, z, r, t, m = .3) => zone({ x, z, r, t, m, look: flames }), chill = (e, t) => { e.slow = Math.max(e.slow, t) }, halt = (e, t) => { e.stun = Math.max(e.stun, t) }

  // Spinta che sposta di circa d metri: passa dal colpo, così funziona anche per chi non ospita
  const pushOf = (e, d) => d * 9 / (e.k.light ? 7 : 3)
  // Come si vedono le zone, anche quelle dei compagni: 0 frecce (le disegna main.js), poi queste
  const ring = z => { const q = R() * 6.28; if (R() < .4) puff(z.x + C(q) * z.r, .08, z.z + S(q) * z.r, LEAF, 1, .02, 2, .5, .15, 0) }, pool = z => { const a = R() * 6.28, r = Math.sqrt(R()) * z.r; puff(z.x + C(a) * r, .1, z.z + S(a) * r, R() < .5 ? GOLD : LEAF, 1, .05, 2, .8, 1, 0) }
  const sleet = z => { for (let i = 0; i < 3; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * z.r; puff(z.x + C(a) * r, 2.8, z.z + S(a) * r, i ? ICE : [1, 1, 1], 1, .1, 2, .32, -9, 5) } }, LOOKS = [null, flames, ring, pool, sleet]

  const DO = {
    // ===== Falconer
    multi() { const w = own('narrow'), n = 2 + rk(0); W.face(11); for (let i = -n; i <= n; i++) send({ a: i * (w ? .025 : .2 * (4 / (n + 2))), sp: 17, life: w ? .7 : .6, m: w ? .95 : 1.05, pierce: w ? 1 : 2, col: [0xfff2c0, 0xe0a860], arm: { mp: w ? .4 : 1.2 } }, own('barbs') ? e => { e.bleed = 3 } : null); snd(560, .2, 'triangle', .07, 240) },
    rain() { const p = spot(11, 5), v = own('nailed'); let first = true; W.zones().push({ kind: 'frecce', x: p.x, z: p.z, r: 2.7 + .5 * rk(1), t: 2.1 + .4 * rk(1), k: 0, every: .3, m: .75, on: v ? (e, z) => { if (z.t > 1.75 + .4 * rk(1)) halt(e, .9); chill(e, 2) } : null, move: own('swarm') ? (z, dt) => { if (p.e && !p.e.dead) { z.x += (p.e.x - z.x) * dt * 5; z.z += (p.e.z - z.z) * dt * 5 } else p.e = W.aim(6, z.x, z.z) } : null }) },
    dash() { W.dash(17, .2 + .045 * rk(2), 0x9fe0b0, own('parting') ? { end() { if (W.face(10)) for (const a of [-.07, 0, .07]) send({ a, sp: 18, life: .6, m: .9, col: [0xfff2c0, 0x9fe0b0] }) } } : {}) },
    nail() { W.face(14); send({ sp: 25, life: .56, m: 6, col: [0xffffff, 0xff9a5a], arm: { size: 2.2, push: 2.5 } }, own('draw') ? e => { e.nailed = .7 } : null); snd(300, .35, 'triangle', .1, 90) },
    snare() { const l = own('three') ? [-.7, 0, .7] : [0]; W.face(8); for (const a of l) { const d = l.length > 1 ? 2.4 : .6; zone({ x: hero.x + S(hero.yaw + a) * d, z: hero.z + C(hero.yaw + a) * d, r: .9, t: 20, every: .1, on(e, z) { if (z.shut) return; z.shut = true; z.t = 0; for (const o of within(z.x, z.z, 1.5)) { halt(o, 2.5); o.curse = Math.max(o.curse, 5); W.strike(o, 1.4) } W.shock(z.x, z.z, 1.6, 0x8ae07a); snd(240, .2, 'square', .06, 90) }, look: ring }) } snd(330, .15, 'triangle', .06, 200) },
    kite() { Q.kite(); snd(1500, .3, 'sine', .06, 2100) },
    // ===== Barbarian
    whirl() { const g = W.G(); g.whirl = 1.3 + .4 * rk(0); g.wk = 0; snd(200, .5, 'sawtooth', .05, 330) },
    cry() { const go = m => W.nova(4.6 + .7 * rk(1), m, 0xffc86a, e => halt(e, 1.4)); go(.3); if (own('echo')) later(1, () => { go(1.2); snd(140, .5, 'sawtooth', .1, 90) }); if (own('chest')) Q.shield(W.G().mxh * .2); W.G().rage = 6 + 1.5 * rk(1); snd(110, .55, 'sawtooth', .1, 190) },
    leap() {
      const far = own('hunt') && foes().filter(e => Q.far(e) < 7.5 && !W.wall(e.x, e.z)).sort((a, b) => Q.far(b) - Q.far(a))[0], r = 3.3 + .6 * rk(2)
      W.dash(12, .38, 0xc9a27a, { leap: 1, end() { const x = hero.x, z = hero.z; W.nova(r, 2, 0xd9a45c, e => halt(e, .5), 1.8); if (far && !far.dead) W.strike(far, 2.5); if (own('after')) for (const i of [1, 2]) later(i * .28, () => { W.nova(r + i * .9, .9, 0xd9a45c, null, 1, x, z); snd(70, .3, 'sawtooth', .08, 40) }); W.shake(.25) } }); if (far) { hero.yaw = Math.atan2(far.x - hero.x, far.z - hero.z); W.G().dash.sp = Math.max(3, Q.far(far) - .6) / .38 }
    },
    rift() { W.face(8); const y = hero.yaw, x = hero.x, z = hero.z, hit = new Set(); for (let i = 0; i < 8; i++) later(i * .045, () => { const X = x + S(y) * (1 + i), Z = z + C(y) * (1 + i); puff(X, .1, Z, [.62, .5, .38], 8, 2, 3, .55, 4); puff(X, .1, Z, FIRE, 3, 1, 2, .4, 3); for (const e of within(X, Z, 1)) if (!hit.has(e)) { hit.add(e); halt(e, .9); W.strike(e, 2.2, S(y) * .4, C(y) * .4) } if (own('ember') && i % 2) burn(X, Z, 1.1, 3) }); W.shake(.2); snd(66, .5, 'sawtooth', .11, 30) },
    bark() { const s = st(); s.bark = 5; s.taken = 0; if (own('splinter')) later(5, () => { W.nova(3.8, 1.5 + Math.min(4, s.taken * .5), 0xc9a27a, null, 1.6); snd(130, .4, 'square', .07, 60) }); W.shock(hero.x, hero.z, 2, 0x9a7a50); snd(150, .4, 'triangle', .09, 80) },
    axe() { const l = own('pair') ? [-.22, .22] : [0], back = own('pair') ? 2 : 1.3; W.face(9); for (const a of l) send({ a, sp: 13, life: .55, m: 1.3, pierce: 99, col: [0xffffff, 0x9ab0c8], arm: { size: 2, mp: .5 } }, null, b => fly({ x: b.x - S(b.yaw) * .4, z: b.z - C(b.yaw) * .4, yaw: Math.atan2(hero.x - b.x, hero.z - b.z), t: H(hero.x - b.x, hero.z - b.z) / 13, sp: 13, m: back, pierce: 99, arm: b.arm, c1: b.c1, c2: b.c2 })); snd(260, .3, 'sawtooth', .05, 420) },
    // ===== Gravedigger
    raise() { Q.rise(2 + rk(0), { life: 25 + 5 * rk(0) }); snd(150, .5, 'sine', .1, 420) },
    souls() { W.face(11); const n = 3 + rk(1), col = [0xe0fff0, 0x6fe0c0], fx = e => { if (own('thirst')) Q.heal(W.G().mxh * .015, true); e.haunted = .5 }; for (let i = 0; i < n; i++) send({ a: (i - (n - 1) / 2) * .6, sp: 9, life: 1.7, m: 1, pierce: 1, home: 7, col }, own('thirst') || own('split') ? fx : null); snd(420, .35, 'sine', .08, 760) },
    curse() { W.nova(5.2 + .8 * rk(2), 0, 0xb98aff, e => { e.curse = e.slow = 7 + 1.5 * rk(2) }); snd(260, .6, 'triangle', .08, 90) },
    exhume() { Q.raise(Q.worst(), { life: 22, big: 1 }); W.shake(.2); snd(72, .9, 'sawtooth', .1, 130) },
    ribs() { st().ribs = 6; snd(520, .4, 'square', .05, 260) },
    meal() {
      const l = Q.bodies(), near = l.filter(b => Q.far(b) < 7).sort((a, b) => Q.far(a) - Q.far(b)), eat = own('banquet') ? near : near.slice(0, 1); if (!eat.length) { const p = Q.alive().filter(p => !p.kite).sort((a, b) => a.hp - b.hp)[0]; if (p) { p.life = 0; eat.push(p) } } if (!eat.length) { W.G().mp += 10; W.ready('meal'); return W.say('Nothing left to eat') }
      eat.forEach((b, i) => { const j = l.indexOf(b); if (j >= 0) l.splice(j, 1); later(i * .12, () => { W.nova(2.8, 2.4, 0x9cff7a, null, 1.2, b.x, b.z); puff(b.x, .4, b.z, [.55, 1, .45], 26, 4, 2.5, .6, 5) }) }); Q.heal(W.G().mxh * .2); snd(90, .5, 'sawtooth', .1, 45)
    },
    // ===== Bellringer
    nova() { const pull = own('calling'); let n = 0; W.nova(4.2 + .7 * rk(0), 1.6, 0xffd970, e => { n++; halt(e, .9); Q.lure(e, 7) }, pull ? -1.7 : 1.9); if (n && own('shell')) Q.shield(W.G().mxh * Math.min(.3, n * .05)); snd(392, 1.1, 'sine', .14, 380); snd(784, .7, 'sine', .06, 770) },
    aura() { const g = W.G(); g.vow = 8 + 2 * rk(1); g.wk = 0; snd(294, .8, 'sine', .1, 588) },
    charge() { W.dash(16, .32 + .07 * rk(2), 0x7fb6ff, { hit: new Set(), m: 1.5, end() { if (own('shut')) st().wall = 3 } }) },
    mend() { Q.mend(6, .25); W.shock(hero.x, hero.z, 5, 0xa8ffb0); if (own('well')) zone({ x: hero.x, z: hero.z, r: 3, t: 6, every: 9, look: pool, move: (z, dt) => { if ((z.w = (z.w || 0) - dt) <= 0) { z.w = .5; Q.mend(3, .015, z.x, z.z, true) } } }); snd(523, .7, 'sine', .1, 784); snd(659, .9, 'sine', .06, 988) },
    vow() { const s = st(); s.oath = 5; s.cost = 0; for (const e of within(hero.x, hero.z, 9)) { Q.lure(e, 7); puff(e.x, 1.9, e.z, GOLD, 3, .6, 2, .5, 1) } if (own('amends')) later(5, () => Q.heal(s.cost * .5 + 1)); W.shock(hero.x, hero.z, 6, 0xe8d8b0); snd(98, 1.2, 'triangle', .13, 96) },
    bell() { const p = spot(10, 4), ring = i => later(.45 + i * .6, () => { if (p.e && !p.e.dead) { p.x = p.e.x; p.z = p.e.z } for (let y = 3; y > 0; y -= .5) puff(p.x, y, p.z, GOLD, 3, .3, 3, .3, -6); W.nova(3, i ? 1.5 : 2.8, 0xffd970, e => halt(e, 1.7), .4, p.x, p.z); W.shake(.25); snd(196, 1.6, 'sine', .14, 190); snd(588, .9, 'sine', .05, 580) }); for (let i = 0; i < (own('thrice') ? 3 : 1); i++) ring(i) },
    // ===== Sorceress
    fire() { W.face(12); const r = 2.5 + .55 * rk(0), col = [0xffd27a, 0xff7a2e]; send({ sp: 12, life: 1, m: 1.1, pierce: 1, big: 1, boom: r, col }, null, own('ground') || own('split3') ? b => { if (own('ground')) burn(b.x, b.z, r * .7, 3.2, .32); if (own('split3')) for (let i = 0; i < 3; i++) fly({ x: b.x, z: b.z, yaw: b.yaw + (i - 1) * 1.3, sp: 9, t: .32, m: .4, boom: 1.7, big: 1, c1: b.c1, c2: b.c2 }) } : null); snd(300, .3, 'sawtooth', .07, 110) },
    frost() { const p = own('cast') ? spot(10, 0) : hero; W.nova(4.4 + .65 * rk(1), 1.25, 0x8fe4ff, e => { halt(e, 1.3 + .3 * rk(1)); chill(e, 4) }, .5, p.x, p.z); snd(1200, .5, 'triangle', .07, 300) },
    tele() {
      W.aimStick(); const x = hero.x, z = hero.z, v = hex(0xb98aff); puff(x, .8, z, v, 22, 2, 2, .5, 2, 1); W.jump(5.5 + 1.2 * rk(2)); W.G().inv = Math.max(W.G().inv, .4); puff(hero.x, .8, hero.z, v, 22, 2, 2, .5, 2, 1)
      if (own('double')) { for (const e of W.foes()) if (H(e.x - x, e.z - z) < 5) e.kx = e.kz = 0; for (let i = 0; i < 6; i++) later(i * .1, () => puff(x, .3 + i * .25, z, v, 8, .5, 3, .3, .4, 0)); later(.65, () => { W.nova(3.2, 2, 0xb98aff, null, 1.4, x, z); snd(140, .4, 'sawtooth', .08, 50) }) }
      if (own('step')) { W.nova(3, 1.3, 0xc8d8ff, e => halt(e, .5), .6); snd(1500, .2, 'square', .04, 300) } snd(900, .22, 'sine', .08, 300)
    },
    comet() { const p = spot(11, 5), drop = (x, z, r, m, t) => { for (let i = 0; i < 6; i++) later(t - .3 + i * .05, () => { const h = 6 - i; puff(x + h * .5, h, z - h * .5, FIRE, 6, .5, r > 2 ? 5 : 3, .25, -8) }); later(t, () => { W.nova(r, m, 0xff8a3a, null, 1.6, x, z); puff(x, .3, z, FIRE, 30, 5, 3, .8, 5); W.shake(r > 2 ? .35 : .1); snd(60, .7, 'sawtooth', .13, 25) }) }; drop(p.x, p.z, 3.5, 3.6, .7); if (own('shower')) for (let i = 0; i < 4; i++) { const a = i * P / 2 + R(); drop(p.x + C(a) * 2.6, p.z + S(a) * 2.6, 1.8, 1.4, .95 + i * .15) } },
    hail() { const p = spot(11, 4); zone({ x: p.x, z: p.z, r: 3.1, t: 4, every: .4, m: .5, on: e => chill(e, 1.5), look: sleet, move: own('drift') ? (z, dt) => { const e = W.aim(8, z.x, z.z); if (e) { const d = H(e.x - z.x, e.z - z.z) || 1, v = Math.min(d, dt * 3) / d; z.x += (e.x - z.x) * v; z.z += (e.z - z.z) * v } } : null }); snd(1000, .6, 'triangle', .05, 500) },
    spark() { const f = own('fork'); W.face(11); for (const a of f ? [-.3, .3] : [0]) send({ a, sp: 26, life: .42, m: 1.5, pierce: f ? 11 : 7, col: [0xffffff, 0xa8b8ff], arm: { chain: 5, size: 1.4, push: .3, mp: .5 } }); snd(1300, .25, 'sawtooth', .05, 500) }
  }
  // A ogni abilità usata
  function after(s) { const q = st(); if (own('third') && ++q.casts % 3 === 0) { const g = W.G(); g.mp = Math.min(g.mxm, g.mp + s.c); q.hot = 2; puff(hero.x, .4, hero.z, [.8, .7, 1], 18, 1.5, 2, .7, 3, 1) } }
  const BOOK = Object.fromEntries(Object.values(SKILLS).flat().map(s => [s.id, { ...s, f() { DO[s.id](); after(s) } }]))

  // Ciò che dura: aura, mulinello, ossa, zone che si muovono, carica che trascina, colpi arrivati in fondo
  function step(dt) {
    const g = W.G(), s = st(); if (g !== life) { life = g; ends.length = 0 }
    for (let i = ends.length - 1; i >= 0; i--) if (!W.bolts().includes(ends[i][0])) { const [b, f] = ends.splice(i, 1)[0]; f(b) }
    for (const z of W.zones()) z.move?.(z, dt)
    if (g.whirl > 0) {
      if (own('undertow') && (s.drag -= dt) <= 0) { s.drag = .25; for (const e of foes()) { const d = Q.far(e); if (d < 5.5 && d > 1.6) W.strike(e, .08, (hero.x - e.x) / d * pushOf(e, .9), (hero.z - e.z) / d * pushOf(e, .9)) } }
      if (own('harvest') && (s.tick -= dt) <= 0) { s.tick = .4; Q.heal(g.mxh * .008 * Math.min(6, within(hero.x, hero.z, 2.4).length), true) }
    }
    if (g.vow > 0) {
      const r = 2.8 + .45 * rk(1), a = R() * 6.28, warm = own('warm'); g.vow -= dt; g.wk -= dt; puff(hero.x + C(a) * r, .1, hero.z + S(a) * r, R() < .5 ? hex(0xffe9a0) : hex(0x7fb6ff), 1, .1, 2, .6, 1.6, 0); const b = R() * 6.28, R1 = r + 1.2; if (coopers()) puff(hero.x + C(b) * R1, .08, hero.z + S(b) * R1, LEAF, 1, .02, 2, .6, .3, 0)   // l'anello verde: fin lì cura gli amici, metà di quanto cura il Bellringer (con Warm Circle quanto lui)
      if (g.wk <= 0) { g.wk = .5; const part = 5 / g.mxh + .008; Q.heal(g.mxh * (warm ? .75 : .5) * part * Q.power(), true); Q.share(R1, (warm ? .75 : .25) * part, hero.x, hero.z, true); const l = within(hero.x, hero.z, r); for (const e of l) W.strike(e, own('harsh') ? .7 : .35); if (own('harsh')) Q.heal(g.mxh * .004 * Math.min(8, l.length), true) }
    }
    if (s.ribs > 0) { for (let i = 0; i < 4; i++) { const a = s.ribs * 5 + i * P / 2; puff(hero.x + C(a) * 2, .9, hero.z + S(a) * 2, [.95, .9, .75], 1, .05, 3.5, .14, 0, 0) } if ((s.cut = (s.cut || 0) - dt) <= 0) { s.cut = .35; for (const e of within(hero.x, hero.z, 2.4)) W.strike(e, .55, (e.x - hero.x) * .2, (e.z - hero.z) * .2) } if (own('lattice')) for (const b of W.shots()) if (H(b.x - hero.x, b.z - hero.z) < 2.6) { b.t = 0; puff(b.x, .9, b.z, [.95, .9, .75], 6, 2, 2, .4) } }
    if (s.bark > 0 && R() < dt * 22) { const a = R() * 6.28; puff(hero.x + C(a) * .6, .2 + R() * 1.2, hero.z + S(a) * .6, [.62, .46, .28], 1, .2, 2.6, .4, .3, 1) } if (s.oath > 0 && R() < dt * 22) puff(hero.x + (R() - .5), .1, hero.z + (R() - .5), [.9, .84, .7], 1, .1, 2.6, .8, 1.6, 0)
    if (g.dash?.hit && own('plough') && (s.drag -= dt) <= 0) { s.drag = .08; for (const e of g.dash.hit) if (!e.dead && Q.far(e) < 2.5) W.strike(e, .08, S(hero.yaw) * pushOf(e, 1.2), C(hero.yaw) * pushOf(e, 1.2)) }
  }
  return { BOOK, LOOKS, step }
}
