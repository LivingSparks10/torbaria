// Costruttore di corpi: da poche corporature e parti semplici nasce ogni specie, con le stesse 17 pose dei modelli cupi
// (0 fermo, 1-8 passo, 9-16 colpo). Le parti si scrivono nella posa di riposo; ogni osso ruota attorno al suo perno.
import { Matrix4, Euler, Quaternion, Vector3 } from 'three'
const P = Math.PI, S = Math.sin, C = Math.cos
const FR = [{ i: 0, up: 0, dn: 0, w: null }]
for (let i = 0; i < 8; i++) FR.push({ i: 0, up: 0, dn: 0, w: i / 8 * 2 * P })
const UP = [.15, .5, .8, .95, 1, .8, 0, 0], DN = [0, 0, 0, 0, 0, .25, 1, .5]                             // il colpo parte quando e.at passa .66
for (let i = 0; i < 8; i++) FR.push({ i: i + 1, up: UP[i], dn: DN[i], w: null })

// ---- Forme: vertici condivisi dove la superficie è curva, separati sugli spigoli
export function clay() {
  const p = [], ix = [], mt = [], bn = [], v = new Vector3(), e = new Euler(), q = new Quaternion()
  const put = (bone, m, vs, tris, { c = [0, 0, 0], rx = 0, ry = 0, rz = 0 } = {}) => { const o = p.length / 3; q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); for (const a of vs) { v.set(...a).applyQuaternion(q); p.push(v.x + c[0], v.y + c[1], v.z + c[2]); mt.push(m); bn.push(bone) } for (const t of tris) ix.push(o + t[0], o + t[1], o + t[2]) }
  const b = {
    p, ix, mt, bn,
    ball(bone, m, c, r, { seg = 6, rows = 4, ...o } = {}) {
      const [a, h, d] = Array.isArray(r) ? r : [r, r, r], vs = [[0, h, 0]], t = []
      for (let j = 1; j < rows; j++) for (let i = 0; i < seg; i++) { const u = j / rows * P, w = (i + j * .5) / seg * 2 * P; vs.push([S(u) * S(w) * a, C(u) * h, S(u) * C(w) * d]) } vs.push([0, -h, 0]); const L = vs.length - 1
      for (let i = 0; i < seg; i++) { const n = (i + 1) % seg; t.push([0, 1 + i, 1 + n], [L, L - seg + n, L - seg + i]); for (let j = 0; j < rows - 2; j++) { const a0 = 1 + j * seg, b0 = a0 + seg; t.push([a0 + i, b0 + i, a0 + n], [a0 + n, b0 + i, b0 + n]) } }
      put(bone, m, vs, t, { c, ...o }); return b
    },
    box(bone, m, c, [w, h, d], { taper = 1, ...o } = {}) {
      const vs = [], t = [], f = (n, u, k) => { const s = vs.length, at = (a, e) => { const q = [0, 1, 2].map(i => n[i] + u[i] * a + k[i] * e), g = q[1] > 0 ? taper : 1; return [q[0] * w / 2 * g, q[1] * h / 2, q[2] * d / 2 * g] }; vs.push(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)); t.push([s, s + 1, s + 2], [s, s + 2, s + 3]) }
      f([0, 0, 1], [1, 0, 0], [0, 1, 0]); f([0, 0, -1], [-1, 0, 0], [0, 1, 0]); f([1, 0, 0], [0, 0, -1], [0, 1, 0]); f([-1, 0, 0], [0, 0, 1], [0, 1, 0]); f([0, 1, 0], [1, 0, 0], [0, 0, -1]); f([0, -1, 0], [1, 0, 0], [0, 0, 1])
      put(bone, m, vs, t, { c, ...o }); return b
    },
    // Tubo lungo una linea spezzata; raggio 0 = punta
    tube(bone, m, pts, r, n = 5) {
      const vs = [], t = [], R = pts.map((_, i) => Array.isArray(r) ? r[i] : r), d = new Vector3(), a = new Vector3(), c = new Vector3()
      pts.forEach((q, i) => { const u = pts[Math.max(0, i - 1)], w = pts[Math.min(pts.length - 1, i + 1)]; d.set(w[0] - u[0], w[1] - u[1], w[2] - u[2]).normalize(); a.set(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(); c.crossVectors(d, a); for (let k = 0; k < n; k++) { const g = k / n * 2 * P, x = C(g) * Math.max(.004, R[i]), y = S(g) * Math.max(.004, R[i]); vs.push([q[0] + a.x * x + c.x * y, q[1] + a.y * x + c.y * y, q[2] + a.z * x + c.z * y]) } })
      for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const o = i * n, l = (k + 1) % n; t.push([o + k, o + l, o + n + k], [o + l, o + n + l, o + n + k]) }
      for (const [i, f] of [[0, 1], [pts.length - 1, 0]]) if (R[i] > .02) { const s = vs.length; vs.push(pts[i]); for (let k = 0; k < n; k++) { const l = (k + 1) % n, o = i * n; t.push(f ? [s, o + l, o + k] : [s, o + k, o + l]) } }
      put(bone, m, vs, t); return b
    },
    // Lamina piatta (ali, foglie, pinne): un ventaglio di punti
    fin(bone, m, pts) { put(bone, m, pts, pts.slice(2).map((_, i) => [0, i + 1, i + 2])); return b }
  }
  return b
}

