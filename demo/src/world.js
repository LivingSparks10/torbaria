// Il mondo che si vede e si tocca. La superficie è una sola e continua; le terre 1-4 e i dungeon si costruiscono entrando e si liberano uscendo.
// Terreno: una texture di 80x80 unità che si ripete come una piastrella. Attorno alla camera è divisa in riquadri da 8 unità: quelli che stanno per servire si dipingono in anticipo, uno a fotogramma, al posto di quelli lasciati indietro.
// Arredi: blocchi da 24 unità, costruiti in anticipo un pezzetto a fotogramma (SLICE ms) e buttati quando sono lontani.
import { Scene, Mesh, PlaneGeometry, InstancedBufferGeometry, InstancedBufferAttribute, BufferGeometry, BufferAttribute, WebGLRenderTarget, DataTexture, NearestFilter, LinearFilter, RepeatWrapping, CustomBlending, ZeroFactor, OneFactor, SrcColorFactor, DoubleSide, DynamicDrawUsage, Vector3 } from 'three'
import * as S from './shaders.js'
import * as D2 from './dungeon.js'
import { plan } from './lands.js'
import { decor, bars, slab, flora } from './props.js'
import { SHUT } from './props-wild.js'
import { colour, GROUNDS, TONE } from './tones.js'

const key = (x, z) => (Math.floor(x / 4) + 50) * 100 + Math.floor(z / 4) + 50
export const MAXTREES = 420
const TILE = 8, NT = 10, SIDE = TILE * NT, RES = { toy: 16, big: 26 }, CH = 24, NEAR = 34, GONE = 58, SLICE = 1.2, MAXF = 220
export function makeWorld({ gl, cam, scene, U, mat, add, hex }) {
  const tex = n => { const t = new DataTexture(new Uint8Array(n * n * 4), n, n); t.minFilter = t.magFilter = LinearFilter; return t }, plans = {}, none = tex(1)
  U.uTor.value = SIDE; Object.assign(U, { uPlan: { value: none }, uBio: { value: none }, uSpan: { value: 100 }, uSet: { value: 0 }, uGr: { value: 1 }, uGc: { value: Array.from({ length: 9 }, () => new Vector3()) }, uTile: { value: new Vector3(0, 0, TILE / 2) } })
  const solidM = mat(S.solidVS, S.solidFS), wallM = mat(S.wallVS, S.wallFS), leafM = mat(S.treeVS, S.treeFS, { side: DoubleSide }), fallM = mat(S.fallVS, S.fallFS, { side: DoubleSide }), out = new Map(), cave = new Map(), rts = {}
  const put = (cells, x, z, r) => { const s = { x, z, r }; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(x + i * 4, z + j * 4); cells.has(k) || cells.set(k, []); cells.get(k).push(s) } }
  const drop = m => { if (m) { scene.remove(m); m.geometry.dispose() } return null }
  const W = { M: null, cells: out, fires: [], barsM: null, slabM: null, hallM: null, hallP: null, grateM: null, fallM: null, cost: { tile: 0, chunk: 0, tiles: 0 } }
  const chunks = new Map(), flo = new Map(); let job = null, zone = 0, look = '', lots = new Map(), trees = new Map(), stones = new Map()
  const push = (m, k, v) => { let l = m.get(k); if (!l) m.set(k, l = []); l.push(v) }, tk = (i, j) => (i + 500) * 1000 + j + 500, seat = v => Math.floor(v / TILE)

  // ---- Mappa all'aperto. Rifarla uguale non costa nulla
  W.load = (id, seed) => {
    if (W.M && W.M.id === id && W.M.seed === seed) return false
    const M = W.M = plan(id, seed), F = M.F, key_ = M.wild ? 'wild' : 'land'; let P = plans[key_]
    if (!P || !M.wild) {
      P ||= plans[key_] = { t: tex(F), b: M.bio ? tex(F) : none }; const d = P.t.image.data, b = v => Math.max(0, Math.min(255, v * 255)); for (let i = 0, k = 0; i < F * F; i++) { d[k++] = b((M.edge[i] + 8) / 16); d[k++] = b(M.path[i] / 8); d[k++] = b((M.liq[i] + 4) / 8); d[k++] = b(M.court[i]) } P.t.needsUpdate = true
      if (M.bio) { P.b.image.data = M.bio; P.b.needsUpdate = true }
    }
    U.uPlan.value = P.t; U.uBio.value = P.b; U.uSpan.value = M.SPAN; U.uEnd.value.set(...M.end)
    empty(); look = ''; W.shut = null; seats(); if (M.door) { D2.DOOR.splice(0, 2, ...M.door); D2.TOMB.splice(0, 2, ...M.tomb) }
    lots = new Map(); trees = new Map(); stones = new Map(); const c = M.wild ? CH : 1000; for (const m of M.marks) if (m.k !== 'barrier') { const k = tk(Math.floor(m.x / c), Math.floor(m.z / c)); lots.has(k) || lots.set(k, { m: [], r: [] }); lots.get(k).m.push(m) } for (const m of M.rocks) { const k = tk(Math.floor(m.x / c), Math.floor(m.z / c)); lots.has(k) || lots.set(k, { m: [], r: [] }); lots.get(k).r.push(m) }
    for (const t of M.trees) push(trees, tk(seat(t.x), seat(-t.z)), t); for (const o of M.solids) if (o.r > .45) push(stones, tk(seat(o.x), seat(-o.z)), o)
    W.fires = [[0, 0, .85]]; for (const m of M.marks) if (m.k === 'shrine') W.fires.push([m.x, m.z, 1.2]); else if (m.k === 'gate') W.fires.push([m.x * .93, m.z * .93]); else if (m.k === 'forge') W.fires.push([m.x - .7, m.z + .9]); else if (m.k === 'lamp') W.fires.push([m.x + .5, m.z + .5]); else if (m.k === 'embers') W.fires.push([m.x, m.z, .35]); else if (m.k === 'mound') W.fires.push([m.x + .6, m.z + 1.4]); else if (m.k === 'altar' || m.k === 'bowl') W.fires.push([m.x, m.z + .6]); else if (m.k === 'pillar' && m.v % 2 === 0) W.fires.push([m.x, m.z]); else if (m.k === 'elder' || m.k === 'crowpost') W.fires.push([m.x + 1, m.z + 1])
    if (M.door) W.fires.push(M.door); if (M.back) W.fires.push(M.start)
    for (const [k, f] of flo) { drop(f.m); flo.delete(k) } for (const k of new Set(M.trees.map(t => t.k))) if (k) { const g = flora(k), i = new InstancedBufferAttribute(new Float32Array(MAXF * 4), 4).setUsage(DynamicDrawUsage); g.setAttribute('iP', i); flo.set(k, { m: add(g, leafM, 2), i, n: 0 }) }
    W.fallM = drop(W.fallM); if (M.fall) { const f = M.fall, g = new PlaneGeometry(f.w, f.h + .8, 1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + (f.h + .8) / 2; p.setY(i, y); p.setZ(i, .5 + (1 - y / f.h) * .9) } g.rotateY(Math.PI / 4).translate(f.x, 0, f.z); W.fallM = add(g, fallM, 2) }
    return true
  }
  const seats = () => { out.clear(); for (const s of W.M.solids) put(out, s.x, s.z, s.r); if (W.M.wild && W.shut) for (const e of W.M.exits) if (e.bar && W.shut.includes(e.land)) for (const t of SHUT) put(out, e.bar[0] - e.bdir[1] * t - e.bdir[0] * (e.land === 1 ? 4.6 : 0), e.bar[1] + e.bdir[0] * t - e.bdir[1] * (e.land === 1 ? 4.6 : 0), .7) }
  const empty = () => { job = null; for (const m of chunks.values()) drop(m); chunks.clear() }
  // ---- Dungeon
  W.under = (land, seed) => {
    if (!D2.build(land, seed) && W.hallM) return false; for (const k of ['hallM', 'hallP', 'grateM']) W[k] = drop(W[k]); cave.clear()
    W.hallM = add(D2.walls(), wallM); W.hallP = add(D2.furniture((x, z, r) => put(cave, x, z, r)), solidM); W.grateM = add(D2.grate(), solidM); W.fresh = true; return true
  }
  W.free = () => { for (const k of ['hallM', 'hallP', 'grateM']) W[k] = drop(W[k]) }   // in superficie il dungeon non serve
  W.use = z => { zone = z; W.cells = z ? cave : out; if (z) empty() }
  // shut = strade chiuse da uno sbarramento, sealed = ingresso del dungeon o scala di fondo ancora chiusi
  W.gates = (shut, sealed) => { const M = W.M; if (!M) return; if (M.wild && String(shut) !== String(W.shut)) { W.shut = [...shut]; if (!shut.includes(1)) M.carveNorth(); W.barsM = drop(W.barsM); W.barsM = add(bars(M, shut), solidM); if (L) hue(W.barsM); seats() } else if (!M.wild) W.barsM = drop(W.barsM); W.sealed = sealed; W.show() }
  W.show = () => { for (const m of chunks.values()) if (m) m.visible = !zone; for (const k of ['barsM', 'fallM']) if (W[k]) W[k].visible = !zone; if (W.slabM) W.slabM.visible = !zone && !!W.sealed; for (const k of ['hallM', 'hallP']) if (W[k]) W[k].visible = !!zone; if (W.grateM) W.grateM.visible = !!zone && !!W.sealed; for (const f of flo.values()) f.m.visible = !zone }

  // ---- Colori: gli stessi oggetti in ogni aspetto e in ogni terra, cambiano solo i materiali
  let L = null
  const place = () => zone ? D2.land : W.M.id, shades = new Map()
  function hue(m, k = 1) { if (m) for (const _ of tint(m, k)); }
  function* tint(m, k = 1) { const a = m.geometry.attributes.aC, f = L.fire ? L.fire.slice(0, 3).map(v => v * 1.4) : [2.2, 1.5, .8].map((v, i) => v * L.T.fire[i]), ids = m.geometry.ids, q = a.array, z = a.itemSize; for (let j = 0, o = 0; j < ids.length; j++, o += z) { if (j % 3000 === 2999) yield; const n = ids[j]; let v = shades.get(n + k); if (!v) shades.set(n + k, v = n === 'glow' ? f : hex(colour(n, L, place())).map(q => q * (n === 'void' ? 1 : k))); q[o] = v[0]; q[o + 1] = v[1]; q[o + 2] = v[2]; if (z === 4) q[o + 3] = m.geometry.leaf?.has(n) ? 1 : 0 } a.needsUpdate = true }
  W.col = n => hex(colour(n, L, place()))
  let dark = false, dead = null
  // Cambia aspetto, terra o zona: colori nuovi e terreno da ridipingere tutto attorno alla camera
  W.paint = (lk, tree, x, z) => {
    L = lk; const M = W.M, T = TONE[place()], was = look; dark = !!L.pal; dead = tree; look = M.id + ':' + M.seed + dark; shades.clear()
    if (!zone && look !== was) { empty(); if (M.tomb && !(W.slabM && W.slabM.of === M)) { W.slabM = drop(W.slabM); W.slabM = add(slab(M), solidM); W.slabM.of = M } }
    U.uSet.value = T.set; U.uGr.value = T.grass; U.uLq.value = place() === 2 ? 1 : place() === 4 ? 2 : 0; L.water.forEach((c, j) => U.uWa.value[j].set(...c)); (GROUNDS[place()] || GROUNDS[0]).forEach((c, j) => U.uGc.value[j].set(...c))
    if (zone) { hue(W.hallP, 1.45); hue(W.grateM, 1.45) } else { for (const m of chunks.values()) hue(m); for (const k of ['barsM', 'slabM']) hue(W[k]); for (const f of flo.values()) hue(f.m) }
    ;['tile', 'tile2', 'mud', 'blood'].forEach((k, j) => U.uTl.value[j].set(...W.col(k)))
    job = null; done.fill(-1); shadeOf(); W.roll(x, z, true); W.show()
  }

  // ---- Terreno: un riquadro = il dipinto più le ombre di ciò che gli sta attorno
  const quad = new PlaneGeometry(2, 2), mul = { depthTest: false, transparent: true, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, side: DoubleSide }
  const sc = new Scene(), sheet = (vs, fs) => { const m = new Mesh(quad, mat(vs, fs, { depthTest: false })); m.frustumCulled = false; sc.add(m); return m }, toy = sheet(S.bakeVS, S.bakeFS), dim = sheet(S.bakeVS, S.darkBakeFS)
  const many = (g, m, order) => { const i = new InstancedBufferAttribute(new Float32Array(200 * 4), 4).setUsage(DynamicDrawUsage); g.setAttribute('iP', i); const o = new Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; sc.add(o); return { o, i, n: 0, put(x, z, s, r) { if (this.n < 200) i.setXYZW(this.n++, x, z, s, r) }, end(on) { g.instanceCount = this.n; o.visible = on && this.n > 0; i.needsUpdate = true; this.n = 0 } } }
  const sg = new InstancedBufferGeometry(); sg.setAttribute('position', quad.attributes.position); sg.setIndex(quad.index); const blob = many(sg, mat(S.shadowVS, S.shadowFS, mul), 1), bm = mat(S.branchVS, S.branchFS, mul), boughs = new Map(), done = new Int32Array(NT * NT).fill(-1)
  // L'ombra dei rami viene dalla forma vera di ogni specie
  function shadeOf() { for (const q of boughs.values()) { sc.remove(q.o); q.o.geometry.dispose() } boughs.clear(); if (!dark || zone) return; for (const k of [0, ...flo.keys()]) { const src = k ? flo.get(k).m.geometry : dead; if (!src) continue; const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(src.attributes.position.array, 3)); boughs.set(k, many(g, bm, 2)) } }
  const target = () => { const k = dark || zone ? 'big' : 'toy'; for (const o in rts) if (o !== k) { rts[o].dispose(); delete rts[o] } const n = SIDE * RES[k]; return rts[k] ||= Object.assign(new WebGLRenderTarget(n, n, { minFilter: NearestFilter, magFilter: NearestFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, depthBuffer: false }), { scissorTest: true }) }
  function lay(i, j) {
    const t = target(), n = t.width / NT, a = (i % NT + NT) % NT, b = (j % NT + NT) % NT, big = dark || zone; toy.visible = !big; dim.visible = !!big; U.uTile.value.x = (i + .5) * TILE; U.uTile.value.y = -(j + .5) * TILE
    if (!zone) for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) {
      const k = tk(i + p, j + q), l = trees.get(k), o = stones.get(k)
      if (l) for (const t of l) { dark ? blob.put(t.x - .3, t.z + .2, t.s * .55, 0) : blob.put(t.x, t.z, t.s * 1.5, 0); if (dark) boughs.get(t.k)?.put(t.x, t.z, t.s, t.r) } if (o) for (const s of o) dark ? blob.put(s.x - .3, s.z + .2, s.r * 1.25, 0) : blob.put(s.x, s.z, s.r * 1.5, 0)
    }
    blob.end(!zone); const br = !!(L.shade?.[0] || L.shade?.[1]); for (const q of boughs.values()) q.end(!zone && br)
    t.viewport.set(a * n, b * n, n, n); t.scissor.set(a * n, b * n, n, n); gl.setRenderTarget(t); gl.render(sc, cam); gl.setRenderTarget(null); U.uGround.value = t.texture; done[b * NT + a] = tk(i, j)
  }
  function* chunk(k, l) {
    const g = yield* decor(W.M.id, dark, l.m, l.r); if (!g.ids.length) { g.dispose(); chunks.set(k, null); return }
    yield; g.computeBoundingSphere(); yield; yield* tint({ geometry: g }); const m = add(g, solidM); m.frustumCulled = true; m.visible = !zone; chunks.set(k, m)
  }
  // Un passo: prepara ciò che sta per vedersi attorno a x, z. all: tutto subito, durante una dissolvenza
  W.roll = (x, z, all) => {
    if (!L) return; const i0 = Math.round(x / TILE - NT / 2), j0 = Math.round(-z / TILE - NT / 2)
    for (let n = 0; n < (all ? NT * NT : 4); n++) {                     // uno a fotogramma; fino a quattro solo se ne manca uno in vista
      let b = null, m = 1e9; const now = performance.now(); for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) { const I = i0 + i, J = j0 + j; if (done[((J % NT + NT) % NT) * NT + (I % NT + NT) % NT] === tk(I, J)) continue; const d = Math.max(Math.abs((I + .5) * TILE - x), Math.abs(-(J + .5) * TILE - z)); if (d < m) { m = d; b = [I, J]; if (all) { i = j = NT } } }
      if (!b || (n && !all && m > 26)) break; lay(...b); if (!all) { W.cost.tiles++; W.cost.tile = Math.max(W.cost.tile, performance.now() - now) }
    }
    if (!zone) {
      const c = W.M.wild ? CH : 1000, far = (k, r) => { const i = Math.floor(k / 1000) - 500, j = k % 1000 - 500; return W.M.wild && Math.max(Math.abs((i + .5) * c - x), Math.abs((j + .5) * c - z)) > r + c / 2 }, t1 = performance.now()
      if (all) { job = null; for (const [k, l] of lots) if (!chunks.has(k) && !far(k, NEAR)) for (const _ of chunk(k, l)); return }
      if (job && far(job.k, GONE)) job = null
      if (!job) { let b = 1e9; for (const [k, l] of lots) if (!chunks.has(k) && !far(k, NEAR)) { const d = Math.hypot((Math.floor(k / 1000) - 499.5) * c - x, (k % 1000 - 499.5) * c - z); if (d < b) { b = d; job = { k, l } } } if (job) job.go = chunk(job.k, job.l) }
      if (job) { const lim = far(job.k, 22) ? SLICE : SLICE * 3; let end; do end = job.go.next().done; while (!end && performance.now() - t1 < lim); if (end) job = null; W.cost.chunk = Math.max(W.cost.chunk, performance.now() - t1) }   // se sta per vedersi si va più in fretta
      else for (const [k, m] of chunks) if (far(k, GONE)) { drop(m); chunks.delete(k); break }
    }
  }
  // Alberi in vista: quelli di sempre a base(albero), gli altri nella loro mesh
  W.plant = (tx, tz, hw, hh, RIGHT, UP, base) => {
    for (const f of flo.values()) f.n = 0; const r = (hw + hh * 1.5 + 8) * .75, a0 = seat(tx - r), a1 = seat(tx + r), b0 = seat(-tz - r), b1 = seat(-tz + r)
    for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) { const l = trees.get(tk(i, j)); if (l) for (const t of l) { const dx = t.x - tx, dz = t.z - tz, a = dx * RIGHT.x + dz * RIGHT.z, u = dx * UP.x + dz * UP.z; if (a < -hw || a > hw || u > hh + 1 || u < -hh - 4.6) continue; const f = flo.get(t.k); if (!f) base(t); else if (f.n < MAXF) f.i.setXYZW(f.n++, t.x, t.z, t.s, t.r) } }
    for (const f of flo.values()) { f.m.geometry.instanceCount = f.n; f.i.needsUpdate = true; f.m.visible = f.n > 0 }
  }
  // ---- Ingombri: fuori dall'orlo non si va, e gli oggetti si aggirano
  W.wet = (x, z) => W.M.wet(x, z) > .05
  W.wall = (x, z, r = 0) => zone ? !D2.open(x, z) : W.M.inside(x, z) < r - .25
  const HARD = { x: 0, z: 0, r: 1, wall: 1 }
  W.near = (x, z, r) => { if (W.wall(x, z, zone ? 0 : r)) { HARD.x = x; HARD.z = z; return HARD } const l = W.cells.get(key(x, z)); if (l) for (const s of l) if ((x - s.x) ** 2 + (z - s.z) ** 2 < (r + s.r) ** 2) return s; return null }
  function hem(o, r) {
    const I = W.M.inside; let e = I(o.x, o.z); if (e < -.8 && o.lx !== undefined) { const x = o.lx, z = o.lz; let k = .9; for (; k > 0; k -= .1) if (I(x + (o.x - x) * k, z + (o.z - z) * k) > r) break; k = Math.max(0, k); o.x = x + (o.x - x) * k; o.z = z + (o.z - z) * k; e = I(o.x, o.z) }
    for (let i = 0; i < 4 && e < r; i++) { const a = I(o.x + .3, o.z) - I(o.x - .3, o.z), b = I(o.x, o.z + .3) - I(o.x, o.z - .3), l = Math.hypot(a, b) || 1, s = Math.min(.5, r - e + .01); o.x += a / l * s; o.z += b / l * s; e = I(o.x, o.z) } if (e > r - .1) { o.lx = o.x; o.lz = o.z }
  }
  W.collide = (o, r) => {
    zone ? D2.block(o, r) : hem(o, r); const l = W.cells.get(key(o.x, o.z)); if (l) for (const s of l) { const dx = o.x - s.x, dz = o.z - s.z, m = r + s.r, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2); o.x = s.x + dx / d * m; o.z = s.z + dz / d * m } } zone ? D2.block(o, r) : hem(o, r)
  }
  W.nav = () => zone ? D2 : W.M.grid
  W.fire = (x, z) => { let b = W.fires[0], m = 1e9; for (const f of W.fires) { const d = (f[0] - x) ** 2 + (f[1] - z) ** 2; if (d < m) { m = d; b = f } } W.fireD = Math.sqrt(m); return b }
  // Prepara in sottofondo gli shader che servono solo più tardi (terreno cupo e muri del dungeon): compilati al primo ingresso fermavano il gioco mezzo secondo
  W.warm = () => { const s = new Scene(); for (const m of [dim.material, toy.material, blob.o.material, bm, wallM, solidM, leafM]) s.add(new Mesh(quad, m)); const was = gl.getRenderTarget(); gl.setRenderTarget(target()); const p = gl.compileAsync(s, cam); gl.setRenderTarget(was); return p }
  // Memoria di grafica che dipende dal mondo, in byte: terreno, mappe, arredi
  W.size = () => { let geo = 0; for (const m of [...chunks.values(), ...[...flo.values()].map(f => f.m), W.barsM, W.slabM, W.hallM, W.hallP]) if (m) for (const k in m.geometry.attributes) geo += m.geometry.attributes[k].array.byteLength; return { rt: Object.values(rts).reduce((a, t) => a + t.width * t.height * 4, 0), plan: Object.values(plans).reduce((a, p) => a + p.t.image.data.length + (p.b === none ? 0 : p.b.image.data.length), 0), geo, chunks: chunks.size, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures } }
  return W
}
