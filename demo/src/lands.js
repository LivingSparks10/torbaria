// Le mappe all'aperto. La terra 0 è la superficie continua col villaggio al centro (wild.js); qui ci sono le terre 1-4, in fondo alle loro strade. Solo numeri, niente grafica: la stessa terra e lo stesso seme danno sempre la stessa mappa.
// Ogni mappa è un campo di 100x100 unità, letto ogni mezza unità: orlo (dentro > 0), distanza dal sentiero, liquido (> 0 bagnato), lastricato.
import { grid } from './grid.js'
import { wild } from './wild.js'
export const SPAN = 100, F = 200, HALF = SPAN / 2
export const INFO = [
  { n: 'Autumn Woods', dir: 'East', dg: 'The Paved Crypt', door: 'The mausoleum', quiet: 'Quiet the woods', a: 0 },
  { n: 'Drowned Moor', dir: 'North', dg: 'The Sunken Chapel', door: 'The chapel', quiet: 'Still the moor', a: 90 },
  { n: 'Ember Quarry', dir: 'South', dg: 'The Cold Kilns', door: 'The kiln gate', quiet: 'Clear the quarry', a: 270 },
  { n: 'Bone Flats', dir: 'West', dg: 'The Long Ossuary', door: 'The jaw', quiet: 'Settle the flats', a: 180 },
  { n: 'Pale Hollow', dir: 'North-west', dg: 'The Hushed Galleries', door: 'The ice gate', quiet: 'Calm the hollow', a: 135 }]
export const LIQ = ['water', 'water', 'lava', 'brine', 'ice'], HOME = 0
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
// Direzioni come si vedono sullo schermo: 0 destra, 90 in alto
export const toward = deg => { const a = deg * Math.PI / 180, u = Math.cos(a), v = Math.sin(a); return [(u - v) * Math.SQRT1_2, (-u - v) * Math.SQRT1_2] }
export const smooth = pts => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const p = k => pts[Math.max(0, Math.min(pts.length - 1, k))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([f(0), f(1)]) } } o.push(pts.at(-1)); return o }
export const seg = (x, z, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(x - a[0] - u * t, z - a[1] - v * t) }
export function noise(R) { const g = Float32Array.from({ length: 4096 }, R); return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (p, q) => g[(q & 63) * 64 + (p & 63)]; return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v } }

// Legge un campo tra le caselle
export const getter = (a, F, H) => (x, z) => { const u = Math.max(0, Math.min(F - 1.001, (x + H) * 2 - .5)), v = Math.max(0, Math.min(F - 1.001, (z + H) * 2 - .5)), i = u | 0, j = v | 0, s = u - i, t = v - j, k = j * F + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + F] * (1 - s) + a[k + F + 1] * s) * t }

// Forma di ogni terra in coordinate proprie: f avanti (dal villaggio al dungeon), s di lato
const SHAPE = [
  null,
  { way: [[-33, 0], [-25, -7], [-13, 6], [0, 2], [9, 8], [17, -6], [24, 0]], r: 8, rooms: [[-22, -4, 10], [-8, 5, 12], [0, 0, 12], [12, 0, 13], [22, 2, 9]], nook: [[-10, -21], [2, 23], [20, -19]], trees: 40, wild: 170, rocks: 26 },
  { way: [[-33, 0], [-22, 8], [-10, 4], [0, -2], [11, -8], [21, -1]], r: 7, rooms: [[-22, 6, 9], [-6, 2, 10], [0, 0, 11], [13, -6, 11], [24, 2, 9]], nook: [[-14, -14], [8, 17], [24, -18]], trees: 26, wild: 90, rocks: 60, holes: [[-3, 10, 2.6], [15, 4, 2.4], [-24, -3, 1.8]] },
  { way: [[-33, 0], [-20, -5], [-9, 3], [0, -2], [12, 7], [22, 2]], r: 10, rooms: [[-19, 0, 14], [0, 0, 18], [16, 3, 15], [2, 12, 12], [4, -13, 11]], nook: [[-20, 20], [14, 25], [18, -20]], trees: 20, wild: 60, rocks: 46 },
  { way: [[-33, 0], [-24, 6], [-14, -4], [0, 2], [10, 9], [19, 1], [25, -4]], r: 6, rooms: [[-24, 4, 8], [-12, -3, 9], [0, 0, 13], [11, 8, 9], [23, -2, 9]], nook: [[-13, 16], [4, -20], [22, 17]], trees: 30, wild: 260, rocks: 44 }]