// ---- Corporature: ossa [genitore, perno] e posa per fotogramma. o = proporzioni della specie
const RIG = {
  // Bipede e bruto: stesse ossa, proporzioni diverse. cast: come annuncia il colpo
  bipede(o) {
    const { hip = .55, sh = 1.15, sw = .3, lx = .14, hd = 1.28, el = .8, sway = .85 } = o
    return {
      ossa: { corpo: [null, 0, hip, 0], testa: ['corpo', 0, hd, 0], bS: ['corpo', sw, sh, 0], bD: ['corpo', -sw, sh, 0], aS: ['bS', sw + .04, el, 0], aD: ['bD', -sw - .04, el, 0], gS: [null, lx, hip, 0], gD: [null, -lx, hip, 0] },
      posa({ up, dn, w }) {
        const s = w === null ? 0 : S(w), r = o.lean || 0, k = o.cast, both = k !== 'lancio', c = k === 'croce'
        return {
          corpo: { rx: r - .25 * up + .5 * dn, ry: k === 'lancio' ? .5 * up - .5 * dn : 0, rz: s * .06, y: Math.abs(s) * .05 - .1 * dn, z: .1 * dn }, testa: { rx: -r * .6 + .15 * up, ry: -s * .08 },
          bD: c ? { rx: -.6 * up - .3 * dn, rz: -1.7 * up - .6 * dn } : { rx: s * .55 - 2.6 * up - 1 * dn }, bS: c ? { rx: -.6 * up - .3 * dn, rz: 1.7 * up + .6 * dn } : both ? { rx: -s * .55 - 2.6 * up - 1 * dn } : { rx: -s * .55 - .5 * up },
          aS: { rx: -.25 - .3 * up * !c }, aD: { rx: -.25 - .3 * up * !c }, gS: { rx: s * sway }, gD: { rx: -s * sway }
        }
      }
    }
  },
  quadrupede(o) {
    const { h = .6, nk = [0, .8, .45], tl = [0, .75, -.5], fz = .32, bz = -.34, lx = .17, sway = .7 } = o
    return {
      ossa: { corpo: [null, 0, h, 0], testa: ['corpo', ...nk], coda: ['corpo', ...tl], z1: [null, lx, h, fz], z2: [null, -lx, h, fz], z3: [null, lx, h, bz], z4: [null, -lx, h, bz] },
      posa({ up, dn, w }) { const s = w === null ? 0 : S(w), z = -.22 * up + .3 * dn, l = { rx: s * sway + .5 * up - .8 * dn, z }, m = { rx: -s * sway + .5 * up - .8 * dn, z }; return { corpo: { y: Math.abs(s) * .06 - .14 * up, z, rx: .12 * up - .12 * dn }, testa: { rx: s * .08 + .55 * up - .35 * dn }, coda: { rx: -.5 * up + .3 * dn, ry: s * .4 }, z1: l, z2: m, z3: { ...m, rx: -s * sway - .3 * up + .6 * dn }, z4: { ...l, rx: s * sway - .3 * up + .6 * dn } } }
    }
  },
  // Strisciante: catena di anelli da davanti (s0) a dietro
  strisciante(o) {
    const { n = 6, step = .3, h = .25, wave = .16, rear = .55 } = o, ossa = {}; for (let i = 0; i < n; i++) ossa['s' + i] = [null, 0, h, o.front - i * step]
    return { ossa, posa({ up, dn, w }) { const r = {}; for (let i = 0; i < n; i++) { const a = (w ?? 0) - i * 1.05, k = Math.max(0, 1 - i / 3.2); r['s' + i] = { x: S(a) * wave * (.5 + i / n), ry: -C(a) * wave * 1.6, y: rear * up * k * k * 1.6 - .04 * dn, z: (-.3 * up + .55 * dn) * k, rx: (-.55 * up + .35 * dn) * k } } return r } }
  },
  volante(o) {
    const { h = 1.2, wx = .12, wz = 0, beat = .95, nk = [0, h + .05, .25] } = o
    return { sempre: 1, ossa: { corpo: [null, 0, h, 0], testa: ['corpo', ...nk], aS: ['corpo', wx, h + .08, wz], aD: ['corpo', -wx, h + .08, wz], coda: ['corpo', 0, h, -.25] }, posa({ up, dn, w }) { const s = w === null ? .2 : S(w), z = s * beat * (1 - dn) + .7 * up - .5 * dn; return { corpo: { y: -s * .08 + .3 * up - .35 * dn, z: -.15 * up + .35 * dn, rx: -.45 * up + .5 * dn }, testa: { rx: .25 * up }, aS: { rz: z, ry: -.3 * dn }, aD: { rz: -z, ry: .3 * dn }, coda: { rx: .3 * s } } } }
  },
  // Ragno: sei od otto zampe piegate, le prime si alzano
  ragno(o) {
    const { h = .42, legs = 6, lx = .2, span = .5 } = o, ossa = { corpo: [null, 0, h, 0], addome: ['corpo', 0, h, -.2], testa: ['corpo', 0, h, .25] }, k = legs / 2
    for (let i = 0; i < k; i++) for (const q of [1, -1]) ossa['z' + i + (q > 0 ? 'S' : 'D')] = [null, lx * q, h, span * (1 - 2 * i / (k - 1)) * .5]
    return { ossa, posa({ up, dn, w }) { const r = { corpo: { y: .1 * up - .1 * dn, rx: -.4 * up + .25 * dn, z: .2 * dn }, addome: { rx: .35 * up }, testa: { rx: 0 } }; for (let i = 0; i < k; i++) for (const q of [1, -1]) { const s = w === null ? 0 : S(w + (i % 2 ? P : 0) + (q > 0 ? P : 0)), l = w === null ? 0 : Math.max(0, C(w + (i % 2 ? P : 0) + (q > 0 ? P : 0))), f = i === 0 ? 1 : 0; r['z' + i + (q > 0 ? 'S' : 'D')] = { ry: s * .35 * q, rz: (l * .3 + f * (.7 * up - .1 * dn)) * q, rx: f * (-.9 * up + .3 * dn), z: .2 * dn * f } } return r } }
  },
  // Fluttuante: niente gambe, un anello che gira (corona) e braccia che si aprono
  fluttuante(o) {
    const { h = 1, sh = h + .3, sw = .25, hd = h + .45 } = o
    return { sempre: 1, ossa: { corpo: [null, 0, h, 0], testa: ['corpo', 0, hd, 0], bS: ['corpo', sw, sh, 0], bD: ['corpo', -sw, sh, 0], orlo: ['corpo', 0, h - .2, 0], corona: ['corpo', 0, h, 0] }, posa({ up, dn, w }) { const a = w ?? 0, s = S(a); return { corpo: { y: s * .07 + .22 * up - .18 * dn, rx: .08 - .2 * up + .3 * dn }, testa: { rx: .1 * s + .2 * up }, bS: { rz: 1.5 * up + .5 * dn + s * .08, rx: -.4 * up - 1.2 * dn }, bD: { rz: -1.5 * up - .5 * dn - s * .08, rx: -.4 * up - 1.2 * dn }, orlo: { rx: -.12 * s - .2 * dn, sx: 1 + .06 * s, sz: 1 + .06 * s }, corona: { ry: a, sx: 1 + .5 * up, sz: 1 + .5 * up } } } }
  },
  // Ammasso: respira, si gonfia e ricade
  ammasso(o) {
    const { h = .5, jaw = [0, .5, .3] } = o
    return { ossa: { corpo: [null, 0, 0, 0], bocca: ['corpo', ...jaw], bS: ['corpo', o.sw || .5, o.sh || h, 0], bD: ['corpo', -(o.sw || .5), o.sh || h, 0] }, posa({ up, dn, w }) { const s = w === null ? 0 : S(w), q = 1 + .1 * s + .28 * up - .32 * dn; return { corpo: { sy: q, sx: 1.04 - .08 * s - .12 * up + .22 * dn, sz: 1.04 - .08 * s - .12 * up + .22 * dn, z: .1 * s + .15 * dn }, bocca: { rx: .75 * up + .1 * s }, bS: { rx: -s * .5 - 2 * up - .8 * dn }, bD: { rx: s * .5 - 2 * up - .8 * dn } } } }
  }
}
RIG.bruto = o => RIG.bipede({ sw: .55, sh: 1.35, hip: .5, lx: .24, hd: 1.5, el: .85, sway: .6, ...o })

