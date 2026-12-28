// Prove delle sole regole, senza browser: zaino a caselle, armi, crescita, oro. Parte di npm run prova
import assert from 'node:assert/strict'
import { COLS, ROWS, sizeOf, settle, stow, take, move, plan, wear, takeOff, wearBest, tidy } from './src/bag.js'
import { ARMS, UNIQ, armOf, formOf, usable, dps, traits } from './src/arms.js'
import { roll, SLOTS, score } from './src/items.js'
import { gold, earn, pay, purse } from './src/gold.js'
import { on, ext } from './src/bus.js'
import * as lands from './src/lands.js'
import { SHUT } from './src/props-wild.js'
import { FOG, fogText, unfog, tidyWorld, GUARD } from './src/roam.js'
import { halls } from './src/halls.js'
import * as shop from './src/shop.js'
import * as quest from './src/quest.js'
import { KINDS, count, gain, spend, gem, mendGem, salvage, surplus, shed, PILE } from './src/gems.js'
import { climb, need, LVMAX } from './src/growth.js'
import { SPRITES, PAL, TONES, CELL } from './src/sprites.js'
import { iconOf, figure } from './src/icons.js'
import { minutes } from './crescita.mjs'
import { WEBS, SKILLS, ROLES, GIFT, budget, cost, known, mendWeb, tidyWeb, takeNode, canTake, dropNode, canDrop, clearWeb, setKey, tally } from './src/web.js'
let seed = 11; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
Math.random = R
globalThis.addEventListener ||= () => { }; globalThis.ResizeObserver ||= class { observe() { } unobserve() { } }; const { risana } = await import('./src/cloud.js')   // cloud.js tocca la pagina solo all'avvio
const pick = a => a[R() * a.length | 0], CLASSES = Object.groupBy(Object.keys(ARMS), k => ARMS[k].cls), W = Object.values(CLASSES)

// ---- Griglia
function whole(g, want, what) {
  const seen = new Uint8Array(COLS * ROWS); for (const it of g.bag) { const [w, h] = sizeOf(it); assert(it.x >= 0 && it.y >= 0 && it.x + w <= COLS && it.y + h <= ROWS, what + ': fuori'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (it.y + y) * COLS + it.x + x; assert(!seen[k], what + ': sovrapposti'); seen[k] = 1 } }
  const all = [...g.bag, ...g.over, ...Object.values(g.eq)]; assert.equal(new Set(all).size, all.length, what + ': doppi'); assert.equal(all.length, want.size, what + ': persi'); for (const it of all) assert(want.has(it), what + ': estraneo')
}
let moves = 0, full = 0
for (let run = 0; run < 60; run++) {
  const w = W[run % 5], g = settle({ eq: {}, bag: [] }), own = new Set(), out = []
  for (let i = 0; i < 700; i++, moves++) {
    const all = [...g.bag, ...g.over], it = pick(all), q = R()
    if (q < .3 || !it) { const n = out.length && R() < .5 ? out.pop() : roll(w, true); if (stow(g, n)) own.add(n); else full++ }
    else if (q < .6) { const x = R() * COLS | 0, y = R() * ROWS | 0, ok = !!plan(g.bag, it, x, y); assert.equal(move(g, it, x, y), ok); if (ok) assert(it.x === x && it.y === y) }
    else if (q < .75) { const old = g.eq[it.s]; if (wear(g, it)) assert(g.eq[it.s] === it && !('x' in it)); else assert(g.eq[it.s] === old) }
    else if (q < .82) { const s = pick(SLOTS); takeOff(g, s) }
    else if (q < .87) { const s = pick(SLOTS); if (g.eq[s]) move(g, g.eq[s], R() * COLS | 0, R() * ROWS | 0) }
    else if (q < .93) { if (R() < .3) { const t = take(g, it); assert(t === it && !('x' in it)); own.delete(it); out.push(it) } }
    else if (q < .97) tidy(g); else { wearBest(g); for (const o of g.bag) if (score(o) > score(g.eq[o.s])) { const c = structuredClone({ g, o }); assert(!wear(c.g, c.o), 'il meglio resta nello zaino') } }
    whole(g, own, 'mossa ' + i)
  }
}
// Salvataggi vecchi: venti oggetti senza caselle ci stanno sempre; se sono di più il resto aspetta in coda e poi rientra
for (let i = 0; i < 1500; i++) { const l = Array.from({ length: 20 }, () => roll(pick(W), true)), g = settle(JSON.parse(JSON.stringify({ eq: {}, bag: l }))); assert.equal(g.bag.length, 20); assert.equal(g.over.length, 0) }
{ const g = settle({ eq: {}, bag: Array.from({ length: 60 }, () => roll(W[0], true)) }), own = new Set([...g.bag, ...g.over]); assert.equal(own.size, 60); assert(g.over.length > 0); whole(g, own, 'coda'); while (g.over.length) { const it = g.bag[0]; take(g, it); own.delete(it); whole(g, own, 'coda che rientra') } }