let world = null
export function plan(id, seed = 1) {
  if (id === HOME) return world ||= wild()                                // una sola, tenuta in memoria: tornare in superficie non costa nulla
  const land = id, R = rng((101 + land * 37) * 7919 + seed), rr = (a, b) => a + (b - a) * R(), nz = noise(R), H = SHAPE[land]
  const [fx, fz] = toward(INFO[land].a), P = (f, s) => [fx * f - fz * s, fz * f + fx * s]
  const M = { id, land, seed, SPAN, F, HALF, end: [40, 48], solids: [], trees: [], rocks: [], marks: [], nooks: [], exits: [], edge: new Float32Array(F * F), path: new Float32Array(F * F), liq: new Float32Array(F * F).fill(-4), court: new Float32Array(F * F), liquid: LIQ[land] }
  let ways = [], discs = [], arms = [], holes = []
  {
    const j = v => v + rr(-1.6, 1.6), T = P(29, rr(-3, 3)), k = Math.SQRT1_2, way = H.way.map(([f, s], i) => i && f ? P(j(f), j(s)) : P(f, s))
    M.tomb = T; M.door = [T[0] + 1.55 * k, T[1] + 1.55 * k]; const front = [T[0] + 3.4 * k, T[1] + 3.4 * k]
    // Il sentiero gira attorno all'ingresso del dungeon, che guarda sempre la camera
    const from = way.at(-1), side = (from[0] - T[0]) * k + (from[1] - T[1]) * k; if (side < 3) { const s = (from[0] - T[0]) * k - (from[1] - T[1]) * k > 0 ? 1 : -1; way.push([T[0] + s * 4.4 * k, T[1] - s * 4.4 * k], [T[0] + (s * 3 + 3) * k, T[1] + (3 - s * 3) * k]) } way.push(front)
    const w = smooth(way); ways = [w]; M.start = P(-31, 0); M.back = P(-33.2, 0); arms = w.slice(1).map((p, i) => [w[i], p, H.r * .62]); discs = [...H.rooms.map(([f, s, r]) => [...P(f, s), r * rr(.94, 1.08)]), [...T, 7.6], [...P(-32, 0), 4.5]]; holes = (H.holes || []).map(([f, s, r]) => [...P(f, s), r])
    for (const [f, s] of H.nook) { const p = P(j(f), j(s)); let b = w[0], m = 1e9; for (const q of w) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; b = q } } M.nooks.push(p); discs.push([...p, 4.6]); arms.push([p, b, 2.7, 1]) }
  }
  M.ways = ways
  // Distanze: ogni tratto tocca solo le caselle vicine, così la mappa nasce in pochi millesimi
  const base = M.edge.fill(-9), dist = M.path.fill(9), lane = new Float32Array(F * F).fill(9)
  const stamp = (a, b, m, f) => { const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m + HALF) * 2)), i1 = Math.min(F - 1, Math.ceil((Math.max(a[0], b[0]) + m + HALF) * 2)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m + HALF) * 2)), j1 = Math.min(F - 1, Math.ceil((Math.max(a[1], b[1]) + m + HALF) * 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * F + i, seg((i + .5) / 2 - HALF, (j + .5) / 2 - HALF, a, b)) }
  for (const w of ways) for (let q = 1; q < w.length; q++) stamp(w[q - 1], w[q], 9, (k, d) => { if (d < dist[k]) dist[k] = d })
  for (const [a, b, q, side] of arms) stamp(a, b, q + 9, (k, d) => { if (q - d > base[k]) base[k] = q - d; if (side && d < lane[k]) lane[k] = d }); for (const [a, b, q] of discs) stamp([a, b], [a, b], q + 9, (k, d) => { if (q - d > base[k]) base[k] = q - d })
  for (let j = 0, k = 0; j < F; j++) for (let i = 0; i < F; i++, k++) {
    const x = (i + .5) / 2 - HALF, z = (j + .5) / 2 - HALF, r = Math.hypot(x, z), n = nz(x * .23, z * .23), n2 = nz(x * .6 + 9, z * .6); let e = base[k]; const d = dist[k]
    e += (n - .5) * 2.6 + (n2 - .5) * .9; e = Math.max(e, 2.3 - d); for (const [a, b, q] of holes) e = Math.min(e, Math.max(Math.hypot(x - a, z - b) - q, -1.5)); if (d < 1.6 || lane[k] < 1.3) e = Math.max(e, 1.6); e = Math.min(e, 47 - Math.max(Math.abs(x), Math.abs(z)))
    M.edge[k] = e; M.path[k] = d; const f = x * fx + z * fz, s = -x * fz + z * fx; let l = -4
    if (land === 1) l = Math.max(Math.min((nz(x * .1 + 31, z * .1) - .47) * 15, d - 1.9, r - 5.4), Math.min(-e + .7, d - 2))
    else if (land === 2) l = Math.min(1.5 + .4 * Math.sin(f * .5) - Math.abs(s - 9 * Math.sin(f * .13 + .5) - 2 * Math.sin(f * .31)), d - 1.75, r - 5.6)
    else if (land === 3) l = Math.min((nz(x * .13 + 11, z * .13) - .69) * 17, d - 2, r - 5.6, e - 1.5)
    else l = Math.max(Math.min(9.5 + (n - .5) * 3 - r, r - 4.3), 1.5 + .5 * Math.sin(s * .5) - Math.abs(f + 17 + 3 * Math.sin(s * .2)))
    for (const p of M.nooks) l = Math.min(l, Math.hypot(x - p[0], z - p[1]) - 2.6); if (M.tomb) l = Math.min(l, Math.hypot(x - M.tomb[0], z - M.tomb[1]) - 5)
    M.liq[k] = l; M.court[k] = Math.max(0, Math.min(1, (4.9 - r) + .5, 1), M.tomb ? Math.min(1, 3.6 - Math.hypot(x - M.tomb[0] - 1.2, z - M.tomb[1] - 1.2)) : 0)
  }
  const get = a => getter(a, F, HALF)
  const edge = M.inside = get(M.edge), path = M.trailD = get(M.path), side = get(lane), liq = M.wet = get(M.liq), solid = (x, z, r) => M.solids.push({ x, z, r })
  const busy = (x, z, m) => M.solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + m)
  solid(0, 0, .8)                                                                                              // il braciere al centro
  solid(...M.tomb, 1.35); const keep = (x, z, m) => Math.hypot(x - M.tomb[0], z - M.tomb[1]) < 4.6 + m || Math.hypot(x - M.start[0], z - M.start[1]) < 3 || M.nooks.some(p => Math.hypot(x - p[0], z - p[1]) < 1.8) || side(x, z) < 1.6 + m
  // Segni della terra: pietre in cerchio attorno al fuoco, poi rovine sparse
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, x = Math.cos(a) * 5.6, z = Math.sin(a) * 5.6; if (path(x, z) < 1.6) continue; const w = rr(.7, 1); M.marks.push({ k: 'stone', x, z, h: rr(1, 2.7), w, ry: -a }); solid(x, z, w * .55) }
  for (let i = 0, n = 0; i < 400 && n < 9; i++) { const x = rr(-34, 34), z = rr(-34, 34), r = 1.15; if (edge(x, z) < 2.2 || path(x, z) < 2.6 || liq(x, z) > -1.3 || Math.hypot(x, z) < 9 || keep(x, z, 1) || M.marks.some(m => m.k === 'ruin' && Math.hypot(m.x - x, m.z - z) < 8)) continue; M.marks.push({ k: 'ruin', v: n % 3, x, z, ry: rr(0, 6.28), s: rr(.85, 1.15) }); solid(x, z, r); n++ }
  M.nooks.forEach((p, i) => M.marks.push({ k: 'shrine', v: i, x: p[0], z: p[1], ry: rr(0, 6) }))
  const G = new Map(), cell = (x, z) => Math.floor(x / 3) * 100 + Math.floor(z / 3), free = (x, z, m) => { const a = Math.floor(x / 3), b = Math.floor(z / 3); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of G.get((a + i) * 100 + b + j) || []) if (Math.hypot(t.x - x, t.z - z) < m) return false; return true }
  const tree = (x, z, s) => { const t = { x, z, s, r: rr(0, 6.28), k: land }; M.trees.push(t); const k = cell(x, z); G.has(k) || G.set(k, []); G.get(k).push(t) }
  const hole = (x, z) => holes.some(h => Math.hypot(x - h[0], z - h[1]) < h[2] + 1.4)
  for (let i = 0; i < 3000 && M.trees.length < H.trees; i++) { const x = rr(-40, 40), z = rr(-40, 40); if (edge(x, z) < .7 || path(x, z) < 1.9 || liq(x, z) > -.8 || Math.hypot(x, z) < 8 || keep(x, z, 0) || busy(x, z, 1.2) || !free(x, z, 3)) continue; tree(x, z, rr(.85, 1.3)); solid(x, z, .42) }
  for (let i = 0, n = 0; i < 9000 && n < H.wild; i++) { const x = rr(-46, 46), z = rr(-46, 46), e = edge(x, z); if (e > -.7 || e < -7.5 || liq(x, z) > -.3 || hole(x, z) || !free(x, z, 2.1)) continue; tree(x, z, rr(.9, 1.4)); n++ }
  for (let i = 0, n = 0; i < 4000 && n < H.rocks; i++) { const x = rr(-42, 42), z = rr(-42, 42), e = edge(x, z), out = land > 1 && n % 2; if (hole(x, z) || (out ? e > -.6 || e < -3 || liq(x, z) > -.3 : e < .5 || path(x, z) < 1.7 || Math.hypot(x, z) < 6.6 || liq(x, z) > 0 || keep(x, z, 0) || busy(x, z, .9))) continue; const s = out ? rr(.8, 1.7) : rr(.25, .75); M.rocks.push({ x, z, s }); if (!out && s > .5) solid(x, z, s * .8); n++ }
  for (const [x, z, r] of holes) M.marks.push({ k: 'pit', x, z, r })
  return done(M)
}
// Il villaggio: chi lavora sta davanti alla propria casa, sempre dalla parte del fuoco. Le strade restano libere
const LOTS = [
  { k: 'forge', a: 31, r: 13.4, ry: 0, sol: [[0, 0, 2.4]], who: 'fabbra' }, { k: 'mend', a: 62, r: 13.6, ry: 1, sol: [[0, 0, 2.3]], who: 'cura' },
  { k: 'brew', a: 212, r: 14, ry: 1, sol: [[0, 0, 2.3]], who: 'erborista' }, { k: 'cards', a: 318, r: 14.4, ry: 0, sol: [[0, 0, 2.2]], who: 'carte' },
  { k: 'house', v: 0, a: 112, r: 14.6, ry: 1, sol: [[0, 0, 2]] }, { k: 'house', v: 1, a: 158, r: 14.8, ry: 0, sol: [[0, 0, 2]] }, { k: 'house', v: 2, a: 240, r: 16, ry: 0, sol: [[0, 0, 2]] }, { k: 'house', v: 3, a: 297, r: 16.4, ry: 1, sol: [[0, 0, 2]] },
  { k: 'board', a: 112, r: 5.9, ry: 0, sol: [[0, 0, .6]], who: 'guida' }, { k: 'well', a: 250, r: 9.2, ry: 0, sol: [[0, 0, 1]] }, { k: 'cart', a: 342, r: 11.4, ry: 1, sol: [[0, 0, 1]] }]
