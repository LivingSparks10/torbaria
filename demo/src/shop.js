// Fucina e bottega: prezzi e regole, senza grafica. Il bottino comune è raro: si cresce con oro e gemme, e la prima missione basta per il primo livello.
// Un pezzo lavorato ha in più: up (livello 0-5), g (gemma incastonata), st0 (valori di partenza: st si ricalcola sempre da lì)
import { gold, pay } from './gold.js'
import { STAT, SLOTS, roll } from './items.js'
import { GEMS, KINDS, count, spend } from './gems.js'
import { store } from './bus.js'
export const UPMAX = 5, STEP = [0, .15, .32, .52, .75, 1.05]             // quanto crescono i valori di base a ogni livello di forgia
const UP = [40, 70, 130, 240, 420], CLIMB = [1, 1.7, 2.8, 4.4, 7], UPGEM = [1, 1, 2, 3, 5], MELT = [50, 140, 420, 1300], SETGOLD = [40, 60, 90, 140, 220], SETK = [1, 1.3, 1.6, 2, 2.5]
const lvl = it => Math.max(0, Math.min(UPMAX, it.up | 0)), kindOf = it => KINDS.find(k => GEMS[k].from.includes(it.s))
// Paga oro e gemme insieme, o niente. Restituisce 'ok', 'gold' o 'gem'
export const affords = (g, c) => gold() < c.gold ? 'gold' : Object.entries(c.gems || {}).some(([k, n]) => count(g, k) < n) ? 'gem' : 'ok'
const settle = (g, c) => { const r = affords(g, c); if (r === 'ok') { spend(g, c.gems || {}); pay(c.gold) } return r }
export const itemName = it => it.n + (lvl(it) ? ` +${lvl(it)}` : '')
export const upCost = it => lvl(it) < UPMAX ? { gold: Math.round(UP[it.r] * CLIMB[lvl(it)] / 5) * 5, gems: { [kindOf(it)]: UPGEM[lvl(it)] } } : null
export const gemGift = (k, r) => Math.round(STAT[GEMS[k].st][2] * SETK[r])   // quanto dà una gemma incastonata
export function forged(it, up = lvl(it), g = it.g) { const b = it.st0 || it.st, o = {}; for (const k in b) if (STAT[k]) o[k] = b[k] > 0 ? Math.max(b[k] + up, Math.round(b[k] * (1 + STEP[up]))) : b[k]; if (GEMS[g]) { const k = GEMS[g].st; o[k] = (o[k] || 0) + gemGift(g, it.r) } return o }
const work = it => { it.st0 ||= { ...it.st } }
export function upgrade(g, it) { const c = upCost(it); if (!c) return 'max'; const r = settle(g, c); if (r === 'ok') { work(it); it.up = lvl(it) + 1; it.st = forged(it) } return r }
// Incastona una gemma: una sola per pezzo, la nuova prende il posto della vecchia
export const setCost = (it, k) => ({ gold: SETGOLD[it.r], gems: { [k]: 1 } })
export function setGem(g, it, k) { if (!Object.hasOwn(GEMS, k) || it.g === k) return 'same'; const r = settle(g, setCost(it, k)); if (r === 'ok') { work(it); it.g = k; it.st = forged(it) } return r }
// Pezzo lavorato arrivato da un salvataggio: se i conti non tornano resta il pezzo com'è, senza lavorazione
export function mendForge(it) { if (!it.up && !it.g && !it.st0) return it; const b = it.st0, ok = b && typeof b === 'object' && Object.keys(b).length && Object.entries(b).every(([k, v]) => k in STAT && Number.isFinite(v)) && Number.isInteger(it.up ?? 0) && (it.up ?? 0) >= 0 && (it.up ?? 0) <= UPMAX && (it.g === undefined || Object.hasOwn(GEMS, it.g)); if (!ok) { delete it.up; delete it.g; delete it.st0 } else it.st = forged(it); return it }
export const meltCost = r => MELT[r] || 0
export const canFuse = (a, b) => a && SLOTS.includes(a.s) && b && SLOTS.includes(b.s) && a !== b && a.r === b.r && a.r < 4
// Fonde due oggetti della stessa rarità in uno della rarità dopo, dello stesso posto del primo
export function fuse(a, b, weapons, land = 0) { if (!canFuse(a, b)) return 'pair'; if (!pay(meltCost(a.r))) return 'gold'; return roll(weapons, true, a.r + 1, a.s, land) }
export const GOODS = [
  { id: 'sap', n: 'Healing sap', d: 'Closes wounds. You can carry five.', price: 60, max: 5, icon: 'potion' },
  { id: 'balm', n: 'Field balm', d: 'Break it at your feet: it mends you and every friend close by for six seconds.', price: 150, max: 3, icon: 'balm' },
  { id: 'seals', n: 'Seal key', d: 'Opens a sealed dungeon at once, without the hunt outside.', price: 380, max: 3, icon: 'key' }]
// have = quanti ne ha già. Restituisce 'ok', 'full' o 'gold'
export function buy(id, have) { const g = GOODS.find(q => q.id === id); return !g ? 'none' : have >= g.max ? 'full' : pay(g.price) ? 'ok' : 'gold' }
// Armi in vendita: una per ogni arma della classe più un pezzo d'armatura. Cambiano a ogni boss battuto (key), e quel che si compra sparisce
const PRICE = [60, 140, 380, 1100], PGEM = [1, 2, 4, 8]
export function wares(id, weapons, key, R = Math.random) {
  const s = store('bottega', { c: {} }); if (!s.c || typeof s.c !== 'object') s.c = {}; let w = s.c[id]; const good = it => it && SLOTS.includes(it.s) && it.r >= 0 && it.r < 4 && typeof it.n === 'string' && it.st && Object.entries(it.st).every(([k, v]) => k in STAT && Number.isFinite(v))
  if (w?.key !== key || !Array.isArray(w.l) || !w.l.every(good)) { const r = key > 5 ? 2 : 1; w = s.c[id] = { key, l: [...weapons.map((q, i) => roll([q], true, Math.min(2, r + (i === 2 && key > 0 ? 1 : 0)), 'arma')), roll(weapons, true, key > 2 ? 2 : 1, SLOTS[1 + (R() * 5 | 0)])] } }
  return w.l
}
export const wareCost = it => ({ gold: PRICE[it.r], gems: { [kindOf(it)]: PGEM[it.r] } })
export function buyWare(g, l, i) { const it = l[i]; if (!it) return 'none'; const r = settle(g, wareCost(it)); if (r !== 'ok') return r; l.splice(i, 1); return it }
export { gold }