// ---- Gemme: una casella, impilate, pagano tutto o niente, smontare non perde nulla
{ const g = settle({ eq: {}, bag: [] }); assert.equal(gain(g, 'ruby', 150), 0); assert.equal(count(g, 'ruby'), 150); assert.equal(g.bag.length, 2); assert.deepEqual(sizeOf(g.bag[0]), [1, 1]); assert(!spend(g, { ruby: 10, onyx: 1 })); assert.equal(count(g, 'ruby'), 150); assert(spend(g, { ruby: 120 })); assert.equal(count(g, 'ruby'), 30); assert.equal(gain(g, 'finta', 3), 3); assert(!wear(g, g.bag[0])); assert(!g.eq.gemma)
  while (stow(g, gem('onyx', PILE))); assert.equal(g.bag.length, COLS * ROWS); assert.equal(gain(g, 'topaz', 4), 4); tidy(g); settle(g); assert.equal(count(g, 'ruby'), 30) }
for (let i = 0; i < 400; i++) { const w = W[i % 5], g = settle({ eq: {}, bag: Array.from({ length: 14 }, () => roll(w, true)) }), fits = it => usable(it, w); wearBest(g, fits); const old = surplus(g, fits), uni = g.bag.filter(o => o.r === 3).length; let n = 0; for (const it of old) { const r = salvage(g, it); assert.equal(r.left, 0); n += r.n } assert.equal(KINDS.reduce((a, k) => a + count(g, k), 0), n); assert.equal(g.bag.filter(o => o.r === 3).length, uni); assert.equal(surplus(g, fits).length, 0) }
{ let n = 0; for (let i = 0; i < 1e4; i++) n += shed({}, R).length; assert(n > 650 && n < 950); assert.equal(shed({ boss: true }, R).length, 5) }
{ const d = risana({ gear: { boscaiolo: { bag: [{ s: 'gemma', k: 'ruby', q: 5, x: 1, y: 2, n: '<b>' }, { s: 'gemma', k: '__proto__', q: 1 }, { s: 'gemma', k: 'onyx', q: 1e9 }, { s: 'gemma', k: 'topaz', q: -3 }], eq: { gemma: gem('ruby') } } } }, { lv: 30 }).gear.boscaiolo; assert.equal(d.bag.length, 2); assert.equal(d.bag[0].n, 'Ruby'); assert.equal(d.bag[1].q, PILE); assert(!d.eq.gemma) }

