// Zaino a caselle: solo regole, niente grafica, così si prova da solo (npm run prova).
// g = equipaggiamento di una classe: g.bag oggetti nella griglia, ognuno con la sua casella it.x it.y (angolo in alto a sinistra);
// g.eq indossati per posto; g.over oggetti che non ci stanno: aspettano lì finché si libera spazio, non si cancellano mai.
import { SLOTS, score } from './items.js'
import { formOf } from './arms.js'
export const COLS = 8, ROWS = 15
const SIZE = { testa: [2, 2], petto: [2, 3], mani: [2, 2], piedi: [2, 2], collo: [1, 1], anello: [1, 1] }
const SLIM = new Set(['Worn Spade', 'Gravedigger’s Shovel', 'Bone Shovel', 'Bell Clapper', 'Crooked Staff', 'Alder Wand']), LONG = [1, 3], WIDE = [2, 3], memo = new Map()
export function sizeOf(it) {
  if (it.s !== 'arma') return SIZE[it.s] || SIZE.collo
  const k = it.r + it.n; let v = memo.get(k); if (!v) memo.set(k, v = SLIM.has(formOf(it)) ? LONG : WIDE); return v
}
const inside = (x, y, w, h) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x + w <= COLS && y + h <= ROWS
const under = (bag, x, y, w, h, skip) => bag.filter(o => { if (o === skip) return false; const [a, b] = sizeOf(o); return o.x < x + w && x < o.x + a && o.y < y + h && y < o.y + b })
const free = (bag, it, x, y) => { const [w, h] = sizeOf(it); return inside(x, y, w, h) && !under(bag, x, y, w, h, it).length }
// Prima casella libera, dall'alto a sinistra
export function spot(bag, it) { const [w, h] = sizeOf(it); for (let y = 0; y + h <= ROWS; y++) for (let x = 0; x + w <= COLS; x++) if (free(bag, it, x, y)) return [x, y]; return null }
const set = (it, p) => { it.x = p[0]; it.y = p[1]; return it }
const bare = it => { delete it.x; delete it.y; return it }
const cut = (l, it) => { const i = l.indexOf(it); if (i < 0) return false; l.splice(i, 1); return true }

// Ordine: prima i pezzi grandi, poi per posto e rarità. Se il risultato non contiene tutto si tiene la disposizione di prima
export function arrange(list) {
  const area = it => { const [w, h] = sizeOf(it); return h * 10 + w }, put = []
  for (const it of [...list].sort((a, b) => area(b) - area(a) || SLOTS.indexOf(a.s) - SLOTS.indexOf(b.s) || b.r - a.r || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0))) { const c = { s: it.s, r: it.r, n: it.n, it }, p = spot(put, c); if (!p) return null; put.push(set(c, p)) }
  return put
}
export function tidy(g) { const p = arrange(g.bag); if (p) g.bag = p.map(c => set(c.it, [c.x, c.y])); settle(g); return !!p }
// Rimette tutto in regola: accetta salvataggi senza caselle, o oggetti aggiunti a mano a g.bag. Chi non ci sta passa in g.over, e ne esce appena c'è posto
export function settle(g) {
  g.over ||= []; const all = g.bag, ok = [], loose = []
  for (const it of all) free(ok, it, it.x, it.y) ? ok.push(it) : loose.push(it)
  loose.push(...g.over); let left = loose.filter(it => { const p = spot(ok, it); if (p) ok.push(set(it, p)); return !p })
  if (left.length && loose.length > g.over.length) { const p = arrange([...ok, ...left]); if (p) { ok.length = 0; for (const c of p) ok.push(set(c.it, [c.x, c.y])); left = [] } }   // arrivi nuovi: prima di farli aspettare si prova a stringere
  g.bag = ok; g.over = left.map(bare); return g
}
export const hasRoom = (g, it) => !!spot(g.bag, it)
// Aggiunge un oggetto: falso se non c'è posto (l'oggetto resta di chi lo aveva)
export function stow(g, it) { if (it.s === 'gemma') { const o = g.bag.find(o => o !== it && o.s === 'gemma' && o.k === it.k && o.q + it.q <= 99); if (o) { o.q += it.q; return true } } const p = spot(g.bag, it); if (!p) return false; g.bag.push(set(it, p)); return true }
// Toglie un oggetto da griglia, coda o addosso, e lo restituisce senza casella
export function take(g, it) {
  if (!cut(g.bag, it) && !cut(g.over || [], it)) { const s = SLOTS.find(s => g.eq[s] === it); if (!s) return null; delete g.eq[s] }
  settle(g); return bare(it)
}
// Cosa succede posando it in x,y: null non si può, [] libero, [altro, x, y] i due si scambiano
export function plan(bag, it, x, y) {
  const [w, h] = sizeOf(it); if (!inside(x, y, w, h)) return null; const hit = under(bag, x, y, w, h, it); if (!hit.length) return []; if (hit.length > 1) return null
  const o = hit[0], rest = bag.filter(q => q !== it && q !== o); rest.push({ s: it.s, r: it.r, n: it.n, x, y })
  if (bag.includes(it) && free(rest, o, it.x, it.y)) return [o, it.x, it.y]
  const p = spot(rest, o); return p && [o, ...p]
}
// Posa in una casella precisa un oggetto che viene dalla griglia, dalla coda o da addosso
export function move(g, it, x, y) {
  const p = plan(g.bag, it, x, y); if (!p) return false
  if (!g.bag.includes(it)) { if (!cut(g.over || [], it)) { const s = SLOTS.find(s => g.eq[s] === it); if (!s) return false; delete g.eq[s] } g.bag.push(it) }
  if (p.length) set(p[0], [p[1], p[2]]); set(it, [x, y]); settle(g); return true
}
// Indossa un oggetto; quello di prima prende il suo posto o il primo libero. Falso se non ci sta: non cambia niente
export function wear(g, it) {
  if (!SLOTS.includes(it.s)) return false                                // le gemme non si indossano
  const old = g.eq[it.s], inBag = g.bag.includes(it); if (!inBag && !g.over?.includes(it)) return false
  const rest = g.bag.filter(q => q !== it); if (old) { const p = inBag && free(rest, old, it.x, it.y) ? [it.x, it.y] : spot(rest, old); if (!p) return false; rest.push(set(old, p)) }
  g.bag = rest; cut(g.over || [], it); g.eq[it.s] = bare(it); settle(g); return true
}
export function takeOff(g, s) { const it = g.eq[s]; if (!it || !stow(g, it)) return false; delete g.eq[s]; return true }
// Indossa il meglio per ogni posto. fits(it) dice se la classe può usarlo
export function wearBest(g, fits = () => true) {
  let n = 0, more = true; while (more) {                                 // togliendo un pezzo si può liberare il posto che mancava a un altro: si ripassa finché cambia qualcosa
    more = false; for (const s of SLOTS) for (const it of [...g.bag, ...g.over || []].filter(it => it.s === s && fits(it) && score(it) > score(g.eq[s])).sort((a, b) => score(b) - score(a))) if (wear(g, it)) { n++; more = true; break }
  } return n
}
