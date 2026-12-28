// Ruoli delle classi in gioco: vantaggio di ognuna, colpi subiti, scudo, cure, caduti che si rialzano e alleati. I testi stanno in web.js, le abilità in arts.js.
// W è il mondo prestato da main.js. own() = codici dei nodi presi. st() = stato che dura una vita sola, sta in G e quindi si azzera da sé
//   edge(e, crit)  moltiplicatore di un colpo dell'eroe · guard(n) quanto resta di un colpo subito · draws(e, p, q, d) se il nemico e lascia l'eroe per l'alleato p
//   cure: mend(r, parte) cura l'eroe, i suoi alleati, gli assistenti e i compagni entro r metri; parte = quota della vita massima di ciascuno. share = solo gli altri
// Con i compagni passa tutto dai messaggi 'fx' di coop.js: ['m', x, z, r, parte] cura · ['a', nemici...] attirati · ['p', alleati...]. hear() controlla ciò che arriva
import { emit } from './bus.js'
const P = Math.PI, H = Math.hypot, SOUL = [.55, 1, .45], GOLD = [1, .85, .42], LEAF = [.55, 1, .6]
const N = (v, a, b, d = 0) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, r2 = v => Math.round(v * 100) / 100 || 0
const FRESH = { shell: 0, prey: null, streak: 0, gone: 0, quiet: 9, near: 0, crowd: 0, bark: 0, taken: 0, wall: 0, oath: 0, cost: 0, ribs: 0, tick: 0, drag: 0, hot: 0, casts: 0 }
export function roles(W) {
  const { hero, R, puff, snd } = W, own = k => W.G().W.own.has(k), gift = k => W.G().W.st[k], st = () => W.G().art ||= { ...FRESH }, is = id => W.cls() === id
  const queue = [], bodies = () => W.graves(); let life = null, place = -1, refuse = 0
  const later = (t, f) => queue.push({ t, f }), far = e => H(e.x - hero.x, e.z - hero.z), alive = () => W.pals().filter(p => !p.dis && p.life > 0 && p.hp > 0)

  // ---- Colpi dati
  function edge(e, crit) {
    const s = st(), d = far(e); let k = s.hot > 0 ? 1.4 : 1
    if (is('falconiera')) {
      if (s.prey === e) s.streak++; else if (!s.prey || s.prey.dead || s.gone > 1.2) { s.prey = e; s.streak = 0 }
      if (s.prey === e) { s.gone = 0; const q = own('quarry'); if (d > 3) k *= 1 + Math.min(q ? 1.2 : .64, s.streak * (q ? .16 : .08)) }
      if (d > 6 && own('ridge')) k *= 1.25; if (crit && s.quiet > 4 && own('cold')) k *= 1.5
    } else if (is('boscaiolo')) { if (d < 3 + e.k.r) k *= 1.4; const g = W.G(); if (own('price')) k *= 1 + .5 * (1 - g.hp / g.mxh); if (own('crowd')) k *= 1 + Math.min(.48, s.crowd * .06) }
    else if (is('campanaro')) lure(e, 4)
    else if (is('fattucchiera')) { if (d > 4.5) { k *= 1.4; const g = W.G(); g.mp = Math.min(g.mxm, g.mp + .8) } if ((e.stun > 0 || e.tint > 0) && own('brittle')) k *= 1.5 }
    return k * herd()
  }
  // Attirare: il nemico cerca questo eroe per t secondi. Chi non ospita lo dice all'ospite, senza ripeterlo a ogni colpo
  const calls = []
  function lure(e, t) { if (W.guest()) { if (e.id && !(e.lure > 1.5)) calls.push(e.id) } else { e.by = ''; e.nap = false } e.lure = Math.max(e.lure || 0, t) }
  const herd = () => own('herd') ? 1 + .05 * alive().length : 1

  // ---- Colpi subiti
  function guard(n) {
    const g = W.G(), s = st(); s.quiet = 0
    if (is('campanaro')) n *= 1 - (own('wallz') ? Math.min(.54, s.near * .09) : Math.min(.36, s.near * .06))
    if (s.bark > 0) { n *= .5; s.taken++; back(.9) } if (s.wall > 0) n *= .5; if (own('answer')) back(.8)
    if (own('tithe')) { const l = alive(); if (l.length) { for (const p of l) { p.hp -= n / 3 / l.length; p.fl = 1 } n *= 2 / 3 } }
    if (own('skin')) { const m = Math.min(g.mp, n / 3); g.mp -= m; n -= m }
    if (s.shell > 0) { const m = Math.min(s.shell, n); s.shell -= m; n -= m; puff(hero.x, 1, hero.z, GOLD, 6, 2.5, 2, .4) }
    if (s.oath > 0) { n = Math.min(n, Math.max(0, g.hp - 1)); s.cost += n }
    if (n >= g.hp && refuse <= 0 && own('refuse')) { n = Math.max(0, g.hp - 1); refuse = 60; later(0, () => { W.G().inv = 2 }); W.say('Not yet', '#ffb45a'); W.ring(hero.x, hero.z, 1, GOLD) }
    return n
  }
  const back = m => later(0, () => { for (const e of W.foes()) if (!e.dead && far(e) < 3 + e.k.r) W.strike(e, m, (e.x - hero.x) * .3, (e.z - hero.z) * .3) })

  // ---- Cure e scudo
  const shield = (n, max = .4) => { const g = W.G(), s = st(); s.shell = Math.max(s.shell, Math.min(g.mxh * max, s.shell + n)); W.hud() }
  function heal(n, quiet) {
    const g = W.G(), m = Math.min(n, g.mxh - g.hp); g.hp += m; if (n > m && own('hands')) shield(n - m); if (!quiet && m >= 1) { W.num(hero.x, 1.9, hero.z, '+' + Math.round(m)); puff(hero.x, .3, hero.z, LEAF, 14, 1.4, 2, .8, 3, 1) } return m
  }
  const power = () => (1 + gift('heal') / 100) * (own('hands') ? 1.5 : 1)
  // Assistenti e chiunque altro stia con questo giocatore: kin(f) registra una funzione che dà la lista di { n, x, z, hp, mx, dis }. Ogni cura vale anche per loro
  const homes = [], kin = f => { homes.push(f) }, kinfolk = () => homes.flatMap(f => f() || []).filter(o => !o.dis && o.hp > 0)
  const soothe = (r, part, x, z, quiet) => { for (const p of [...alive(), ...kinfolk()]) if (H(p.x - x, p.z - z) < r) { p.hp = Math.min(p.mx, p.hp + p.mx * part); puff(p.x, .4, p.z, LEAF, quiet ? 1 : 8, 1, 2, .7, 2, 1) } }
  function mend(r, part, x = hero.x, z = hero.z, quiet) { if (H(hero.x - x, hero.z - z) < r) heal(W.G().mxh * part * power(), quiet); share(r, part, x, z, quiet) }
  // Solo gli altri: alleati, assistenti e compagni
  function share(r, part, x = hero.x, z = hero.z, quiet) {
    part *= power(); soothe(r, part, x, z, quiet); W.tell2(['m', r2(x), r2(z), r2(r), Math.round(part * 1e4) / 1e4]); emit('mend', { x, z, r, part })
  }

  // ---- Caduti e alleati. Chi si rialza ha la forma della sua specie, ma più piccolo, più debole, verde e con l'anima che gli sfugge
  const room = () => 4 + W.G().W.rk[0]
  function raise(b, { life = 25, big = 0 } = {}) {
    const g = W.G(), k = W.KIND[b.kind], l = W.pals(), up = 1 + gift('pal') / 100, hp = (b.mx * .6 + g.mxh * .25) * up * (big ? 2.5 : 1) * (own('guard') ? 2 : 1)
    const mob = l.filter(p => !p.kite && p.life > 0); if (mob.length >= room()) (mob.find(p => !p.big) || mob[0]).life = 0
    const p = { kind: b.kind, k, x: b.x, z: b.z, y: 0, yaw: hero.yaw, ph: R() * 6, mv: 0, at: 0, fl: 0, s: k.s * (big ? 1.3 : .86), dis: 1, up: 1, tint: 1.92, hp, mx: hp, life, cd: .3, big, m: (1.3 + Math.min(.6, k.xp / 150)) * up * (big ? 2.2 : 1) }
    l.push(p); puff(b.x, .2, b.z, SOUL, big ? 40 : 20, 2.5, 2, .8, 4, 5); return p
  }
  // I caduti più vicini si alzano per primi; senza caduti risponde la terra, con uno sterpo
  function rise(n, o) { for (let i = 0; i < n; i++) { bodies().sort((a, b) => far(a) - far(b)); const near = bodies()[0] && far(bodies()[0]) < 11 ? bodies().shift() : null; raise(near || soil('sterpo', i), o) } }
  const soil = (kind, i = 0) => { let x = hero.x, z = hero.z; for (let q = 0; q < 8; q++) { const a = i * 2.4 + q, X = hero.x + Math.cos(a) * 1.5, Z = hero.z + Math.sin(a) * 1.5; if (!W.near(X, Z, .4)) { x = X; z = Z; break } } return { kind, x, z, mx: W.KIND[kind].hp } }
  const worst = () => { const l = bodies().filter(b => far(b) < 13).sort((a, b) => b.mx - a.mx); if (l[0]) bodies().splice(bodies().indexOf(l[0]), 1); return l[0] || soil('ceppo') }
  function kite() { W.pals().filter(p => p.kite).forEach(p => p.life = 0); const g = W.G(), k = W.KIND.nibbio; W.pals().push({ kind: 'nibbio', k, kite: 1, x: hero.x, z: hero.z, y: 1.1, yaw: hero.yaw, ph: 0, mv: 1, at: 0, fl: 0, s: k.s * .9, dis: 1, up: 1, tint: 1.92, hp: g.mxh, mx: g.mxh, life: 14, cd: 0, m: (own('talons') ? 1.8 : .9) * (1 + gift('pal') / 100), stun: own('talons') ? .4 : 0 }) }
  // Chiamata da slain() di main.js: solo i nemici uccisi, non quelli che scoppiano da sé
  function died(e) {
    const d = far(e), s = st(); if (e.nailed > 0) { W.ready('nail'); W.G().mp += 22; puff(e.x, 1, e.z, GOLD, 16, 3, 2, .6) } if (d > 14) return
    if (e.haunted > 0 && own('split')) for (const a of [-1, 1]) W.bolts().push({ x: e.x, z: e.z, yaw: R() * 6.28 + a, sp: 9, t: 1.2, m: .9, pierce: 1, home: 8, boom: 0, big: 0, arm: null, c1: [.88, 1, .94], c2: [.44, .88, .75], hit: new Set() })
    if (is('boscaiolo') && d < 3 + e.k.r) heal(W.G().mxh * .03, true); if (own('second')) W.ready('dash'); if (own('tireless')) for (const p of W.pals()) if (p.life > 0) p.life = Math.min(60, p.life + 2)
    if (own('pass') && e.curse > 0) { for (const o of W.foes()) if (!o.dead && H(o.x - e.x, o.z - e.z) < 4) o.curse = o.slow = Math.max(o.curse, 5); W.shock(e.x, e.z, 3, 0xb98aff) }
    if (e.k.boss || e.decoy || !W.KIND[e.kind]) return; const b = { kind: e.kind, x: e.x, z: e.z, mx: e.champ ? e.mx * .5 : e.mx, t: 20 }
    if (is('becchino') && R() < (own('open') ? .4 : .2) && alive().filter(p => !p.kite).length < room()) later(.45, () => raise(b, { life: own('open') ? 24 : 12 })); else { bodies().push(b); if (bodies().length > 10) bodies().shift() }
    if (s.prey === e) s.prey = null
  }
  const draws = (e, p, q, d) => !p.dis && !p.kite && !(e.lure > 0) && (q < d * .7 && q < 4 || own('guard') && q < 6)
  // Alleati: cercano il nemico più vicino, il nibbio il più forte; altrimenti seguono l'eroe
  function pals(dt) {
    const l = W.pals(), G = W.G()
    for (let i = l.length - 1; i >= 0; i--) {
      const p = l[i], k = p.k; p.life -= dt; p.fl = Math.max(0, p.fl - dt * 7)
      if (p.life <= 0 || p.hp <= 0) { if (!p.end) { p.end = true; puff(p.x, .8 + p.y, p.z, SOUL, 16, 1.2, 2, 1, 2.5, -1); if (own('breath') && !p.kite) W.nova(2.6, 1.3, 0x9cff7a, null, 1, p.x, p.z) } p.dis = Math.max(p.dis, 0) + dt * 1.6; if (p.dis >= 1) l.splice(i, 1); continue }
      if (p.up > 0) { p.up -= dt * 1.7; p.dis = Math.max(0, p.up); if (R() < .5) puff(p.x + R() - .5, .1, p.z + R() - .5, SOUL, 1, .3, 2, .6, 2.4, 0); continue }
      if (R() < dt * 7) puff(p.x + (R() - .5) * .3, (k.tall || 1.5) * p.s * .8 + p.y, p.z + (R() - .5) * .3, SOUL, 1, .15, 2, .7, 1.1, -1)
      let e = null; if (p.kite) { for (const o of W.foes()) if (!o.dead && !o.under && far(o) < 9 && (!e || o.hp > e.hp)) e = o } else { let m = 56; for (const o of W.foes()) if (!o.dead && !o.under && !o.nap) { const q = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; if (q < m) { m = q; e = o } } }   // un branco che dorme non lo svegliano loro
      const shy = k.far && !p.kite, dx = (e || hero).x - p.x, dz = (e || hero).z - p.z, d = H(dx, dz) || 1, stopAt = e ? shy ? 5.5 : Math.max(1.1, k.r + .5) + e.k.r * .6 : 1.9 + i * .3, sp = p.kite ? 8 : Math.max(3.6, k.sp); let go = 0; p.cd -= dt
      if (p.at > 0) {
        p.at += dt / (p.kite ? .5 : Math.max(.7, k.wind * .8))
        if (p.at > .66 && !p.done) {
          p.done = true; const m = p.m * herd(), [c1, c2] = [SOUL, [.3, .8, .35]]
          if (shy) W.bolts().push({ x: p.x, z: p.z, yaw: p.yaw, sp: 9, t: 1, m: m, pierce: 1, home: 2, boom: 0, big: 0, arm: { push: .3, mp: 0 }, c1, c2, hit: new Set() })
          else if (e && d < stopAt + .7) { W.hitFoe(e, G.dmg * m * (e.curse > 0 ? 1.4 : 1) * (.85 + R() * .3), dx / d * .6, dz / d * .6); if (p.stun) e.stun = Math.max(e.stun, p.stun) }
        } if (p.at >= 1) { p.at = 0; p.cd = .25 }
      } else { W.turn(p, Math.atan2(dx, dz), dt * 9); if (d > stopAt) go = 1; if (e && p.cd <= 0 && d <= stopAt + (shy ? 1.5 : 0)) { p.at = .001; p.done = false } }
      let vx = go * dx / d, vz = go * dz / d; for (const o of l) if (o !== p) { const ox = p.x - o.x, oz = p.z - o.z, q = H(ox, oz); if (q < .9 && q > .01) { vx += ox / q * .8; vz += oz / q * .8 } }
      p.x += vx * sp * dt; p.z += vz * sp * dt; p.mv += ((p.kite ? 1 : go) - p.mv) * Math.min(1, dt * 8); p.ph += dt * 11 * (.25 + p.mv) / Math.sqrt(p.s); if (!p.kite) W.collide(p, .38)
    }
  }
  function step(dt) {
    const g = W.G(), s = st(); if (g !== life || W.zone() !== place) { life = g; place = W.zone(); queue.length = 0 }
    refuse -= dt; s.gone += dt; s.quiet += dt; for (const k of ['wall', 'hot', 'bark', 'oath', 'ribs']) if (s[k] > 0) s[k] = Math.max(0, s[k] - dt)
    for (let i = queue.length - 1; i >= 0; i--) if ((queue[i].t -= dt) <= 0) queue.splice(i, 1)[0].f()
    for (let l = bodies(), i = l.length - 1; i >= 0; i--) { const b = l[i]; if ((b.t -= dt) <= 0) l.splice(i, 1); else if (is('becchino') && R() < dt * 4) puff(b.x, .1, b.z, SOUL, 1, .3, 1.6, .7, .8, 0) }   // il Gravedigger vede chi può rialzare
    s.near = s.crowd = 0
    for (const e of W.foes()) {
      if (e.dead) continue; const d = far(e); if (d < 4 + e.k.r) { s.near++; if (d < 3.5 + e.k.r) s.crowd++ } if (e.lure > 0) e.lure -= dt; if (e.nailed > 0) e.nailed -= dt; if (e.haunted > 0) e.haunted -= dt
      if (e.bleed > 0) { e.bleed -= dt; if ((e.bt = (e.bt || 0) - dt) <= 0) { e.bt = .5; W.hitFoe(e, g.dmg * .22, 0, 0) } } if (e.curse > 0 && own('rot') && (e.rt = (e.rt || .5) - dt) <= 0) { e.rt = .6; W.hitFoe(e, g.dmg * .3, 0, 0) }
    }
    if (s.shell > 0) { s.shell = Math.max(0, s.shell - dt * g.mxh * .012); const a = R() * 6.28; if (R() < dt * 26) puff(hero.x + Math.cos(a) * .7, .3 + R(), hero.z + Math.sin(a) * .7, GOLD, 1, .1, 2, .5, .9, 0); const n = Math.ceil(s.shell / 5); if (n !== s.seen) { s.seen = n; W.hud() } }
    pals(dt); chorus(dt)
  }

  // ---- Compagni. Gli alleati degli altri si vedono e attirano i nemici; vita e colpi li conta solo chi li ha svegliati
  const bands = new Map(), purse = new Map(), all = []; let tP = 0, told = false, uid = 0
  function chorus(dt) {
    if (calls.length) W.tell2(['a', ...calls.splice(0, 30)])
    const l = W.pals(); if ((tP -= dt) <= 0) { tP = .16; if (l.length || told) { told = l.length > 0; W.tell2(['p', ...l.slice(0, 14).map(p => [p.uid ||= uid = uid % 250 + 1, p.k.i, r2(p.x), r2(p.z), r2(p.yaw), r2(p.at), r2(p.s), p.life > 0 && p.hp > 0 ? r2(p.dis) : 1, p.kite ? 1 : 0])]) } }
    all.length = 0; for (const p of l) all.push(p)
    for (const [id, b] of bands) {
      b.t += dt; if (b.t > 1.5 || !W.mates().some(p => p.id === id)) for (const p of b.l) p.gone = true
      for (let i = b.l.length - 1; i >= 0; i--) { const p = b.l[i], d = H(p.tx - p.x, p.tz - p.z), v = Math.min(1, dt * 9); if (p.gone && (p.dis += dt * 1.6) >= 1) { b.l.splice(i, 1); continue } p.x += (p.tx - p.x) * v; p.z += (p.tz - p.z) * v; p.mv += (Math.min(1, d * 3) - p.mv) * v; p.ph += dt * 11 * (.25 + p.mv); if (R() < dt * 6) puff(p.x, 1.3 * p.s + p.y, p.z, SOUL, 1, .15, 2, .7, 1.1, -1); all.push(p) }
      if (!b.l.length && b.t > 2) bands.delete(id)
    }
    for (const [id, q] of purse) if ((q.v = Math.min(.9, q.v + dt * .3)) >= .9) purse.delete(id)
  }
  // Un messaggio di un compagno che è nello stesso luogo. Le cure hanno un tetto: più di così in un attimo nessun guaritore può darne
  function hear(from, [t, ...a]) {
    if (!from) return
    if (t === 'm') { const [x, z, r, n] = [N(a[0], -99, 99, 999), N(a[1], -99, 99, 999), N(a[2], 0, 7), N(a[3], 0, .7)]; if (!W.live() || H(from.x - x, from.z - z) > 16) return; puff(x, .3, z, LEAF, n > .1 ? 24 : 3, r * .6, 2, .8, 2, 1); soothe(r, n, x, z, n < .1); if (H(hero.x - x, hero.z - z) >= r) return; const q = purse.get(from.id) || purse.set(from.id, { v: .9 }).get(from.id), k = Math.min(n, q.v); q.v -= k; if (k > 0) heal(W.G().mxh * k, n < .1) }
    else if (t === 'a') { if (!W.guest() && from.cls === 'campanaro') for (const id of a.slice(0, 30)) { const e = W.foes().find(e => e.id === id); if (e && !e.dead && !e.k.boss) { e.lure = 4; e.by = from.id; e.nap = false } } }
    else if (t === 'p') {
      const b = bands.get(from.id) || bands.set(from.id, { t: 0, l: [] }).get(from.id); b.t = 0; const seen = new Set()
      for (const q of a.slice(0, 14)) {
        if (!Array.isArray(q)) continue; const id = N(q[0], 1, 250) | 0, k = Object.hasOwn(W.KINDS, q[1]) && W.KIND[W.KINDS[q[1]]]; if (!id || !k || k.boss || seen.has(id)) continue; seen.add(id); const x = N(q[2], -62, 62), z = N(q[3], -62, 62); let p = b.l.find(p => p.uid === id && !p.gone)
        if (!p || p.k !== k) { if (p) p.gone = true; p = { uid: id, kind: k.id, k, x, z, y: 0, ph: 0, mv: 0, fl: 0, tint: 1.92, hp: 1e9, dis: 1 }; b.l.push(p) } Object.assign(p, { tx: x, tz: z, yaw: N(q[4], -1e3, 1e3), at: N(q[5], 0, 1), s: N(q[6], .3, 3, 1), dis: N(q[7], 0, 1), kite: q[8] ? 1 : 0 }); p.y = p.kite ? 1.1 : 0
      } for (const p of b.l) if (!seen.has(p.uid)) p.gone = true
    }
  }
  return { step, edge, guard, draws, heal, power, mend, share, kin, kinfolk, shield, lure, raise, rise, died, worst, kite, later, own, st, hear, bodies, alive, far, crew: () => all, shell: () => W.G().art?.shell || 0 }
}
