// Three Wells: motore del gioco di carte. Puro e deterministico: stesso seme, stessi mazzi e stesse mosse danno la stessa partita,
// quindi in rete viaggiano solo { seed, decks, first } e poi [carta, pozzo] a ogni turno. Lo stato è JSON.
// Regole: 1) si posano carte in tre pozzi, tre per parte in ciascuno; dopo la prima, due di fila a testa. 2) Stone smussa Claw, Claw afferra Wisp, Wisp logora
// Stone: l'ultima carta avversaria in quel pozzo, se è battuta, affonda e pesa la metà. 3) A carte finite chi pesa di più tiene il pozzo, a pari peso chi ha aperto: vince chi ne ha di più.
// Misure in prova-carte.mjs: con questo ordine e i pozzi pari a chi apre, il primo vince circa metà delle volte (alternandosi e basta vinceva il 18-30%).
// Carta: { id, c, w peso, s segno 0-2 }. sunk: affondata, una volta sola.
export const WELLS = 3, SIDE = 3, HAND = 4, PLIES = WELLS * SIDE * 2
const next = st => { let t = st.r = st.r + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const mix = (st, l) => { for (let i = l.length - 1; i > 0; i--) { const j = next(st) * (i + 1) | 0;[l[i], l[j]] = [l[j], l[i]] } return l }
export const beats = (a, b) => (a + 1) % 3 === b
export const heft = c => c.sunk ? Math.ceil(c.w / 2) : c.w
export const sum = l => { let n = 0; for (const c of l) n += heft(c); return n }
export function newDuel({ seed, decks, first = 0 }) {
  const st = { r: seed | 0, n: 0, first, turn: first, over: false, win: null, hands: [[], []], piles: [[], []], wells: Array.from({ length: WELLS }, () => [[], []]) }
  for (const p of [0, 1]) { st.piles[p] = mix(st, decks[p].map(({ id, c, w, s }) => ({ id, c, w, s, sunk: 0 }))); st.hands[p] = st.piles[p].splice(0, HAND) } return st
}
export const legal = (st, h, w) => !st.over && !!st.hands[st.turn][h] && st.wells[w]?.[st.turn].length < SIDE
export function moves(st) { const l = []; for (let h = 0; h < st.hands[st.turn].length; h++) for (let w = 0; w < WELLS; w++) if (st.wells[w][st.turn].length < SIDE) l.push([h, w]); return l }
// Chi verrebbe affondato giocando c in quel pozzo adesso, o niente
export const prey = (st, c, w, me = st.turn) => { const o = st.wells[w][1 - me].at(-1); return o && !o.sunk && beats(c.s, o.s) ? o : null }
export function play(st, h, w) {
  if (!legal(st, h, w)) return null; const me = st.turn, c = { ...st.hands[me].splice(h, 1)[0] }, hit = prey(st, c, w); if (hit) hit.sunk = 1; st.wells[w][me].push(c); if (st.piles[me].length) st.hands[me].push(st.piles[me].shift())
  st.n++; st.turn = order(st.n) ^ st.first; if (st.n >= PLIES) { st.over = true; st.win = score(st).win }
  return { me, card: c, well: w, sunk: hit }
}
export const order = n => (n + 1 >> 1) % 2
// Pozzi tenuti e peso totale. I pozzi sono tre e nessuno resta a metà, quindi la patta non esiste
export function score(st) { const w = [0, 0], t = [0, 0]; for (const q of st.wells) { const a = sum(q[0]), b = sum(q[1]); t[0] += a; t[1] += b; w[a > b ? 0 : b > a ? 1 : st.first]++ } return { wells: w, tot: t, win: w[0] > w[1] ? 0 : 1 } }
// Impronta dello stato, per accorgersi se due telefoni non vedono la stessa partita
export function digest(st) { let h = 0x811c9dc5; const s = JSON.stringify(st); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0 }
export function replay(setup, list) { const st = newDuel(setup); for (const [h, w] of list) if (!play(st, h, w)) return null; return st }

// ---- Avversario. 1 distratto, 2 guarda la mossa migliore adesso, 3 prova molti finali possibili. Non guarda la mia mano: la rimescola col mazzo
const copy = st => ({ ...st, hands: st.hands.map(l => l.slice()), piles: st.piles.map(l => l.slice()), wells: st.wells.map(q => q.map(l => l.map(c => ({ ...c })))) })
function worthOf(st, me) { let v = 0; for (const q of st.wells) { const free = 2 * SIDE - q[0].length - q[1].length, avg = 5, d = sum(q[me]) - sum(q[1 - me]) + avg * (q[1 - me].length - q[me].length); v += 1 / (1 + Math.exp(-d / (.6 + free * 1.1))) } return v }
function greedy(st, slip, R) { let b = null, bv = -1; for (const m of moves(st)) { const c = st.hands[st.turn][m[0]], me = st.turn, hit = prey(st, c, m[1]), q = st.wells[m[1]]; if (hit) hit.sunk = 1; q[me].push(c); const v = worthOf(st, me) + R() * slip; q[me].pop(); if (hit) hit.sunk = 0; if (v > bv) { bv = v; b = m } } return b }
export function think(st, lv, seed = 1) {
  const s = { r: seed ^ Math.imul(st.n + 1, 0x9E3779B1) }, R = () => next(s), all = moves(st); if (all.length < 2) return all[0]
  if (lv <= 1) return R() < .5 ? all[R() * all.length | 0] : greedy(st, .5, R); if (lv === 2) return greedy(st, .05, R)
  const me = st.turn, pts = all.map(() => 0), N = 14
  for (let k = 0; k < N; k++) {
    const w = copy(st), o = 1 - me, hid = mix(s, [...w.hands[o], ...w.piles[o]]); w.hands[o] = hid.splice(0, w.hands[o].length); w.piles[o] = hid; mix(s, w.piles[me])
    all.forEach((m, i) => { const q = copy(w); play(q, ...m); while (!q.over) play(q, ...greedy(q, .35, R)); pts[i] += +(q.win === me); const r = score(q); pts[i] += (r.wells[me] - r.wells[o]) * .03 })
  }
  let b = 0; pts.forEach((v, i) => { if (v > pts[b]) b = i }); return all[b]
}