// ---- Armi
for (const [cls, w] of Object.entries(CLASSES)) {
  assert.equal(w.length, 3); const v = w.map(k => dps(ARMS[k])), m = v.reduce((a, b) => a + b) / 3; v.forEach((d, i) => assert(Math.abs(d / m - 1) < .2, `${w[i]} fuori equilibrio: ${d.toFixed(2)} contro ${m.toFixed(2)}`))
  assert.equal(new Set(w.map(k => ARMS[k].t)).size, 3); assert.equal(new Set(w.map(k => ARMS[k].r)).size, 3)
  const u = Object.keys(UNIQ).filter(n => ARMS[UNIQ[n][0]].cls === cls); assert.equal(u.length, 1); const it = { s: 'arma', r: 3, n: u[0], st: {} }; assert(usable(it, w)); assert(dps(armOf(it, w)) > m); assert.equal(formOf(it), w[2])
  for (const k of w) assert(traits(ARMS[k]).every(l => l[1]))
}
// ---- Disegni: ogni oggetto che può uscire ha il suo, grande quanto le sue caselle, più le figure piccole; mappe senza righe storte né segni sconosciuti
{ const own = new Map(), add = (it, w) => { const k = iconOf(it, w), uni = it.s === 'arma' && it.r === 3; assert(SPRITES[k], it.n + ' senza disegno'); assert(uni ? k === formOf(it, w) + '*' : it.n.startsWith(k), it.n + ' usa il disegno di ' + k); own.set(k, sizeOf(it)) }
  for (const w of W) for (let i = 0; i < 3000; i++) add(roll(w, true), w); for (const k of KINDS) add(gem(k), W[0]); assert.equal(own.size, 45)
  for (const [k, l] of Object.entries(SPRITES)) for (const [mats, map] of l) {
    const m = mats.split(' '), ok = '.#' + m.map((n, i) => { assert.equal(PAL[n]?.split(' ').length, 5, k + ': materiale ' + n); return TONES[i] }).join(''), r = map.trim().split('\n'); let full = 0
    r.forEach((t, y) => { assert.equal(t.length, r[0].length, `${k} ${r[0].length}x${r.length}: riga ${y + 1} lunga ${t.length}`); for (const c of t) { assert(ok.includes(c), `${k}: segno ${c} alla riga ${y + 1}`); full += c !== '.' } }); assert(full > r.length * r[0].length * .12, k + ': quasi vuoto')
  }
  for (const [k, [w, h]] of own) { const f = figure(k, 99); assert.deepEqual([f.w, f.h], [w * CELL, h * CELL], k + ': misura'); for (const n of [20, 14]) assert.equal(figure(k, n).w, n, `${k}: manca la figura da ${n}`) } for (const k of ['potion', 'rain', 'coins', 'hoard']) assert.equal(figure(k, 14).w, 14)
  assert.equal(iconOf({ s: 'arma', r: 0, n: 'Novità' }, W[0]), W[0][0]); for (const s of ['testa', 'collo', 'gemma', 'anello']) assert(SPRITES[iconOf({ s, r: 0, n: 'Novità' }, W[0])]); assert(figure('Novità', 20).px.length) }
