// Carte dei mostri: quali si sono visti, raccolta, fusione, valore, scambi. Solo regole: grimoire.js le mostra, duel.js ci gioca.
// Una carta è un numero solo: esperienza * 25 + tipo * 5 + grado. Nel salvataggio: ext.carte.s = { specie: [uccisioni, carta, carta...] }
import { on, emit, store } from './bus.js'
import { MONSTERS, BY, LANDS, speciesOf } from './monsters.js'
import { gold, earn, pay as spend } from './gold.js'
export { MONSTERS, BY, LANDS }
export const GRADES = ['Clay', 'Copper', 'Silver', 'Amber', 'Relic'], FINISH = ['Plain', 'Foil', 'Reverse', 'Golden', 'Shadow'], LV = 3, CAP = 12
export const code = (g = 0, f = 0, x = 0) => x * 25 + f * 5 + g, grade = c => c % 5, finish = c => (c / 5 | 0) % 5, exp = c => c / 25 | 0
// Esperienza totale per i livelli 2 e 3: 2 e 5 doppioni per la creta, un po' di più a ogni grado
export const step = (g, l) => l === 1 ? 0 : l === 2 ? 2 + g : 5 + 3 * g, level = c => exp(c) >= step(grade(c), 3) ? 3 : exp(c) >= step(grade(c), 2) ? 2 : 1, full = c => level(c) === LV
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0 }

// ---- Valori in gioco, dalle statistiche. Peso 2-8 (vita per danno), boss 9-11; ogni livello e ogni grado in più vale 1 di peso
const beasts = MONSTERS.filter(m => !m.boss), pow = m => Math.log(m.hp * m.dmg), lo = Math.min(...beasts.map(pow)), hi = Math.max(...beasts.map(pow))
const base = Object.fromEntries(MONSTERS.map(m => [m.id, m.boss ? 9 + (m.land >> 1) : 2 + Math.round(6 * (pow(m) - lo) / (hi - lo))]))
export const weight = (id, c) => base[id] + grade(c) * LV + level(c) - 1
// Segno: le lontane e notturne sono Wisp, fra le altre le massicce Stone e le veloci Claw. Un terzo ciascuna, così nessun segno domina
export const SIGNS = ['Stone', 'Claw', 'Wisp'], SIGN = {}
{ const rank = (f, l) => { const s = [...l].sort((a, b) => f(a) - f(b)); return m => s.indexOf(m) / (l.length - 1) }, mean = l => l.reduce((a, m) => a + m.hp, 0) / l.length, hp = rank(m => m.hp / mean(speciesOf(m.land)), beasts), sp = rank(m => m.spd, beasts), third = Math.round(beasts.length / 3), odd = m => (m.far ? 2 : 0) + (m.when === 'night' ? 1 : 0) + 1 - Math.abs(hp(m) - sp(m)), W = [...beasts].sort((a, b) => odd(b) - odd(a)), rest = W.slice(third).sort((a, b) => hp(b) - sp(b) - hp(a) + sp(a))
  W.slice(0, third).forEach(m => SIGN[m.id] = 2); rest.forEach((m, i) => SIGN[m.id] = i < rest.length / 2 ? 0 : 1); MONSTERS.filter(m => m.boss).forEach(m => SIGN[m.id] = m.land % 3) }
export const worth = (id, c) => Math.round((base[id] + 2) * 1.3 ** (grade(c) * LV + level(c) - 1) * [1, 2, 2, 3.5, 5][finish(c)])   // in oro