const NORM = ['bark', 'root', 'leather', 'cloth', 'fur', 'skin', 'bone', 'stone', 'robe', 'gown', 'tabard', 'hair', 'wood', 'sock', 'void', 'string']
// Ogni colore della specie prende un posto nella tavolozza dello shader: metalli e luci hanno i loro
export function slots(pal) { const n = [0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 13, 14], m = [6, 7, 12], e = [19, 20, 21], out = {}; for (const k in pal) { const d = pal[k][1]; out[k] = d.startsWith('e_') ? e.shift() : NORM.includes(d) ? n.shift() : m.shift() } return out }

const oct = v => { const l = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) || 1; let x = v[0] / l, y = v[1] / l; if (v[2] < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), b = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = b } const q = a => Math.max(0, Math.min(15, Math.round((a * .5 + .5) * 15))); return q(x) | q(y) << 4 }
// Restituisce un modello con la stessa forma di quelli letti da modelli.bin
export function bake(id, { rig, o = {}, pal, parts }) {
  const R = RIG[rig]({ ...o }), b = clay(), sl = slots(pal), names = Object.keys(R.ossa), kit = { pair: f => { f(1); f(-1); return kit } }
  for (const k of ['ball', 'box', 'tube', 'fin']) kit[k] = (bone, m, ...a) => { if (!R.ossa[bone] || sl[m] === undefined) throw Error(`${id}: ${bone}/${m}`); b[k](names.indexOf(bone), sl[m], ...a); return kit }
  parts(kit)
  const n = b.p.length / 3, F = FR.length, all = new Float32Array(n * F * 3), M = names.map(() => new Matrix4()), t = new Matrix4(), q = new Quaternion(), e = new Euler(), c = new Vector3(), s = new Vector3(), v = new Vector3(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  FR.forEach((fr, f) => {
    const pose = R.posa(fr); names.forEach((k, i) => { const [par, x, y, z] = R.ossa[k], a = pose[k] || {}; M[i].compose(c.set(x + (a.x || 0), y + (a.y || 0), z + (a.z || 0)), q.setFromEuler(e.set(a.rx || 0, a.ry || 0, a.rz || 0, 'YXZ')), s.set(a.sx ?? 1, a.sy ?? 1, a.sz ?? 1)).multiply(t.makeTranslation(-x, -y, -z)); if (par) M[i].premultiply(M[names.indexOf(par)]) })
    for (let i = 0; i < n; i++) { v.set(b.p[i * 3], b.p[i * 3 + 1], b.p[i * 3 + 2]).applyMatrix4(M[b.bn[i]]); const at = (f * n + i) * 3; for (let j = 0; j < 3; j++) { const w = all[at + j] = v.getComponent(j); if (w < lo[j]) lo[j] = w; if (w > hi[j]) hi[j] = w } }
  })
  const d = hi.map((h, j) => Math.max(.01, h - lo[j])), vat = new Uint8Array(n * F * 4), N = new Float32Array(n * 3), ix = b.ix
  for (let f = 0; f < F; f++) {
    N.fill(0); const o = f * n * 3
    for (let k = 0; k < ix.length; k += 3) { const [A, B, D] = [ix[k] * 3, ix[k + 1] * 3, ix[k + 2] * 3], ux = all[o + B] - all[o + A], uy = all[o + B + 1] - all[o + A + 1], uz = all[o + B + 2] - all[o + A + 2], wx = all[o + D] - all[o + A], wy = all[o + D + 1] - all[o + A + 1], wz = all[o + D + 2] - all[o + A + 2], X = uy * wz - uz * wy, Y = uz * wx - ux * wz, Z = ux * wy - uy * wx; for (const q of [A, B, D]) { N[q] += X; N[q + 1] += Y; N[q + 2] += Z } }
    for (let i = 0; i < n; i++) { const a = (f * n + i) * 4; for (let j = 0; j < 3; j++) vat[a + j] = Math.round((all[o + i * 3 + j] - lo[j]) / d[j] * 255); vat[a + 3] = oct([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]) }
  }
  return { k: id, v: n, t: ix.length / 3, f: F, lo, d, ix: new Uint16Array(ix), mt: new Uint8Array(b.mt), vat, sl, sempre: !!R.sempre, tall: hi[1] }
}
