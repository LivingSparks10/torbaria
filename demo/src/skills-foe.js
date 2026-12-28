// Le trenta abilità dei nemici. Tutte si annunciano: un segno a terra che si riempie, e la posa. Chi muore o resta stordito mentre prepara il colpo lo perde.
// In compagnia ogni nemico prende di mira un giocatore ('who'), ma ognuno controlla da sé cosa colpisce il proprio eroe: l'ospite racconta segni, campi e
// cariche agli altri con W.tell, quindi effetti (FX) e movimenti dei campi (MO) sono codici, mai funzioni.
// W è il mondo che main.js presta a questo file. marks = segni in arrivo, fields = effetti che restano, woe = ciò che l'eroe ha addosso.
const P = Math.PI, S = Math.sin, C = Math.cos, H = Math.hypot
export const FIRE = 0, SPORE = 1, ICE = 2, ASH = 3, GOLD = 4                // tinte degli effetti che restano; cambia anche la trama
export const LEECH = -1, STEAL = -2                                          // ciò che un nemico prende a chi colpisce
const TINT = [[1, .46, .14], [.62, 1, .30], [.55, .88, 1], [.72, .62, .92], [1, .82, .36]]
export function foeSkills(W) {
  const { hero, R, puff, snd } = W, marks = [], fields = [], woe = { slow: 0, root: 0, hush: 0, kx: 0, kz: 0 }
  let gate = 1, busy = 0, time = 0, who = hero; const rushes = []
  // ---- Forme: 0 cerchio, 1 anello (a = raggio interno), 2 striscia (r lunga, a mezza larghezza), 3 cono (a = mezzo angolo)
  const inside = (m, x, z, pad = .1) => {
    const dx = x - m.x, dz = z - m.z, d = H(dx, dz); if (!m.sh) return d < m.r + pad; if (m.sh === 1) return d < m.r + pad && d > m.a - pad * .3
    const u = dx * S(m.yaw) + dz * C(m.yaw), v = Math.abs(dx * C(m.yaw) - dz * S(m.yaw)); return m.sh === 2 ? u > -pad && u < m.r + pad && v < m.a + pad : d < m.r + pad && (d < .5 || Math.atan2(v, u) < m.a + .06)
  }
  const sign = o => { if (marks.length < 44) { const m = { sh: 0, a: 0, yaw: 0, col: TINT[0], tg: who, ...o, t: o.T + (o.wait || 0) }; marks.push(m); W.tell('s', m); return m } }
  const field = o => { if (fields.length < 14) { const f = { sh: 0, a: 0, yaw: 0, hue: FIRE, every: .5, k: 0, dm: 0, tg: who, ...o, T: o.t }; fields.push(f); W.tell('f', f); return f } }
  const hurt = (dm, fx, o) => { if (W.G().inv > 0 || hero.y >= .5 || !W.live()) return false; W.damage(dm); if (fx) FX[fx[0]]?.(fx[1], o); return true }
  const area = (m, fx = m.fx) => { for (const p of W.pals()) if (!p.dis && inside(m, p.x, p.z)) { p.hp -= m.dm; p.fl = 1 } return inside(m, hero.x, hero.z) && hurt(m.dm, fx, m) }
  const shove = (x, z, l) => { const d = H(x, z) || 1; woe.kx = x / d * l * 6; woe.kz = z / d * l * 6 }
  const to = e => Math.atan2(who.x - e.x, who.z - e.z), gap = e => H(who.x - e.x, who.z - e.z)
  // Cosa fa un colpo all'eroe oltre al danno: v è il valore, o il segno, il campo o la bestia da cui arriva
  const FX = {
    away: (v, o) => shove(hero.x - o.x, hero.z - o.z + .001, v), pull: (v, o) => shove(o.x - hero.x, o.z - hero.z, Math.max(0, H(hero.x - o.x, hero.z - o.z) - 1.5)), side: (v, o) => shove(C(o.yaw), -S(o.yaw), v), along: (v, o) => shove(S(o.yaw), C(o.yaw), v),
    slow(v) { woe.slow = Math.max(woe.slow, v) }, root(v) { woe.root = Math.max(woe.root, v) }, hush(v) { woe.hush = v; W.say('Silenced', '#c9b0ff') }, mana(v) { const g = W.G(); g.mp = Math.max(0, g.mp - g.mxm * v) },
    leech: (v, o) => W.back(o, LEECH), steal(v, o) { const g = W.G(); if (g.sap > 0) { g.sap--; W.back(o, STEAL); W.say('Sap stolen', '#ff9aa4'); W.hud() } }
  }
  const taken = (e, code) => { if (code === LEECH) { e.hp = Math.min(e.mx, e.hp + e.mx * .35); puff(e.x, .7, e.z, [1, .2, .25], 14, 1.5, 2, .7, 3, 1) } else if (code === STEAL) e.loot = Math.min(3, (e.loot || 0) + 1) }
  // Come si muove un campo che resta
  const MO = {
    hunt(f, dt, v) { const d = H(who.x - f.x, who.z - f.z) || 1; f.x += (who.x - f.x) / d * v * dt; f.z += (who.z - f.z) / d * v * dt; if (R() < .6) puff(f.x + (R() - .5) * 2, .5, f.z + (R() - .5) * 2, [.5, .46, .52], 1, .3, 3, .6, .8, 0) },
    cone(f, dt, v, l) { const e = f.o; if (!e) return; if (!W.guest()) W.turn(e, to(e), dt * v); f.yaw = e.yaw; for (let i = 0; i < 2; i++) { const a = f.yaw + (R() - .5) * .8, d = R() * l; puff(e.x + S(a) * d, .5, e.z + C(a) * d, TINT[0], 1, .6, 2.5, .3, 1.5, 0) } },
    pull(f, dt, v, r, m) { const d = H(f.x - hero.x, f.z - hero.z); if (d < r && d > m && !hero.y && W.live()) { const k = v * (W.G().inv > .5 ? .3 : 1) * dt / d; hero.x += (f.x - hero.x) * k; hero.z += (f.z - hero.z) * k } const a = R() * 6.28, q = 2 + R() * (r - 2.4); puff(f.x + S(a) * q, .3, f.z + C(a) * q, [.85, .95, 1], 1, .1, 2, .35, .5, 0) },
    bars(f, dt, r) { const a = R() * 6.28; puff(f.x + S(a) * r, .1, f.z + C(a) * r, [.9, .84, .68], 1, .1, 2.5, .35, 3.4, 9) },
    roll(f, dt, v) {
      const yaw = f.yaw, dm = f.big; f.x += S(yaw) * v * dt; f.z += C(yaw) * v * dt; for (let i = 0; i < 5; i++) { const a = time * 9 + i * 1.3; puff(f.x + S(a) * .36, .55 + C(a * 1.7) * .34, f.z + C(a) * .36, i < 3 ? [.24, .2, .22] : TINT[0], 1, .1, i < 3 ? 6 : 3, .1, 0, 0) }
      if (!f.hit && H(hero.x - f.x, hero.z - f.z) < 1.05) f.hit = hurt(dm, ['along', 1.8], f); for (const p of W.pals()) if (p.rid !== f && H(p.x - f.x, p.z - f.z) < 1) { p.rid = f; p.hp -= dm; p.fl = 1 } if (W.wall(f.x, f.z)) f.t = 0
    }
  }
  const along = (x, z, yaw, d) => [x + S(yaw) * d, z + C(yaw) * d]
  // ---- Movimenti guidati: l'abilità muove la bestia finché f(t da 0 a 1, dt) non finisce
  const ride = (e, T, f, end) => { let t = 0; e.ride = dt => { t += dt / T; f(Math.min(1, t), dt); if (t >= 1) { e.ride = null; e.y = 0; e.under = false; end?.() } } }
  const T1 = s => s.wind * .66
  const twin = (e, x, z, o) => { if (W.foes().length > 116) return null; const q = W.spawn(e.kind, x, z); Object.assign(q, { champ: null, yaw: e.yaw, sk: 1e9 }, o); return q }

  const SKILLS = {
    // ===== Autumn Woods
    thorns: { n: 'Thorn Row', about: 'A row of thorns runs along the ground towards you.', far: 5.5, near: 1.5, wind: 1.3, cd: 7, go(e) { for (let i = 0; i < 5; i++) { const [x, z] = along(e.x, e.z, e.yaw, 1.3 + i * 1.1); sign({ x, z, r: .62, T: .72, wait: i * .13, dm: e.dm * .9, o: e }) } } },
    slam: { n: 'Ground Slam', about: 'Both fists hit the ground: damage and a hard push.', far: 2.6, wind: 1.6, cd: 7, go(e) { sign({ x: e.x, z: e.z, r: 2.5, T: T1(this), dm: e.dm * 1.2, o: e, fx: ['away', 2.4] }) } },
    spores: { n: 'Spore Pool', about: 'Lobs a gob that leaves a slowing puddle.', far: 8.5, near: 2.5, wind: 1.5, cd: 8, go(e) { const x = who.x, z = who.z; lob(e, x, z, T1(this), TINT[SPORE]); sign({ x, z, r: 1.35, T: T1(this) + .35, dm: e.dm * .8, end() { field({ x, z, r: 1.5, t: 4.5, hue: SPORE, on: ['slow', .4] }) } }) } },
    pounce: { n: 'Pounce', about: 'Leaps onto the spot where you stand.', far: 5.5, near: 1.8, wind: .9, cd: 5, go(e) { const x = who.x, z = who.z, x0 = e.x, z0 = e.z; sign({ x, z, r: 1, T: T1(this) + .3, dm: e.dm * 1.3, o: e }); return () => ride(e, .3, t => { e.x = x0 + (x - x0) * t * .9; e.z = z0 + (z - z0) * t * .9; e.y = S(t * P) * 1.2; e.at = .5 + t * .4 }) } },
    charge: { n: 'Antler Charge', about: 'Lowers its head and runs straight through you.', far: 7.5, near: 2.5, wind: 1.5, cd: 8, go(e) { const L = Math.min(9, gap(e) + 3); sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 2, r: L, a: .75, T: T1(this), o: e, ghost: 1 }); return () => run(e, L, 13, ['side', 2], 1.4) } },
    dust: { n: 'Mana Dust', about: 'A cone of dust that drains a third of your mana.', far: 3.8, wind: 1.4, cd: 7, go(e) { sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 3, r: 4.3, a: .55, T: T1(this), dm: e.dm * .7, o: e, col: TINT[GOLD], fx: ['mana', .34] }) } },
    // ===== Drowned Moor
    tongue: { n: 'Long Tongue', about: 'A thin line, then you are dragged to its mouth.', far: 6.5, near: 2.4, wind: 1.35, cd: 7, go(e) { sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 2, r: 7, a: .38, T: T1(this), dm: e.dm * .7, o: e, fx: ['pull'] }) } },
    reeds: { n: 'Three Reeds', about: 'Three thrusts in a fan. Stand between them.', far: 6.5, wind: 1.5, cd: 6, go(e) { for (const a of [-.42, 0, .42]) sign({ x: e.x, z: e.z, yaw: e.yaw + a, sh: 2, r: 7.5, a: .28, T: T1(this), dm: e.dm, o: e }) } },
    toll: { n: 'Drowned Toll', about: 'A ring of sound. Safe next to the bell, safe far away.', far: 5, wind: 1.8, cd: 8, go(e) { snd(196, 1.4, 'sine', .07, 190); sign({ x: e.x, z: e.z, sh: 1, r: 5, a: 2.1, T: T1(this), dm: e.dm * 1.2, o: e }); return () => { snd(147, 1.6, 'sine', .1, 143); W.ring(e.x, e.z, 1.2, TINT[GOLD]) } } },
    latch: { n: 'Blood Latch', about: 'Lunges, bites and heals itself with what it took.', far: 3.4, near: .8, wind: 1.1, cd: 6, go(e) { const L = 3.4; sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 2, r: L, a: .5, T: T1(this), o: e, ghost: 1 }); return () => run(e, L - .6, 9, ['leech'], 1.1) } },
    split: { n: 'Fall Apart', about: 'Below half life it swells, bursts and becomes three.', far: 9, wind: 1.6, cd: 4, test: e => !e.bud && e.hp < e.mx * .6, go(e) { sign({ x: e.x, z: e.z, r: 1.7, T: T1(this), dm: e.dm, o: e }); return () => { e.bud = 1; e.s *= .72; for (const q of [1, -1]) { const a = e.yaw + q * 1.6, X = e.x + S(a) * .9, Z = e.z + C(a) * .9, ok = !W.near(X, Z, .4); twin(e, ok ? X : e.x, ok ? Z : e.z, { bud: 1, s: e.s * .9, hp: e.mx * .3, mx: e.mx * .3, dm: e.dm * .6 }) } puff(e.x, .6, e.z, [.45, .35, .25], 24, 3, 2.5, .7, 4) } } },
    candles: { n: 'Candle Ring', about: 'Small flames around you go off one after the other.', far: 7.5, wind: 1.4, cd: 7, go(e) { const x = who.x, z = who.z, a0 = R() * 6; for (let i = 0; i < 6; i++) { const a = a0 + i / 5 * 2 * P, k = i < 5 ? 1.75 : 0; sign({ x: x + S(a) * k, z: z + C(a) * k, r: .85, T: .85, wait: i * .2, dm: e.dm * .9, o: e, col: TINT[ICE] }) } } },
    // ===== Ember Quarry
    boulder: { n: 'Rolling Slag', about: 'Rolls a burning rock down a lane.', far: 9, near: 2.5, wind: 1.7, cd: 8, go(e) { const yaw = e.yaw, x = e.x, z = e.z; sign({ x, z, yaw, sh: 2, r: 11, a: .8, T: T1(this), o: e, ghost: 1 }); return () => rock(x, z, yaw, e.dm * 1.4) } },
    fuse: { n: 'Short Fuse', about: 'Sits next to you and explodes. Kill it first and it won’t.', far: 1.7, wind: 1.7, cd: 1, go(e) { const m = sign({ x: e.x, z: e.z, r: 2.1, T: T1(this), dm: e.dm * 2.4, o: e }); return () => { if (m) m.o = null; e.hp = 0; e.dead = true; e.fl = .4; puff(e.x, .4, e.z, TINT[0], 26, 4, 2.5, .6, 5); snd(80, .5, 'sawtooth', .09, 30) } } },
    embers: { n: 'Ember Trail', about: 'Flies in a straight line and leaves it burning.', far: 7, near: 1.5, wind: 1.3, cd: 8, go(e) { const L = Math.min(9, gap(e) + 3.5); sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 2, r: L, a: .55, T: T1(this), o: e, ghost: 1 }); let n = 0; return () => run(e, L, 9, null, 1, d => { if (d > n * 1.35) { n++; field({ x: e.x, z: e.z, r: .75, t: 3.2, dm: e.dm * .45 }) } }) } },
    breath: { n: 'Furnace Breath', about: 'A cone of fire that slowly turns to follow you.', far: 3.8, wind: 1.7, cd: 8, go(e) { sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 3, r: 4.4, a: .42, T: T1(this), o: e, ghost: 1 }); return () => { const f = field({ x: e.x, z: e.z, yaw: e.yaw, sh: 3, r: 4.4, a: .42, t: 1.6, every: .36, dm: e.dm * .5, o: e, mo: ['cone', .9, 4] }); ride(e, 1.6, () => { e.at = .62; if (!f) e.at = 0 }, () => { e.at = .9 }) } } },
    fault: { n: 'Fault Lines', about: 'A cross opens under you, then a second one, turned.', far: 7, wind: 1.6, cd: 8, go(e) { const x = who.x, z = who.z, a = R() * P; for (let i = 0; i < 4; i++) { const y = a + (i % 2) * P / 2 + (i > 1 ? P / 4 : 0), [sx, sz] = along(x, z, y, -3.8); sign({ x: sx, z: sz, yaw: y, sh: 2, r: 7.6, a: .36, T: 1, wait: i > 1 ? .75 : 0, dm: e.dm * 1.1, o: e }) } } },
    smother: { n: 'Hunting Ash', about: 'Lets go of a cloud that follows you for five seconds.', far: 7, wind: 1.6, cd: 10, go(e) { sign({ x: e.x, z: e.z, r: 1.4, T: T1(this), dm: e.dm * .5, o: e, col: TINT[ASH] }); const x = e.x, z = e.z; return () => field({ x, z, r: 1.4, t: 5, every: .5, dm: e.dm * .45, hue: ASH, mo: ['hunt', 2.7] }) } },
    // ===== Bone Flats
    burrow: { n: 'Burrow', about: 'Dives, swims to you and comes up under your feet.', far: 8, near: 2, wind: .8, cd: 8, go(e) { sign({ x: e.x, z: e.z, r: .9, T: T1(this), o: e, ghost: 1 }); return () => { const x0 = e.x, z0 = e.z; let m = null, x = 0, z = 0; ride(e, 1.9, (t, dt) => { e.under = t > .1 && t < .93; e.y = t < .12 ? -t / .12 * 2.2 : t < .93 ? -9 : -(1 - t) / .07 * 1.6; if (t < .45) { x = who.x; z = who.z; const k = t / .45; e.x = x0 + (x - x0) * k; e.z = z0 + (z - z0) * k; puff(e.x, .1, e.z, [.75, .66, .5], 1, 1, 2, .4, 2) } else if (!m) { m = sign({ x, z, r: 1.4, T: 1, dm: e.dm * 1.4, o: e, fx: ['away', 1.4] }) || {}; e.x = x; e.z = z } e.at = t > .9 ? .7 : 0 }) } } },
    snatch: { n: 'Snatch', about: 'Swoops through you and flies off with a dose of sap.', far: 7, near: 2, wind: 1.2, cd: 9, go(e) { const L = Math.min(9, gap(e) + 3); sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 2, r: L, a: .5, T: T1(this), o: e, ghost: 1 }); return () => run(e, L, 11, ['steal'], .8, null, true) } },
    snipe: { n: 'Long Shot', about: 'Aims along a line, locks it, then one heavy arrow.', far: 9.5, near: 3, wind: 1.9, cd: 7, go(e) { sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 2, r: 12, a: .2, T: T1(this), o: e, ghost: 1, fol: 1 }); return () => W.shoot(e, { a: 0, sp: 19, t: .75, dm: e.dm * 1.7 }) } },
    quake: { n: 'Rolling Quake', about: 'Three waves, from the inside out. Step in behind them.', far: 4.2, wind: 1.6, cd: 9, go(e) { for (let i = 0; i < 3; i++) sign({ x: e.x, z: e.z, sh: i ? 1 : 0, a: i * 1.75, r: (i + 1) * 1.75, T: .95, wait: i * .5, dm: e.dm * 1.1, o: e }) } },
    cage: { n: 'Rib Cage', about: 'Ribs rise around you. Crossing them hurts and slows.', far: 7, wind: 1.5, cd: 10, go(e) { const x = who.x, z = who.z; sign({ x, z, sh: 1, r: 2.9, a: 2.35, T: T1(this), dm: e.dm * .6, o: e }); return () => field({ x, z, sh: 1, r: 2.9, a: 2.35, t: 3.6, every: .4, dm: e.dm * .7, hue: GOLD, on: ['slow', 1], mo: ['bars', 2.6] }) } },
    ward: { n: 'Grave Hymn', about: 'Nearby monsters take 60% less damage for six seconds.', far: 8, wind: 1.7, cd: 10, test: e => W.foes().some(o => o !== e && !o.dead && H(o.x - e.x, o.z - e.z) < 5), go(e) { sign({ x: e.x, z: e.z, r: 5, T: T1(this), o: e, ghost: 1, col: TINT[GOLD], calm: 1 }); snd(262, 1, 'sine', .05, 330); return () => { W.ring(e.x, e.z, 1.25, TINT[GOLD]); for (const o of W.foes()) if (!o.dead && !o.k.boss && H(o.x - e.x, o.z - e.z) < 5) { o.shT = 6; puff(o.x, .3, o.z, TINT[GOLD], 5, .6, 2, .8, 3, 1) } } } },
    // ===== Pale Hollow
    blink: { n: 'Behind You', about: 'Vanishes in a breath of mist and claws at your back.', far: 6.5, near: 1.5, wind: .8, cd: 7, go(e) { puff(e.x, .6, e.z, TINT[ICE], 10, 1.5, 2, .6, 2, 1); return () => { let on = false; puff(e.x, .6, e.z, TINT[ICE], 14, 2, 2, .6, 2, 1); ride(e, 1.15, t => { if (t < .15) { e.y = -9; e.under = true; return } if (!on) { on = true; e.y = 0; e.under = false; let a = who.yaw + P; for (let i = 0; i < 6 && W.near(...along(who.x, who.z, a, 1.7), .4); i++) a += 1.05; [e.x, e.z] = along(who.x, who.z, a, 1.7); e.yaw = to(e); puff(e.x, .6, e.z, TINT[ICE], 14, 2, 2, .6, 2, 1); sign({ x: e.x, z: e.z, yaw: e.yaw, sh: 3, r: 2.7, a: .75, T: .75, dm: e.dm * 1.5, o: e }) } e.at = Math.min(.64, (t - .15) * .9) }, () => { e.at = .68 }) } } },
    web: { n: 'Frost Web', about: 'Lobs a web that roots you to the spot.', far: 7.5, near: 1.5, wind: 1.45, cd: 8, go(e) { const x = who.x, z = who.z; lob(e, x, z, T1(this), TINT[ICE]); sign({ x, z, r: 1.45, T: T1(this) + .35, dm: e.dm * .5, o: e, col: TINT[ICE], fx: ['root', 1.3], end() { field({ x, z, r: 1.45, t: 1.4, hue: ICE }) } }) } },
    hush: { n: 'Hush', about: 'Caught in the circle, you can’t use skills for three seconds.', far: 3.8, wind: 1.9, cd: 10, go(e) { snd(880, 1, 'sine', .035, 220); sign({ x: e.x, z: e.z, r: 4.2, T: T1(this), dm: e.dm * .6, o: e, col: TINT[ASH], fx: ['hush', 3] }) } },
    inhale: { n: 'Deep Breath', about: 'Pulls you in, then bites whatever got close.', far: 5.5, wind: 1.1, cd: 9, go(e) { sign({ x: e.x, z: e.z, r: 5.6, T: T1(this), o: e, ghost: 1, col: TINT[ICE], calm: 1 }); return () => { sign({ x: e.x, z: e.z, r: 1.9, T: 1.8, dm: e.dm * 1.7, o: e }); field({ x: e.x, z: e.z, r: 5.6, t: 1.7, hue: ICE, o: e, mo: ['pull', 3.2, 5.8, .9] }); ride(e, 1.8, t => { e.at = t < .94 ? .5 : .7 }, () => { e.at = .8 }) } } },
    avalanche: { n: 'Avalanche', about: 'Three walls of snow roll over you. Each has a gap.', far: 6.5, wind: 1.9, cd: 10, go(e) { const y = e.yaw; for (let j = 0; j < 3; j++) { const hole = 1 + R() * 3 | 0; for (let i = 0; i < 5; i++) if (i !== hole) { const [x, z] = along(e.x, e.z, y, 2.2 + j * 1.9), k = (i - 2) * 1.75; sign({ x: x + C(y) * k, z: z - S(y) * k, r: .92, T: .95, wait: j * .5, dm: e.dm * 1.2, o: e, col: TINT[ICE] }) } } } },
    mirror: { n: 'Reflections', about: 'Trades places with two copies of itself. They break at a touch.', far: 7, wind: 1.3, cd: 14, go(e) { const d = Math.max(2.4, Math.min(4, gap(e))), a0 = to(e) + P, k = R() * 3 | 0, spots = [0, 1, 2].map(i => { let a = a0 + i * 2.1, [x, z] = along(who.x, who.z, a, d); if (W.near(x, z, .4)) { x = e.x + (i - 1) * .7; z = e.z + .3 } sign({ x, z, r: .7, T: T1(this), o: e, ghost: 1, col: TINT[ICE], calm: 1 }); return [x, z] }); return () => { spots.forEach(([x, z], i) => { puff(x, .8, z, [.85, .96, 1], 12, 2, 2, .5, 3); if (i === k) { e.x = x; e.z = z } else { const q = twin(e, x, z, { decoy: 1, hp: 1, mx: e.mx, dm: e.dm * .35, s: e.s, champ: e.champ, k: e.k, cd: R() }); if (q) q.fade = 10 } }) } } }
  }
  // ---- Pezzi in comune
  const bump = (e, fx, m) => H(hero.x - e.x, hero.z - e.z) < e.k.r + .55 && hurt(e.dm * m, fx, e)
  function run(e, L, sp, fx, m, step, soft) { let d = 0, hit = false; W.tell('r', { o: e, fx, m, t: L / sp }); ride(e, L / sp, (t, dt) => { e.x += S(e.yaw) * sp * dt; e.z += C(e.yaw) * sp * dt; d += sp * dt; e.at = .72; e.mv = 1; e.ph += dt * 16; step?.(d); if (R() < .6) puff(e.x, .1, e.z, [.6, .52, .42], 1, 1, 2, .35, 1.5); for (const p of W.pals()) if (!p.dis && H(p.x - e.x, p.z - e.z) < .8 && p.rid !== e) { p.rid = e; p.hp -= e.dm; p.fl = 1 } if (!hit) hit = bump(e, fx, m) }, () => { e.at = .9; if (soft) e.cd = 1.4 }) }
  const rock = (x, z, yaw, dm) => field({ x, z, yaw, r: .8, t: 1.35, every: 9, mo: ['roll', 8.2], big: dm })
  function lob(e, x, z, wait, c, x0 = e.x, z0 = e.z) { W.tell('l', { o: e, x, z, wait, c: TINT.indexOf(c), x0, z0 }); let t = -wait; const es = e?.s || 1; fields.push({ x, z, r: 0, t: wait + .35, T: 1, sh: -1, k: 9, every: 9, dm: 0, o: e, step(f, dt) { t += dt; if (t < 0) { puff(x0, 1.5 * es, z0, c, 1, .3, 2, .2, .5, 0); return } const k = t / .35; for (let i = 0; i < 3; i++) puff(x0 + (x - x0) * k, 1.4 + S(k * P) * 2.2 - k * 1.2, z0 + (z - z0) * k, c, 1, .2, 4 - i, .12, 0, 0) } }) }

  // ---- Chi può cominciare: pochi alla volta, così i segni si leggono anche con cento nemici
  function ready(e, d, horde) {
    e.sk ??= 1 + R() * 4; if (e.sk > 0 || gate > 0 || busy >= (horde > 60 ? 4 : horde > 20 ? 3 : 2)) return false
    const s = SKILLS[e.k.skill]; return !!s && d <= s.far && d >= (s.near || 0) && (!s.test || s.test(e))
  }
  function cast(e, id = e.k.skill) { const s = SKILLS[id]; e.yaw = to(e); e.at = .001; e.done = false; e.wd = s.wind; e.sk = s.cd * (.85 + R() * .5); gate = .45; busy++; e.act = s.go(e) || (() => { }) }
  const drop = e => { for (let i = marks.length - 1; i >= 0; i--) if (marks[i].o === e) marks.splice(i, 1) }
  function halt(e) { if (!e.act) return; e.act = null; e.wd = 0; e.at = 0; drop(e); W.tell('x', { o: e }) }
  function step(dt) {
    time += dt; gate -= dt; busy = 0; for (const e of W.foes()) if (!e.dead && (e.act || e.ride)) busy++
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i]; if (m.o && (m.o.dead || m.o.gone)) { marks.splice(i, 1); continue } if (m.fol && m.t > .45 && m.o) { who = m.tg; if (!W.guest()) W.turn(m.o, to(m.o), 1); m.yaw = m.o.yaw } m.t -= dt; if (m.t > 0) continue; marks.splice(i, 1); who = m.tg; m.end?.(); if (m.ghost) continue
      const n = m.sh === 2 ? Math.min(9, m.r * 1.4 | 0) : m.sh === 1 ? 14 : m.r > 1.2 ? 9 : 4
      for (let j = 0; j < n; j++) { const a = j / n * 6.283, q = m.sh === 1 ? (m.r + m.a) / 2 : m.r * .6, [x, z] = m.sh === 2 ? along(m.x, m.z, m.yaw, (j + .5) / n * m.r) : m.sh === 3 ? along(m.x, m.z, m.yaw + (j / n - .5) * m.a * 1.8, m.r * (.4 + R() * .5)) : [m.x + C(a) * q, m.z + S(a) * q]; puff(x, .2, z, m.col, 2, 2, 2, .55, 4) }
      snd(74, .35, 'sawtooth', m.r > 1.2 ? .08 : .045, 32); if (H(hero.x - m.x, hero.z - m.z) < 9) W.shake(m.r > 1.4 ? .2 : .08)
      area(m); if (!W.runs()) return
    }
    for (let i = fields.length - 1; i >= 0; i--) {
      const f = fields[i]; f.t -= dt; f.k -= dt; if (f.t <= 0 || f.o?.dead) { fields.splice(i, 1); continue } who = f.tg; f.step?.(f, dt); if (f.mo) MO[f.mo[0]](f, dt, f.mo[1], f.mo[2], f.mo[3])
      if (f.on && !hero.y && inside(f, hero.x, hero.z, 0)) FX[f.on[0]](f.on[1], f); if (f.dm && f.k <= 0) { f.k = f.every; area(f); if (!W.runs()) return }
    }
    for (let i = rushes.length - 1; i >= 0; i--) { const q = rushes[i]; q.t -= dt; if (q.t <= 0 || q.o.dead || bump(q.o, q.fx, q.m)) rushes.splice(i, 1) }   // cariche raccontate dall'ospite
    who = hero
  }
  // Ciò che l'eroe ha addosso: restituisce quanto resta della velocità e applica le spinte
  function hinder(dt) {
    woe.slow -= dt; woe.root -= dt; woe.hush -= dt; const k = Math.exp(-6 * dt); hero.x += woe.kx * dt; hero.z += woe.kz * dt; woe.kx *= k; woe.kz *= k
    if (woe.root > 0 && R() < .4) puff(hero.x + (R() - .5) * .7, .1, hero.z + (R() - .5) * .7, TINT[ICE], 1, .1, 2, .4, .6, 0); if (woe.hush > 0 && R() < .3) puff(hero.x, 1.9, hero.z, TINT[ASH], 1, .5, 2, .4, .5, 0)
    return woe.root > 0 ? 0 : woe.slow > 0 ? .52 : 1
  }
  const clear = () => { marks.length = fields.length = rushes.length = 0; Object.assign(woe, { slow: 0, root: 0, hush: 0, kx: 0, kz: 0 }) }
  // Tutti i segni in una draw call: put(x, z, r, avanzamento, yaw, forma, a, tinta). Oltre 2 = effetto che resta
  function paint(put) { for (const f of fields) if (f.sh >= 0) put(f.x, f.z, f.r, 2 + Math.min(1, f.t / Math.min(f.T, 1)), f.yaw, f.sh, f.a, f.hue); for (const m of marks) if (m.t < m.T) put(m.x, m.z, m.r, Math.max(0, 1 - m.t / m.T), m.yaw, m.sh, m.a, m.calm ? 1 : 0) }
  return { SKILLS, FX, MO, marks, fields, rushes, woe, aim(p) { who = p || hero }, tg: () => who, taken, drop, lob, sign, field, inside, hurt, shove, along, ride, rock, twin, to, gap, ready, cast, halt, step, hinder, clear, paint, TINT }
}
