// La superficie: un solo mondo continuo di 240x240 unità, il villaggio al centro e il bosco attorno. Uguale per tutti e sempre lo stesso: luoghi e strade sono scelti a mano, il resto nasce dal rumore.
// Qui solo numeri, come in lands.js. Le coordinate della carta sono come sullo schermo: u a destra (est), v in alto (nord); at(u, v) dà x, z.
import { rng, noise, smooth, seg, getter, village, INFO, toward } from './lands.js'
import { grid } from './grid.js'
export const WSPAN = 240, VILLAGE = 21
const K = Math.SQRT1_2
export const at = (u, v) => [(u - v) * K, (-u - v) * K], uv = (x, z) => [(x - z) * K, (-x - z) * K]
// Luoghi con un nome. r: quanto è largo lo spiazzo, see: da dove il nome compare
export const PLACES = [
  { id: 'village', n: 'The Village', u: 0, v: 0, r: 0, see: 22 },
  { id: 'bridge', n: 'Crow Bridge', u: 38, v: 3, r: 0, see: 9 },
  { id: 'copper', n: 'Copperwood', u: 70, v: -18, r: 15, see: 16 },
  { id: 'graves', n: 'The Low Graves', u: 90, v: 16, r: 13, see: 14 },
  { id: 'tomb', n: 'The Shut Mausoleum', u: 58, v: 76, r: 11, see: 13 },
  { id: 'fall', n: 'The Weeping Stair', u: 22, v: 64, r: 9, see: 14 },
  { id: 'abbey', n: 'The Broken Abbey', u: -36, v: 66, r: 14, see: 15 },
  { id: 'ring', n: 'The Nine Listeners', u: -68, v: -28, r: 12, see: 14 },
  { id: 'camp', n: 'Charcoal Camp', u: -36, v: -66, r: 12, see: 14 },
  { id: 'lake', n: 'Mirrormere', u: 46, v: -52, r: 0, see: 24 }]
// Fuori strada, senza nome sulla carta finché non si trovano
export const SECRETS = [{ id: 'hollow', n: 'Hermit’s Hollow', u: -84, v: 34 }, { id: 'den', n: 'The Old Den', u: 88, v: -44 }, { id: 'sunk', n: 'The Sunk Garden', u: 24, v: -92 }]
const ROAD = [                                                          // la prima è la via della missione; le altre portano alle terre 1-4
  { q: 1, p: [[2, 0], [18, 1], [30, 5], [38, 3], [46, 1], [56, -9], [70, -18], [83, -12], [90, 2], [90, 16], [97, 32], [89, 47], [78, 54], [70, 64], [60, 73]] },
  { land: 1, p: [[0, 2], [2, 18], [-6, 36], [-8, 54], [0, 74], [-3, 92], [-2, 105]], bar: 5 },
  { land: 2, p: [[0, -2], [-1, -20], [-9, -44], [4, -66], [3, -84], [-1, -92], [0, -105]], bar: 5 },
  { land: 3, p: [[-2, 0], [-19, 1], [-40, -8], [-62, -2], [-82, 5], [-92, 1], [-105, 0]], bar: 5 },
  { land: 4, p: [[-2, 2], [-14, 15], [-34, 24], [-46, 44], [-60, 56], [-65, 65], [-74, 74]], bar: 5 }]
const LANE = [[[-7, 50], [4, 59], [20, 61]], [[-8, 56], [-18, 65], [-32, 66]], [[-42, 48], [-42, 58], [-37, 64]], [[-60, -3], [-62, -14], [-67, -26]], [[1, -58], [-16, -58], [-34, -65]], [[4, -66], [20, -72], [28, -60]], [[70, -20], [62, -32], [52, -38]], [[88, 14], [100, 4], [103, -4]]]
const RIVER = [[29, 73], [29, 66], [35, 54], [32, 42], [38, 28], [35, 14], [39, 3], [37, -10], [43, -22], [42, -34], [46, -44]], GORGE = [[-40, 108], [-22, 95], [-3, 92.5], [14, 89], [27, 84], [30, 78]]
const MASSIF = [[62, 30, 17], [50, 47, 10], [47, 21, 7], [47, 68, 7], [70, 8, 8], [-22, 46, 8], [24, 30, 9], [-30, -30, 11], [24, -30, 9], [-54, 24, 9], [20, -48, 6]]   // macchie fitte che piegano le strade
const COURT = [[0, 0, 4.9], [59, 73.6, 5], [-36, 66, 7.5], [-68, -28, 4.2]]
const line = p => smooth(p.map(([u, v]) => at(u, v))), sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

