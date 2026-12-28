// Oggetti: solo dati e regole, niente grafica. Un oggetto è {s: posto, r: rarità, n: nome, st: {statistica: valore}}
import { ARMS, UNIQ, uniqueFor } from './arms.js'
export const SLOTS = ['arma', 'testa', 'petto', 'mani', 'piedi', 'collo']
export const SLOTN = { arma: 'Weapon', testa: 'Head', petto: 'Chest', mani: 'Hands', piedi: 'Feet', collo: 'Neck' }
export const RAR = [['Normal', '#d8d2c4', 0xd8d2c4], ['Magic', '#7fb6ff', 0x5fa0ff], ['Rare', '#ffd75a', 0xffcf3f], ['Unique', '#ff9a4a', 0xff7a22], ['Legendary', '#c8f4ff', 0x8fe8ff]]
// nome, unità, valore base, peso nel confronto
export const STAT = {
  dmg: ['damage', '', 3, 3], crit: ['crit chance', '%', 4, 1.6], vel: ['attack speed', '%', 6, 1.2], hp: ['life', '', 10, .5], arm: ['armor', '', 6, .8],
  mp: ['mana', '', 10, .35], reg: ['mana per second', '', 1, 4], move: ['move speed', '%', 4, 1], furto: ['life per kill', '', 1, 2.5], rec: ['cooldown recovery', '%', 5, 1]
}
const MAIN = { arma: 'dmg', testa: 'arm', petto: 'arm', mani: 'vel', piedi: 'move', collo: 'mp' }
const BASE = {
  testa: ['Wicker Hood', 'Bark Helm', 'Mud Mask'], petto: ['Felt Jerkin', 'Rush Vest', 'Peat Plate'],
  mani: ['Waxed Gloves', 'Root Gauntlets', 'Linen Wraps'], piedi: ['Marsh Boots', 'Iron Clogs', 'Moss Treads'], collo: ['Amber Pendant', 'Pike Tooth', 'Blackened Medal'],
}
const TAIL = { dmg: 'of the Badger', crit: 'of the Viper', vel: 'of the Dragonfly', hp: 'of the Boar', arm: 'of the Tortoise', mp: 'of the Low Moon', reg: 'of the Spring', move: 'of the Hare', furto: 'of the Leech', rec: 'of the Cricket' }
const LEGEND = { testa: 'Crown of Mist', petto: 'Skin of the Lake', mani: 'Stormfingers', piedi: 'Heronstep', collo: 'Eye of the Mire' }
// Leggendari: solo dai boss, dalla fucina e dalle missioni ripetute. Il nome comincia con la forma di base, così icona e modo di attaccare si ritrovano; la coda dice da quale terra viene
export const RELIC = ['of the Hollow Crown', 'of the Undertow', 'of the Walking Kiln', 'of the Long Spine', 'of the Pale Quiet']
const MULT = [.8, 1, 1.35, 1.9, 2.6], R = Math.random, any = a => a[R() * a.length | 0]

