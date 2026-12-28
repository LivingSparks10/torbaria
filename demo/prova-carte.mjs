// Prove senza browser delle carte e del gioco Three Wells. Le chiama prova.js; da sola stampa anche le misure: node prova-carte.mjs
import * as C from './src/cards.js'
import { pick } from './src/monsters.js'
import { ext, emit } from './src/bus.js'
const reset = (oro = 0) => { ext.carte = undefined; ext.borsa = { oro } }
export function proveCarte() {
  const bad = [], ok = (v, t) => v || bad.push('carte: ' + t)
  // Doppioni, livelli, fusione. Con sole carte semplici servono 12 uccisioni della stessa specie
  reset(); let n = 0; while (!C.pair('sterpo') && n < 99) { C.found('sterpo', { f: 0 }); n++ } ok(n === 12, `prima fusione dopo ${n} carte semplici`); const c = C.fuse('sterpo'); ok(C.grade(c) === 1 && C.level(c) === 1 && C.cards('sterpo').length === 1, 'fusione'); ok(C.fuse('sterpo') === null, 'fusione senza coppia')
  reset(); C.gain('ceppo', C.code(0, 1, 5)); C.gain('ceppo', C.code(0, 0, 5)); ok(C.finish(C.fuse('ceppo')) === 1, 'la fusione perde il tipo raro')
  reset(); emit('kill', { kind: 'custode', boss: true }); ok(C.kills('custode') === 1 && C.cards('custode').length === 1, 'il boss non lascia la carta'); emit('kill', { kind: 'nessuno' }); ok(!C.seen('nessuno'), 'specie sconosciuta')
  // Tipi rari: gli esemplari rari li danno più spesso
  const R = C.rng(3), rate = o => { let k = 0; for (let i = 0; i < 20000; i++) k += +!!C.pickFinish(o, R); return k / 20000 }, a = rate({}), b = rate({ champ: true }); ok(a > .1 && a < .14 && b > .44 && b < .52, `tipi rari ${a} ${b}`)
  // Mille scambi e fusioni a caso non creano né perdono carte, e il salvataggio resta corto
  reset(500); for (let i = 0; i < 3000; i++) { const m = C.MONSTERS[R() * 35 | 0]; C.found(m.id, { boss: m.boss }, R); if (i % 7 === 0) C.fuse(m.id) } const size = JSON.stringify(ext.carte).length; ok(size < 4000, `salvataggio di ${size} byte`)
  ok(C.collection().every(([id, c]) => C.valid(id, c)), 'carta fuori misura'); let deals = 0
  for (let d = 0; d < 60; d++) { const same = JSON.stringify(C.offers('tansy')); ok(same === JSON.stringify(C.offers('tansy')), 'le offerte cambiano da sole'); C.offers('tansy').forEach((o, i) => { const k = C.collection().length, g = C.gold(), can = C.can(o), did = C.accept('tansy', i); ok(can === did, 'offerta possibile ma rifiutata'); if (did) { deals++; ok(C.collection().length === k + !!o[0] - !!o[1] && C.gold() === g - o[2] && C.gold() >= 0, 'conti dello scambio') } ok(!C.accept('tansy', i) || !did, 'offerta usata due volte') }); emit('night', { on: true }); emit('night', { on: false }); if (d < 9) ok(same !== JSON.stringify(C.offers('tansy')), 'offerte uguali il giorno dopo') } ok(deals > 60, `solo ${deals} scambi`)
  const before = JSON.stringify(ext.carte); C.mend(); ok(JSON.stringify(ext.carte) === before, 'mend tocca un salvataggio buono'); const keep = ext.carte; ext.carte = { s: { sterpo: [3, 'x', -1, 5, 1e9], ceppo: 'no', bolla: null }, d: 'a', o: { tansy: [1] }, w: 4 }; C.mend(); ok(JSON.stringify(C.cards('sterpo')) === '[5]' && !C.seen('ceppo') && C.offers('tansy').length > 0 && C.left('wick', 1) === 60, 'salvataggio rovinato'); ext.carte = keep
  const [id, x] = C.collection()[0], k = C.collection().length; ok(!C.swap(['ratto', 999999], ['ceppo', 0]) && !C.swap([id, x], ['ceppo', -3]) && C.collection().length === k, 'scambio non valido accettato'); reset(); return bad
}
// Uccisioni prima della prima fusione, col miscuglio vero di Autumn Woods
export function fusione(runs = 400) { const R = C.rng(9), one = [], all = []; for (let i = 0; i < runs; i++) { reset(); let n = 0; while (!C.pair('sterpo')) { C.found('sterpo', {}, R); n++ } one.push(n); reset(); n = 0; for (;;) { const id = pick([], { land: 0, night: n % 60 > 35, lv: 3, horde: 12 }, R); C.found(id, { champ: R() < .03 }, R); n++; if (C.pair(id)) break } all.push(n) } reset(); const m = l => l.sort((a, b) => a - b)[l.length >> 1]; return { stessaSpecie: m(one), foresta: m(all) } }
// ================= Three Wells
import * as D from './src/duel.js'
const caso = (R, lo, hi) => Array.from({ length: C.DECK }, () => { const g = lo + (R() * (hi - lo + 1) | 0); return C.asCard([C.MONSTERS[R() * 35 | 0].id, C.code(g, 0, C.step(g, 1 + (R() * 3 | 0)))]) })
// n partite fra due avversari pari, con mazzi a caso: quante ne vince chi apre
export function partite(n, lv, other = lv) {
  const R = C.rng(lv * 100 + n), o = { n, primo: 0, vince: 0, finite: 0 }
  for (let i = 0; i < n; i++) { const st = D.newDuel({ seed: i * 7919 + 1, decks: [caso(R, 0, i % 3), caso(R, 0, i % 3)], first: i & 1 }); for (let k = 0; k < 40 && !st.over; k++) D.play(st, ...D.think(st, st.turn ? other : lv, i)); o.finite += +(st.over && st.n === D.PLIES && (st.win === 0 || st.win === 1)); o.primo += +(st.win === st.first); o.vince += +(st.win === 0) } return o
}
export function proveDuello() {
  const bad = [], ok = (v, t) => v || bad.push('duello: ' + t); for (const [n, lv] of [[2000, 1], [2000, 2], [40, 3]]) { const r = partite(n, lv), q = r.primo / n; ok(r.finite === n, `livello ${lv}: ${n - r.finite} partite non finite`); if (n > 999) ok(q > .45 && q < .55, `livello ${lv}: chi apre vince ${(q * 100).toFixed(1)}%`) }
  // Due telefoni: stesso inizio, si scambiano solo le mosse, le partite restano identiche
  const R = C.rng(8); for (let i = 0; i < 20; i++) { const start = JSON.stringify({ seed: i + 5, decks: [caso(R, 0, 2), caso(R, 0, 2)], first: i & 1 }), A = D.newDuel(JSON.parse(start)), B = D.newDuel(JSON.parse(start)), list = []; while (!A.over) { const m = JSON.parse(JSON.stringify(D.think(A.turn ? B : A, 2, i))); list.push(m); D.play(A, ...m); D.play(B, ...m); ok(D.digest(A) === D.digest(B), 'i due telefoni vedono partite diverse') } ok(D.digest(D.replay(JSON.parse(start), list)) === D.digest(A), 'replica diversa') }
  const st = D.newDuel({ seed: 1, decks: [caso(R, 0, 0), caso(R, 0, 0)] }), h = D.digest(st); ok(!D.play(st, 9, 0) && !D.play(st, 0, 3) && D.digest(st) === h, 'mossa non valida accettata'); return bad
}
// Quanto è difficile il villaggio: un giocatore attento (livello 2) con la raccolta di una data quantità di uccisioni
export function villaggio(kills, lv, n = 300) { const R = C.rng(21); let w = 0; for (let i = 0; i < n; i++) { reset(); for (let k = 0; k < kills; k++) { const id = pick([], { land: Math.min(4, kills / 120 | 0) * (R() < .5) , night: R() < .4, lv: 9, horde: 12 }, R); C.found(id, {}, R); C.fuse(id) } const mine = C.deck(undefined, i), st = D.newDuel({ seed: i, decks: [mine, C.rivalDeck(lv, i ^ 0x5bd1, mine)], first: i & 1 }); while (!st.over) D.play(st, ...D.think(st, st.turn ? lv : 2, i)); w += +(st.win === 0) } reset(); return Math.round(w / n * 100) }
if (process.argv[1]?.endsWith('prova-carte.mjs')) {
  console.log([...proveCarte(), ...proveDuello()].join('\n') || 'regole ok'); console.log('uccisioni per la prima fusione (mediana)', fusione())
  for (const [n, a, b] of [[4000, 1, 1], [4000, 2, 2], [+process.argv[2] || 40, 3, 3], [1000, 2, 1], [200, 3, 2]]) { const r = partite(n, a, b); console.log(`livello ${a} contro ${b}: ${r.finite}/${n} finite, chi apre vince ${(r.primo / n * 100).toFixed(1)}%, il livello ${a} ${(r.vince / n * 100).toFixed(1)}%`) }
  for (const k of [0, 30, 150, 600]) console.log(`villaggio dopo ${k} uccisioni: vittorie ${[1, 2, 3].map(l => villaggio(k, l, 100) + '%').join(' / ')}`)
}
