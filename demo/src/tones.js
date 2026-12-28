// Ogni terra ha la sua tavolozza dentro ogni aspetto: qui l'aspetto scelto (looks.js) si sposta verso i colori della terra, senza cambiare luminosità.
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255], hx = c => c.reduce((a, v) => a << 8 | Math.max(0, Math.min(255, Math.round(v))), 0), lum = c => c[0] * .3 + c[1] * .55 + c[2] * .15 + .5
// t tinta, k quanto, g luminosità del terreno, day moltiplica sole e ambiente, fog nebbia in più, liq liquido [chiaro, scuro, schiuma], fire colore delle torce, puff faville
const V = { t: 0x8a7a60, k: 0, g: 1, day: [1.04, 1, .94], fog: 0, liq: null, fire: [1, 1, 1], puff: [0xffc65a, 0xff7a2e], set: 0, grass: .8, amb: 1, open: 1 }
export const TONE = {
  village: { ...V, amb: 1.7, open: .6 }, 0: { ...V, day: [1, 1, 1], grass: 1 },
  1: { ...V, t: 0x3f8f7c, k: .34, g: .92, day: [.88, 1, .98], fog: .34, liq: null, fire: [.55, 1.15, .9], puff: [0xb8ffd8, 0x4fc8a0], set: 1, grass: 1.25 },
  2: { ...V, t: 0xb84a20, k: .36, g: .78, day: [1.08, .9, .80], fog: .10, liq: [[1.05, .40, .10], [.78, .20, .05], [1.5, .92, .34]], fire: [1.2, .9, .6], puff: [0xffd05a, 0xff5a1e], set: 2, grass: 0 },
  3: { ...V, t: 0xd8b88a, k: .32, g: 1.34, day: [1.10, 1, .90], fog: .06, liq: 3, fire: [1.05, 1, .75], puff: [0xfff0b0, 0xe0a84a], set: 3, grass: .35 },
  4: { ...V, t: 0x9fc4ee, k: .40, g: 1.42, day: [.92, 1, 1.14], fog: .30, liq: 4, fire: [.7, .95, 1.4], puff: [0xe8f6ff, 0x7fb8ff], set: 4, grass: .15 }
}
// Tinta con la luminosità di partenza
const shift = (h, T, g = 1) => { const c = rgb(h), t = rgb(T.t), q = lum(c) / lum(t); return hx(c.map((v, i) => (v * (1 - T.k) + t[i] * q * T.k) * g)) }
const GROUND = new Set(['tile', 'tile2', 'mud', 'wall', 'stone', 'edge', 'bark', 'root', 'wood', 'blood'])
// ---- Materiali del paesaggio: colore in Autumn e materiale da cui nascono negli aspetti cupi
const TOY = {
  stone: 0x77727d, edge: 0x8a8590, bone: 0xd8cba4, wood: 0x7a4c30, metal: 0x55525e, leather: 0x4f3224, gold: 0xc8963c, void: 0x0a080c, tile: 0x6a6672, tile2: 0x514e5c, mud: 0x2c282c, blood: 0x5a1a1c, bark: 0x4a3436,
  moss: 0x6d7a45, plaster: 0xcbb48a, roof: 0x9a4a34, thatch: 0xb8904a, beam: 0x5a3a28, clothA: 0xb03f34, clothB: 0x3f6fa0, clothC: 0xd8a83c, clothD: 0x5f8a4c, snow: 0xe6f0f8, ice: 0x8fc4e4, salt: 0xeadfd0, reed: 0x9aa04c, char: 0x33292c, leaf: 0x3f6a5c, paper: 0xf0e2bc, pine: 0x2f4a3c, copper: 0xb8572c, copper2: 0xd98a42, rust: 0x8f3f2c, white: 0xcfc6b4
}
const FROM = { moss: 'root', plaster: 'bone', roof: 'gown', thatch: 'fur', beam: 'wood', clothA: 'tabard', clothB: 'cloth', clothC: 'gold', clothD: 'cloth', snow: 'edge', ice: 'metal', salt: 'bone', reed: 'fur', char: 'bark', leaf: 'cloth', paper: 'bone', pine: 'cloth', copper: 'tabard', copper2: 'gold', rust: 'gown', white: 'bone' }
const LANDCOL = {
  1: { stone: 0x5f706c, edge: 0x7f948c, tile: 0x587068, tile2: 0x445852, mud: 0x232c2a, blood: 0x2f5a50, bark: 0x4a463a, moss: 0x5a8a4a },
  2: { stone: 0x6a4e4a, edge: 0x8f6a58, tile: 0x7a5248, tile2: 0x5a3c3a, mud: 0x2a1c1c, blood: 0xb8481a, bark: 0x2a2224, moss: 0x5a4a44 },
  3: { stone: 0xbfae94, edge: 0xe0d2b4, tile: 0xb09c80, tile2: 0x8c7862, mud: 0x54463c, blood: 0x8a4a3a, bark: 0xc8b494, moss: 0xd8c4a0 },
  4: { stone: 0x8a9cb4, edge: 0xc0d4e8, tile: 0x7c90ac, tile2: 0x5c6e8c, mud: 0x2e3a50, blood: 0x4a7aa8, bark: 0x4c5264, moss: 0xdceaf4 }
}
export const colour = (name, L, place) => {
  if (name === 'glow') return null; if (!L.pal) return LANDCOL[place]?.[name] ?? TOY[name] ?? 0x808080
  if (L.col[name] !== undefined) return L.col[name]                     // già spostato da landLook
  const d = rgb(L.col[FROM[name]] ?? 0x808080), c = rgb(TOY[name] ?? 0x808080), q = Math.max(.45, Math.min(1.9, lum(c) / lum(d))), k = (lum(d) * (.4 + .6 * q)) / lum(c); return hx(d.map((v, i) => v * (.4 + .6 * q) * .5 + c[i] * k * .5))
}
// Terreno di Autumn: quattro toni dal basso all'alto, due granelli, sentiero chiaro e scuro, pietra
export const GROUNDS = {
  village: [[.19, .20, .16], [.27, .28, .18], [.35, .34, .20], [.43, .39, .23], [.80, .46, .22], [.50, .30, .20], [.66, .54, .39], [.57, .45, .33], [.44, .41, .43]],
  0: [[.17, .20, .17], [.24, .27, .18], [.33, .33, .19], [.44, .39, .21], [.80, .42, .20], [.55, .27, .20], [.62, .50, .36], [.54, .42, .31], [.43, .41, .445]],
  1: [[.10, .16, .15], [.15, .24, .20], [.21, .31, .22], [.31, .38, .24], [.62, .70, .42], [.20, .17, .13], [.42, .38, .28], [.33, .30, .23], [.33, .41, .39]],
  2: [[.15, .10, .11], [.22, .14, .13], [.29, .18, .15], [.37, .24, .18], [1, .46, .14], [.13, .09, .10], [.46, .32, .26], [.38, .26, .22], [.38, .27, .25]],
  3: [[.50, .42, .34], [.60, .51, .40], [.68, .59, .46], [.77, .69, .55], [.88, .82, .70], [.46, .30, .24], [.56, .45, .34], [.49, .39, .30], [.66, .59, .49]],
  4: [[.42, .52, .68], [.56, .67, .82], [.68, .78, .90], [.80, .88, .96], [.92, .97, 1], [.30, .37, .50], [.50, .52, .60], [.42, .45, .55], [.47, .55, .68]]
}
const WATER = [[.15, .35, .42], [.10, .25, .36], [.45, .68, .68]], BRINE = [[.80, .55, .50], [.62, .40, .42], [.95, .84, .78]], ICE = [[.52, .74, .88], [.36, .60, .80], [.88, .96, 1]], MOOR = [[.13, .30, .29], [.07, .19, .21], [.42, .62, .50]], done = new Map()
export function landLook(L, place) {
  const key = L.id + place; let o = done.get(key); if (o) return o; const T = TONE[place], n = Number.isInteger(place) ? place : -1
  const liq = n === 2 ? T.liq : L.pal ? L.water.map((c, i) => { const y = c[0] * .3 + c[1] * .55 + c[2] * .15; return n === 4 ? [[.62, .78, .92], [.42, .58, .74], [.9, 1, 1.08]][i].map((v, j) => v * .75 + c[j] * .4) : n === 3 ? c.map((v, j) => v * .5 + [.62, .42, .38][j] * (i === 1 ? .7 : 1)) : n === 1 ? c.map((v, j) => v * .7 + [.35, .8, .65][j] * y * .5) : c }) : [n === 4 ? ICE : n === 3 ? BRINE : n === 1 ? MOOR : WATER][0]
  o = { ...L, key, tone: L.tone, T, water: liq, fog: L.fog ? [...L.fog.slice(0, 3), Math.min(1, L.fog[3] + T.fog * .6)] : [.30, .32, .36, T.fog] }
  if (L.pal && T.k) { o.pal = L.pal.trim().split(/\s+/).map(h => '#' + shift(parseInt(h.slice(1), 16), { ...T, k: T.k * .62 }).toString(16).padStart(6, '0')).join(' '); o.id = key }
  if (L.pal) { o.col = { ...L.col }; for (const k in o.col) if (GROUND.has(k)) o.col[k] = shift(o.col[k], T, k === 'bark' && n === 3 ? 2.2 : k === 'bark' || k === 'root' ? 1 : T.g); if (n === 2) o.col.blood = shift(L.col.e_eye ?? 0xc84a1a, { t: 0xe0561c, k: .7 }, .62); if (n === 4) o.col.blood = shift(L.col.metal, { t: 0x5f9ad0, k: .5 }, .7); if (n === 1) o.col.blood = shift(L.col.root, { t: 0x2f6a5a, k: .6 }, .7) }
  if (o.fire) o.fire = [o.fire[0] * T.fire[0], o.fire[1] * T.fire[1], o.fire[2] * T.fire[2], o.fire[3]]
  if (L.pal) { o.amb = L.amb.map(v => v * T.amb); o.reach = [L.reach[0], L.reach[1], L.reach[2] * T.open]; if (place === 'village') o.col.blood = shift(L.col.root, { t: 0x6a6a40, k: .4 }, .8) }   // al villaggio si vede di più e a terra c'è muschio, non sangue
  done.set(key, o); return o
}
