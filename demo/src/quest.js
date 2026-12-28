// Missioni: chi le dà sta al villaggio. Qui ci sono le regole e i testi; il pannello è in village.js, il mondo in main.js.
// Salvataggio: store('missioni') → per classe { q: { land, won } | null, done: [volte finite per terra] }. store('mondo') → per classe { wins: [boss battuti per terra] }
import { store, on, emit } from './bus.js'
import { INFO } from './lands.js'
import { bossOf, BY } from './monsters.js'
import { roll } from './items.js'
import { GEMS } from './gems.js'
import { uniqueFor } from './arms.js'
const nums = a => { for (let i = 0; i < 5; i++) if (!(Number.isSafeInteger(a[i]) && a[i] >= 0)) a[i] = 0; a.length = 5; return a }   // dal server può arrivare di tutto
const mineOf = (key, id, init) => { const s = store(key, { c: {} }); if (!s.c || typeof s.c !== 'object') s.c = {}; const o = s.c[id]; if (!o || typeof o !== 'object') s.c[id] = init(); return s.c[id] }
export const world = id => { const w = mineOf('mondo', id, () => ({ wins: [0, 0, 0, 0, 0] })); w.wins = nums(Array.isArray(w.wins) ? w.wins : []); return w }
export const quests = id => { const s = mineOf('missioni', id, () => ({ q: null, done: [0, 0, 0, 0, 0] })); s.done = nums(Array.isArray(s.done) ? s.done : []); if (s.q && !INFO[s.q.land]) s.q = null; return s }
export const wins = (id, l) => world(id).wins[l]
export const isOpen = (id, l) => l === 0 || world(id).wins[l - 1] > 0 || world(id).wins[l] > 0   // chi ci ha già vinto con un amico può tornarci
export const hard = (id, l) => Math.min(12, wins(id, l))                // quanto è dura la prossima volta: ogni boss battuto in quella terra pesa
export const seedOf = (id, l) => 1 + wins(id, l)                         // stessa mappa finché non batti il boss, poi cambia. In squadra basta mandare questo numero
export const lockText = l => `The road ${INFO[l].dir.toLowerCase()} is barred. Defeat ${BY[bossOf(l - 1)].n} in ${INFO[l - 1].n} first.`

const TITLE = ['The Crown Below', 'What the Lake Kept', 'The Kiln that Walked', 'Under the Salt', 'The Last Quiet']
const PLEA = [
  'The woods used to be ours. Now a buried king keeps the roots awake. Follow the lamps east, over Crow Bridge and past the graves. Break whatever stands before the mausoleum, then go down and end it.',
  'A bell rings under the moor every night and we have no bell. Go north. Quiet the reeds, find the chapel, and ask her to stop.',
  'Smoke in the quarry, and nobody has lit a fire there in thirty years. Go south and put it out, whatever it has grown into.',
  'Two salt carts went west. One wheel came back. Something long lives under the flats. Make it come up, once.',
  'North-west it has stopped snowing sound. No wind, no birds. Walk softly, and make sure it never hears the village.']
const THANKS = ['You came back. Not everyone I send does. Take this, it was waiting for a better arm than mine.', 'I slept last night. The whole village did. Here.', 'The sky is clean again in the south. This is yours.', 'The carts leave tomorrow, thanks to you. Fair is fair.', 'Listen. Birds. You did that. Take it.']
export const title = (l, n = 0) => TITLE[l] + (n ? ` · ${['again', 'a third time', 'once more'][Math.min(2, n - 1)]}` : ''), plea = (l, n) => n ? `It is back, and it is angrier: ${BY[bossOf(l)].n}. Same road, harder walk. I will make it worth your while.` : PLEA[l], thanks = l => THANKS[l]
// Premio: la prima volta sempre un'arma unica; poi unico o leggendario, più oro ed esperienza a ogni giro
export const pay = (l, n) => ({ gold: 220 + 160 * l + 140 * n, xp: Math.round((180 + 220 * l) * (1 + .4 * n)), rar: n ? .15 + .1 * Math.min(5, n) : 0, k: ['ruby', 'emerald', 'topaz', 'onyx', 'sapphire'][l], gems: Math.min(8, 3 + l + n) })   // k, gems: le gemme. La prima volta sono rubini, quelli dell'arma
export const promise = (l, n) => { const p = pay(l, n); return `${n ? 'A unique item, perhaps a legendary one' : 'A unique weapon'}, ${p.gold} gold, ${p.gems} × ${GEMS[p.k].n}` }
export function accept(id, l) { if (!isOpen(id, l)) return false; quests(id).q = { land: l, won: false }; emit('quest', { step: 'accept', land: l }); return true }
export const leave = id => { quests(id).q = null; emit('quest', { step: 'leave' }) }
export function claim(id, weapons, R = Math.random) {
  const s = quests(id), q = s.q; if (!q?.won) return null; const n = s.done[q.land]++, p = pay(q.land, n), leg = n > 0 && R() < p.rar; s.q = null
  const it = leg ? roll(weapons, true, 4, n % 2 ? undefined : 'arma', q.land) : roll(weapons, true, 3, n % 2 ? undefined : 'arma', q.land); if (!n) it.n = uniqueFor(weapons)
  if (it.st.dmg && !n) it.st.dmg = Math.max(it.st.dmg, 10 + 3 * q.land); emit('quest', { step: 'claim', land: q.land, n: n + 1 }); return { ...p, it, land: q.land }
}
export function slain(id, l) { world(id).wins[l]++; const q = quests(id).q; if (q && q.land === l) q.won = true; emit('land', { land: l, wins: wins(id, l), opened: l < 4 && wins(id, l) === 1 ? l + 1 : -1 }) }
// Il passo adesso: testo dell'obiettivo e dove punta la freccia. top = in superficie. at = 'guide' | 'exit' | 'door' | 'lair' | 'home'
export function step(id, { town, top, zone, land, open, n, goal, boss }) {
  const q = quests(id).q, I = INFO[land], w = q && q.won
  if (top) return w ? { t: town ? 'Speak with Wren for your reward' : 'Return to Wren in the village', at: 'guide' } : !q ? { t: 'Speak with Wren by the board', at: 'guide' } : q.land ? { t: `Take the ${INFO[q.land].dir.toLowerCase()} road: ${INFO[q.land].n}`, at: 'exit', land: q.land } : { t: open ? 'The mausoleum is open' : n ? `Break the guardians: ${n}/${goal}` : 'Follow the east road to the mausoleum', at: 'door' }
  if (w && (!zone || open)) return { t: 'Return to Wren in the village', at: 'home' }
  if (zone) return open ? { t: 'The way out is open', at: 'home' } : boss?.wake ? { t: 'Defeat ' + boss.k.n, at: null } : { t: `Find ${BY[bossOf(land)].n}`, at: 'lair', dim: true }
  return open ? { t: `${I.door} is open`, at: 'door' } : { t: `${I.quiet}: ${n}/${goal}`, at: 'door', dim: true }
}
