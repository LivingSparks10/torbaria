// Aspetti cupi: legge i modelli esportati da modelli/esporta.py e costruisce colonne, lapidi, ossa, braciere e alberi morti.
import { DataTexture, NearestFilter, InstancedBufferGeometry, BufferGeometry, BufferAttribute, InstancedBufferAttribute, DynamicDrawUsage, CylinderGeometry, BoxGeometry, IcosahedronGeometry } from 'three'
export let MATS = []
export async function loadModels(url) {
  const r = await fetch(url); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o0 = 4 + n, out = { n: {}, g: {} }; MATS = h.mats
  for (const m of h.m) { let o = o0 + m.o; const ix = new Uint16Array(b, o, m.t * 3); o += Math.ceil(m.t * 6 / 4) * 4; const mt = new Uint8Array(b, o, m.v); o += Math.ceil(m.v / 4) * 4; out[m.s][m.k] = { ...m, ix, mt, vat: new Uint8Array(b, o, m.v * m.f * 4) } }
  return out
}
// Una specie: geometria una volta sola, istanze aggiornate a ogni fotogramma
export function vatTexture(m) { const h = Math.ceil(m.v * m.f / 1024), d = new Uint8Array(1024 * h * 4); d.set(m.vat); const t = new DataTexture(d, 1024, h); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t }
export function vatGeometry(m, max) {
  const g = new InstancedBufferGeometry(), t = vatTexture(m)
  const at = n => new InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(DynamicDrawUsage), a = { iP: at(4), iA: at(4), iB: at(2) }
  g.setIndex(new BufferAttribute(m.ix, 1)); g.setAttribute('aM', new BufferAttribute(Float32Array.from(m.mt, v => v & 31), 1)); for (const k in a) g.setAttribute(k, a[k]); g.instanceCount = 0; return { g, t, a }
}
let s = 11; const rnd = () => { s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0; const t = Math.imul(s ^ s >>> 13, 61 | s); return ((t ^ t >>> 14) >>> 0) / 4294967296 }, rr = (a, b) => a + (b - a) * rnd()
const wob = (x, y, z) => { const h = Math.sin(Math.round(x * 97) * 12.9 + Math.round(y * 97) * 78.2 + Math.round(z * 97) * 37.7) * 43758.5; return h - Math.floor(h) - .5 }
export function mesh() {
  const p = [], n = [], id = []
  return {
    p, n, id, add(g, m, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, dis = 0 } = {}) { const a = g.attributes.position; if (dis) for (let i = 0; i < a.count; i++) { const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i), k = wob(X, Y, Z) * dis; a.setXYZ(i, X + k, Y + wob(Z, X, Y) * dis, Z - k) } g = g.index ? g.toNonIndexed() : g; rx && g.rotateX(rx); rz && g.rotateZ(rz); ry && g.rotateY(ry); g.translate(x, y, z); g.computeVertexNormals(); const P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < P.length; i++) { p.push(P[i]); n.push(N[i]) } for (let i = 0; i < g.attributes.position.count; i++) id.push(m); return this },
    done() { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setAttribute('aC', new BufferAttribute(new Float32Array(id.length * 3), 3)); g.ids = id; return g }
  }
}
export const cyl = (a, b, h, n, k = 1) => new CylinderGeometry(a, b, h, n, k), box = (a, b, c, k = 2) => new BoxGeometry(a, b, c, k, k, k)
export function ruins(stones, rocks, fire = true, from = 0) {   // from: posto del primo sasso, quando se ne passa uno alla volta
  const b = mesh(), M = k => MATS.indexOf(k), st = M('stone'), bo = M('bone'), me = M('metal'), ba = M('bark')
  for (const q of stones) {                                            // colonne spezzate, con capitelli caduti ai piedi
    const r = q.w * .42, H = q.h * 1.25; b.add(box(q.w * 1.1, .3, q.w * 1.1), st, { x: q.x, y: .12, z: q.z, ry: q.ry, dis: .06 }).add(cyl(r * .92, r, H, 11, 6), st, { x: q.x, y: H / 2 + .2, z: q.z, dis: .09, rz: rr(-.05, .05) }).add(cyl(r * 1.12, r * 1.05, .14, 11), st, { x: q.x, y: .34, z: q.z }).add(cyl(r * .5, r * .86, .3, 9, 2), st, { x: q.x, y: H + .28, z: q.z, dis: .16 })
    for (let i = 0; i < 3; i++) { const a = rr(0, 6.28), e = rr(.12, .26); b.add(box(e, e * .8, e * 1.2), st, { x: q.x + Math.cos(a) * q.w * .95, y: e * .3, z: q.z + Math.sin(a) * q.w * .95, ry: a, rx: a, dis: .05 }) }
  }
  rocks.forEach((q, i) => {
    i += from
    if (q.s > .5) {                                                    // lapidi inclinate
      const w = q.s * 1.15, h = q.s * 1.9, o = { x: q.x, z: q.z, ry: .785 + rr(-.5, .5), rx: rr(-.18, .1) }; b.add(box(w, h, .2), st, { ...o, y: h * .45, dis: .04 }).add(cyl(w * .5, w * .5, .2, 10).rotateX(1.5708), st, { ...o, y: h * .93, dis: .03 }).add(box(w * 1.35, .16, .46), st, { ...o, rx: 0, y: .04, dis: .04 })
      if (i % 2) b.add(cyl(.09, .1, .16, 6), bo, { x: q.x + .5, y: .1, z: q.z + .5 }).add(box(.12, .07, .1, 1), bo, { x: q.x + .56, y: .05, z: q.z + .58 })
    } else if (i % 3) for (let k = 0; k < 4; k++) { const e = q.s * rr(.35, .8); b.add(new IcosahedronGeometry(e, 0), st, { x: q.x + rr(-.4, .4), y: e * .3, z: q.z + rr(-.4, .4), rx: rr(0, 6), ry: rr(0, 6) }) }
    else for (let k = 0; k < 6; k++) b.add(cyl(.028, .035, rr(.25, .5), 4), bo, { x: q.x + rr(-.45, .45), y: .05, z: q.z + rr(-.45, .45), rz: 1.5708, ry: rr(0, 6) })
  })
  if (!fire) return b.done()
  b.add(cyl(.62, .34, .42, 9, 2), me, { y: .92, dis: .03 }).add(cyl(.68, .64, .1, 9), me, { y: 1.14 }).add(cyl(.55, .55, .06, 9), M('void'), { y: 1.17 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.add(cyl(.05, .07, 1.05, 5), me, { x: Math.cos(a) * .42, y: .5, z: Math.sin(a) * .42, rz: Math.cos(a) * .32, rx: -Math.sin(a) * .32 }) }
  for (let i = 0; i < 7; i++) { const a = i * .9; b.add(cyl(.05, .05, .42, 5), ba, { x: Math.cos(a) * .22, y: 1.24, z: Math.sin(a) * .22, rz: 1.2, ry: a }) }
  return b.done()
}
// Albero morto: tronco storto e rami che si dividono, senza foglie
export function deadTree() {
  const p = [], n = [], M = [], ring = (c, d, r, k) => { const l = Math.hypot(...d), t = d.map(v => v / l), u = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], a = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], q = Math.hypot(...a), A = a.map(v => v / q), B = [t[1] * A[2] - t[2] * A[1], t[2] * A[0] - t[0] * A[2], t[0] * A[1] - t[1] * A[0]]; return Array.from({ length: k }, (_, i) => { const w = i / k * 6.2832, x = Math.cos(w), y = Math.sin(w), N = A.map((v, j) => v * x + B[j] * y); return [c.map((v, j) => v + N[j] * r), N] }) }
  const grow = (c, d, len, r, dep) => {
    const k = r > .1 ? 6 : r > .04 ? 4 : 3, steps = dep ? 3 : 5; let a = ring(c, d, r, k); const kids = []
    for (let i = 1; i <= steps; i++) { d = [d[0] + rr(-.24, .24), d[1] + (dep ? .10 : .05), d[2] + rr(-.24, .24)]; const l = Math.hypot(...d), q = r * (1 - .82 * i / steps); c = c.map((v, j) => v + d[j] / l * len / steps); const e = ring(c, d, Math.max(.012, q), k); for (let j = 0; j < k; j++) for (const [X, Y] of [[a, j], [a, (j + 1) % k], [e, j], [a, (j + 1) % k], [e, (j + 1) % k], [e, j]]) { p.push(...X[Y][0]); n.push(...X[Y][1]) } a = e; if (dep < 2 && i > (dep ? 0 : 1)) kids.push([c, q]) }
    for (const [o, q] of kids) for (let j = 0; j < (dep ? 1 : 2); j++) { const w = rr(0, 6.28); grow(o, [Math.cos(w), rr(.25, .8), Math.sin(w)], len * rr(.34, .5), q * .72, dep + 1) }
  }
  grow([0, -.05, 0], [.12, 1, .06], 3.5, .25, 0); for (let i = 0; i < 6; i++) { const w = i * 1.05; grow([0, .16, 0], [Math.cos(w), -.22, Math.sin(w)], .85, .11, 3) }
  const N = p.length / 3, g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setAttribute('aC', new BufferAttribute(new Float32Array(N * 4), 4)); g.setAttribute('aQ', new BufferAttribute(new Float32Array(N * 4), 4)); return g
}