// ---- Raccolta. Sempre riletta da store: il salvataggio si carica dopo i moduli
const st = () => store('carte', { s: {}, d: 0, o: {}, w: {}, n: 0 })   // d giorno, o offerte del giorno, w oro vinto oggi a ogni avversario, n carte nuove da guardare
const rec = id => Array.isArray(st().s[id]) ? st().s[id] : null, own = id => rec(id) || (st().s[id] = [0])
export const seen = id => !!rec(id), kills = id => rec(id)?.[0] || 0, cards = id => (rec(id) || []).slice(1)
export const spot = id => { if (BY[id] && !rec(id)) own(id) }
// Le specie vicine all'eroe si segnano come viste, controllando due volte al secondo
let nextLook = 0; export function watch(foes, h, t) { if (t < nextLook && nextLook - t < 1) return; nextLook = t + .5; for (const e of foes) if (!e.dead && (e.x - h.x) ** 2 + (e.z - h.z) ** 2 < 50) spot(e.kind) }
export const collection = () => MONSTERS.flatMap(m => cards(m.id).map(c => [m.id, c]))
export const news = () => st().n, readNews = () => { st().n = 0 }, day = () => st().d
const sort = id => { const r = rec(id), l = r.slice(1).sort((a, b) => grade(b) - grade(a) || level(b) - level(a) || finish(b) - finish(a) || b - a); r.splice(1, l.length, ...l) }
const ODDS = [.05, .035, .02, .015], GIVES = [1, 2, 2, 3, 4]
export function pickFinish({ champ, boss }, R = Math.random) { let q = R() / (champ ? 4 : boss ? 2.5 : 1); for (let i = 0; i < 4; i++) if ((q -= ODDS[i]) < 0) return i + 1; return 0 }
// Una carta trovata: se di quel tipo non ce n'è è nuova, altrimenti fa crescere una carta della stessa specie non ancora piena
// (prima il grado più basso, poi la più vicina al livello dopo). Se sono tutte piene ne nasce un'altra: due piene si fondono
export function found(id, how = {}, R = Math.random) {
  if (!BY[id]) return null; const first = cards(id).length === 0, r = own(id), f = how.f ?? pickFinish(how, R), l = r.slice(1), out = { id, f, first, isNew: false, up: false, spare: false }
  let i = -1; if (l.some(c => finish(c) === f)) l.forEach((c, j) => { if (!full(c) && (i < 0 || grade(c) < grade(l[i]) || (grade(c) === grade(l[i]) && exp(c) > exp(l[i])))) i = j })
  if (i >= 0) { const c = l[i], n = c + 25 * Math.min(GIVES[f] * (how.boss ? 3 : 1), step(grade(c), 3) - exp(c)); out.up = level(n) > level(c); r[i + 1] = n } else if (l.length < CAP) { r.push(code(0, f)); out.isNew = true; st().n++ } else out.spare = true
  sort(id); emit('card', out); return out
}
on('kill', e => { if (!BY[e.kind]) return; own(e.kind)[0]++; found(e.kind, e) })

// Un salvataggio arrivato dal server può essere rovinato: si tengono solo le carte sensate
export function mend() {
  const s = st(), num = v => Number.isFinite(v) ? Math.max(0, v | 0) : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}; s.s = obj(s.s); s.d = num(s.d); s.n = num(s.n); s.o = obj(s.o); s.w = obj(s.w)
  for (const m of MONSTERS) { const r = s.s[m.id]; if (r === undefined) continue; if (Array.isArray(r)) s.s[m.id] = [num(r[0]), ...r.slice(1).filter(c => valid(m.id, c)).slice(0, CAP)]; else delete s.s[m.id] }
  const good = q => q === 0 || Array.isArray(q) && valid(...q); for (const k in s.o) if (!Array.isArray(s.o[k]) || !s.o[k].every(o => Array.isArray(o) && good(o[0]) && good(o[1]) && Number.isFinite(o[2]))) delete s.o[k]
}

// ---- Fusione: due carte piene della stessa specie e dello stesso grado diventano una del grado dopo, col tipo più raro delle due
export function pair(id) { const l = cards(id).filter(c => full(c) && grade(c) < 4); for (let g = 0; g < 4; g++) { const s = l.filter(c => grade(c) === g).sort((a, b) => finish(b) - finish(a)); if (s.length > 1) return [s[0], s.at(-1)] } return null }
export function fuse(id) { const p = pair(id); if (!p) return null; for (const c of p) lose(id, c); const c = code(grade(p[0]) + 1, finish(p[0])); own(id).push(c); sort(id); return c }

// ---- Dare e ricevere: vale per il villaggio e per due giocatori in rete. swap toglie e aggiunge insieme, oppure non fa nulla
export const valid = (id, c) => Object.hasOwn(BY, id) && Number.isInteger(c) && c >= 0 && exp(c) <= step(grade(c), 3)
export const has = (id, c) => cards(id).includes(c), room = id => cards(id).length < CAP
export function lose(id, c) { const i = (rec(id) || []).indexOf(c, 1); if (i < 1) return false; rec(id).splice(i, 1); return true }
export function gain(id, c) { if (!valid(id, c) || !room(id)) return false; own(id).push(c); sort(id); st().n++; return true }
export function swap(give, get) { if (give && !has(...give)) return false; if (get && (!valid(...get) || !(room(get[0]) || give?.[0] === get[0]))) return false; if (give) lose(...give); if (get) gain(...get); return true }