// ---- Crescita: facile all'inizio anche per chi gioca con calma, e i salvataggi della curva vecchia si mettono in regola
{ const [a, b] = minutes(30, [5, 10], 100); assert(a < 5 && b < 22, `livello 5 in ${a.toFixed(1)} minuti, 10 in ${b.toFixed(1)}`); for (let l = 1; l < LVMAX; l++) assert(need(l + 1) > need(l)); const g = { lv: 9, xp: 2500, pts: 0 }; climb(g); assert(g.lv > 9 && g.xp < need(g.lv) && g.pts > 0); const m = { lv: LVMAX, xp: 99, pts: 3 }; climb(m, 1e6); assert(m.lv === LVMAX && m.pts === 3) }
// ---- Rete delle abilità: struttura, due strade, conversione dei gradi vecchi, riassegnazione, salvataggi rovinati
{ const reach = (cls, skip) => { const { by } = WEBS[cls], seen = new Set(['root']), q = ['root']; while (q.length) for (const n of by[q.pop()].near) if (n !== skip && !seen.has(n)) { seen.add(n); q.push(n) } return seen }
  assert.deepEqual(Object.keys(WEBS).sort(), Object.keys(SKILLS).sort()); for (const cls in WEBS) {
    const { list, by, total } = WEBS[cls], half = budget(LVMAX) / total; assert(list.length >= 30 && list.length <= 40, cls + ': nodi ' + list.length); assert(half > .4 && half < .6, `${cls}: a livello ${LVMAX} si copre il ${Math.round(half * 100)}%`); assert.equal(reach(cls).size, list.length, cls + ': nodi isolati')
    // Due strade: tolto un nodo qualunque in mezzo, ogni abilità nuova, variante e segno si raggiunge lo stesso
    for (const t of list.filter(n => ['art', 'twist', 'sign'].includes(n.kind))) for (const n of list) if (n !== t && n.id !== 'root') assert(reach(cls, n.id).has(t.id), `${cls}: ${t.id} ha una strada sola, per ${n.id}`)
    for (const n of list) { assert(n.n && n.d && (n.id === 'root' || n.ico), n.id); assert(n.kind !== 'stat' || GIFT[n.st]); for (const q of n.near) assert(by[q].near.includes(n.id)); for (const o of list) if (o !== n) assert(Math.hypot(o.x - n.x, o.y - n.y) > 60, `${cls}: ${n.id} e ${o.id} si toccano`) }
    assert.equal(SKILLS[cls].length, 6); assert.equal(list.filter(n => n.gives).length, 3); assert(list.filter(n => n.flag).length >= 9); assert(ROLES[cls]); const cross = ['ab', 'bc', 'ca'].every(j => by[j + '.s'].near.some(q => q[0] === j[0] && q[1] === '.') && by[j + '.s'].near.some(q => q[0] === j[1] && q[1] === '.')); assert(cross, 'incroci')
    // Vecchi gradi: ogni combinazione possibile resta forte almeno com'era, e i punti tornano
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) for (let c = 0; c < 5; c++) { const lv = Math.min(LVMAX, Math.max(1, (a + b + c) * 2)); if (a + b + c > lv >> 1) continue; const g = mendWeb({ lv, rk: [a, b, c], pts: (lv >> 1) - a - b - c }, cls), t = tally(g, cls); [a, b, c].forEach((r, i) => assert(t.rk[i] >= r, `${cls} ${[a, b, c]} → ${t.rk}`)); assert.equal(g.pts + cost(cls, g.web), budget(lv)); assert(!('rk' in g) && g.keys.length === 3) }
    // Partite a caso: prendi, rendi, sposta i tasti, azzera. La rete resta collegata e i punti tornano sempre
    for (let k = 0; k < 40; k++) {
      const lv = 1 + (R() * LVMAX | 0), g = mendWeb({ lv }, cls); assert.equal(g.pts, budget(lv)); for (let i = 0; i < 120; i++) {
        const n = pick(list).id, q = R(); if (q < .7) { const ok = canTake(g, cls, n), l = g.web.length; assert.equal(takeNode(g, cls, n), ok); assert.equal(g.web.length, l + ok) } else if (q < .9) { const ok = canDrop(g, cls, n); assert.equal(dropNode(g, cls, n), ok) } else setKey(g, cls, pick(SKILLS[cls]).id, R() * 3 | 0)
        assert(g.pts >= 0 && g.pts + cost(cls, g.web) === budget(lv)); assert.equal(tidyWeb(cls, g.web, 1e9).length, g.web.length); assert.equal(new Set(g.keys).size, 3); for (const id of g.keys) assert(known(cls, g.web).some(s => s.id === id), 'tasto con un\'abilità non presa')
      } clearWeb(g, cls); assert(!tally(g, cls).own.size); assert.equal(g.pts, budget(lv)); assert(!g.web.length)
    }
  }
  const bad = (g, lv = 12) => risana({ gear: { becchino: { eq: {}, bag: [], lv, ...g } } }, { lv: LVMAX }).gear.becchino, sane = g => { assert(Array.isArray(g.web) && g.pts >= 0 && g.pts + cost('becchino', g.web) === budget(g.lv)); assert(g.keys.length === 3 && g.keys.every(k => known('becchino', g.web).some(s => s.id === k))); return g }
  assert.deepEqual(sane(bad({ web: ['a.z', 'a.1', 'a.1', '__proto__', 'constructor', 7, null, 'zz', 'a.l'], pts: 400, keys: ['exhume', 'curse', 'curse'] })).web, ['a.1', 'a.l']); for (const web of [{}, 'a.1', 7, [[]], [{}], null]) assert.equal(sane(bad({ web })).web.length, 0); for (const keys of [null, 'x', [1, 2, 3, 4], ['__proto__'], {}]) sane(bad({ keys }))
  for (const rk of [[1e9, 1e9, 1e9], [NaN, 'x', {}], 'ciao', [4]]) sane(bad({ rk })); assert.equal(sane(bad({ web: WEBS.becchino.list.map(n => n.id) }, 9)).lv, 9); assert.deepEqual(tally(sane(bad({ rk: [4, 4, 4], pts: 0 }, 24)), 'becchino').rk, [4, 4, 4])
}
// ---- Oro
{ const l = []; on('gold', e => l.push(e)); earn(10); assert(!pay(11)); assert(!pay(-1)); assert(pay(4)); assert.equal(gold(), 6); assert.deepEqual(l, [{ n: 10, tot: 10 }, { n: -4, tot: 6 }]); ext.borsa = { oro: 50 }; assert.equal(gold(), 50); const mean = o => { let t = 0; for (let i = 0; i < 4000; i++) for (const n of purse(o)) t += n; return t / 4000 }, a = mean({ xp: 10 }), b = mean({ xp: 50, champ: {} }), c = mean({ xp: 320, boss: 1 }); assert(a < b / 5 && b < c / 3, [a, b, c].join()) }
// ---- Mondo: per molti semi, dal punto d'arrivo si raggiunge tutto: uscite, porta, abitanti, angoli segreti, boss
let maps = 0; for (const id of [1, 2, 3, 4]) for (let s = 1; s <= 40; s++, maps++) { const M = lands.plan(id, s), pts = [M.door, M.back, [0, 2.6], ...M.nooks]; assert.equal(lands.unreachable(M, pts).length, 0, `terra ${id} seme ${s}: posto irraggiungibile`) }
for (let l = 0; l < 5; l++) for (let s = 1; s <= 200; s++, maps++) { const H = halls(l, s), G = H.grid; G.fresh(); G.flow(...H.start); const d = p => G.far[G.C(p[1]) * G.N + G.C(p[0])]; assert(d(H.lair) >= 8 && d(H.deep) >= 0 && d(H.exit) >= 0, `dungeon ${l} seme ${s}`); assert(![...G.floor].some((v, k) => v && G.far[k] < 0), `dungeon ${l} seme ${s}: stanza isolata`) }
// ---- Superficie: tutto raggiungibile a piedi, strade chiuse finché c'è lo sbarramento, branchi lontani da villaggio e tra loro
{ const M = lands.plan(0), bars = M.exits.filter(e => e.bar), far = bars.map(e => [e.x, e.z]), n = M.solids.length; assert.equal(lands.plan(0), M); assert(M.places.length >= 7 && M.secrets.length >= 2 && bars.length === 4)
  const pts = [M.door, ...M.places.filter(p => p.r || p.id === 'bridge').map(p => [p.x + 2.5, p.z + 2.5]), ...M.secrets.map(p => [p.x + 1.6, p.z + 1.6]), ...bars.map(e => [e.bar[0] - e.bdir[0] * 6.5, e.bar[1] - e.bdir[1] * 6.5]), ...Object.values(M.folk).map(f => [f.x, f.z]), ...Object.values(M.rest), ...M.herds.map(h => [h.x, h.z])]
  for (const e of bars) for (const t of SHUT) M.solids.push({ x: e.bar[0] - e.bdir[1] * t - e.bdir[0] * (e.land === 1 ? 4.6 : 0), z: e.bar[1] + e.bdir[0] * t - e.bdir[1] * (e.land === 1 ? 4.6 : 0), r: .7 })
  assert.deepEqual(lands.unreachable(M, pts), []); assert.equal(lands.unreachable(M, far).length, 4, 'una strada chiusa si passa'); M.solids.length = n; M.carveNorth(); assert.deepEqual(lands.unreachable(M, far), [], 'una strada aperta non si passa')
  let len = 0; const w = M.ways[0]; for (let i = 1; i < w.length; i++) len += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); assert(len / 4.8 > 35 && len / 4.8 < 120, 'cammino della prima missione: ' + len)
  const H = M.herds; assert(H.length > 25 && H.every(h => Math.hypot(h.x, h.z) > 36 && h.n >= 2 && h.n <= 4)); H.forEach((a, i) => H.forEach((b, j) => assert(i <= j || Math.hypot(a.x - b.x, a.z - b.z) > 14, 'branchi vicini'))); assert(H.filter(h => h.guard).reduce((a, h) => a + h.n, 0) === GUARD) }
