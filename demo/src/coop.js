// Giocare insieme, dalla parte del gioco (la rete sta in net.js). In ogni luogo un giocatore, l'ospite, simula i nemici; gli altri li vedono e li colpiscono.
// Ognuno controlla sul proprio telefono che cosa colpisce il suo eroe e raccoglie il suo bottino: dall'ospite arrivano nemici, segni a terra, tiri e morti ("atti").
// Da soli tutto questo tace: owner() è vero, here() è vuoto, nulla viene spedito né scaricato.
// Ciò che arriva dagli altri è controllato qui: numeri finiti e in limiti, nemici e abilità noti, testi corti.
import * as NET from './net.js'
import { emit, on as hear } from './bus.js'

const N = (v, a, b, d = 0) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, r2 = v => Math.round(v * 100) / 100 || 0, H = Math.hypot
export const LOBBY = 65535, VIA = 1, MORTO = 2                           // luogo di chi è ancora nel menu; stato: pannello aperto, a terra
const VICINO = 26, CAMPO = 124
// Un codice qualsiasi per un luogo: due giocatori sono insieme se hanno lo stesso
export function codeOf(d) { let h = 5381; for (const c of JSON.stringify(d)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return ((h ^ h >>> 16) >>> 0) % 65535 }

export function coopFor(W) {
  const { hero, F } = W, me = {}, ids = new Map(), out = [], queue = [], fx = [], mateOf = new Map(), wires = []
  let tProf = 0, nid = 0, all = [], here = [], tick = 0, sentW = '', tW = 0, tOut = 0, tFx = 0, tIdle = 0, cap = 0, tCap = 0, place = LOBBY, back = 0, last = '', empty = 0, seenB = new WeakSet()
  // on = in una stanza, anche da soli; company = c'è qualcun altro. Fuori da qui conta solo company
  const company = () => NET.room()?.others > 0, on = () => !!NET.room(), owner = () => !on() || NET.isHost(), guest = () => on() && !NET.isHost(), known = () => !!NET.room()?.host
  const alive = p => !(p.st & (VIA | MORTO)), foe = id => ids.get(id)
  const idOf = e => { if (!e || typeof e.id === 'string') return 0; if (!e.id) { do nid = nid % 65535 + 1; while (ids.has(nid)); e.id = nid; ids.set(nid, e) } return e.id }

  // ---- Compagni: valori ripuliti una volta per fotogramma. here = nello stesso luogo
  function look() {
    all = NET.players(); here.length = 0; for (const p of all) { p.x = N(p.x, -CAMPO, CAMPO); p.z = N(p.z, -CAMPO, CAMPO); p.yaw = N(p.yaw, -1e4, 1e4); p.at = N(p.at, 0, 1); p.mv = N(p.mv, 0, 1); p.st |= 0; p.lvl = N(p.lv, 1, W.lvmax, 1); if (p.zone === place) here.push(p) }
  }
  const status = () => { const m = W.mode(); return m === 'play' ? 0 : m === 'dead' ? MORTO : VIA }
  function profile() {
    const g = W.gear(), G = W.G(); me.x = hero.x; me.z = hero.z; me.yaw = hero.yaw; me.at = W.mode() === 'play' ? hero.at : 0; me.mv = W.mode() === 'play' ? hero.mv : 0; me.hp = G.hp; me.mp = G.mp; me.mxh = G.mxh; me.mxm = G.mxm; me.lv = g.lv; me.cls = W.cls(); me.dove = W.trip(); me.zone = place; me.st = status(); if (performance.now() > tProf) { tProf = performance.now() + 400; me.name = W.name(); me.gear = W.outfit() } return me
  }

  // ---- Livelli pari: in una stanza tutti giocano al livello del più alto, finché c'è. Livello, esperienza e punti veri non cambiano
  const level = lv => Math.max(lv, cap)
  function even(dt) {
    if ((tCap -= dt) > 0) return; tCap = .4; let c = 0, chi = null; if (on()) for (const p of all) if (p.lvl > c) { c = p.lvl; chi = p }
    const lv = W.gear().lv, was = level(lv), now = Math.max(c, lv); cap = c; if (was === now) return
    W.recalc(); if (now > lv) W.say(`Playing at level ${now}, like ${chi.name}`); else W.say(`Back to level ${lv}`)
  }

  // ---- Chi simula: bersagli e racconto di ciò che accade
  function prey(e) {
    if (!here.length) return on() && W.mode() !== 'play' ? null : hero
    if (e.lure > 0) { const p = e.by ? here.find(p => p.id === e.by && alive(p)) : W.mode() === 'play' && hero; if (p) return e.tg = p }   // attirato da un Bellringer (roles.js)
    let b = null, m = 1e9; const v = (p, x, z) => { let d = (x - e.x) ** 2 + (z - e.z) ** 2; if (e.tg === p) d *= .6; if (d < m) { m = d; b = p } }
    if (W.mode() === 'play') v(hero, hero.x, hero.z); for (const p of here) if (alive(p)) v(p, p.x, p.z); return e.tg = b
  }
  function someone() { const l = here.filter(alive); if (W.mode() === 'play' || !l.length) l.push(hero); return l[Math.random() * l.length | 0] }
  // Strada verso un compagno: ognuno ha la sua mappa delle distanze, rifatta solo quando cambia casella
  function way(p, x, z) {
    const D = W.D2; if (p === hero) return D.way(x, z); const q = mate(p), k = `${Math.floor(p.x)},${Math.floor(p.z)}`, mine = q.mine?.length === D.far.length ? q.mine : (q.far = null, q.cell = '', q.mine = new D.far.constructor(D.far.length)); mine.set(D.far)
    if (q.cell !== k || q.zone !== place) { q.cell = k; q.zone = place; D.flow(p.x, p.z); (q.far ||= new D.far.constructor(D.far.length)).set(D.far); D.flow(hero.x, hero.z); D.far.set(mine) }
    D.far.set(q.far); const r = D.way(x, z); D.far.set(mine); return r
  }
  const who = p => p === hero ? NET.room().me : p?.id || '', TINT = F.TINT
  const SAY = {
    s: m => [r2(m.x), r2(m.z), r2(m.r), r2(m.a), r2(m.yaw), r2(m.T), r2(m.t - m.T), Math.round(m.dm || 0), m.sh, (m.ghost ? 1 : 0) | (m.calm ? 2 : 0) | (m.fol ? 4 : 0), Math.max(0, TINT.indexOf(m.col)), idOf(m.o), m.fx || 0],
    f: f => f.sh < 0 ? null : [r2(f.x), r2(f.z), r2(f.r), r2(f.a), r2(f.yaw), r2(f.t), f.every, r2(f.dm), f.sh, f.hue, idOf(f.o), f.on || 0, f.mo || 0, r2(f.big || 0), who(f.tg)],
    t: b => [r2(b.x), r2(b.z), r2(b.yaw), r2(b.sp), r2(b.t), r2(b.dm), ...b.c1.map(r2), ...b.c2.map(r2)],
    r: q => [idOf(q.o), q.fx || 0, q.m, r2(q.t)], x: q => [idOf(q.o)],
    l: q => [idOf(q.o), r2(q.x), r2(q.z), r2(q.wait), q.c, r2(q.x0), r2(q.z0)], k: q => q
  }
  function tell(c, o) { if (!on() || !here.length || !NET.isHost()) return; const a = SAY[c](o); if (a) out.push([c, ...a]) }

  // ---- Chi non simula: gli atti dell'ospite, controllati uno per uno
  const fxOf = f => Array.isArray(f) && Object.hasOwn(F.FX, f[0]) ? [f[0], N(f[1], 0, 6)] : null
  const DO = {
    s([x, z, r, a, yaw, T, wait, dm, sh, bit, col, o, f]) { if (F.marks.length < 60) { T = N(T, .05, 6, 1); F.marks.push({ x: N(x, -CAMPO, CAMPO), z: N(z, -CAMPO, CAMPO), r: N(r, .1, 16, 1), a: N(a, 0, 16), yaw: N(yaw, -1e3, 1e3), T, t: T + N(wait, 0, 6), dm: N(dm, 0, 900), sh: N(sh, 0, 3) | 0, ghost: bit & 1, calm: bit & 2, fol: bit & 4, col: TINT[col] || TINT[0], o: foe(o), fx: fxOf(f), tg: hero }) } },
    f([x, z, r, a, yaw, t, every, dm, sh, hue, o, onn, mo, big, tg]) {
      if (F.fields.length > 24) return; const m = Array.isArray(mo) && Object.hasOwn(F.MO, mo[0]) ? [mo[0], ...mo.slice(1, 4).map(v => N(v, 0, 12))] : null; t = N(t, .1, 8, 1)
      F.fields.push({ x: N(x, -CAMPO, CAMPO), z: N(z, -CAMPO, CAMPO), r: N(r, .1, 12, 1), a: N(a, 0, 12), yaw: N(yaw, -1e3, 1e3), t, T: t, k: 0, every: N(every, .2, 20, 1), dm: N(dm, 0, 900), sh: N(sh, 0, 3) | 0, hue: N(hue, 0, 4) | 0, o: foe(o), on: fxOf(onn), mo: m, big: N(big, 0, 900), tg: here.find(p => p.id === tg) || hero })
    },
    t([x, z, yaw, sp, t, dm, ...c]) { const l = W.shots(); if (l.length < 80) l.push({ x: N(x, -CAMPO, CAMPO), z: N(z, -CAMPO, CAMPO), yaw: N(yaw, -1e3, 1e3), sp: N(sp, .5, 25, 5), t: N(t, .1, 5, 1), dm: N(dm, 0, 900), c1: [0, 1, 2].map(i => N(c[i], 0, 2, 1)), c2: [3, 4, 5].map(i => N(c[i], 0, 2, 1)) }) },
    r([o, f, m, t]) { const e = foe(o); if (e && F.rushes.length < 40) F.rushes.push({ o: e, fx: fxOf(f), m: N(m, 0, 4, 1), t: N(t, 0, 3) }) },
    x([o]) { const e = foe(o); if (e) F.drop(e) },
    l([o, x, z, wait, c, x0, z0]) { if (F.fields.length < 24) F.lob(foe(o), N(x, -CAMPO, CAMPO), N(z, -CAMPO, CAMPO), N(wait, 0, 4), TINT[c] || TINT[0], N(x0, -CAMPO, CAMPO), N(z0, -CAMPO, CAMPO)) },
    k([id, bit, by]) { const e = foe(id); if (!e || e.dead) return; e.hp = 0; if (bit & 1 || !e.decoy && far(e)) { e.dead = true; e.fl = .4; return } W.slain(e, by === NET.room().me ? '' : by || '?') }
  }
  hear('net.acts', l => { if (guest() && l.length <= 200) queue.push({ t: performance.now() + NET.lag(), l }) })   // in passo coi nemici, che si vedono un attimo nel passato
  const play = l => { for (const a of l) if (Array.isArray(a) && typeof a[0] === 'string' && Object.hasOwn(DO, a[0])) DO[a[0]](a.slice(1)) }

  // Nemici dell'ospite: copie locali che si muovono da sole tra un arrivo e l'altro
  function proxy(o) {
    const id = W.kinds[o.k], k = id && W.KIND[id]; if (!k) return null
    const e = { id: o.id, kind: id, k, x: o.x, z: o.z, y: 0, yaw: o.yaw, ph: Math.random() * 6, mv: 0, at: 0, fl: 0, s: N(o.s, .2, 5, 1), dis: 0, hp: o.hp, mx: o.mx, dm: N(o.dm, 0, 900), dead: false, kx: 0, kz: 0, cd: 1, done: false, stun: 0, slow: 0, curse: 0, decoy: o.st & 128 ? 1 : 0 }
    if (o.tr) W.gild(e, ((o.tr - 1) / 3 | 0) % 10, (o.tr - 1) % 3); return e
  }
  function sync(l, dt) {
    const foes = W.foes(); tick++; if (!dt) ids.clear(); for (const e of foes) if (e.id) ids.set(e.id, e)
    for (const o of l) {
      let e = ids.get(o.id); if (!e || e.kind !== W.kinds[o.k]) { if (o.hp <= 0) continue; if (e) ids.delete(o.id); e = proxy(o); if (!e) continue; ids.set(o.id, e); e.k.boss ? foes.unshift(e) : foes.push(e); if (e.k.boss) { e.wake = !!(o.st & 16); e.rage = !!(o.st & 32) } }
      e.seen = tick; if (e.dead) continue
      const px = e.x, pz = e.z, was = e.at, k = e.k; if (e.stun > 0 || e.slow > 0 || e.curse > .01) { if (dt) NET.hit([e.id, 0, 0, Math.max(0, e.stun), Math.max(0, e.slow), 0, 0, e.curse > .01 ? e.curse : 0]); e.stun = e.slow = 0 }
      e.x = N(o.x, -CAMPO, CAMPO); e.z = N(o.z, -CAMPO, CAMPO); e.y = o.y; e.yaw = o.yaw; e.at = o.at; e.hp = o.hp; e.mx = o.mx; e.dm = N(o.dm, 0, 900); e.under = !!(o.st & 8); e.tint = o.st & 1 ? .5 : 0; e.curse = o.st & 2 ? .001 : 0; e.shT = o.st & 64 ? 1 : 0; e.act = null; e.ride = null
      if (!dt) continue; const v = H(e.x - px, e.z - pz) / dt; e.mv += (Math.min(1, v / (k.sp * .7)) - e.mv) * Math.min(1, dt * 8); e.ph += dt * 9 * (.25 + e.mv) / Math.sqrt(e.s); e.fl = Math.max(0, e.fl - dt * 7)
      if (e.hp <= 0) { e.gone = (e.gone || 0) + dt; if (e.gone > .4) { if (k.boss) W.slain(e, '?'); else { e.dead = true; e.fl = .4 } } continue }   // la vittoria sul boss vale anche se l'atto di uccisione arriva tardi o si perde
      if (k.boss) { if (!(o.st & 16)) e.wake = e.rage = false; if (o.st & 16 && !e.wake) W.wakeUp(e); if (o.st & 32 && !e.rage) W.enrage(e) }
      // Il colpo normale: quando la posa arriva a segno, se il mio eroe è davanti lo prende
      if (was > 0 && was < .66 && e.at >= .66 && !(o.st & 4) && !k.far) { const a = Math.sin(e.yaw), b = Math.cos(e.yaw), near = p => { const dx = p.x - e.x, dz = p.z - e.z, d = H(dx, dz) || 1; return d < k.reach + .35 && (dx * a + dz * b) / d > .35 }; W.puff(e.x + a * k.reach * .7, .1, e.z + b * k.reach * .7, [.69, .6, .5], 7, 2.5, 2, .4); if (near(hero)) { if (hero.y < .5) W.damage(e.dm) } else { const p = W.pals().find(p => !p.dis && near(p)); if (p) { p.hp -= e.dm; p.fl = 1 } } }
    }
    for (let i = foes.length - 1; i >= 0; i--) { const e = foes[i]; if (e.dead) { e.dis += dt * 2.2; if (e.dis >= 1) { foes.splice(i, 1); ids.delete(e.id) } } else if (e.seen !== tick) { if (e.k.boss && e.gone) W.slain(e, '?'); foes.splice(i, 1); ids.delete(e.id) } }
  }
  function mirror(dt) { if (!known()) return; const l = NET.foes(place); if (l.length) { empty = 0; sync(l, dt) } else if ((empty += dt) > 1.5) sync(l, dt) }   // vuoto solo per un attimo: la rete sta cambiando ospite

  // Da spettatore a ospite: le copie diventano nemici veri, da dove erano
  hear('net.host', ({ foes: q, world: w }) => {
    const l = W.foes(); if (q && q.zona === place) sync(q.l.slice(0, q.n), 0); queue.length = 0; sentW = ''; seen(w)
    for (const e of l) { if (e.act || e.ride) continue; Object.assign(e, { cd: .3 + Math.random(), stun: 0, slow: 0, curse: e.curse > 0 ? 3 : 0, shT: e.shT ? 3 : 0, at: 0, done: false, under: false, y: 0, tg: null }); if (e.hp <= 0) e.dead = true }
    for (const id of ids.keys()) nid = Math.max(nid, id); W.populate()
  })
  hear('net.guest', () => { for (const e of W.foes()) { e.act = e.ride = null } out.length = 0 })
  function seen(w) { if (w && typeof w === 'object') W.quest(N(w.n, 0, 999) | 0, w.open === true) }
  hear('net.world', w => { if (guest()) seen(w) })
  // Colpi dei compagni, qui solo se ospito
  hear('net.hit', ({ from, hits }) => {
    if (!on() || !NET.isHost() || !Array.isArray(hits)) return
    for (const h of hits.slice(0, 64)) {
      const e = foe(h[0]); if (!e || e.dead || e.under) continue; const c = N(h[7], -9, 14)
      if (c < 0) { F.taken(e, c); continue } if (h[3] > 0) e.stun = Math.max(e.stun, N(h[3], 0, 4)); if (h[4] > 0) e.slow = Math.max(e.slow, N(h[4], 0, 12)); if (c > 0) e.curse = Math.max(e.curse, c); if (h[1] > 0) W.hitFoe(e, N(h[1], 0, 4000), N(h[5], -4, 4), N(h[6], -4, 4), !!h[2], from)
    }
  })

  // ---- Colpi, tiri e onde dei compagni: solo da vedere
  function show() {
    const b = W.bolts(), z = W.zones(); for (const q of b) if (!q.ghost && !seenB.has(q)) { seenB.add(q); if (here.length && fx.length < 24) fx.push(['b', r2(q.x), r2(q.z), r2(q.yaw), r2(q.sp), r2(q.t), q.pierce, q.home, r2(q.boom), q.big ? 1 : 0, ...q.c1.map(r2), ...q.c2.map(r2)]) }
    for (const q of z) if (!q.ghost && !seenB.has(q)) { seenB.add(q); if (here.length) fx.push(['z', r2(q.x), r2(q.z), r2(q.r), r2(q.t), Math.max(0, W.looks().indexOf(q.look))]) }
  }
  hear('net.fx', ({ from, d }) => {
    if (!Array.isArray(d) || !here.some(p => p.id === from)) return
    for (const a of d.slice(0, 24)) if (Array.isArray(a)) {
      const [t, x, z, u, v, w, pierce, home, boom, big, ...c] = a, X = N(x, -CAMPO, CAMPO), Z = N(z, -CAMPO, CAMPO)
      if (t === 'b' && W.bolts().length < 90) W.bolts().push({ x: X, z: Z, yaw: N(u, -1e3, 1e3), sp: N(v, 1, 30, 10), t: N(w, .05, 3, 1), pierce: N(pierce, 1, 9, 1), home: N(home, 0, 9), boom: N(boom, 0, 7), big: big ? 1 : 0, arm: null, ghost: 1, c1: [0, 1, 2].map(i => N(c[i], 0, 2, 1)), c2: [3, 4, 5].map(i => N(c[i], 0, 2, 1)), hit: new Set() })
      else if (t === 'z' && W.zones().length < 8) W.zones().push({ kind: 'frecce', ghost: 1, x: X, z: Z, r: N(u, .5, 7, 2), t: N(v, .1, 20, 2), k: 0, every: .3, m: 0, look: W.looks()[N(w, 0, 9) | 0] || null })
      else if (t === 'n') W.shock(X, Z, N(u, .5, 9, 3), N(v, 0, 0xffffff) | 0)
      else if (['m', 'a', 'p'].includes(t)) W.hearRole(here.find(p => p.id === from), a)   // cure, nemici attirati, alleati: roles.js
    }
  })

  // ---- Corpi dei compagni: un modello ciascuno, con i loro oggetti
  const mate = p => mateOf.get(p.id) || mateOf.set(p.id, { ph: 0, fl: 0, hp: p.hp, body: null, key: '', dis: 0 }).get(p.id)
  function draw(jerky) {
    for (const [id, q] of mateOf) if (q.body && !here.some(p => p.id === id)) { q.body.begin(); q.body.end(); if (!all.some(p => p.id === id)) { W.free(q.body); mateOf.delete(id) } }
    for (const p of here) {
      const q = mate(p), k = W.shape(); if (q.key !== k || q.g !== p.gear || q.c !== p.cls) { if (q.body) W.free(q.body); q.body = W.body(p.cls, p.gear); q.key = k; q.g = p.gear; q.c = p.cls }
      const o = q.o ||= { s: 1, y: 0 }; o.x = p.x; o.z = p.z; o.yaw = p.yaw; o.ph = q.ph; o.mv = p.mv; o.at = p.at; o.fl = q.fl; o.dis = q.dis; q.body.begin(); q.body.put(jerky ? jerky(o) : o); q.body.end()
    }
  }

  // ---- Un passo: ascolta, racconta, aggiorna. Prima di ogni altra cosa nel fotogramma
  function step(dt) {
    if (!on()) { if (cap < 99) { here.length = 0; tCap = 0; even(dt) } if (all.length) { all = []; here.length = 0 } if (back) retry(dt); return }
    place = W.mode() === 'menu' ? LOBBY : codeOf(W.trip()); look(); even(dt)
    for (const p of here) { const q = mate(p); q.ph += dt * 11 * (.3 + p.mv * .8); q.fl = Math.max(0, q.fl - dt * 6); if (p.hp < q.hp - 1) { q.fl = 1; W.puff(p.x, 1, p.z, [.88, .28, .31], 6, 3, 2, .5) } q.hp = p.hp; q.dis += ((p.st & MORTO ? .62 : 0) - q.dis) * Math.min(1, dt * 5) }
    if (W.mode() !== 'play' && W.mode() !== 'look') { hero.at = 0; hero.mv = 0 }
    const t = performance.now(); while (queue.length && queue[0].t <= t) { const q = queue.shift(); if (guest()) play(q.l) }
    show(); if (fx.length && (tFx -= dt) <= 0) { tFx = .08; let n = 0, b = 2; while (n < 20 && n < fx.length && (b += JSON.stringify(fx[n]).length + 1) < 1900) n++; NET.send('fx', fx.splice(0, n || 1), 'here') }
    NET.update(profile()); if (!NET.isHost()) { out.length = 0; return }
    if ((tOut -= dt) <= 0 && out.length) { tOut = .05; NET.sendActs(out.splice(0)) }
    if ((here.length || (tIdle -= dt) <= 0) && NET.foesDue()) { tIdle = 1; NET.sendFoes(place, wire()) }   // da soli basta uno stato al secondo, per chi arriverà
    if ((tW -= dt) <= 0) { const r = W.run(), k = `${place}|${r.n}|${r.open}`; if (k !== sentW && NET.sendWorld({ n: r.n, open: !!r.open })) { sentW = k; tW = .15 } }
    if (!here.some(alive) && W.mode() === 'dead') W.calm()                // tutti a terra: il boss torna a dormire
  }
  function wire() {
    const l = W.foes(); ids.clear(); for (const e of l) if (e.id) ids.set(e.id, e); let n = 0
    for (const e of l) { const o = wires[n] ||= {}; n++; o.id = idOf(e); o.k = e.k.i; o.st = (e.tint ? 1 : 0) | (e.curse > 0 ? 2 : 0) | (e.act || e.ride || e.k.boss ? 4 : 0) | (e.under ? 8 : 0) | (e.wake ? 16 : 0) | (e.rage ? 32 : 0) | (e.shT > 0 ? 64 : 0) | (e.decoy ? 128 : 0); o.x = e.x; o.z = e.z; o.y = e.y || 0; o.yaw = e.yaw; o.hp = e.dead ? 0 : e.hp; o.mx = e.mx; o.at = Math.min(1, e.at); o.tr = e.champ?.id || 0; o.s = e.s; o.dm = e.dm }
    wires.length = n; return wires
  }
  function far(e) { if (!on() || e.k.boss || e.decoy || H(e.x - hero.x, e.z - hero.z) < VICINO) return false; e.dead = true; e.fl = .4; return true }

  // ---- Entrare, uscire, tornare dopo una caduta
  const ULTIMA = 'torbaria-ultima', keep = c => { last = c; note() }, note = () => { try { last && company() ? sessionStorage.setItem(ULTIMA, last) : sessionStorage.removeItem(ULTIMA) } catch { } }   // per tornare dagli amici dopo una ricarica
  const pro = z => ({ ...profile(), zone: z })
  // Raggiunge chi sta giocando: prima chi ha il posto più basso
  function meet() { const p = [...NET.players()].filter(p => p.on && p.posto !== LOBBY && W.tripOk(p.dove)).sort((a, b) => a.slot - b.slot)[0]; return p ? W.tripOk(p.dove) : null }
  const wait = ms => new Promise(r => setTimeout(r, ms))
  async function create() { back = 0; const c = await NET.join('', pro(W.mode() === 'menu' ? LOBBY : codeOf(W.trip()))); keep(c); return c }
  // riapri: il codice viene da un link o da una partita interrotta, quindi la stanza si riapre se è chiusa
  async function join(code, riapri) {
    const c = await NET.join(code, pro(LOBBY), riapri); keep(c); let d = null; for (let i = 0; i < 12 && !(d = meet()); i++) { await wait(100); if (!on()) throw new Error('offline'); if (!all.length && !NET.players().length && i > 4) break } return { code: c, dove: d }
  }
  function retry(dt) { if ((back -= dt) > 0) return; back = 0; const n = ++tries; join(last, true).then(({ dove }) => { tries = 0; if (company()) W.say('Back with your friends'); if (dove && codeOf(dove) !== codeOf(W.trip())) W.visit(dove) }).catch(e => { if (n < 8 && W.mode() !== 'menu' && !['room_full', 'server_full'].includes(e.message)) back = 3; else { tries = 0; if (had) W.say('Room lost. You play on alone', true); had = false } }) }
  let tries = 0, had = false   // had: c'erano amici, quindi vale la pena avvisare
  hear('net.left', ({ why }) => { queue.length = out.length = fx.length = 0; ids.clear(); for (const e of W.foes()) Object.assign(e, { act: null, ride: null, at: 0, under: false, y: 0, cd: 1, tg: null }); if (why !== 'left' && W.mode() !== 'menu') { if (had) W.say('Connection lost, trying again', true); back = .5 } else had = false; emit('party', {}) })
  hear('net.down', () => { if (company()) W.say('Weak connection…', true); emit('party', {}) }); hear('net.up', () => { sentW = ''; if (company()) W.say('Connected again', true); emit('party', {}) })
  let known_ = new Map(); hear('net.room', () => { had = company(); note(); const now = new Map(NET.players().map(p => [p.id, p.name])); setTimeout(() => { if (!on()) { known_ = new Map(); return } const l = new Map(all.map(p => [p.id, p.name])); for (const [id, n] of l) if (!known_.has(id)) W.say(`${n} is here`, true); for (const [id, n] of known_) if (!l.has(id)) W.say(`${n} left`, true); known_ = l; emit('party', {}) }, 350) })

  return {
    on: company, owner, guest, step, mirror, prey, someone, way, tell, level, draw, far, create, join, mate, alive, tags() { }, here: () => here, all: () => all, place: () => place, last: () => last, code: () => NET.room()?.code || '', down: () => !!NET.room()?.down,
    before() { try { return sessionStorage.getItem(ULTIMA) || '' } catch { return '' } },
    leave() { back = 0; tries = 0; keep(''); NET.leave() }, arrive() { if (on()) { place = codeOf(W.trip()); ids.clear(); queue.length = out.length = 0; sentW = ''; here.length = 0; NET.update(profile()) } },
    // Un mio colpo mentre simula un altro: parte verso l'ospite, qui resta solo l'effetto
    strike(e, d, kx, kz, crit) { if (owner()) return false; if (known() && e.id) NET.hit([e.id, d, crit ? 1 : 0, 0, 0, kx, kz, 0]); return true },
    back(e, code) { if (!e) return; if (owner()) F.taken(e, code); else if (e.id) NET.hit([e.id, 0, 0, 0, 0, 0, 0, code]) },
    fell(e, from) { if (on() && NET.isHost() && here.length) tell('k', [idOf(e), e.decoy ? 1 : 0, from || NET.room().me]) },
    fx(a) { if (on() && here.length && fx.length < 40) fx.push(a) },
    ring(x, z, r, c) { if (on() && here.length && fx.length < 24) fx.push(['n', r2(x), r2(z), r2(r), c]) },
    async resume() { const c = await NET.rejoin(); if (!c) return null; keep(c); for (let i = 0; i < 20 && !NET.where(); i++) await wait(50); return { code: c, dove: W.tripOk(NET.where()) || meet() } }, NET
  }
}
