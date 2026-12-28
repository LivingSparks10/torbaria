// Dungeon pavimentato: muri, arredi, torce, collisioni. La pianta viene da halls.js e cambia con la terra e il seme: build() la sostituisce, tutto il resto legge quella in vigore.
import { BufferGeometry, BufferAttribute, DataTexture, NearestFilter, RedFormat, IcosahedronGeometry } from 'three'
import { mesh, cyl, box } from './dark.js'
import { halls, N } from './halls.js'
export { N }
export const mapT = new DataTexture(new Uint8Array(N * N), N, N, RedFormat); mapT.minFilter = mapT.magFilter = NearestFilter; mapT.unpackAlignment = 1
// Punti notevoli: gli stessi oggetti per tutta la partita, cambia solo il contenuto. DOOR e TOMB stanno all'aperto e li scrive main.js
export const START = [0, 0], EXIT = [0, 0], DEEP = [0, 0], LAIR = [0, 0], DOOR = [0, 0], TOMB = [0, 0]
export const torches = [], columns = []
let H = null, G = null
export let floor, far, land = -1, seed = 0
export const open = (x, z) => G.open(x, z), flow = (x, z) => G.flow(x, z), sees = (...a) => G.sees(...a), way = (x, z) => G.way(x, z), trail = (x, z) => G.trail(x, z), place = (R, ok) => G.place(R, ok) || [START[0], START[1]], plan = () => H
const at = (i, j) => G.at(i, j), X = i => (i - N / 2) * 2 + 1, C = x => Math.floor(x / 2 + N / 2)
// I muri verso la camera restano bassi: non coprono mai l'eroe
const height = (i, j) => { if (at(i, j)) return 0; let near = 0, front = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (at(i + a, j + b)) { near = 1; if (a <= 0 && b <= 0) front = 1 } return near ? front ? .5 : 2.5 : 0 }
export function build(l, s) {
  if (l === land && s === seed) return false; land = l; seed = s; H = halls(l, s); G = H.grid; floor = G.floor; far = G.far
  for (const [a, b] of [[START, H.start], [EXIT, H.exit], [DEEP, H.deep], [LAIR, H.lair]]) { a[0] = b[0]; a[1] = b[1] }
  mapT.image.data.set(floor.map(v => v * 255)); mapT.needsUpdate = true; torches.length = columns.length = 0
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (height(i, j) > 1) { if (at(i, j + 1) && i % 4 === 2 && Math.abs(X(i) - EXIT[0]) > 1 && Math.abs(X(i) - DEEP[0]) > 1) torches.push([X(i), X(j) + 1.25, 0]); else if (at(i + 1, j) && j % 4 === 2) torches.push([X(i) + 1.25, X(j), 1]) }
  if (!torches.length) torches.push([EXIT[0] + 2, EXIT[1] - .85, 0]); return true
}
export function walls() {
  const p = [], n = [], q = (a, b, c, d, m) => { for (const v of [a, b, c, a, c, d]) { p.push(...v); n.push(...m) } }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h = height(i, j); if (!h) continue; const x = X(i) - 1, z = X(j) - 1, x1 = x + 2, z1 = z + 2
    q([x, h, z], [x, h, z1], [x1, h, z1], [x1, h, z], [0, 1, 0])
    if (height(i, j + 1) < h) q([x, 0, z1], [x1, 0, z1], [x1, h, z1], [x, h, z1], [0, 0, 1])           // si vedono solo le due facce verso la camera
    if (height(i + 1, j) < h) q([x1, 0, z1], [x1, 0, z], [x1, h, z], [x1, h, z1], [1, 0, 0])
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); return g
}
// ---- Arredi per terra: pilastro, pezzo grande, pezzo piccolo
const ico = (r, k = 0) => new IcosahedronGeometry(r, k), P = Math.PI
const PILLAR = [
  (b, x, z, v) => { const h = v < .3 ? .9 : 2.1, r = .42; b.add(box(r * 2.7, .3, r * 2.7), 'stone', { x, y: .14, z, dis: .03 }).add(cyl(r * .9, r, h, 10, 5), 'stone', { x, y: h / 2 + .2, z, dis: .05 }); if (h > 2) b.add(box(r * 2.5, .3, r * 2.5), 'stone', { x, y: h + .3, z, dis: .03 }) },
  (b, x, z, v) => { b.add(cyl(.5, .56, .3, 8), 'stone', { x, y: .15, z, dis: .03 }).add(cyl(.26, .34, 2.2, 8, 5), 'stone', { x, y: 1.3, z, dis: .04, rz: (v - .5) * .16 }).add(cyl(.5, .24, .4, 8), 'edge', { x, y: 2.5, z, dis: .03 }); for (let i = 0; i < 5; i++) b.add(cyl(.02, .06, .8 + (i % 3) * .3, 4), 'root', { x: x + Math.cos(i * 1.3) * .36, y: .5, z: z + Math.sin(i * 1.3) * .36 }) },
  (b, x, z, v) => { b.add(box(.95, 2.3, .95, 3), 'stone', { x, y: 1.1, z, dis: .07 }).add(box(1.16, .2, 1.16), 'edge', { x, y: .5, z, dis: .03 }).add(box(1.16, .2, 1.16), 'edge', { x, y: 1.8, z, dis: .03 }); if (v > .5) b.add(box(.3, .5, .1), 'glow', { x, y: 1.1, z: z + .5 }) },
  (b, x, z, v) => { for (const q of [-1, 1]) b.add(cyl(.1, .2, 1.7, 6, 3), 'bone', { x: x + q * .42, y: .8, z, rz: q * .16, dis: .04 }).add(cyl(.04, .11, 1.1, 6, 2), 'bone', { x: x + q * .28, y: 1.95, z, rz: q * .75 }); b.add(cyl(.5, .6, .24, 7), 'stone', { x, y: .1, z, dis: .05 }).add(ico(.24, 1), 'bone', { x, y: .42 + v * .1, z: z + .1 }) },
  (b, x, z, v) => { b.add(cyl(.2, .55, 2.9, 6, 3), 'metal', { x, y: 1.4, z, dis: .06, ry: v * 3 }).add(cyl(.03, .26, 1.3, 6), 'edge', { x: x + .42, y: .6, z: z + .2, rz: -.18 }).add(cyl(.6, .7, .2, 7), 'stone', { x, y: .08, z, dis: .04 }) }]