// ---- Giorni di gioco: ne passa uno a ogni alba. All'avvio 'night' arriva anche senza un'alba vera, e non conta
let dark = false; on('night', e => { if (dark && !e.on) { const s = st(); s.d++; s.o = {}; s.w = {} } dark = !!e.on })
// Offerte di oggi di una persona, decise la prima volta che la si guarda e uguali fino all'alba: [dà, chiede, oro, fatta]
// dà e chiede sono [specie, carta] o 0; oro positivo si paga, negativo si riceve
export function offers(npc) {
  const s = st(); if (s.o[npc]) return s.o[npc]
  const R = rng(hash(npc + ':' + s.d)), any = l => l[R() * l.length | 0], mine = collection().filter(([id, c]) => !BY[id].boss || cards(id).length > 1), top = Math.max(0, ...MONSTERS.filter(m => seen(m.id)).map(m => m.land)), pool = beasts.filter(m => m.land <= Math.min(4, top + 1)), lack = pool.filter(m => !cards(m.id).length), out = [], used = new Set(), gave = new Set()
  const near = v => { let l = (lack.length && R() < .7 ? lack : pool).filter(m => !gave.has(m.id) && room(m.id)); if (!l.length) l = pool.filter(m => !gave.has(m.id) && room(m.id)); if (!l.length) return null; const f = R() < .12 ? 1 + (R() * 4 | 0) : 0; let best = null, bd = 1e9; for (let i = 0; i < 8; i++) { const m = any(l), g = Math.min(2, R() * 3 * Math.min(1, v / 40) | 0), c = code(g, f, step(g, 1 + (R() * 3 | 0))), d = Math.abs(worth(m.id, c) - v) * (.8 + R() * .4); if (d < bd) { bd = d; best = [m.id, c] } } return best }
  const ask = () => { const l = mine.filter(q => !used.has(q[0] + q[1])); if (!l.length) return null; const q = any(l); used.add(q[0] + q[1]); return q }
  const add = (give, want, gold) => { if (give) gave.add(give[0]); out.push([give || 0, want || 0, gold, 0]) }
  for (let i = 0; i < 2; i++) { const w = ask(), g = w && near(worth(...w) * 1.1); if (g && g[0] !== w[0]) add(g, w, 0) }                 // carta per carta
  for (let i = out.length; i < 3; i++) { const g = near(8 + R() * 30); if (g) add(g, 0, Math.ceil(worth(...g) * (1 + R() * .5))) }       // vende
  const w = ask(); if (w) add(0, w, -Math.max(1, Math.round(worth(...w) * (.7 + R() * .4))))                                            // compra
  return s.o[npc] = out
}
export { gold }; export const pay = n => n < 0 ? (earn(-n), true) : spend(n)   // negativo: si riceve
export const can = o => !o[3] && (!o[1] || has(...o[1])) && gold() >= o[2] && (!o[0] || room(o[0][0]))
export function accept(npc, i) { const o = offers(npc)[i]; if (!o || !can(o) || !swap(o[1] || null, o[0] || null)) return false; pay(o[2]); o[3] = 1; return true }

// ---- Mazzo da nove per il gioco: le più pesanti, e se mancano carte le presta il villaggio
export const DECK = 9
export const asCard = ([id, c], lent) => ({ id, c, w: weight(id, c), s: SIGN[id], ...(lent && { lent: 1 }) })
export const best = () => collection().sort((a, b) => weight(...b) - weight(...a) || finish(b[1]) - finish(a[1])).slice(0, DECK)
export function deck(list = best(), seed = day()) { const R = rng(seed + 77), l = list.filter(q => has(...q)).slice(0, DECK).map(q => asCard(q)), p = beasts.filter(m => m.land === 0); while (l.length < DECK) l.push(asCard([p[R() * p.length | 0].id, 0], true)); return l }
// Avversari: livello 1-3. Il mazzo ha un minimo suo e segue un poco la forza del mio, così la raccolta conta ma non rende tutto facile
export const RIVALS = { wick: { id: 'wick', n: 'Old Wick', lv: 1 }, tansy: { id: 'tansy', n: 'Tansy Crook', lv: 2 }, ferry: { id: 'ferry', n: 'The Ferryman', lv: 3 } }
export const PURSE = [0, 60, 160, 400]
export const left = (npc, lv) => Math.max(0, PURSE[lv] - (st().w[npc] || 0)), won = (npc, n) => { const w = st().w; w[npc] = Math.max(0, (w[npc] || 0) + n) }   // quanto oro può ancora perdere oggi
export function rivalDeck(lv, seed, mine) {
  const R = rng(seed), l = [], pool = beasts.filter(m => m.land <= [0, 0, 2, 4][lv]), target = Math.max([0, 0, 44, 66][lv], mine.reduce((a, q) => a + q.w, 0) * [0, .7, .9, .84][lv])
  for (let i = 0; i < DECK; i++) { const m = lv === 3 && !i ? MONSTERS.filter(q => q.boss)[R() * 5 | 0] : pool[R() * pool.length | 0]; l.push([m.id, 0, 0]) }
  const sum = () => l.reduce((a, [id, c]) => a + weight(id, c), 0); for (let n = 0; sum() < target && n < 200; n++) { const q = l[R() * DECK | 0]; if (q[2] < 14) { q[2]++; const g = q[2] / 3 | 0; q[1] = code(g, 0, step(g, q[2] % 3 + 1)) } }
  return l.map(([id, c]) => asCard([id, code(grade(c), R() < .08 * lv ? 1 + (R() * 4 | 0) : 0, exp(c))]))
}
