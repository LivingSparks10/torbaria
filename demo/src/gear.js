// Oggetti addosso all'eroe: una sola descrizione 3D per arma, elmo e petto, montata sia sui modelli semplici sia su quelli cupi.
// Le forme ricalcano i disegni di sprites.js. Assi: arma = impugnatura, Y lungo il manico, X verso il filo; elmo e petto = Y in alto, Z davanti.
import { BufferGeometry, BufferAttribute, BoxGeometry, CylinderGeometry, IcosahedronGeometry, Matrix4, Vector3, Quaternion } from 'three'
import { MATC } from './icons.js'
const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g }
const box = (m, w, h, d, x = 0, y = 0, z = 0, rz = 0, rx = 0) => ({ m, g: flat(new BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z)) })
const cyl = (m, a, b, h, n, x = 0, y = 0, z = 0, { sx = 1, sz = 1, rx = 0, rz = 0, open = false } = {}) => ({ m, g: flat(new CylinderGeometry(a, b, h, n, 1, open).scale(sx, 1, sz).rotateX(rx).rotateZ(rz).translate(x, y, z)) })
const ball = (m, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => ({ m, g: flat(new IcosahedronGeometry(r, 0).scale(sx, sy, sz).translate(x, y, z)) })
const up = new Vector3(0, 1, 0)
const rod = (m, p, a, b = a, n = 5) => p.slice(1).map((q, i) => { const u = new Vector3(...p[i], 0), v = new Vector3(...q, 0), d = v.clone().sub(u), l = d.length(), k = p.length - 1; const g = new CylinderGeometry(a + (b - a) * (i + 1) / k, a + (b - a) * i / k, l * 1.06, n); g.applyQuaternion(new Quaternion().setFromUnitVectors(up, d.normalize())); const c = u.add(v).multiplyScalar(.5); return { m, g: flat(g.translate(c.x, c.y, c.z)) } })
function plate(m, p, th, z = 0) {                                       // lastra: poligono stellato con spessore
  let A = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; A += a[0] * b[1] - a[1] * b[0] }); if (A < 0) p = [...p].reverse()
  const c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]), o = [], t = th / 2
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; o.push(...c, z + t, ...a, z + t, ...b, z + t, ...c, z - t, ...b, z - t, ...a, z - t, ...a, z - t, ...b, z - t, ...b, z + t, ...a, z - t, ...b, z + t, ...a, z + t) })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(o), 3)); g.computeVertexNormals(); return { m, g, p, th, z }
}
const flip = p => p.map(([x, y]) => [-x, y])
const AXE = [[.0, .52], [.13, .50], [.33, .28], [.38, .60], [.33, .92], [.13, .76], [.0, .74]], TWIN = [[.0, .54], [.12, .52], [.27, .36], [.31, .60], [.27, .84], [.12, .72], [.0, .70]]
const HORNS = [1, -1]
const WEAR = {
  'Willow Bow': () => [...rod('wood', [[-.3, .78], [-.15, .6], [0, .3], [.02, 0], [0, -.3], [-.15, -.58], [-.3, -.74]], .024), box('leather', .06, .16, .06, .01)],
  'Yew Bow': () => [...rod('darkwood', [[-.3, .78], [-.12, .6], [.05, .3], [.04, 0], [.05, -.3], [-.12, -.58], [-.3, -.74]], .038), box('leather', .1, .22, .09, .04), ball('bone', .055, -.3, .8), ball('bone', .055, -.3, -.76)],
  'Recurve Bow': () => [...rod('wood', [[-.14, .98], [-.3, .78], [-.1, .52], [.08, .24], [-.02, 0], [.08, -.24], [-.1, -.5], [-.3, -.74], [-.14, -.94]], .032), ...rod('gold', [[-.12, 1], [-.3, .78]], .045), ...rod('gold', [[-.12, -.96], [-.3, -.74]], .045), box('leather', .09, .16, .08)],
  'Woodland Axe': () => [...rod('wood', [[0, -.42], [0, .86]], .028, .024), box('leather', .07, .14, .07, 0, -.34), plate('steel', AXE, .055), box('steel', .11, .14, .08, -.04, .63)],
  'Twin Hatchet': () => [...rod('wood', [[0, -.42], [0, .88]], .028, .024), box('leather', .07, .2, .07, 0, -.32), plate('steel', TWIN, .055), plate('steel', flip(TWIN), .055), cyl('steel', .002, .035, .2, 5, 0, .98)],
  'Log Cleaver': () => [...rod('darkwood', [[0, -.42], [0, .4]], .036), plate('steel', [[-.06, .3], [.30, .22], [.42, .88], [.02, 1.0]], .07), box('void', .07, .08, .08, .3, .8), box('gold', .16, .07, .1, .02, .3)],
  'Worn Spade': () => [...rod('wood', [[0, -1.1], [0, .62]], .022), box('wood', .2, .045, .045, 0, -1.1), plate('steel', [[-.12, .56], [.12, .56], [.14, .78], [.08, .98], [0, 1.06], [-.08, .98], [-.14, .78]], .04)],
  'Gravedigger’s Shovel': () => [...rod('darkwood', [[0, -1.1], [0, .58]], .03), box('darkwood', .24, .05, .05, 0, -1.1), plate('steel', [[-.17, .54], [.17, .54], [.18, .96], [.08, 1.06], [-.08, 1.06], [-.18, .96]], .05), box('gold', .36, .06, .08, 0, .57)],
  'Bone Shovel': () => [...rod('bone', [[0, -1.08], [0, .6]], .03), ball('bone', .06, -.05, -1.1), ball('bone', .06, .05, -1.1), ball('bone', .2, 0, .8, .95, 1.1, .5), box('void', .07, .08, .24, -.075, .84), box('void', .07, .08, .24, .075, .84), box('bone', .2, .12, .08, 0, .6)],
  'Bell Hammer': () => [...rod('wood', [[0, -.26], [0, .66]], .026), box('steel', .46, .23, .23, 0, .64), box('gold', .06, .26, .26, -.14, .64), box('gold', .06, .26, .26, .14, .64)],
  'Bronze Maul': () => [...rod('darkwood', [[0, -.28], [0, .6]], .034), box('gold', .56, .32, .32, 0, .66), box('steel', .06, .35, .35, -.2, .66), box('steel', .06, .35, .35, .2, .66), ball('red', .09, 0, .66, .16)],
  'Bell Clapper': () => [...rod('steel', [[0, -.26], [0, .55]], .024, .036), ball('gold', .19, 0, .68), cyl('gold', .06, .06, .05, 7, 0, -.3), cyl('steel', .12, .12, .05, 7, 0, .5)],
  'Crooked Staff': () => [...rod('wood', [[0, -.95], [.03, -.3], [-.02, .3], [0, .62], [.07, .82], [.2, .84], [.25, .72], [.18, .6]], .026), ball('ice', .085, .11, .7)],
  'Alder Wand': () => [...rod('darkwood', [[0, -.95], [0, .5]], .032), ...rod('darkwood', [[0, .5], [-.13, .66], [-.1, .9]], .028, .01), ...rod('darkwood', [[0, .5], [.14, .66], [.11, .88]], .028, .01), ball('ice', .1, 0, .73), cyl('gold', .055, .055, .06, 6, 0, .4)],
  'Lightning-Struck Branch': () => [...rod('darkwood', [[.02, -.95], [-.04, -.4], [.05, .1], [-.02, .5], [.05, .98]], .04, .012), ...rod('darkwood', [[-.02, .46], [.2, .76]], .026, .006), ...rod('darkwood', [[.04, .2], [-.18, .5]], .026, .006), ...rod('ice', [[-.01, -.38], [.07, .1], [.02, .5], [.08, .9]], .022, .008)],
  'Wicker Hood': () => [cyl('straw', .03, .185, .24, 9, 0, .11, -.02), cyl('straw', .175, .16, .2, 9, 0, -.05, -.045, { open: true }), box('void', .15, .13, .02, 0, 0, .12), cyl('wood', .19, .19, .03, 9, 0, .03, -.015), box('ice', .025, .022, .02, -.036, .015, .13), box('ice', .025, .022, .02, .036, .015, .13)],
  'Bark Helm': () => [cyl('wood', .085, .142, .15, 8, 0, .1, 0), cyl('wood', .142, .135, .17, 8, 0, -.05, 0), box('void', .2, .04, .04, 0, .015, .118), box('steel', .032, .28, .03, 0, .02, .142), cyl('steel', .15, .15, .035, 8, 0, .06, 0), ...HORNS.map(q => cyl('bone', .004, .034, .22, 5, q * .19, .16, 0, { rz: -q * .75 }))],
  'Mud Mask': () => [box('clay', .21, .15, .05, 0, .05, .11), box('clay', .16, .12, .05, 0, -.075, .1), cyl('leather', .1, .135, .15, 8, 0, .1, -.015), cyl('leather', .138, .138, .035, 8, 0, .02, -.005), ...HORNS.map(q => box('void', .058, .042, .02, q * .052, .045, .135)), box('void', .07, .026, .02, 0, -.075, .128), ...HORNS.map(q => box('red', .018, .06, .015, q * .075, -.02, .137))],
  'Crown of Mist': () => [cyl('gold', .148, .13, .07, 8, 0, .1, 0, { open: true }), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * 6.283; return cyl('gold', .002, .036, i % 3 ? .13 : .2, 4, Math.sin(a) * .135, .19, Math.cos(a) * .135) }), ball('ice', .036, 0, .1, .145), ball('ice', .026, .13, .1, .05), ball('ice', .026, -.13, .1, .05), cyl('leather', .06, .125, .1, 7, 0, .12, 0)],
  'Felt Jerkin': () => [cyl('leather', .24, .2, .36, 9, 0, -.12, 0, { sz: .72 }), cyl('darkwood', .13, .19, .08, 9, 0, .07, 0, { sz: .8 }), box('string', .02, .28, .02, 0, -.1, .172), box('string', .1, .018, .02, 0, -.03, .174, .4), box('string', .1, .018, .02, 0, -.13, .172, -.4), cyl('darkwood', .212, .212, .05, 9, 0, -.28, 0, { sz: .74 })],
  'Rush Vest': () => [...[0, 1, 2, 3].map(i => cyl(i % 2 ? 'green' : 'straw', .25 - i * .012, .235 - i * .012, .088, 9, 0, .02 - i * .09, 0, { sz: .74 })), box('wood', .32, .04, .3, 0, .075, 0), ...HORNS.map(q => box('straw', .09, .13, .24, q * .25, .03, 0, -q * .4))],
  'Peat Plate': () => [cyl('steel', .27, .2, .36, 8, 0, -.12, 0, { sz: .76 }), box('gold', .035, .3, .03, 0, -.1, .195), cyl('gold', .216, .216, .05, 8, 0, -.28, 0, { sz: .78 }), ...HORNS.map(q => ball('steel', .14, q * .28, .06, 0, 1, .8, 1)), ...HORNS.map(q => cyl('gold', .145, .145, .03, 7, q * .285, .02, 0, { rz: q * .5 }))],
  'Skin of the Lake': () => [cyl('blue', .255, .2, .36, 9, 0, -.12, 0, { sz: .74 }), cyl('gold', .216, .216, .05, 9, 0, -.28, 0, { sz: .78 }), ...[[-.09, 0], [.09, 0], [0, -.09], [-.09, -.18], [.09, -.18]].map(([x, y]) => box('ice', .055, .055, .03, x, y, .18, .785)), ...HORNS.map(q => plate('ice', [[q * .2, .02], [q * .42, .2], [q * .3, -.06]], .05))],
}
const RIM = [null, 'trim', 'trim', 'trim'], cache = new Map()
// Pezzi di un oggetto. Dalla rarità Magic in su un bordo del suo colore, visibile anche da lontano
export function pieces(slot, name, r) {
  const k = `${slot}|${name}|${r}`; if (cache.has(k)) return cache.get(k); const o = (WEAR[name] || WEAR[slot === 'testa' ? 'Bark Helm' : 'Felt Jerkin'])()
  if (RIM[r]) {
    if (slot === 'arma') { const f = o.filter(q => q.p); for (const q of f) { const c = q.p.reduce((s, v) => [s[0] + v[0] / q.p.length, s[1] + v[1] / q.p.length], [0, 0]); o.push(plate('trim', q.p.map(v => { const x = v[0] - c[0], y = v[1] - c[1], l = Math.hypot(x, y) || 1; return [c[0] + x + x / l * .045, c[1] + y + y / l * .045] }), q.th * .45, q.z)) } o.push(cyl('trim', .06, .06, .06, 6, name.includes('Bow') ? .02 : 0, .16), cyl('trim', .06, .06, .06, 6, name.includes('Bow') ? .02 : 0, -.16)); if (!f.length) o.push(cyl('trim', .07, .07, .05, 6, 0, .38)) }
    else if (slot === 'testa') o.push(cyl('trim', .162, .162, .032, 8, 0, .085, 0, { open: true }), ball('trim', .04, 0, .09, .155))
    else o.push(cyl('trim', .225, .225, .045, 9, 0, -.235, 0, { sz: .8, open: true }), ...HORNS.map(q => ball('trim', .05, q * .2, .09, .1)))
  }
  cache.set(k, o); return o
}
const TRIM = [0x9a96a0, 0x6fb0ff, 0xffcf3f, 0xff7a22, 0x8fe8ff], X = new Vector3(), Y = new Vector3(), Z = new Vector3()
// Dove si monta sui modelli semplici: mano, testa e petto di ogni classe
const TOYW = { falconiera: [-.4, .8, .335, .85, [-.39, .72, .08]], boscaiolo: [-.5, .74, .08, 1.3, [-.5, .74, .08]], becchino: [-.4, 1.16, .08, 1, [-.4, .74, .08]], campanaro: [-.43, .74, .08, 1.5, [-.43, .74, .08]], fattucchiera: [-.4, 1.1, .08, 1.05, [-.39, .74, .08]] }, WIDE = { boscaiolo: 1.32, campanaro: 1.12 }
export function toyWear(b, id, set) {
  const put = (slot, M, o) => { const it = set[slot]; if (it) for (const { m, g } of pieces(slot, it.n, it.r)) b.add(g.clone().applyMatrix4(M), m === 'trim' ? TRIM[it.r] : MATC[m], { ...o, e: m === 'ice' || m === 'amber' || (m === 'trim' && it.r !== 2) ? .8 : 0 }) }
  const [x, y, z, s, pv] = TOYW[id], w = WIDE[id] || 1
  put('arma', new Matrix4().makeBasis(X.set(0, 0, s), Y.set(0, s, 0), Z.set(-s, 0, 0)).setPosition(x, y, z), { part: 6, pv }); put('testa', new Matrix4().makeScale(1.7, 1.6, 1.7).setPosition(0, 1.42, 0), { part: 5 }); put('petto', new Matrix4().makeScale(1.62 * w, 1.5, 1.72).setPosition(0, 1.1, 0), {})
  return b
}
const DARKM = { steel: 'edge', wood: 'wood', darkwood: 'root', leather: 'leather', gold: 'gold', bone: 'bone', linen: 'string', string: 'string', cloth: 'cloth', straw: 'string', clay: 'leather', green: 'root', blue: 'tabard', ice: 'e_magic', amber: 'e_lamp', red: 'gown', void: 'void' }, DTRIM = ['metal', 'e_magic', 'gold', 'e_lamp']
const oct = (x, y, z) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; z /= s; if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), b = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = b } const q = v => Math.max(0, Math.min(15, Math.round((v * .5 + .5) * 15))); return q(x) | q(y) << 4 }
// Modello cupo vestito: toglie il copricapo di partenza se c'è un elmo, aggiunge i pezzi seguendo mano, testa e petto in ogni fotogramma
export function darkWear(m, set, mats) {
  const F = m.f, keep = new Int32Array(m.v).fill(-1), ix = [], mt = []; let nv = 0
  for (let i = 0; i < m.v; i++) if (!(set.testa && m.mt[i] >> 5 === 1)) { keep[i] = nv++; mt.push(m.mt[i] & 31) }
  for (let i = 0; i < m.ix.length; i += 3) { const a = keep[m.ix[i]], b = keep[m.ix[i + 1]], c = keep[m.ix[i + 2]]; if (a >= 0 && b >= 0 && c >= 0) ix.push(a, b, c) }
  const add = []; for (const [slot, mk] of [['arma', 'w'], ['testa', 'h'], ['petto', 'c']]) if (set[slot]) for (const q of pieces(slot, set[slot].n, set[slot].r)) add.push([m.mk[mk], q.g.attributes.position.array, q.g.attributes.normal.array, mats.indexOf(q.m === 'trim' ? DTRIM[set[slot].r] : DARKM[q.m])])
  let v = nv; for (const a of add) { const n = a[1].length / 3; for (let i = 0; i < n; i++) { ix.push(v + i); mt.push(a[3]) } v += n }
  const P = new Float32Array(v * F * 3), N = new Uint8Array(v * F), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (let f = 0; f < F; f++) {
    for (let i = 0; i < m.v; i++) { const k = keep[i]; if (k < 0) continue; const s = (f * m.v + i) * 4, o = (f * v + k); for (let j = 0; j < 3; j++) P[o * 3 + j] = m.lo[j] + m.vat[s + j] / 255 * m.d[j]; N[o] = m.vat[s + 3] }
    let k = nv; for (const [mk, p, n] of add) { const a = mk[f]; for (let i = 0; i < p.length; i += 3, k++) { const o = f * v + k, nn = [0, 0, 0]; for (let j = 0; j < 3; j++) { P[o * 3 + j] = a[j] + a[3 + j] * p[i] + a[6 + j] * p[i + 1] + a[9 + j] * p[i + 2]; nn[j] = a[3 + j] * n[i] + a[6 + j] * n[i + 1] + a[9 + j] * n[i + 2] } N[o] = oct(...nn) } }
  }
  for (let i = 0; i < P.length; i++) { const j = i % 3; if (P[i] < lo[j]) lo[j] = P[i]; if (P[i] > hi[j]) hi[j] = P[i] }
  const d = hi.map((h, j) => h - lo[j]), vat = new Uint8Array(v * F * 4); for (let i = 0; i < v * F; i++) { for (let j = 0; j < 3; j++) vat[i * 4 + j] = Math.round((P[i * 3 + j] - lo[j]) / d[j] * 255); vat[i * 4 + 3] = N[i] }
  return { ...m, v, ix: new Uint16Array(ix), mt: new Uint8Array(mt), vat, lo, d }
}