const BIG = [
  (b, x, z, v) => { const o = v < .35; b.add(box(1.1, .75, 2), 'stone', { x, y: .36, z, dis: .03 }).add(box(1.28, .14, 2.2), 'edge', { x: x + (o ? .5 : 0), y: o ? .62 : .82, z, rz: o ? -.5 : 0, dis: .03 }); if (o) b.add(box(.8, .05, 1.7), 'void', { x, y: .75, z }).add(cyl(.12, .13, .2, 6), 'bone', { x, y: .84, z: z - .5 }); else b.add(box(.2, .1, 1.3), 'gold', { x, y: .92, z }).add(box(.7, .1, .2), 'gold', { x, y: .92, z: z - .3 }) },
  (b, x, z, v) => { if (v < .4) b.add(cyl(.34, .85, .95, 10, 3), 'gold', { x, y: .5, z, rz: .5, dis: .03 }).add(cyl(.05, .05, .5, 5), 'metal', { x: x + .6, y: .3, z, rz: 1.2 }); else for (const q of [-.42, .42]) b.add(box(1.7, .12, .42), 'wood', { x, y: .5, z: z + q, rz: (v - .7) * .3 }).add(box(1.7, .5, .08), 'wood', { x, y: .76, z: z + q - .2, rz: (v - .7) * .3 }).add(box(.12, .5, .4), 'wood', { x: x - .7, y: .24, z: z + q }).add(box(.12, .5, .4), 'wood', { x: x + .7, y: .24, z: z + q }) },
  (b, x, z, v) => { if (v < .5) b.add(cyl(.35, .88, 1.3, 10, 3), 'stone', { x, y: .62, z, dis: .06 }).add(cyl(.3, .3, .06, 8), 'glow', { x, y: 1.29, z }).add(box(.5, .5, .2), 'void', { x, y: .36, z: z + .74 }).add(box(.36, .24, .1), 'glow', { x, y: .22, z: z + .84 }); else { b.add(box(1.3, .6, .9), 'metal', { x, y: .62, z, dis: .04 }).add(box(1.1, .3, .7), 'void', { x, y: .9, z, dis: .08 }); for (const q of [-.42, .42]) for (const w of [-.48, .48]) b.add(cyl(.24, .24, .1, 9), 'wood', { x: x + q, y: .25, z: z + w, rx: P / 2 }) } },
  (b, x, z, v) => { for (let i = 0; i < 10; i++) { const a = i * 2.4, r = i < 6 ? .5 : i < 9 ? .24 : 0, y = i < 6 ? .2 : i < 9 ? .5 : .76; b.add(ico(.23, 1), 'bone', { x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r, ry: a }).add(box(.18, .1, .1), 'void', { x: x + Math.cos(a) * r, y: y + .02, z: z + Math.sin(a) * r + .19 }) } if (v > .5) b.add(cyl(.03, .05, 1.5, 5), 'bone', { x: x + .3, y: .9, z, rz: .3 }) },
  (b, x, z, v) => { b.add(box(1.5, .3, .7), 'stone', { x, y: .14, z, dis: .04 }).add(box(1.2, 1.5, .14), 'metal', { x, y: .98, z, dis: .02 }).add(box(1, 1.3, .06), 'edge', { x, y: .98, z: z + .08 }); if (v > .4) b.add(cyl(.02, .2, .9, 6), 'edge', { x: x - .8, y: .4, z: z + .2, rz: .2 }) }]
