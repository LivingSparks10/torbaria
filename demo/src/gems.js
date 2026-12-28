// Gemme: materiali per forgiare e comprare. Nello zaino sono oggetti { s:'gemma', r:0, n, k, q, st:{} } da una casella, impilati fino a 99.
// Solo regole, niente grafica: provate da prova-regole.mjs. g = equipaggiamento di una classe (mine() in main.js)
import { stow, take } from './bag.js'
import { SLOTS, score } from './items.js'
// st: statistica che la gemma dà quando la si forgia in un pezzo; from: posti da cui si ricava smontando
export const GEMS = {
  ruby: { n: 'Ruby', c: 0xd23a34, st: 'dmg', from: ['arma'] }, sapphire: { n: 'Sapphire', c: 0x3f7fd0, st: 'mp', from: ['collo'] }, emerald: { n: 'Emerald', c: 0x3fa85a, st: 'hp', from: ['piedi'] },
  topaz: { n: 'Topaz', c: 0xffb030, st: 'crit', from: ['mani'] }, onyx: { n: 'Onyx', c: 0x7a6a98, st: 'arm', from: ['testa', 'petto'] }
}
export const KINDS = Object.keys(GEMS), PILE = 99, isGem = it => it?.s === 'gemma'
const has = k => Object.hasOwn(GEMS, k), whole = n => Math.max(0, Math.floor(n) || 0)
export const gem = (k, q = 1) => ({ s: 'gemma', r: 0, n: GEMS[k].n, k, q, st: {} })
// Gemma arrivata da un salvataggio: ricostruita da capo, o null
export const mendGem = it => isGem(it) && has(it.k) && whole(it.q) ? { ...gem(it.k, Math.min(PILE, whole(it.q))), ...(Number.isInteger(it.x) && Number.isInteger(it.y) && { x: it.x, y: it.y }) } : null
const piles = (g, k) => [...g.bag, ...g.over || []].filter(it => isGem(it) && it.k === k)
export const count = (g, k) => piles(g, k).reduce((n, it) => n + it.q, 0)
// Aggiunge gemme: restituisce quante NON ci stanno
export function gain(g, k, n = 1) {
  if (!has(k)) return n; n = whole(n); for (const it of piles(g, k)) { const m = Math.min(n, PILE - it.q); if (m > 0) { it.q += m; it.new = 1; n -= m } }
  while (n) { const it = gem(k, Math.min(PILE, n)); it.new = 1; if (!stow(g, it)) return n; n -= it.q } return 0
}
// Paga { ruby: 2, … }: tutto o niente
export function spend(g, cost) {
  const l = Object.entries(cost); if (!l.every(([k, n]) => has(k) && Number.isInteger(n) && n >= 0 && count(g, k) >= n)) return false
  for (let [k, n] of l) for (const it of piles(g, k).sort((a, b) => a.q - b.q)) { const m = Math.min(n, it.q); it.q -= m; n -= m; if (!it.q) take(g, it); if (!n) break } return true
}
// Gemme lasciate da un nemico: [tipo, quante]
export function shed({ champ, boss, big }, R = Math.random) {
  const n = boss ? 5 : champ ? 2 : R() < (big ? .3 : .08) ? 1 : 0; return Array.from({ length: n }, () => [KINDS[R() * KINDS.length | 0], 1])
}
// Smontare un pezzo: oro sempre, gemme da Magic in su
export const worth = it => isGem(it) ? null : { gold: [2, 6, 14, 40, 90][it.r], k: KINDS.find(k => GEMS[k].from.includes(it.s)), n: [0, 1, 2, 4, 7][it.r] + Math.max(0, Math.min(5, it.up | 0)) }   // up: ogni livello di fucina rende una gemma
export function salvage(g, it) { const w = worth(it); if (!w || !take(g, it)) return null; const left = w.n ? gain(g, w.k, w.n) : 0; return { ...w, left } }
// Pezzi superati: peggiori di quello indossato, o inutili per la classe. Gli unici non si toccano mai
export const surplus = (g, fits) => [...g.bag, ...g.over || []].filter(it => SLOTS.includes(it.s) && it.r < 3 && (!fits(it) || (g.eq[it.s] && score(it) <= score(g.eq[it.s]))))