export function village(M, { R, rr, solid, busy, edge, path }) {
  M.folk = {}
  for (const l of LOTS) { const [a, b] = toward(l.a), x = a * l.r, z = b * l.r; M.marks.push({ k: l.k, v: l.v || 0, x, z, ry: l.ry * Math.PI / 2 }); for (const [u, v, r] of l.sol) solid(x + u, z + v, r); if (l.who) { const q = l.who === 'guida' ? 4.4 : l.r - 4.3; M.folk[l.who] = { x: a * q + (l.who === 'guida' ? -1.1 : 0), z: b * q + (l.who === 'guida' ? .5 : 0) } } }
  for (const f of Object.values(M.folk)) solid(f.x, f.z, .45)
  // Un arco di legno dove ogni strada lascia le case
  M.ways.forEach((w, i) => { const g = w.find(p => Math.hypot(...p) > 20.5), n = w[w.indexOf(g) + 1], l = Math.hypot(n[0] - g[0], n[1] - g[1]), a = (n[0] - g[0]) / l, b = (n[1] - g[1]) / l, e = M.exits[i]; M.marks.push({ k: 'gate', v: i, x: g[0], z: g[1], a, b }); solid(g[0] - b * 2.1, g[1] + a * 2.1, .4); solid(g[0] + b * 2.1, g[1] - a * 2.1, .4); e.gate = [g[0], g[1]]; e.dir = [a, b] })
  for (let i = 0, n = 0; i < 900 && n < 5; i++) { const x = rr(-15, 15), z = rr(-15, 15); if (edge(x, z) < 1 || path(x, z) < 2 || Math.hypot(x, z) < 7 || busy(x, z, 1.6) || M.trees.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue; M.trees.push({ x, z, s: rr(.7, .95), r: rr(0, 6.28), k: 0 }); solid(x, z, .42); n++ }
  for (let i = 0, n = 0; i < 900 && n < 14; i++) { const x = rr(-17, 17), z = rr(-17, 17); if (edge(x, z) < .6 || path(x, z) < 1.6 || Math.hypot(x, z) < 6.6 || busy(x, z, .7)) continue; M.rocks.push({ x, z, s: rr(.18, .4) }); n++ }
}
function done(M) {
  M.marks.push({ k: 'fire', x: 0, z: 0 }, { k: 'tomb', x: M.tomb[0], z: M.tomb[1] }); { const [x, z] = M.ways[0][0]; M.marks.push({ k: 'back', x, z, ry: Math.atan2(-M.back[0], -M.back[1]) }) }
  const G = M.grid = grid(SPAN / 2); for (let j = 0; j < G.N; j++) for (let i = 0; i < G.N; i++) G.floor[j * G.N + i] = +(M.inside(G.X(i), G.X(j)) > -.9)
  return M
}
// Percorribile a piedi? Riempimento a passi di mezza unità con l'ingombro vero dell'eroe: dice quali punti restano fuori portata
export function unreachable(M, points, r = .34, start = M.start) {
  const { F, HALF } = M, near = new Map(), key = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4); for (const s of M.solids) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(s.x + i * 4, s.z + j * 4); near.has(k) || near.set(k, []); near.get(k).push(s) }
  const ok = new Int8Array(F * F).fill(-1), can = k => { if (ok[k] < 0) { const x = (k % F + .5) / 2 - HALF, z = ((k / F | 0) + .5) / 2 - HALF; ok[k] = +(M.inside(x, z) > r && !(near.get(key(x, z)) || []).some(s => (s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + r) ** 2)) } return ok[k] === 1 }
  const at = ([x, z]) => Math.floor((z + HALF) * 2) * F + Math.floor((x + HALF) * 2), seen = new Uint8Array(F * F), q = [at(start)]; seen[q[0]] = 1
  for (let h = 0; h < q.length; h++) for (const d of [1, -1, F, -F]) { const k = q[h] + d; if (k >= 0 && k < F * F && !seen[k] && can(k)) { seen[k] = 1; q.push(k) } }
  return points.filter(p => { const k = at(p); for (let i = -3; i < 4; i++) for (let j = -3; j < 4; j++) if (seen[k + i * F + j]) return false; return true })
}