export function wild() {
  const S = WSPAN, F = S * 2, H = S / 2, R = rng(20261), rr = (a, b) => a + (b - a) * R(), nz = noise(R), nw = noise(R), A = () => new Float32Array(F * F)
  const M = { id: 0, land: 0, seed: 1, wild: true, SPAN: S, F, HALF: H, end: [111, 119], liquid: 'water', solids: [], trees: [], rocks: [], marks: [], nooks: [], exits: [], bridges: [], edge: A().fill(-9), path: A().fill(9), liq: A().fill(-4), court: A(), bio: new Uint8Array(F * F * 4) }
  const { edge, path, liq, court, bio } = M, X = i => (i + .5) / 2 - H
  const stamp = (a, b, m, f) => { const c = v => Math.max(0, Math.min(F - 1, v)), i0 = c(Math.floor((Math.min(a[0], b[0]) - m + H) * 2)), i1 = c(Math.ceil((Math.max(a[0], b[0]) + m + H) * 2)), j0 = c(Math.floor((Math.min(a[1], b[1]) - m + H) * 2)), j1 = c(Math.ceil((Math.max(a[1], b[1]) + m + H) * 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * F + i, seg(X(i), X(j), a, b)) }
  const along = (w, m, f) => { for (let q = 1; q < w.length; q++) stamp(w[q - 1], w[q], m, f) }
  M.places = PLACES.map(p => { const [x, z] = at(p.u, p.v); return { ...p, x, z } }); M.secrets = SECRETS.map(p => { const [x, z] = at(p.u, p.v); return { ...p, x, z, r: 4.6 } }); const P = Object.fromEntries([...M.places, ...M.secrets].map(p => [p.id, p]))
  const roads = M.ways = ROAD.map(r => line(r.p)), lanes = M.lanes = LANE.map(line), river = line(RIVER), gorge = line(GORGE); M.river = river; M.gorge = gorge
  const lane = A().fill(9), rd = A().fill(9), gd = A().fill(9)
  for (const w of roads) along(w, 9, (k, d) => { if (d < path[k]) path[k] = d }); for (const w of lanes) along(w, 9, (k, d) => { if (d + .55 < path[k]) path[k] = d + .55 })   // i viottoli sono più stretti
  along(river, 8, (k, d) => { if (d < rd[k]) rd[k] = d }); along(gorge, 8, (k, d) => { if (d < gd[k]) gd[k] = d })
  // Passaggi verso i segreti: stretti, senza sentiero dipinto
  for (const [s, p] of [[P.hollow, [[-84, 34], [-74, 26], [-66, 8], [-64, 0]]], [P.den, [[88, -44], [80, -40], [76, -28], [72, -20]]], [P.sunk, [[24, -92], [16, -86], [18, -76], [20, -71]]]]) { const w = line(p); along(w, 5, (k, d) => { if (d < lane[k]) lane[k] = d }); s.way = w }
  const gates = ROAD.filter(q => q.land).map(q => { const [u, v] = q.p[q.bar], D = Math.hypot(u, v); return [u / D, v / D, D] })   // oltre lo sbarramento la strada corre stretta
  const L = P.lake, mass = MASSIF.map(([u, v, r]) => [...at(u, v), r]), courts = COURT.map(([u, v, r]) => [...at(u, v), r]), open = M.places.filter(p => p.r), T = [P.tomb.x, P.tomb.z]
  M.tomb = T; M.door = [T[0] + 1.55 * K, T[1] + 1.55 * K]; M.start = [0, 3.4]; M.back = null
  for (let j = 0, k = 0; j < F; j++) for (let i = 0; i < F; i++, k++) {
    const x = X(i), z = X(j), r = Math.hypot(x, z), n = nz(x * .23, z * .23), n2 = nz(x * .6 + 9, z * .6), big = nw(x * .062 + 7, z * .062 + 3) * .7 + nw(x * .14 + 31, z * .14) * .3, d = path[k], ln = lane[k]
    let e = 9; if (r > 118) { edge[k] = -9; continue }
    const free = Math.max(sm(9, 3, d), sm(4, 1.5, ln))
    e = Math.min(108 + (nw(x * .05, z * .05 + 50) - .5) * 9 - r, (.555 + .2 * free - big) * 21); for (const [a, b, q] of mass) { const w = Math.hypot(x - a, z - b) - q; if (w < e) e = w }
    e += (n - .5) * 2.6 + (n2 - .5) * .9; e = Math.max(e, 3.4 - d + (n - .5) * 1.2, r < 30 ? 19.6 - r + (n - .5) * 2 : -9); for (const p of open) { const w = p.r - Math.hypot(x - p.x, z - p.z) + (n - .5) * 3; if (w > e) e = w } for (const p of M.secrets) { const w = p.r - Math.hypot(x - p.x, z - p.z); if (w > e) e = w } if (ln < 1.6) e = Math.max(e, 1.7 - ln)
    // Acque: il fiume scende dalla cascata al lago; dove è fondo non si passa
    const U = (x - z) * K - L.u, V = (-x - z) * K - L.v, ell = (1 - Math.hypot(U / 21, V / 13.5)) * 14 + (n - .5) * 4 + (big - .5) * 9; let l = Math.max(2.5 + .5 * Math.sin((x + z) * .24) + (n - .5) - rd[k], ell); l = Math.max(l, 2.1 + (n - .5) - gd[k]); if (r < 24) l = Math.max(l, 1.5 - Math.hypot(x + 4.6, z - 12.5)); const pf = P.fall; l = Math.max(l, 4.6 + (n - .5) - Math.hypot((x - z) * K - 29.5, ((-x - z) * K - 70.5) * 1.5)); l = Math.max(-4, l)
    if (l > -3) { e = Math.max(e, Math.min(2.2, l + 2.4)); if (l > .9 && r > 24) e = Math.min(e, (1.35 - l) * 1.5) } if (gd[k] < 3.2) e = Math.min(e, gd[k] - 3.2)
    { const u = (x - z) * K, v = (-x - z) * K; for (const [a, b, D] of gates) if (u * a + v * b > D - 2.5 && Math.abs(v * a - u * b) < 24) e = Math.min(e, 3 + (n - .5) - d); if (u > 9 && u < 51 && v > 74.4 && v < 82) e = Math.min(e, -1) }
    edge[k] = Math.max(-9, Math.min(9, e)); liq[k] = Math.min(4, l)
    let c = 0; for (const [a, b, q] of courts) c = Math.max(c, Math.min(1, q + .5 - Math.hypot(x - a, z - b))); court[k] = Math.max(0, c)
    if ((i | j) & 1) { const o = k * 4, q = ((j & ~1) * F + (i & ~1)) * 4; bio[o] = bio[q]; bio[o + 1] = bio[q + 1]; bio[o + 2] = bio[q + 2]; bio[o + 3] = bio[q + 3]; continue }
    const near = (p, a, b) => sm(b, a, Math.hypot(x - p.x, z - p.z) + (n - .5) * 6), o = k * 4; bio[o] = 255 * Math.max(near(P.copper, 12, 24), sm(.60, .72, nw(x * .045 + 90, z * .045)) * .55); bio[o + 1] = 255 * Math.max(near(P.graves, 9, 18), near(P.tomb, 9, 20) * .8, near(P.abbey, 8, 18) * .4); bio[o + 2] = 255 * near(P.camp, 7, 17); bio[o + 3] = 255 * Math.max(near(P.village, 15, 27) * .8, near(P.ring, 8, 17), sm(.62, .74, nw(x * .05 + 40, z * .05 + 77)) * .8)
  }
  // Ponte dei corvi: sul fiume c'è un'asse asciutta e larga tre passi. Il ponte a nord è crollato: la gola resta chiusa finché la strada non si apre
  const span = (id, u, v, a, len, w, on) => { const [x, z] = at(u, v), [dx, dz] = toward(a), b = { id, x, z, dx, dz, len, w, on }; M.bridges.push(b); return b }, deck = (b, x, z) => { const s = (x - b.x) * b.dx + (z - b.z) * b.dz, t = -(x - b.x) * b.dz + (z - b.z) * b.dx; return Math.min(b.len / 2 - Math.abs(s), b.w / 2 - Math.abs(t)) }
  const carve = (b, add = 0) => stamp([b.x, b.z], [b.x, b.z], b.len / 2 + 2, k => { const q = deck(b, X(k % F), X(k / F | 0)) + add; if (q > edge[k]) edge[k] = q })
  carve(span('crow', 38.2, 3, -4, 8.4, 3.6, true)); const nb = span('north', -2.7, 92.4, 84, 9, 3.4, false); M.pier = span('pier', 52, -42.4, -82, 9, 2.4, true); carve(M.pier)
  M.carveNorth = () => { if (nb.on) return; nb.on = true; carve(nb); const G = M.grid; for (let j = 0; j < G.N; j++) for (let i = 0; i < G.N; i++) if (inside(G.X(i), G.X(j)) > .25) G.floor[j * G.N + i] = 1; G.fresh() }
  M.over = (x, z) => M.bridges.some(b => b.on && deck(b, x, z) > 0)
  M.inside = getter(edge, F, H); M.trailD = getter(path, F, H); const wet = getter(liq, F, H); M.wet = (x, z) => { const l = wet(x, z); return l > 0 && M.over(x, z) ? -1 : l }; M.pool = wet; const laneD = getter(lane, F, H), inside = M.inside, way = M.trailD
  // Radure che non si raggiungono: diventano bosco fitto
  { const seen = new Uint8Array(F * F), q = new Int32Array(F * F); var seenAt = (x, z) => seen[Math.floor((z + H) * 2) * F + Math.floor((x + H) * 2)] === 1; let n = 0; for (const [a, b] of [[0, 4], roads[1].at(-1)]) { q[n] = Math.floor((b + H) * 2) * F + Math.floor((a + H) * 2); seen[q[n++]] = 1 } for (let h = 0; h < n; h++) for (const d of [1, -1, F, -F]) { const k = q[h] + d; if (k >= 0 && k < F * F && !seen[k] && edge[k] > .4) { seen[k] = 1; q[n++] = k } } for (let k = 0; k < F * F; k++) if (!seen[k] && edge[k] > .4) edge[k] = -1.2; M.reach = n }

  const solid = (x, z, r) => M.solids.push({ x, z, r }), G = new Map(), gk = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4), hold = (x, z, r) => { const k = gk(x, z); G.has(k) || G.set(k, []); G.get(k).push([x, z, r]) }
  const busy = (x, z, m) => { const a = Math.floor(x / 4), b = Math.floor(z / 4); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = G.get((a + i) * 1000 + b + j); if (l) for (const o of l) if (Math.hypot(o[0] - x, o[1] - z) < o[2] + m) return true } return false }
  // Un segno: k nome del pezzo (props.js), s ingombro, sol = altri ingombri nelle sue coordinate
  const mark = (k, x, z, o = {}, s = 0) => { M.marks.push({ k, x, z, ry: 0, ...o }); if (s) { solid(x, z, s); hold(x, z, s) } }, on = (k, u, v, o, s) => { const [x, z] = at(u, v); mark(k, x, z, o, s); return [x, z] }
  solid(0, 0, .8); hold(0, 0, .8); mark('fire', 0, 0); mark('tomb', ...T)
  // ---- Strade: cancelli al villaggio, sbarramenti lontani, lanterne e pietre miliari
  ROAD.forEach((r, i) => { const l = r.land || 0, w = roads[i]; if (!l) { M.exits[0] = { land: 0, x: w[14][0], z: w[14][1] }; return } const b = at(...r.p[r.bar]), e = w.at(-1); M.exits[l] = { land: l, x: e[0], z: e[1], bar: b } })
  village(M, { R, rr, solid: (x, z, r) => { solid(x, z, r); hold(x, z, r) }, busy, edge: inside, path: way, wild: true })
  for (const e of M.exits) if (e.land) { const w = roads[e.land], b = e.bar, n = w.reduce((m, p) => Math.hypot(p[0] - b[0], p[1] - b[1]) < Math.hypot(m[0] - b[0], m[1] - b[1]) ? p : m), q = w[w.indexOf(n) + 1] || w.at(-1), l = Math.hypot(q[0] - n[0], q[1] - n[1]) || 1; e.bdir = [(q[0] - n[0]) / l, (q[1] - n[1]) / l]; mark('barrier', b[0], b[1], { v: e.land, a: e.bdir[0], b: e.bdir[1] }) }
  roads.forEach((w, i) => { let s = 0, side = i % 2 ? 1 : -1; for (let q = 1; q < w.length - 3; q++) { const [a, b] = [w[q - 1], w[q]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); s += l; if (s < 17 || Math.hypot(...b) < 27) continue; s = 0; side = -side; const x = b[0] - (b[1] - a[1]) / l * 2.4 * side, z = b[1] + (b[0] - a[0]) / l * 2.4 * side; if (inside(x, z) > .3 && wet(x, z) < -1 && !busy(x, z, .6) && !M.over(b[0], b[1])) mark(i ? q % 3 ? 'lamp' : 'mile' : 'lamp', x, z, { v: i, ry: K }, .3) } })
  // ---- Cascata: una parete di roccia che guarda la camera, l'acqua nel mezzo
  for (let i = 0, u = 9; u < 50; i++) { const w = rr(3.2, 4.4), g = Math.abs(u + w / 2 - 29.8) < 2.9, v = 74.6 + Math.sin(i * 1.7) * .9 + (Math.abs(u - 29.8) > 9 ? Math.abs(u - 29.8) * .16 - 1.4 : 0); if (!g) { const [x, z] = on('cliff', u + w / 2, v + 1.2, { w: w + .7, h: 5.4 - Math.abs(u - 29.8) * .1 + rr(-.7, .7), ry: Math.PI / 4, v: i }); solid(x, z, w * .56) } u += w * .92 }
  { const [x, z] = at(29.8, 73.4); M.fall = { x, z, w: 5, h: 5.2 }; mark('lip', x, z, { ry: Math.PI / 4 }) } for (const [u, v, s] of [[24.2, 71, 1], [34.9, 71.4, 1.2], [26.6, 72.6, .7], [33, 72.7, .6], [25, 67, .5], [34.6, 66.4, .7]]) { const [x, z] = at(u, v); M.rocks.push({ x, z, s }); solid(x, z, s * .8) }
  on('shrine', 17, 66, { v: 0, ry: K }, .7); for (let i = 0; i < 4; i++) on('step', 21 + i * 1.3, 66.5 + i * .8, { ry: i, v: i })
  // ---- Ponte dei corvi e pontile
  { const b = M.bridges[0]; mark('bridge', b.x, b.z, { ry: Math.atan2(-b.dz, b.dx), len: b.len, w: b.w }); for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = b.x + b.dx * s * b.len * .52 - b.dz * t * 2.05, z = b.z + b.dz * s * b.len * .52 + b.dx * t * 2.05; mark('crowpost', x, z, { ry: s > 0 ? 2.4 : -.6, v: s * t }, .35) } }
  { const b = M.pier; mark('pier', b.x, b.z, { ry: Math.atan2(-b.dz, b.dx), len: b.len, w: b.w }); on('boat', 48.6, -43.6, { ry: 1.1 }, 1.1); on('nets', 56, -37, { ry: .6 }, .8); on('house', 59.6, -34.4, { v: 1, ry: 0 }, 2.1); for (let i = 0; i < 26; i++) { const a = rr(0, 6.28), q = rr(.72, .9), x0 = 46 + Math.cos(a) * 21 * q, y0 = -52 + Math.sin(a) * 13.5 * q, [x, z] = at(x0, y0); if (wet(x, z) > .6 && wet(x, z) < 3.2 && !M.over(x, z)) mark('lily', x, z, { ry: a, v: i }) } }
  // ---- Cimitero: file storte, recinto spezzato, una cappella chiusa
  { const p = P.graves; for (let r = -3; r < 4; r++) for (let c = -3; c < 4; c++) { const u = p.u + c * 2.9 + rr(-.35, .35) + (r % 2) * .8, v = p.v + r * 2.7 + rr(-.3, .3), [x, z] = at(u, v); if (Math.hypot(u - p.u, v - p.v) > 11 || way(x, z) < 1.7 || R() < .16 || busy(x, z, .5)) continue; mark('grave', x, z, { v: R() * 5 | 0, ry: Math.PI / 4 + rr(-.18, .18), s: rr(.85, 1.15) }, .42) } on('crypt', p.u - 7.8, p.v + 7.4, { ry: Math.PI / 4 }, 1.7); on('angel', p.u + 5.6, p.v + 7.6, { ry: Math.PI / 4 }, .7); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, x = p.x + Math.cos(a) * 12.6, z = p.z + Math.sin(a) * 12.6; if (way(x, z) > 2.6 && i % 7 && inside(x, z) > .2) mark('fence', x, z, { ry: -a + Math.PI / 2, v: i }) } }
  // ---- Mausoleo: viale di pietre ritte e pini
  solid(...T, 1.35); hold(...T, 4.4); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) on('pillar', P.tomb.u + s * 3.3 + 1, P.tomb.v - 3.8 - i * 2.5, { ry: K, v: (i * 2 + (s > 0)) % 4 }, .42); on('angel', P.tomb.u - 4.2, P.tomb.v - .6, { ry: Math.PI / 4 }, .7); on('angel', P.tomb.u + 5, P.tomb.v - .6, { ry: Math.PI / 4, v: 1 }, .7)
  // ---- Abbazia: navata senza tetto, in fondo la parete col rosone
  { const p = P.abbey, b = (k, a, c, o, s) => on(k, p.u + a, p.v + c, { ry: Math.PI / 4, ...o }, s); b('rose', 0, 8.6, {}, 0); for (const a of [-3, -1, 1, 3]) { const [x, z] = at(p.u + a, p.v + 8.6); solid(x, z, 1); hold(x, z, 1) } for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { b('column', s * 4, 5.2 - i * 3.6, { v: (i + (s > 0)) % 3 }, .6); if ((i + (s > 0)) % 3) { b('wall', s * 7.4, 5 - i * 3.6, { ry: Math.PI / 4 + Math.PI / 2, v: i }, 1.1) } } b('altar', 0, 5.4, {}, 1); b('shrine', -9, -6, {}, .7); for (let i = 0; i < 4; i++) b('pew', (i % 2 ? 1 : -1) * 1.9, 1.6 - (i >> 1) * 2.4, { v: i, ry: Math.PI / 4 + (i - 1.5) * .07 }, .6) }
  // ---- Nove pietre che si piegano ad ascoltare
  { const p = P.ring; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2, x = p.x + Math.cos(a) * 7.4, z = p.z + Math.sin(a) * 7.4; mark('listener', x, z, { ry: Math.atan2(-Math.cos(a), -Math.sin(a)), v: i, s: .85 + (i * 7 % 5) * .09 }, .75) } mark('bowl', p.x, p.z, {}, .8) }
  // ---- Carbonai: cataste, tende, il fumo che esce ancora
  { const p = P.camp; for (const [a, c, s] of [[-5, 4, 1], [4.6, 5.4, 1.2], [1, -5, .9]]) on('mound', p.u + a, p.v + c, { s, ry: a }, 1.7 * s); on('tent', p.u - 6.5, p.v - 3.6, { ry: 1 }, 1.4); on('tent', p.u + 7.4, p.v - 2.4, { ry: .3, v: 1 }, 1.4); on('cart', p.u - .4, p.v + 8.4, { ry: .5 }, 1); on('embers', p.u, p.v, {}, .6); for (let i = 0; i < 4; i++) on('logs', p.u + [-9, 8.6, -2, 6][i], p.v + [1, 2, -9, -7.6][i], { ry: i * 1.3 }, .9) }
  // ---- Bosco di rame: un albero enorme e le offerte appese
  { const p = P.copper; const [x, z] = on('elder', p.u + 2, p.v + 5.4, { ry: .5 }, 1.5); hold(x, z, 5); on('shrine', p.u - 4, p.v + 6, { v: 1 }, .7); for (let i = 0; i < 5; i++) on('stump', p.u + Math.cos(i * 1.3) * 8, p.v - 3 + Math.sin(i * 1.3) * 7, { v: i }, .5) }
  // ---- Segreti: un forziere e un lume
  M.secrets.forEach((s, i) => { mark('chest', s.x, s.z, { ry: Math.PI / 4, v: i, id: s.id }, .7); mark('shrine', s.x - 2.2, s.z - 1.8, { v: 2 + i }, .7); const g = (k, a, b, o, q) => on(k, s.u + a, s.v + b, o, q)
    if (!i) { g('tent', -2.6, 2.6, { v: 0, ry: K }, 1); g('embers', -.9, -2.3, {}, .5); g('logs', 3, 1.9, { ry: .4 }, .8); g('lamp', 2.3, -1.6, {}); for (let j = 0; j < 4; j++) g('shroom', -3.4 + j * 2, -3.2 + (j & 1) * .8, { v: j }) }   // chi vive da solo nel bosco
    else if (i === 1) { for (let j = 0; j < 6; j++) g('log', Math.cos(j * 1.05 + .3) * 3.7, Math.sin(j * 1.05 + .3) * 3.7, { v: j, ry: j * 1.9 }, .4); g('listener', -1.6, 3.6, { v: 1, s: .6, ry: .8 }, .7); g('listener', 1.5, 3.4, { v: 2, s: .75, ry: -.6 }, .8); for (let j = 0; j < 5; j++) g('bones', -2 + j, -1.6 - (j & 1) * .9, { v: j, ry: j * 1.3 }) }   // la tana di qualcosa di grosso
    else { for (const a of [-1, 1]) { g('angel', a * 2.7, 2.2, { v: 0, ry: Math.PI / 4 }, .6); g('column', a * 3.3, -1.2, { v: 1, ry: Math.PI / 4 }, .6) } for (let j = 0; j < 7; j++) g('bush', Math.cos(j * .9) * 4, Math.sin(j * .9) * 4, { v: 3, s: .8 }) } })

  // ---- Alberi: griglia mossa. Fitti dove non si passa, radi nelle radure. k: specie (props.js), 0 l'albero di sempre
  const kindAt = (x, z, near) => { const o = (Math.floor((z + H) * 2) * F + Math.floor((x + H) * 2)) * 4, l = wet(x, z), w = nw(x * .05 + 11, z * .05 + 5); if (bio[o + 2] > 90) return R() < .7 ? 2 : 0; if (Math.hypot(x - L.x, z - L.z) < 27 || rd[o / 4] < 6) return R() < .6 ? 1 : 0; if (bio[o] > 120) return R() < .22 ? 6 : 0; if (bio[o + 1] > 80) return R() < .72 ? 5 : 0; const v = (-x - z) * K; return w > .60 - v * .0012 ? R() < .8 ? 5 : 0 : w < .3 ? R() < .45 ? 6 : 0 : 0 }
  for (let a = 0, C = 2.25, N = S / C | 0; a < N; a++) for (let b = 0; b < N; b++) {
    const x = (a + .5 + rr(-.42, .42)) * C - H, z = (b + .5 + rr(-.42, .42)) * C - H, r = Math.hypot(x, z); if (r > 121) continue; const e = inside(x, z), l = wet(x, z); if (l > -.7 || gd[(Math.floor((z + H) * 2) * F + Math.floor((x + H) * 2))] < 3.4 || busy(x, z, 1)) continue
    if (e < -.55) { if (R() > (e > -5 ? .78 : .55)) continue; M.trees.push({ x, z, s: rr(.9, 1.42), r: rr(0, 6.28), k: kindAt(x, z) }) }
    else if (e > .7 && r > 25 && way(x, z) > 2.1 && laneD(x, z) > 1.7 && !open.some(p => p.id !== 'copper' && Math.hypot(x - p.x, z - p.z) < p.r - 1) && !M.secrets.some(p => Math.hypot(x - p.x, z - p.z) < 5) && R() < .02 + .22 * sm(.45, .75, nw(x * .11, z * .11 + 20))) { M.trees.push({ x, z, s: rr(.82, 1.25), r: rr(0, 6.28), k: kindAt(x, z) }); solid(x, z, .42); hold(x, z, .5) }
  }
  // ---- Sottobosco e sassi: niente spiazzi vuoti
  const LOW = ['bush', 'fern', 'log', 'bush', 'fern', 'shroom', 'stump', 'bush']
  for (let i = 0; i < 9000; i++) {
    const x = rr(-112, 112), z = rr(-112, 112), e = inside(x, z), l = wet(x, z), r = Math.hypot(x, z); if (e < -.4 || way(x, z) < 1.75 || r < 23 || busy(x, z, .8) || laneD(x, z) < 1.1) continue; const near = open.find(p => Math.hypot(x - p.x, z - p.z) < p.r - 2.5)
    if (l > -1.7 && l < .5 && e > -.2) { mark('reeds', x, z, { v: i, ry: i }); hold(x, z, .5); continue } if (l > -.4 || (near && near.id !== 'copper')) continue
    const q = R(); if (q < .30) { const s = rr(.18, .5); M.rocks.push({ x, z, s }); hold(x, z, s) } else if (q < .33 && e > 1) { const s = rr(.6, 1.05); M.rocks.push({ x, z, s }); solid(x, z, s * .8); hold(x, z, s) } else if (q < .345 && e > 2.4) mark('ruin', x, z, { v: i % 3, ry: rr(0, 6.28), s: rr(.85, 1.1) }, 1.15); else { const k = LOW[R() * 8 | 0]; mark(k, x, z, { v: i, ry: rr(0, 6.28), s: rr(.8, 1.2) }, k === 'log' ? .5 : k === 'stump' ? .4 : 0); if (k !== 'log' && k !== 'stump') hold(x, z, .7) }
  }
  // ---- Branchi: un posto fisso ciascuno. d: pericolo da 0 (vicino a strade e villaggio) a 1; champ: nei luoghi con un nome il capo è un campione
  M.herds = []; const herd = (x, z, n, o = {}) => M.herds.push({ x, z, n, d: Math.min(1, Math.max(0, (way(x, z) - 4) / 8) * .45 + Math.max(0, Math.hypot(x, z) - 34) / 130), ...o }), clear = (x, z, m) => inside(x, z) > m && !busy(x, z, .7) && wet(x, z) < -.6
  const den = (id, u, v, n, o) => { for (let i = 0; i < 60; i++) { const a = i * 2.4, q = i * .13, [x, z] = at(P[id].u + u + Math.cos(a) * q, P[id].v + v + Math.sin(a) * q); if (clear(x, z, 1)) return herd(x, z, n, { place: id, ...o }) } }
  den('tomb', 1, -6.4, 3, { guard: 1, champ: 1 }); den('copper', -3, 3, 3, { champ: 1 }); den('graves', -4, 3, 3, { champ: 1 }); den('abbey', 0, 0, 4, { champ: 1 }); den('ring', 2, 1, 3, { champ: 1 }); den('camp', 2, 3, 4, { champ: 1 }); den('fall', -2, -1, 3, { champ: 1 }); den('lake', 10, 17, 3, { champ: 1 })
  { const w = roads[0], L = [0]; for (let i = 1; i < w.length; i++) L.push(L[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1])); for (const f of [.27, .5, .82]) { const i = L.findIndex(l => l >= f * L.at(-1)); for (let q = 0; q < 40; q++) { const x = w[i][0] + Math.cos(q * 2.4) * (3 + q * .1), z = w[i][1] + Math.sin(q * 2.4) * (3 + q * .1); if (clear(x, z, .8) && !M.herds.some(h => Math.hypot(h.x - x, h.z - z) < 16)) { herd(x, z, 2); break } } } }   // sulla via della missione qualcosa si incontra sempre
  for (let i = 0; i < 6000 && M.herds.length < 90; i++) { const a = rr(0, 6.283), q = Math.sqrt(R()) * 106, x = Math.cos(a) * q, z = Math.sin(a) * q; if (q < 40 || !clear(x, z, 2) || !seenAt(x, z)) continue; const w = way(x, z), gap = w < 8 ? 25 : 19; if (w < 2 || M.herds.some(h => Math.hypot(h.x - x, h.z - z) < gap) || M.secrets.some(p => Math.hypot(p.x - x, p.z - z) < 9)) continue; herd(x, z, 0) }
  for (const h of M.herds) h.n ||= 2 + (R() < h.d * 1.3 ? 1 : 0) + (R() < h.d - .25 ? 1 : 0)
  M.rest = { bridge: at(31, 4), copper: at(58, -10), graves: at(88, 4), tomb: at(72, 63), fall: at(10, 61), abbey: at(-22, 64), ring: at(-62, -12), camp: at(-22, -60), lake: at(56, -34) }
  const N = M.grid = grid(H); for (let j = 0; j < N.N; j++) for (let i = 0; i < N.N; i++) N.floor[j * N.N + i] = +(inside(N.X(i), N.X(j)) > .25); return M
}