const SMALL = [
  (b, x, z, v) => { const h = .7 + v * .3; if (v < .5) b.add(cyl(.36, .36, h, 9, 2), 'wood', { x, y: h / 2, z }).add(cyl(.40, .40, .09, 9), 'metal', { x, y: h * .25, z }).add(cyl(.40, .40, .09, 9), 'metal', { x, y: h * .78, z }); else b.add(box(.8, .7, .8), 'wood', { x, y: .35, z, ry: v, dis: .02 }).add(box(.86, .1, .86), 'leather', { x, y: .66, z }) },
  (b, x, z, v) => { b.add(cyl(.42, .2, .4, 9, 2), 'stone', { x, y: .75, z, dis: .03 }).add(cyl(.12, .2, .6, 7), 'stone', { x, y: .3, z }).add(cyl(.33, .33, .05, 9), 'blood', { x, y: .94, z }); if (v > .6) b.add(cyl(.05, .06, .3, 5), 'bone', { x: x + .5, y: .16, z }).add(cyl(.01, .04, .12, 4), 'glow', { x: x + .5, y: .36, z }) },
  (b, x, z, v) => { for (let i = 0; i < 6; i++) b.add(ico(.2 + (i % 3) * .06), i % 3 ? 'stone' : 'metal', { x: x + Math.cos(i * 2.1) * .3, y: .16 + (i > 3 ? .24 : 0), z: z + Math.sin(i * 2.1) * .3, ry: i, dis: .04 }); if (v > .5) b.add(ico(.13), 'glow', { x, y: .5, z }) },
  (b, x, z, v) => { b.add(cyl(.22, .16, .3, 8), 'leather', { x, y: .7, z }).add(cyl(.36, .2, .6, 8, 2), 'leather', { x, y: .34, z, dis: .03 }).add(cyl(.27, .24, .1, 8), 'gold', { x, y: .84, z }); if (v > .5) b.add(cyl(.18, .13, .4, 7), 'leather', { x: x + .5, y: .2, z: z + .2, rz: 1.3 }) },
  (b, x, z, v) => { b.add(ico(.5, 1), 'edge', { x, y: .06, z, dis: .06 }).add(ico(.34, 1), 'edge', { x: x + .4, y: .04, z: z + .24, dis: .05 }); if (v > .5) b.add(cyl(.02, .14, .8, 6), 'metal', { x: x - .1, y: .6, z, rz: .1 }) }]
