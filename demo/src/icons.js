// Quale disegno spetta a un oggetto, e i suoi pixel. Le figure sono mappe fatte a mano in sprites.js: qui non si calcola nessuna forma né luce.
import { formOf } from './arms.js'
import { SPRITES, PAL, TONES, INK } from './sprites.js'
export const ITEMS = SPRITES
// Un oggetto nuovo senza disegno prende quello del suo posto; se manca anche il posto, il sacco
const SLOTDEF = { testa: 'Bark Helm', petto: 'Felt Jerkin', mani: 'Waxed Gloves', piedi: 'Marsh Boots', collo: 'Amber Pendant', gemma: 'Onyx' }, KEYS = Object.keys(SPRITES)
export const iconOf = (it, weapons) => { if (it.r >= 3 && it.s === 'arma') { const f = formOf(it, weapons); return SPRITES[f + '*'] ? f + '*' : f } return KEYS.find(k => it.n.startsWith(k)) || (it.s === 'arma' ? weapons[0] : SLOTDEF[it.s] || 'bag') }
// Colori delle parti in 3D addosso all'eroe (gear.js)
export const MATC = { steel: 0xa9b2bb, wood: 0x9a6a3c, darkwood: 0x664430, leather: 0x8a5632, gold: 0xe0ae48, bone: 0xe6dcc0, string: 0xe8dcc0, cloth: 0xb03a30, straw: 0xc8a455, clay: 0x93664a, green: 0x5f9a4c, blue: 0x3f74ac, ice: 0x8fd8f0, amber: 0xffa030, red: 0xc42e2a, void: 0x0a0708 }

const read = ([mats, map]) => {
  const rows = map.trim().split('\n'), w = rows[0].length, h = rows.length, px = new Uint8ClampedArray(w * h * 4), col = { '#': INK }; mats.split(' ').forEach((m, i) => PAL[m].split(' ').forEach((c, j) => col[TONES[i][j]] = c))
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const v = parseInt(col[c].slice(1), 16), o = (y * w + x) * 4; px[o] = v >> 16; px[o + 1] = v >> 8 & 255; px[o + 2] = v & 255; px[o + 3] = 255 })); return { w, h, px }
}
const seen = new Map()
// La figura più grande che sta in w x h, sempre un pixel per pixel. Se non ci sta nessuna, la più piccola che c'è
export function figure(key, w, h = w) {
  if (!SPRITES[key]) key = 'bag'; let l = seen.get(key); if (!l) seen.set(key, l = SPRITES[key].map(read)); return l.find(f => f.w <= w && f.h <= h) || l.at(-1)
}
// Dove guardare quando la figura grande non entra intera (tasto d'attacco): riga al centro della parte che conta
export const heart = key => /Bow/.test(key) ? 30 : /Spade|Shovel/.test(key) ? 41 : key.startsWith('Bell Clapper') ? 17 : /Staff|Wand/.test(key) ? 19 : 20