export function roll(weapons, lucky, rarity, slot, land = 0) {
  const odds = lucky ? [.25, .65, .9] : [.55, .85, .97], q = R(), r = rarity ?? (q < odds[0] ? 0 : q < odds[1] ? 1 : q < odds[2] ? 2 : 3), s = slot || any(SLOTS), st = {}
  const val = (k, m) => Math.max(1, Math.round(STAT[k][2] * MULT[r] * m * (.75 + R() * .5)))
  st[MAIN[s]] = val(MAIN[s], 1.6)
  const pool = Object.keys(STAT).filter(k => k !== MAIN[s]); let first
  for (let i = 0; i < [0, 1, 3, 4, 5][r]; i++) { const k = pool.splice(R() * pool.length | 0, 1)[0]; first ||= k; st[k] = val(k, 1) }
  const base = any(s === 'arma' ? weapons : BASE[s])
  if (r === 4) return { s, r, n: `${s === 'arma' ? weapons[2] : BASE[s][2]} ${RELIC[land] || RELIC[0]}`, st }
  return { s, r, n: r === 3 ? LEGEND[s] || uniqueFor(weapons) : first ? base + ' ' + TAIL[first] : base, st }
}
// Oggetto arrivato da un altro giocatore: copia coi soli campi conosciuti, o null se posto, nome, rarità o numeri non esistono nel gioco.
// Un campo nuovo degli oggetti va aggiunto anche qui, altrimenti si perde negli scambi. Il tetto lascia spazio a pezzi migliorati.
const TAILS = new Set(Object.values(TAIL))
export function genuine(it) {
  if (!it || typeof it !== 'object' || !SLOTS.includes(it.s) || !Number.isInteger(it.r) || !RAR[it.r] || typeof it.n !== 'string' || it.n.length > 60 || !it.st || typeof it.st !== 'object' || Array.isArray(it.st)) return null
  const arm = it.s === 'arma', base = (arm ? Object.keys(ARMS) : BASE[it.s]).find(b => it.n.startsWith(b)), known = it.r === 3 ? arm ? Object.hasOwn(UNIQ, it.n) : it.n === LEGEND[it.s] : base && (it.n === base || TAILS.has(it.n.slice(base.length + 1)) && it.n[base.length] === ' '), st = Object.entries(it.st)
  if (!known || !st.length || st.length > 7 || !st.every(([k, v]) => Object.hasOwn(STAT, k) && Number.isFinite(v) && v > 0 && v <= STAT[k][2] * MULT[it.r] * 5)) return null
  return { s: it.s, r: it.r, n: it.n, st: Object.fromEntries(st) }
}
export const score = it => it ? Object.entries(it.st).reduce((a, [k, v]) => a + v * STAT[k][3], 0) : 0
export const total = eq => { const t = {}; for (const k in STAT) t[k] = 0; for (const s of SLOTS) if (eq[s]) for (const k in eq[s].st) t[k] += eq[s].st[k]; return t }
// I primi salvataggi avevano nomi in italiano: li traduce al caricamento
const OLD = [['Cappuccio di vimini', 'Wicker Hood'],
  ['Elmo di corteccia', 'Bark Helm'],
  ['Maschera di fango', 'Mud Mask'],
  ['Giubba di feltro', 'Felt Jerkin'],
  ['Corpetto di giunchi', 'Rush Vest'],
  ['Corazza di torba', 'Peat Plate'],
  ['Guanti cerati', 'Waxed Gloves'],
  ['Manopole di radice', 'Root Gauntlets'],
  ['Fasce di lino', 'Linen Wraps'],
  ['Stivali di palude', 'Marsh Boots'],
  ['Zoccoli ferrati', 'Iron Clogs'],
  ['Calzari di muschio', 'Moss Treads'],
  ['Ciondolo d’ambra', 'Amber Pendant'],
  ['Dente di luccio', 'Pike Tooth'],
  ['Medaglia annerita', 'Blackened Medal'],
  ['del Tasso', 'of the Badger'],
  ['della Vipera', 'of the Viper'],
  ['della Libellula', 'of the Dragonfly'],
  ['del Cinghiale', 'of the Boar'],
  ['della Testuggine', 'of the Tortoise'],
  ['della Luna bassa', 'of the Low Moon'],
  ['della Sorgente', 'of the Spring'],
  ['della Lepre', 'of the Hare'],
  ['della Sanguisuga', 'of the Leech'],
  ['del Grillo', 'of the Cricket'],
  ['Ultima Stoppia', 'Last Stubble'],
  ['Corona di Nebbia', 'Crown of Mist'],
  ['Pelle del Lago', 'Skin of the Lake'],
  ['Dita del Temporale', 'Stormfingers'],
  ['Passo dell’Airone', 'Heronstep'],
  ['Occhio della Torbiera', 'Eye of the Mire'],
  ['Arco di salice', 'Willow Bow'],
  ['Arco di tasso', 'Yew Bow'],
  ['Arco a doppia curva', 'Recurve Bow'],
  ['Scure da bosco', 'Woodland Axe'],
  ['Accetta gemella', 'Twin Hatchet'],
  ['Mannaia da tronchi', 'Log Cleaver'],
  ['Vanga consumata', 'Worn Spade'],
  ['Badile da fossa', 'Gravedigger’s Shovel'],
  ['Pala d’osso', 'Bone Shovel'],
  ['Martello da campana', 'Bell Hammer'],
  ['Maglio di bronzo', 'Bronze Maul'],
  ['Battaglio', 'Bell Clapper'],
  ['Bastone storto', 'Crooked Staff'],
  ['Verga di sambuco', 'Alder Wand'],
  ['Elder Wand', 'Alder Wand'],
  ['Ramo fulminato', 'Lightning-Struck Branch']]
export const english = n => OLD.reduce((s, [it, en]) => s.replace(it, en), n)