export function furniture(solid) {
  const b = mesh(), L = land
  for (const { k, x, z, r, v } of H.items) {
    if (k === 'scrap') {
      const R = i => { const h = Math.sin(v * 999 + i * 37.7) * 43758.5; return h - Math.floor(h) }, q = v * 9 % 1
      if (q < .6) for (let i = 0; i < 5; i++) b.add(cyl(.03, .04, .25 + R(i) * .25, 4), 'bone', { x: x + R(i + 9) * .8 - .4, y: .05, z: z + R(i + 20) * .8 - .4, rz: P / 2, ry: R(i + 30) * 6 }); else for (let i = 0; i < 4; i++) { const e = .1 + R(i) * .14; b.add(box(e, e, e * 1.3), L === 4 ? 'edge' : 'stone', { x: x + R(i + 9) - .5, y: e * .4, z: z + R(i + 20) - .5, ry: R(i) * 3, dis: .04 }) }
      if (q < .25) b.add(cyl(.10, .11, .18, 6), 'bone', { x, y: .1, z }); continue
    }
    solid(x, z, r); if (k === 'pillar') columns.push([x, z]); (k === 'pillar' ? PILLAR : k === 'big' ? BIG : SMALL)[L](b, x, z, v)
  }
  for (const [x, z, side] of torches) b.add(cyl(.05, .08, .5, 5), 'metal', { x, y: 1.45, z, [side ? 'rz' : 'rx']: side ? -.4 : .4 }).add(cyl(.15, .08, .14, 7), 'metal', { x: x + (side ? .1 : 0), y: 1.72, z: z + (side ? 0 : .1) })
  // due scale contro i muri di fondo: quella d'ingresso e quella oltre la sala del boss
  for (const [x, z] of [EXIT, DEEP]) { const w = z - 1.06; for (let i = 0; i < 4; i++) b.add(box(1.7, .22 * (i + 1), .34), 'edge', { x, y: .11 * (i + 1), z: z - .1 - i * .3 }); b.add(box(1.5, 1.6, .06), 'glow', { x, y: 1.6, z: w }); for (const d of [-.95, .95]) b.add(box(.3, 2.5, .3), 'stone', { x: x + d, y: 1.25, z: w + .06, dis: .04 }); b.add(box(2.3, .3, .4), 'stone', { x, y: 2.45, z: w + .06, dis: .04 }) }
  return b.done()
}
// Inferriata davanti alla scala di fondo: sparisce quando il boss cade
export function grate() {
  const b = mesh(), [x, z] = DEEP; for (let i = -3; i < 4; i++) b.add(cyl(.05, .05, 2, 5), 'metal', { x: x + i * .26, y: 1, z: z + .22 }).add(cyl(.01, .08, .22, 5), 'metal', { x: x + i * .26, y: 2.1, z: z + .22 }); for (const y of [.45, 1.55]) b.add(box(1.9, .1, .1), 'metal', { x, y, z: z + .22 }); return b.add(box(.34, .4, .16), 'gold', { x, y: 1, z: z + .3 }).done()
}
// ---- Collisioni: spinge fuori dai muri; se il salto è finito nel pieno torna indietro lungo la traiettoria
export function block(o, r) {
  if (!open(o.x, o.z)) { const x = o.lx ?? START[0], z = o.lz ?? START[1]; let k = .9; for (; k > 0; k -= .1) if (open(x + (o.x - x) * k, z + (o.z - z) * k)) break; k = Math.max(0, k); o.x = x + (o.x - x) * k; o.z = z + (o.z - z) * k }
  const i = C(o.x), j = C(o.z); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (!at(i + a, j + b)) { const x = X(i + a), z = X(j + b), dx = o.x - Math.max(x - 1, Math.min(x + 1, o.x)), dz = o.z - Math.max(z - 1, Math.min(z + 1, o.z)), d = Math.hypot(dx, dz); if (d < r && d > 1e-5) { o.x += dx / d * (r - d); o.z += dz / d * (r - d) } }
  o.lx = o.x; o.lz = o.z
}
build(0, 1)