// ---- Nebbia della carta: va e torna, corta, e un testo rotto non passa
{ const f = new Uint8Array(FOG * FOG); for (let i = 0; i < f.length; i += 7) f[i] = 1; const s = fogText(f); assert(s.length < 280); assert.deepEqual(unfog(s), f); assert.equal(tidyWorld({ seen: '<b>' }).seen, undefined); assert.deepEqual(tidyWorld({ found: ['den', 'x', 3] }).found, ['den'])
  const d = risana({ ci: 0, gear: {}, ext: { mondo: { c: { ranger: { wins: [1], seen: s, found: ['den', 'boh'] }, mage: { seen: 'x'.repeat(5000) } } } } }, { lv: 40, rk: 20 }).ext.mondo.c; assert.equal(d.ranger.seen, s); assert.deepEqual(d.ranger.found, ['den']); assert.equal(d.mage.seen, undefined) }
// ---- Fucina, bottega e missioni
{ ext.borsa = { oro: 0 }; const it = () => ({ s: 'arma', r: 1, n: W[0][0], st: { dmg: 10, crit: 4 } }), a = it(), b = it(), g = settle({ eq: {}, bag: [] }), was = JSON.stringify(a); gain(g, 'ruby', 50)
  assert.equal(shop.upgrade(g, a), 'gold'); assert.equal(shop.setGem(g, a, 'onyx'), 'gold'); assert.equal(shop.fuse(a, b, W[0]), 'gold'); assert.equal(shop.buy('sap', 0), 'gold'); assert.equal(count(g, 'ruby'), 50); earn(1e6)
  assert.equal(shop.setGem(g, a, 'onyx'), 'gem'); spend(g, { ruby: 50 }); assert.equal(shop.upgrade(g, a), 'gem'); assert.equal(gold(), 1e6); assert.equal(JSON.stringify(a), was); assert.equal(shop.buy('sap', 5), 'full')
  gain(g, 'ruby', 50); gain(g, 'onyx', 1); let c = 0; for (let i = 0; i < 5; i++) { const n = shop.upCost(a); assert(n.gold > c); c = n.gold; const o = gold(); assert.equal(shop.upgrade(g, a), 'ok'); assert.equal(gold(), o - c) } assert.equal(count(g, 'ruby'), 38); assert.equal(shop.upgrade(g, a), 'max'); const d = a.st.dmg; assert(a.up === 5 && d > 19 && a.st0.dmg === 10)
  assert.equal(shop.setGem(g, a, 'onyx'), 'ok'); assert(a.st.arm > 0 && a.st.dmg === d); assert.equal(shop.setGem(g, a, 'ruby'), 'ok'); assert(!a.st.arm && a.st.dmg === d + shop.gemGift('ruby', 1)); assert.equal(shop.setGem(g, a, 'ruby'), 'same')
  // Dal server: i valori si ricalcolano da st0, e una lavorazione rotta si toglie
  const full = v => ({ ci: 0, gear: { ranger: { lv: 1, bag: [v], eq: {} } } }), back = v => risana(structuredClone(full(v)), { lv: 40, rk: 20 }).gear.ranger.bag[0]; assert.deepEqual(back(a).st, a.st); assert.deepEqual(back({ ...a, st: { dmg: 9999 } }).st, a.st); for (const w of [{ up: 99 }, { g: 'gatto' }, { st0: 'x' }, { st0: { boh: 1 } }]) { const q = back({ ...a, ...w }); assert(!q.up && !q.g && !q.st0) }
  assert.equal(shop.fuse(a, b, W[0]).r, 2); assert.equal(shop.fuse(a, a, W[0]), 'pair'); assert.equal(shop.fuse(gem('ruby'), gem('onyx'), W[0]), 'pair')
  const l = shop.wares('prova', W[0], 0), w0 = l[0]; assert.equal(l.length, 4); assert.equal(new Set(l.slice(0, 3).map(q => formOf(q, W[0]))).size, 3); assert.equal(shop.wares('prova', W[0], 0), l); const n = count(g, 'ruby'); assert.equal(shop.buyWare(g, l, 0), w0); assert.equal(count(g, 'ruby'), n - 2); assert.equal(shop.wares('prova', W[0], 0).length, 3); assert.equal(shop.wares('prova', W[0], 1).length, 4)
  // Il primo potenziamento dell'arma premio si paga col premio stesso della prima missione e poco oro raccolto
  const q0 = quest.pay(0, 0), u = shop.upCost({ s: 'arma', r: 3 }); assert(q0.k === 'ruby' && q0.gems >= u.gems.ruby && q0.gold + 100 >= u.gold)
  const id = 'prova'; assert(quest.isOpen(id, 0) && !quest.isOpen(id, 1) && !quest.accept(id, 1)); assert(quest.accept(id, 0)); assert.equal(quest.claim(id, W[0]), null); quest.slain(id, 0); assert(quest.isOpen(id, 1) && !quest.isOpen(id, 2)); const p = quest.claim(id, W[0]); assert(p.it.r === 3 && p.it.s === 'arma' && usable(p.it, W[0])); assert.equal(quest.claim(id, W[0]), null); assert(quest.pay(0, 1).gold > quest.pay(0, 0).gold && quest.hard(id, 0) === 1 && quest.seedOf(id, 0) === 2)
  ext.mondo = { c: { [id]: { wins: ['x', -3, null] } } }; ext.missioni = { c: { [id]: { q: { land: 99 }, done: 'no' } } }; assert.deepEqual(quest.world(id).wins, [0, 0, 0, 0, 0]); assert.equal(quest.quests(id).q, null) }
console.log(`mondo ok: ${maps} mappe`)
console.log(`regole ok: ${moves} mosse nello zaino, ${full} volte pieno`)
