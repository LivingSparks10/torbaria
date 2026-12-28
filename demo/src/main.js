import './passaggio.js'
import {
  WebGLRenderer, Scene, OrthographicCamera, WebGLRenderTarget, DepthTexture, NearestFilter, LinearFilter, RepeatWrapping,
  DataTexture, ShaderMaterial, Mesh, Points, BufferGeometry, InstancedBufferGeometry, BufferAttribute, InstancedBufferAttribute,
  BoxGeometry, CylinderGeometry, IcosahedronGeometry, PlaneGeometry, Vector2, Vector3, Vector4, DynamicDrawUsage,
  Data3DTexture, RGBAFormat, CustomBlending, ZeroFactor, OneFactor, SrcColorFactor, DoubleSide, ColorManagement
} from 'three'
import * as S from './shaders.js'
import { SLOTS, score, SLOTN, RAR, STAT, roll, total, english } from './items.js'
import * as PK from './packs.js'
import { GEMS, gain as gainGem, count as gemCount, spend as spendGems, shed, salvage, surplus, worth, isGem, gem } from './gems.js'
import { COLS, ROWS, sizeOf, settle, plan, stow, take, wear, wearBest, takeOff, tidy } from './bag.js'
import { bagView } from './bagui.js'
import { ARMS, armOf, formOf, traits, usable, uniqueFor } from './arms.js'
import { onTap, screenSize, unscroll, watchSize, canInstall, installPopup } from './screen.js'
import { LOOKS, STYLES, lut } from './looks.js'
import { ITEMS, iconOf, figure } from './icons.js'
import { ui, skin, paint, repaint, iconEl, vial, portrait, mix } from './ui.js'
import * as D2 from './dungeon.js'
import { MATS, loadModels, vatGeometry, deadTree, vatTexture } from './dark.js'
import { makeWorld, MAXTREES } from './world.js'
import { INFO, HOME, plan as landOf } from './lands.js'
import { roam, GUARD } from './roam.js'
import { chartFor } from './chart.js'
import { VILLAGE } from './wild.js'
import { landLook } from './tones.js'
import { FOLK, ORDER, townPanel, services } from './village.js'
import { itemName } from './shop.js'
import * as quest from './quest.js'
import { toyWear, darkWear } from './gear.js'
import { soundscape } from './audio.js'
import { music, themeFor, land as musicLand } from './music.js'
import { emit, on, on as hear, ext } from './bus.js'
import { gold, earn, pay, purse } from './gold.js'
import { LVMAX, need, reward, grown, climb } from './growth.js'
import { SKILLS, WEBS, mendWeb, tally } from './web.js'
import { roles } from './roles.js'
import { arts } from './arts.js'
import { webPage, openWeb } from './webui.js'
import { daytime, isNight, tickDay, tintDay } from './day.js'
import { DEFAULTS, mend, settingsPanel } from './settings.js'
import { cardPages, openGrimoire, close as closeCards, idle as cardsIdle } from './grimoire.js'
import { openDuel, openTrade, duelNow, duel } from './table.js'
import * as deckOf from './cards.js'
import { MONSTERS, BY, bossOf, pick } from './monsters.js'
import { BEASTS } from './beasts.js'
import { bake } from './bodies.js'
import { foeSkills } from './skills-foe.js'
import { bossMinds } from './bosses.js'
import { startCloud } from './cloud.js'
import { coopFor, LOBBY } from './coop.js'
import { roomPanel } from './ritrovo.js'
import { SIP, tending } from './cure.js'
import { questions } from './chiedi.js'
import { trades } from './scambio.js'
import { voices } from './voci.js'
import { pulisciNome } from './nomi.js'

ColorManagement.enabled = false
const $ = id => document.getElementById(id)
let seed = 7
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const rr = (a, b) => a + (b - a) * rnd(), R = Math.random
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches

// ================= Renderer: si disegna a circa 200 texel sul lato corto, poi ingrandisce il CSS
const canvas = $('c')
const gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' })
gl.setPixelRatio(1); gl.autoClear = false; gl.info.autoReset = false
let T = 16, TS = 16   // texel per unità di mondo: a schermo (dipende dallo stile, vedi resize) e negli sprite fotografati
const YAW = Math.PI / 4, PITCH = .75, FAR = 90
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH)
const RIGHT = new Vector3(cy, 0, -sy), UP = new Vector3(-sy * sp, cp, -cy * sp), BACK = new Vector3(sy * cp, sp, cy * cp)
const cam = new OrthographicCamera(-1, 1, 1, -1, .1, FAR)
cam.quaternion.setFromRotationMatrix(cam.matrix.clone().makeBasis(RIGHT, UP, BACK))
let W = 2, H = 2, K = 2
const rt = new WebGLRenderTarget(2, 2, { minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: new DepthTexture(2, 2) })

// ================= Texture di rumore ripetibile
function noiseTex() {
  const N = 256, d = new Uint8Array(N * N * 4), L = {}
  const layer = p => L[p] ||= Float32Array.from({ length: p * p }, rnd)
  const v = (x, y, p) => { const g = layer(p), u = x / N * p, w = y / N * p, i = u | 0, j = w | 0; let f = u - i, h = w - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const a = (m, n) => g[m % p + (n % p) * p]; return (a(i, j) * (1 - f) + a(i + 1, j) * f) * (1 - h) + (a(i, j + 1) * (1 - f) + a(i + 1, j + 1) * f) * h }
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) {
    d[k] = 255 * (v(x, y, 4) * .55 + v(x, y, 9) * .28 + v(x, y, 21) * .17)
    d[k + 1] = 255 * (v(x, y, 16) * .5 + v(x, y, 34) * .3 + v(x, y, 70) * .2); d[k + 3] = 255
  }
  const t = new DataTexture(d, N, N); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t
}
const U = {
  uTime: { value: 0 }, uNoise: { value: noiseTex() }, uGround: { value: null }, uTor: { value: 80 }, uEnd: { value: new Vector2(40, 48) }, uLq: { value: 0 }, uPix: { value: new Vector2() }, uBake: { value: 0 },
  uLP: { value: [0, 1, 2, 3].map(() => new Vector4(0, -99, 0, 1)) }, uLC: { value: [0, 1, 2, 3].map(() => new Vector3()) },
  uTs: { value: 16 }, uPs: { value: 1 }, uDay: { value: new Vector3(1, 1, 1) }, uHat: { value: 1 }, uPart: { value: 1 }, uMist: { value: new Vector3() },
  uZn: { value: 0 }, uMap: { value: D2.mapT }, uDark: { value: 0 }, uT: { value: 16 }, uFoc: { value: new Vector3() }, uSunD: { value: new Vector3(0, 1, 0) }, uSunC: { value: new Vector3() }, uAmb: { value: new Vector3() }, uFogC: { value: new Vector3() }, uBm: { value: new Vector4() }, uFogA: { value: 0 }, uShD: { value: new Vector3() },
  uWa: { value: [0, 1, 2].map(() => new Vector3()) }, uMote: { value: new Vector3(.93, .84, .58) }, uTl: { value: [0, 1, 2, 3].map(() => new Vector3()) },
  uHero: { value: new Vector3() }, uHV: { value: new Vector3() }, uCam: { value: new Vector3() }, uR: { value: RIGHT }, uU: { value: UP }
}
const mat = (vs, fs, o = {}, u = {}) => new ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...u }, ...o })
const scene = new Scene(); scene.matrixWorldAutoUpdate = false
const add = (g, m, order = 0) => { const o = new Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; scene.add(o); return o }

let zone = 0   // 0 all'aperto (villaggio o terra), 1 dungeon
// Unisce forme semplici in una sola geometria (colore e parte del corpo per vertice)
function builder(parts) {
  const pos = [], nor = [], col = [], prt = [], ex = []
  return {
    add(g, c, { part = 0, pv = [0, 0, 0], e = 0, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, taper = 1 } = {}) {
      g = g.index ? g.toNonIndexed() : g
      if (taper !== 1) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - b.min.y) / (b.max.y - b.min.y), k = 1 + (taper - 1) * t; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } }
      rx && g.rotateX(rx); rz && g.rotateZ(rz); ry && g.rotateY(ry); g.translate(x, y, z); g.computeVertexNormals()
      const p = g.attributes.position.array, n = g.attributes.normal.array, h = hex(c)
      for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); parts ? (col.push(...h, e), prt.push(part, ...pv)) : (col.push(...h), ex.push(0)) }
      return this
    },
    done(inst) {
      const g = inst ? new InstancedBufferGeometry() : new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
      g.setAttribute('aC', new BufferAttribute(new Float32Array(col), parts ? 4 : 3)); parts && g.setAttribute('aPart', new BufferAttribute(new Float32Array(prt), 4)); return g
    }
  }
}
const box = (w, h, d) => new BoxGeometry(w, h, d), cyl = (a, b, h, n) => new CylinderGeometry(a, b, h, n)

let grassM
// Alberi ramati: nuclei scuri + foglie che guardano la camera, senza texture né trasparenza
const treeG = new InstancedBufferGeometry(), treeI = new InstancedBufferAttribute(new Float32Array(MAXTREES * 4), 4).setUsage(DynamicDrawUsage)
{
  const p = [], n = [], c = [], q = []
  const push = (g, col, leaf) => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const a = g.attributes; for (let i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); c.push(...hex(col), leaf); q.push(0, 0, 0, 0) } }
  push(cyl(.13, .27, 2.3, 5).translate(0, 1.1, 0), 0x4a3436, 0)
  push(cyl(.06, .1, 1.1, 4).rotateZ(-.8).translate(.4, 1.9, 0), 0x4a3436, 0)
  const blobs = [[0, 3.15, 0, .95], [.75, 2.6, .25, .75], [-.65, 2.65, .35, .72], [-.1, 2.55, -.7, .72]], tones = [0x8f3f2c, 0xa9522f, 0xc46a35, 0xd98a42]
  for (const [x, y, z, r] of blobs) {
    push(new IcosahedronGeometry(r * .86, 0).translate(x, y, z), 0x5a2a2c, 1)
    for (let i = 0; i < 25; i++) {
      const u = 1 - 2 * (i + .5) / 25, a = i * 2.39996, s = Math.sqrt(1 - u * u), d = [Math.cos(a) * s, u, Math.sin(a) * s], sz = rr(.15, .27), ro = rr(0, 6.28), col = hex(tones[Math.min(3, Math.max(0, Math.floor((u * .5 + .5) * 3 + rnd() * 1.3)))])
      for (const k of [0, 1, 2, 0, 2, 3]) { const an = ro + k * Math.PI / 2, e = sz * (k % 2 ? 1 : 1.5); p.push(x + d[0] * r, y + d[1] * r, z + d[2] * r); n.push(...d); c.push(...col, 1); q.push(Math.cos(an) * e, Math.sin(an) * e, k === 0 || k === 3 ? -1 : 1, k < 2 ? -1 : 1) }
    }
  }
  treeG.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); treeG.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3))
  treeG.setAttribute('aC', new BufferAttribute(new Float32Array(c), 4)); treeG.setAttribute('aQ', new BufferAttribute(new Float32Array(q), 4)); treeG.setAttribute('iP', treeI)
  treeG.mesh = add(treeG, mat(S.treeVS, S.treeFS, { side: DoubleSide }), 2)
}
// Erba
{
  const N = 2600, g = new InstancedBufferGeometry(), i = new Float32Array(N * 4)
  g.setAttribute('position', new BufferAttribute(new Float32Array([-.10, 0, 0, .06, 0, 0, -.12, .85, .05, -.02, 0, .05, .12, 0, .05, .10, 1, 0, .05, 0, -.03, .17, 0, -.03, .27, .7, 0]), 3))
  for (let k = 0; k < N; k++) { i[k * 4] = rr(0, 36); i[k * 4 + 1] = rr(0, 36); i[k * 4 + 2] = rr(.28, .62); i[k * 4 + 3] = rr(.4, 1.5) }
  g.setAttribute('iP', new InstancedBufferAttribute(i, 4)); g.instanceCount = N
  grassM = add(g, mat(S.grassVS, S.grassFS, { side: DoubleSide }), 3)
}
const gp = new PlaneGeometry(160, 160).rotateX(-Math.PI / 2)
add(gp, mat(S.groundVS, S.groundFS, {}, { uShade: { value: 1 } }), 5)   // il terreno per ultimo: quasi tutto è già coperto

// Mappe, dungeon, ingombri e terreno dipinto: world.js
const wd = makeWorld({ gl, cam, scene, U, mat, add, hex })

// ================= Personaggi
const kinds = []
const tone = o => o.fl > .05 ? o.fl : o.kind === 'custode' && DK ? o.rage ? 6 : 5 : o.champ && !o.tint ? 2 : -(o.tint || 0)   // bianco quando è colpito, azzurro se alleato o gelato, 2 raro
// L'esemplare raro si scrive cinque volte: lui e quattro copie piatte spostate di un texel (8-11), che fanno il contorno del suo colore
function write(a, n, max, o, ph = o.ph, mv = o.mv) { for (let i = 0, k = o.champ ? 5 : 1; i < k && n < max; i++, n++) { a.iP.setXYZW(n, o.x, o.y || 0, o.z, o.yaw); a.iA.setXYZW(n, ph, mv, o.at, i ? 7 + i : tone(o)); a.iB.setXY(n, o.s, o.dis || 0) } return n }
// slam: 0 fendente, 1 colpo dall'alto dei nemici, 2 tiro o incantesimo
function species(build, slam, size = 1, al = 1) {
  const max = 128, row = kinds.length * 8
  const g = build(builder(true), {}).done(true), mk = n => new InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(DynamicDrawUsage)
  const iP = mk(4), iA = mk(4), iB = mk(2); g.setAttribute('iP', iP); g.setAttribute('iA', iA); g.setAttribute('iB', iB); g.instanceCount = 0
  const full = add(g, mat(S.charVS, S.charFS, {}, { uSlam: { value: slam }, uAl: { value: al }, uElite: { value: new Vector3() } }), 1)
  let n = 0
  const k = {
    full, row, size, begin() { n = 0 }, put(o) { n = write({ iP, iA, iB }, n, max, o) },
    end() { g.instanceCount = n; full.visible = n > 0; iP.needsUpdate = iA.needsUpdate = iB.needsUpdate = true },
    again() { const q = species(build, slam, size, al); kinds.length = 7; return q },   // un'altra copia, per i compagni
    fit(set) { const q = build(builder(true), set).done(true); for (const a of ['position', 'normal', 'aC', 'aPart']) g.setAttribute(a, q.attributes[a]) }
  }
  kinds.push(k); return k
}
// Le cinque classi: stesso scheletro, sagome e colori ben diversi anche a venti pixel d'altezza
function body(b, { leg, boot, coat, belt, skin, sleeve, w = 1, long = 0 }) {
  const L = [.15 * w, .5, 0], Rr = [-.15 * w, .5, 0], x3 = .36 * w + .03, aL = [x3, 1.14, 0], aR = [-x3, 1.14, 0]
  for (const [x, p, v] of [[.15 * w, 1, L], [-.15 * w, 2, Rr]]) b.add(box(.2, .52, .22), leg, { x, y: .27, part: p, pv: v }).add(box(.23, .14, .32), boot, { x, y: .07, z: .04, part: p, pv: v })
  b.add(box(.7 * w, .78 + long, .5), coat, { y: .82 - long / 2, taper: .72 + (w > 1 ? .4 : 0) }).add(box(.62 * w, .1, .47), belt, { y: .74 }).add(box(.3, .28, .3), skin, { y: 1.4, part: 5 })
  for (const [x, p, v] of [[x3, 3, aL], [-x3, 4, aR]]) b.add(box(.18 * w, .48, .2), sleeve, { x, y: .95, part: p, pv: v }).add(box(.15, .13, .16), skin, { x, y: .68, part: p, pv: v })
  return b
}
const heroes = [
  // Amazzone: cappuccio verde con penna rossa, arco
  species((b, w) => {
    body(b, { leg: 0x5a4636, boot: 0x7a4f34, coat: 0x4f8f4a, belt: 0xe0b45a, skin: 0xb97f5c, sleeve: 0xd8c79a })
    if (!w.testa) b.add(cyl(.12, .3, .34, 6), 0x72b85a, { y: 1.62, z: -.04, part: 5 }).add(box(.36, .2, .16), 0x72b85a, { y: 1.44, z: -.14, part: 5 }).add(box(.06, .42, .12), 0xe0484f, { x: .16, y: 1.8, z: -.1, rx: -.5, part: 5 }); b.add(box(.5, .62, .08), 0x3f7a45, { y: .92, z: -.28 })
    const h = [-.39, .72, .08]
    b.add(cyl(.09, .11, .5, 5), 0x8a5a3a, { x: .14, y: 1.12, z: -.36, rz: .4 }).add(box(.08, .16, .1), 0xfff0d0, { x: .04, y: 1.4, z: -.36, rz: .4 })
    return toyWear(b, 'falconiera', w).add(box(.025, 1.32, .025), 0xfff6de, { x: -.4, y: .8, z: .08, part: 6, pv: h })
  }, 2, 1, .95),
  // Barbaro: largo, barba rossa, scure a due lame
  species((b, w) => {
    body(b, { leg: 0x4c4252, boot: 0x5f3d2c, coat: 0xa83f36, belt: 0x4a3230, skin: 0xd19a72, sleeve: 0xd19a72, w: 1.32 })
    b.add(box(.98, .2, .6), 0xc9b08a, { y: 1.22 }).add(box(.36, .3, .16), 0xe07a34, { y: 1.27, z: .16, part: 5 }).add(box(.1, .7, .52), 0xd9645a, { y: .84 }); if (!w.testa) b.add(cyl(.2, .25, .16, 6), 0x5a4a68, { y: 1.6, part: 5 })
    return toyWear(b, 'boscaiolo', w)
  }, 0, 1, .95),
  // Negromante: tuba, cappotto lungo, vanga e lanterna verde
  species((b, w) => {
    body(b, { leg: 0x2f2b3c, boot: 0x3a3340, coat: 0x5a5478, belt: 0x8fd08a, skin: 0xd9d6c4, sleeve: 0x4a4566, long: .2 })
    if (!w.testa) b.add(cyl(.36, .38, .06, 8), 0x6a6290, { y: 1.55, part: 5 }).add(cyl(.25, .22, .46, 8), 0x5a5280, { y: 1.8, part: 5 }).add(cyl(.24, .24, .08, 8), 0x9ae08a, { y: 1.63, part: 5 })
    b.add(box(.17, .2, .17), 0x9cffb0, { x: .42, y: .52, z: .1, e: 1, part: 3, pv: [.39, 1.14, 0] }).add(box(.2, .06, .2), 0x3b3444, { x: .42, y: .65, z: .1, part: 3, pv: [.39, 1.14, 0] })
    return toyWear(b, 'becchino', w)
  }, 2, 1, .95),
  // Paladino: elmo a campana, scudo blu, maglio di bronzo
  species((b, w) => {
    body(b, { leg: 0x6b6676, boot: 0x8a7f86, coat: 0xe6dcc2, belt: 0xd9a03a, skin: 0xc08a66, sleeve: 0x9a98a8, w: 1.12 })
    if (!w.testa) b.add(cyl(.12, .3, .36, 8), 0xe8b440, { y: 1.62, part: 5 }).add(cyl(.32, .36, .08, 8), 0xffd970, { y: 1.45, part: 5 }).add(box(.09, .12, .09), 0xffefb0, { y: 1.84, part: 5 }); b.add(box(.2, .62, .04), 0x3f78c0, { y: .86, z: .25 })
    const a = [.43, 1.14, 0]
    b.add(box(.1, .66, .54), 0x3a6fb4, { x: .56, y: .88, z: .08, part: 3, pv: a }).add(box(.12, .24, .22), 0xffd05a, { x: .57, y: .92, z: .08, part: 3, pv: a }).add(box(.11, .08, .58), 0xd9d6cc, { x: .56, y: 1.2, z: .08, part: 3, pv: a })
    return toyWear(b, 'campanaro', w)
  }, 0, 1, .95),
  // Incantatrice: cappello storto, veste viola, bastone col cristallo
  species((b, w) => {
    body(b, { leg: 0x4a3350, boot: 0x5a3a5c, coat: 0xa8437e, belt: 0xffc65a, skin: 0x9a6648, sleeve: 0x7d3f96, long: .22 })
    if (!w.testa) b.add(cyl(.52, .56, .06, 9), 0x7a45a8, { y: 1.55, part: 5 }).add(cyl(.16, .3, .3, 7), 0x8f55c0, { y: 1.72, part: 5 }).add(cyl(.02, .16, .36, 6), 0x8f55c0, { x: .07, y: 2.0, z: -.06, rz: -.4, part: 5 }).add(cyl(.305, .31, .07, 7), 0xffc65a, { y: 1.61, part: 5 })
    b.add(box(.4, .36, .12), 0x3a2430, { y: 1.3, z: -.16, part: 5 })
    return toyWear(b, 'fattucchiera', w)
  }, 2, 1, .95),
]
// Sterpo: radice ambulante, braccia lunghe, un solo occhio acceso
const sterpoM = species(b => {
  const L = [.13, .45, 0], Rr = [-.13, .45, 0], aL = [.3, 1.02, .05], aR = [-.3, 1.02, .05]
  b.add(box(.12, .5, .13), 0x7d6272, { x: .13, y: .24, part: 1, pv: L }).add(box(.12, .5, .13), 0x7d6272, { x: -.13, y: .24, part: 2, pv: Rr })
  b.add(box(.36, .66, .32), 0x97727a, { y: .75, taper: 1.45, rx: .22 }).add(box(.5, .12, .4), 0xb9c86a, { y: 1.07, z: .06, rx: .2 })
  b.add(box(.32, .3, .32), 0xab8583, { y: 1.18, z: .22, part: 5, taper: .75 }).add(box(.2, .09, .04), 0xfff2a0, { y: 1.18, z: .385, part: 5, e: 1 })
  b.add(box(.06, .5, .06), 0x7d6272, { x: .13, y: 1.5, z: .12, rz: -.5, part: 5 }).add(box(.05, .36, .05), 0x7d6272, { x: -.12, y: 1.45, z: .1, rz: .7, part: 5 }).add(box(.05, .24, .05), 0x7d6272, { x: .3, y: 1.6, z: .12, rz: .6, part: 5 })
  for (const [x, p, v] of [[.32, 3, aL], [-.32, 4, aR]]) b.add(box(.11, .78, .12), 0x8c6c78, { x, y: .68, z: .05, part: p, pv: v }).add(box(.2, .2, .22), 0xb58f86, { x, y: .24, z: .08, part: p, pv: v })
  return b
}, 1)
// Ceppo: tronco tagliato con pugni di pietra
const ceppoM = species(b => {
  const L = [.24, .35, 0], Rr = [-.24, .35, 0], aL = [.62, .98, 0], aR = [-.62, .98, 0]
  b.add(box(.28, .4, .32), 0x6d5358, { x: .24, y: .2, part: 1, pv: L }).add(box(.28, .4, .32), 0x6d5358, { x: -.24, y: .2, part: 2, pv: Rr })
  b.add(cyl(.5, .6, .95, 8), 0x97634f, { y: .82 }).add(cyl(.47, .47, .06, 8), 0xd3a56c, { y: 1.31 }).add(cyl(.25, .25, .07, 8), 0xa87445, { y: 1.32 }).add(box(.6, .1, .3), 0x8f9c50, { y: 1.2, z: -.34 })
  b.add(box(.14, .1, .05), 0xffb648, { x: .17, y: 1.0, z: .54, e: 1 }).add(box(.14, .1, .05), 0xffb648, { x: -.17, y: 1.0, z: .54, e: 1 }).add(box(.42, .08, .05), 0x2a1f28, { y: .76, z: .57 })
  for (const [x, p, v] of [[.66, 3, aL], [-.66, 4, aR]]) b.add(box(.2, .55, .22), 0x87594c, { x, y: .76, part: p, pv: v }).add(new IcosahedronGeometry(.27, 0), 0xaaa4ae, { x, y: .4, z: .04, part: p, pv: v })
  return b
}, 1, 1.2)
// Trampoliere: gambe lunghe, funghi sulla schiena, gozzo acceso. Tira da lontano
const bollaM = species(b => {
  const L = [.14, .8, -.05], Rr = [-.14, .8, -.05]
  for (const [x, p, v] of [[.16, 1, L], [-.16, 2, Rr]]) b.add(box(.09, .8, .1), 0x8d7a52, { x, y: .42, z: -.02, part: p, pv: v }).add(box(.2, .07, .3), 0x6d5a3c, { x, y: .04, z: .06, part: p, pv: v })
  b.add(new IcosahedronGeometry(.32, 0), 0x6f7d4c, { y: 1, z: -.12 }).add(new IcosahedronGeometry(.23, 0), 0xb8ff6a, { y: .98, z: .2, e: .85 }).add(box(.24, .22, .26), 0x86945a, { y: 1.38, z: .26, part: 5 }).add(cyl(.07, .12, .34, 6), 0x5d6a40, { y: 1.36, z: .52, rx: -1.4, part: 5 })
  for (const x of [.09, -.09]) b.add(box(.06, .07, .05), 0xffe27a, { x, y: 1.46, z: .38, part: 5, e: 1 })
  for (const [x, y, z, r] of [[.14, 1.3, -.2, .2], [-.15, 1.22, -.28, .16], [0, 1.42, -.06, .13]]) b.add(cyl(.05, .05, .16, 5), 0xe6d8b0, { x, y: y - .08, z }).add(cyl(.04, r, .1, 7), 0xc0452f, { x, y, z })
  return b
}, 1)
// Segugio di radici: basso e veloce, sempre in branco
const rattoM = species(b => {
  for (const [x, z, p] of [[.16, .24, 1], [-.16, .24, 2], [.16, -.28, 2], [-.16, -.28, 1]]) b.add(box(.09, .36, .1), 0x6d4c48, { x, y: .18, z, part: p, pv: [x, .36, z] })
  b.add(box(.32, .28, .72), 0x8a5f58, { y: .46, z: -.05, taper: .8 }).add(box(.26, .24, .3), 0xb58f7a, { y: .56, z: .4, part: 5 }).add(box(.16, .12, .22), 0xd9c4a0, { y: .5, z: .62, part: 5 })
  for (const x of [.08, -.08]) b.add(box(.06, .06, .04), 0xffd05a, { x, y: .62, z: .56, part: 5, e: 1 }).add(box(.05, .26, .05), 0x5a3f3c, { x, y: .78, z: .3, rx: -.6, part: 5 })
  for (let i = 0; i < 3; i++) b.add(box(.05, .2, .06), 0xd9c4a0, { y: .66, z: .16 - i * .2, rx: -.4 })
  return b.add(box(.06, .06, .4), 0x6d4c48, { y: .56, z: -.56, rx: .4 })
}, 1)
// Custode della cripta: altissimo, corona di radici, brace nel petto
const custodeM = species(b => {
  const aL = [.72, 2.1, 0], aR = [-.72, 2.1, 0]
  b.add(cyl(.42, .85, 1.5, 9), 0x3f3a52, { y: .76 }).add(cyl(.46, .60, .16, 9), 0xc8963c, { y: 1.46 }).add(box(1.05, .95, .62), 0x5b5470, { y: 1.95, taper: 1.3 }).add(new IcosahedronGeometry(.24, 0), 0xff9a3e, { y: 1.85, z: .32, e: 1 })
  for (const y of [1.62, 1.84, 2.06]) b.add(box(.86, .07, .08), 0xe6dcc2, { y, z: .42 })
  b.add(box(.42, .42, .44), 0xe6dcc2, { y: 2.66, z: .22, part: 5 }).add(box(.26, .2, .3), 0xcdbf9c, { y: 2.5, z: .48, part: 5 })
  for (const x of [.11, -.11]) b.add(box(.1, .09, .05), 0xff7a2e, { x, y: 2.7, z: .45, part: 5, e: 1 })
  for (const q of [1, -1]) b.add(box(.09, .8, .09), 0x7d5a4a, { x: q * .34, y: 3.14, z: .1, rz: -q * .5, part: 5 }).add(box(.07, .45, .07), 0x7d5a4a, { x: q * .62, y: 3.4, z: .12, rz: -q * 1.1, part: 5 }).add(box(.07, .4, .07), 0x7d5a4a, { x: q * .28, y: 3.45, z: .1, rz: q * .3, part: 5 })
  for (const [x, p, v] of [[.8, 3, aL], [-.8, 4, aR]]) b.add(new IcosahedronGeometry(.32, 0), 0x8a8590, { x: x * .9, y: 2.25, part: p, pv: v }).add(box(.24, 1.5, .26), 0x4c465e, { x, y: 1.45, part: p, pv: v }).add(box(.3, .16, .32), 0xc8963c, { x, y: .95, part: p, pv: v }).add(new IcosahedronGeometry(.36, 0), 0x9a96a4, { x, y: .6, z: .04, part: p, pv: v })
  return b
}, 1)
kinds.length = 7   // l'atlante contiene solo le prime sette specie: le nuove, nello stile Sprite, sono modelli veri mossi a scatti

const blobI = new InstancedBufferAttribute(new Float32Array(128 * 3), 3).setUsage(DynamicDrawUsage), blobG = new InstancedBufferGeometry()
blobG.setAttribute('position', new PlaneGeometry(2, 2).attributes.position); blobG.setIndex(new PlaneGeometry(2, 2).index); blobG.setAttribute('iP', blobI)
add(blobG, mat(S.blobVS, S.blobFS, { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, side: DoubleSide }), 6)

const TOY = { falconiera: heroes[0], boscaiolo: heroes[1], becchino: heroes[2], campanaro: heroes[3], fattucchiera: heroes[4], sterpo: sterpoM, ceppo: ceppoM, bolla: bollaM, ratto: rattoM, custode: custodeM }, LIVE = new Set(['bolla', 'ratto', 'custode']), OLD5 = ['sterpo', 'ceppo', ...LIVE]
let cast = TOY   // chi va in scena: i modelli dell'aspetto scelto

// ================= Atlante: ogni specie fotografata in 8 direzioni x 16 pose, con una sola draw call a specie
const CELL = 64, TW = 80, TH = 96, look_ = { minFilter: NearestFilter, magFilter: NearestFilter }
let bakeToy
const atlas = new WebGLRenderTarget(CELL * 16, CELL * 8 * kinds.length, look_), tAtlas = new WebGLRenderTarget(TW * 4, TH, look_), TV = 4
{
  // Ogni specie ha la sua fascia: fotografate tutte insieme, le ultime finivano oltre il piano lontano della camera
  const s = new Scene(), c = cam.clone(); c.position.copy(BACK).multiplyScalar(45); c.updateMatrixWorld(); gl.setClearColor(0, 0)
  const shot = (t, w, h, y = 0) => { c.left = 0; c.right = w / TS; c.bottom = 0; c.top = h / TS; c.updateProjectionMatrix(); t.viewport.set(0, y, w, h); t.scissor.set(0, y, w, h); t.scissorTest = true; gl.setRenderTarget(t); gl.clear(); gl.render(s, c) }
  const at = (X, Y) => [RIGHT.x * X - sy * Y / sp, RIGHT.z * X - cy * Y / sp]        // punto del suolo che cade in quel texel
  const row = k => {
    k.begin(); for (let d = 0; d < 8; d++) for (let f = 0; f < 16; f++) { const [x, z] = at((f + .5) * CELL / TS, (d * CELL + 11) / TS); k.put({ x, z, yaw: d * Math.PI / 4, ph: f / 8 * 6.2832, mv: f < 8 ? 1 : 0, at: f < 8 ? 0 : (f - 7.5) / 8, fl: 0, s: k.size }) } k.end()
    s.add(k.full); shot(atlas, CELL * 16, CELL * 8, k.row * CELL); scene.add(k.full)
  }
  bakeToy = () => {
    gl.setClearColor(0, 0); U.uBake.value = 1; U.uHV.value.set(0, 0, 1e6); for (const k of kinds) row(k)
    for (let i = 0; i < TV; i++) { const [x, z] = at((i + .5) * TW / TS, 13 / TS); treeI.setXYZW(i, x, z, 1.05, i * 1.7) } treeG.instanceCount = TV; treeI.needsUpdate = true; treeG.mesh.visible = true
    s.add(treeG.mesh); shot(tAtlas, TW * 4, TH); scene.add(treeG.mesh); U.uBake.value = 0; gl.setRenderTarget(null); gl.setClearColor(0, 1)
  }
}
function sprites(max, tex, cw, ch, foot, tree) {
  const g = new InstancedBufferGeometry(), q = new PlaneGeometry(1, 1), a = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage), b = new InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(DynamicDrawUsage)
  g.setAttribute('position', q.attributes.position); g.setIndex(q.index); g.setAttribute('iS', a); g.setAttribute('iT', b)
  const m = add(g, mat(S.spriteVS, S.spriteFS, {}, { uAtlas: { value: tex }, uCell: { value: new Vector2(cw, ch) }, uFoot: { value: foot }, uTree: { value: tree } }), 1); let n = 0
  return { m, begin() { n = 0 }, put(x, z, c, r, fl = 0, dis = 0, y = 0) { if (n < max) { a.setXYZW(n, x, z, c, r); b.setXYZ(n++, fl, dis, y) } }, end() { g.instanceCount = n; a.needsUpdate = b.needsUpdate = true } }
}
const spC = sprites(128, atlas.texture, CELL, CELL, 11, 0), spT = sprites(MAXTREES, tAtlas.texture, TW, TH, 13, 1)
const still = {}, jerky = o => { Object.assign(still, o); still.yaw = Math.round(o.yaw / (Math.PI / 4)) * Math.PI / 4; still.ph = Math.floor(o.ph / 6.2832 * 8) / 8 * 6.2832; still.mv = o.mv > .15 ? 1 : 0; still.at = o.at > 0 ? (Math.floor(o.at * 8) + .5) / 8 : 0; still.champ = o.champ; still.y = o.y; return still }
const asSprite = (o, k) => LIVE.has(k) || o.champ || BEASTS[k] ? (cast[k] || beast(k)).put(jerky(o)) : cast !== TOY ? dkSprite(o, k) : spC.put(o.x, o.z, o.at > 0 ? 8 + Math.min(7, o.at * 8 | 0) : o.mv > .15 ? (Math.floor(o.ph / 6.2832 * 8 + .5) % 8 + 8) % 8 : 0, cast[k].row + ((Math.round(o.yaw / (Math.PI / 4)) % 8) + 8) % 8, tone(o), o.dis, o.y)

// Bottino a terra: l'icona dell'oggetto vero, quella dello zaino
const LOOTN = 28, COINN = 28, LOOTM = LOOTN + COINN, lootI = new InstancedBufferAttribute(new Float32Array(LOOTM * 4), 4).setUsage(DynamicDrawUsage), lootC = new InstancedBufferAttribute(new Float32Array(LOOTM * 3), 3).setUsage(DynamicDrawUsage), lootK = new InstancedBufferAttribute(new Float32Array(LOOTM), 1).setUsage(DynamicDrawUsage), lootG = new InstancedBufferGeometry(), lootU = { uIcons: { value: null }, uN: { value: 16 } }, IKEY = []
{
  const p = [], f = []
  for (const [g, e] of [[new PlaneGeometry(1, 1), 0], [box(.07, 2, .07).translate(0, 1, 0), 1]]) { const h = g.toNonIndexed(); p.push(...h.attributes.position.array); for (let i = 0; i < h.attributes.position.count; i++) f.push(e) }
  lootG.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); lootG.setAttribute('aB', new BufferAttribute(new Float32Array(f), 1)); lootG.setAttribute('iP', lootI); lootG.setAttribute('iC', lootC); lootG.setAttribute('iI', lootK); lootG.instanceCount = 0
  add(lootG, mat(S.lootVS, S.lootFS, {}, lootU), 1)
}
const lootT = new Map()
function lootAtlas() {                                                 // figure di sprites.js, un pixel per texel, col bordo (alfa 128) che prende il colore della rarità: 20, o 14 quando i texel sono grossi
  const s = T < 18 ? 14 : 20, n = lootU.uN.value = s + 2; if (lootU.uIcons.value = lootT.get(s)) return; IKEY.length || IKEY.push(...Object.keys(ITEMS)); const W = 8 * n, h = Math.ceil(IKEY.length / 8) * n, d = new Uint8Array(W * h * 4)
  IKEY.forEach((k, i) => { const f = figure(k, s), at = (x, y) => (((i >> 3) * n + y + ((n - f.h) >> 1)) * W + i % 8 * n + x + ((n - f.w) >> 1)) * 4, full = (x, y) => x >= 0 && y >= 0 && x < f.w && y < f.h && f.px[(y * f.w + x) * 4 + 3]; for (let y = -1; y <= f.h; y++) for (let x = -1; x <= f.w; x++) if (full(x, y)) d.set(f.px.subarray((y * f.w + x) * 4, (y * f.w + x) * 4 + 4), at(x, y)); else if (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1)) d[at(x, y) + 3] = 128 })
  const t = new DataTexture(d, W, h); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; lootU.uIcons.value = t; lootT.set(s, t)
}

// I quattro stili: 0 3D, 1 sprite, 2 incisione, 3 arazzo. Gli ultimi due cambiano solo la passata finale.
let style = 0, look = 0, DK = null, models = null
const treeNow = () => DK ? DK.tree : treeG, lk = () => landLook(LOOKS[look], zone ? land() : wd.M?.id ?? 0)   // lk: l'aspetto scelto, coi colori della terra
function scenery() {                                                   // cosa si vede per l'aspetto e lo stile scelti
  const d = !!DK, sp = style === 1, w = !zone, own = w && !!wd.M?.wild; treeG.mesh.visible = !d && own; if (DKW) DKW.tree.mesh.visible = d && own; grassM.visible = w; wd.gates(own ? [1, 2, 3, 4].filter(l => !roadOpen(l)) : [], !run?.open)
  if (sp) (d ? DKW.tree : treeG).mesh.visible = false; spC.m.visible = sp && !d; spT.m.visible = sp && !d && own; if (DKW) { DKW.spC.m.visible = sp && d; DKW.spT.m.visible = sp && d && own }
  for (const c of [TOY, DKW?.n, DKW?.g]) if (c) for (const k in c) { const q = c[k]; if (c !== cast || sp) { q.full.visible = false; if (q.shade) q.shade.visible = false } }
}
function setStyle(i) { style = i; pU.uMode.value = Math.max(0, i - 1); hatch(); scenery(); resize(); ui.style = i; dress() }
const hatch = () => { pU.uFlat.value = +(style === 1); U.uHat.value = opts.hat * (style === 1 ? .15 : 1) }   // gli sprite sono a tinte piatte, col contorno scuro
// Fotografie degli sprite: si rifanno solo nello stile Sprite, quando cambiano eroe, oggetti, aspetto o misura dei texel
const shotAt = { toy: 0, dark: 0 }, stale = () => { shotAt[DK ? 'dark' : 'toy'] = 0; reshoot() }
function reshoot() {
  const k = DK ? 'dark' : 'toy'; if (style !== 1 || shotAt[k] === TS) return; shotAt[k] = TS
  if (DK) { bakeDark(C.id, 0); bakeDark('sterpo', 8); bakeDark('ceppo', 16); bakeDarkTrees() } else bakeToy(); scenery()
}

// ================= Aspetti cupi: si costruiscono alla prima scelta, poi si cambia solo colore, luce e terreno
let DKW = null; const DC = 112, DF = 24, DTW = 112, DTH = 128
const v3of = (h, k = 1) => hex(h).map(v => v * k)
function vatSpecies(m, slot, own) {
  const max = 128, { g, t, a } = vatGeometry(m, max), sc = { ceppo: .92, sterpo: 1.02, bolla: 1.05, ratto: 1.12, custode: 1 }[m.k] ?? 1.2, u = { uVat: { value: t }, uLo: { value: new Vector3(...m.lo) }, uDi: { value: new Vector3(...m.d) }, uVn: { value: m.v }, uScale: own?.sc || { value: sc }, uMat: own?.uMat || DKW.uMat, uElite: { value: new Vector3() }, uAl: { value: slot === 'hero' ? .95 : 1 } }
  const full = add(g, mat(S.vatVS, S.vatFS, { side: DoubleSide }, u), 1), shade = add(g, mat(S.vatShVS, S.groundFS, { side: DoubleSide }, { ...u, uShade: own?.uShade || DKW.uShade }), 4); full.visible = shade.visible = false; let n = 0
  return { full, shade, size: m.k === 'ceppo' ? 1.2 : 1, begin() { n = 0 }, put(o) { let ph = o.ph, mv = o.mv; if (m.sempre) { mv = 1; ph += time * 6; if (style === 1) ph = Math.floor(ph / 6.2832 * 8) / 8 * 6.2832 } n = write(a, n, max, o, ph, mv) }, end() { g.instanceCount = n; full.visible = n > 0; shade.visible = !!DK && n > 0 && n < 64; a.iP.needsUpdate = a.iA.needsUpdate = a.iB.needsUpdate = true },
    fit(set) { const q = darkWear(m, set, MATS); g.setIndex(new BufferAttribute(q.ix, 1)); g.setAttribute('aM', new BufferAttribute(new Float32Array(q.mt), 1)); u.uVat.value.dispose(); u.uVat.value = vatTexture(q); u.uLo.value.set(...q.lo); u.uDi.value.set(...q.d); u.uVn.value = q.v } }
}
// ---- Serraglio: le specie nuove nascono in JS (beasts.js) quando compaiono, uguali in tutti gli aspetti; cambiano solo i colori
Object.assign(BEASTS, FOLK)   // gli abitanti del villaggio si costruiscono con la stessa ricetta
const zoo = {}, zooU = { sc: { value: 1 }, uShade: { value: .4 } }
function beast(id) { return zoo[id] ||= (() => { const m = bake(id, BEASTS[id]), q = vatSpecies(m, 'foe', { ...zooU, uMat: { value: Array.from({ length: 22 }, () => new Vector3()) } }); q.sl = m.sl; q.size = 1; tintBeast(id, q); return q })() }
function tintBeast(id, q) {
  const lum = c => c[0] * .3 + c[1] * .55 + c[2] * .15 + .01, u = q.full.material.uniforms; u.uElite.value.set(...hex(BY[id]?.rare || 0xffb43a))
  for (const k in q.sl) { const [toy, name] = BEASTS[id].pal[k], c = hex(toy); if (DK) { const d = hex(LOOKS[look].col[name] ?? 0x808080), g = lum(d) / lum(c), w = name[1] === '_' ? .5 : .42; for (let i = 0; i < 3; i++) c[i] = d[i] * (1 - w) + c[i] * g * w } u.uMat.value[q.sl[k]].set(...c) }
}
function tintZoo() { zooU.sc.value = DK ? 1.12 : 1; for (const id in zoo) tintBeast(id, zoo[id]); for (const c of [TOY, DKW?.n, DKW?.g]) if (c) for (const k of OLD5) c[k]?.full.material.uniforms.uElite.value.set(...hex(BY[k].rare)) }
// Cambiando zona si liberano le specie che non servono più: in memoria ne restano al massimo una decina
function trimZoo() { for (const id of Object.keys(zoo)) { if (Object.keys(zoo).length <= 10) return; if (foes.some(e => e.kind === id) || folk.some(e => e.kind === id) || Q.crew().some(p => p.kind === id)) continue; const q = zoo[id]; scene.remove(q.full, q.shade); q.full.material.uniforms.uVat.value.dispose(); q.full.geometry.dispose(); q.full.material.dispose(); q.shade.material.dispose(); delete zoo[id] } }
function buildDark() {
  if (DKW) return
  DKW = { uMat: { value: MATS.map(() => new Vector3()) }, uShade: { value: .4 } }
  const g = deadTree(); g.setAttribute('iP', treeI); g.mesh = add(g, mat(S.treeVS, S.treeFS, { side: DoubleSide }), 2); DKW.tree = g
  DKW.atlas = new WebGLRenderTarget(DC * 17, DC * 24, look_); DKW.tAtlas = new WebGLRenderTarget(DTW * TV, DTH, look_); DKW.spC = sprites(128, DKW.atlas.texture, DC, DC, DF, 0); DKW.spT = sprites(MAXTREES, DKW.tAtlas.texture, DTW, DTH, 16, 1)
}
// Fotografie dei modelli cupi: 17 pose x 8 direzioni. L'eroe si rifà quando cambia classe
function shootAt(t, w, h, y, sc, dim) { const c = cam.clone(); c.position.copy(BACK).multiplyScalar(45); c.left = 0; c.right = w / TS; c.bottom = 0; c.top = h / TS; c.updateProjectionMatrix(); c.updateMatrixWorld(); gl.setClearColor(0, 0); t.viewport.set(0, y, w, h); t.scissor.set(0, y, w, h); t.scissorTest = true; U.uBake.value = dim ? .75 : 1; U.uHV.value.set(0, 0, 1e6); gl.setRenderTarget(t); gl.clear(); gl.render(sc, c); gl.setRenderTarget(null); gl.setClearColor(0, 1); U.uBake.value = 0 }
const spot = (X, Y) => [RIGHT.x * X - sy * Y / sp, RIGHT.z * X - cy * Y / sp]
function bakeDark(k, row) {
  const q = cast[k], s = new Scene(); s.matrixWorldAutoUpdate = false; const vis = [q.full.visible, q.shade.visible]
  for (let h = 0; h < 8; h += 4) {
   q.begin(); for (let d = 0; d < 4; d++) for (let f = 0; f < 17; f++) { const [x, z] = spot((f + .5) * DC / TS, (d * DC + DF) / TS); q.put({ x, z, yaw: (d + h) * P / 4, ph: (f - 1) / 8 * 6.2832 + .001, mv: f > 0 && f < 9 ? 1 : 0, at: f < 9 ? 0 : (f - 8.98) / 8, fl: 0, s: q.size }) }
   q.end(); q.full.visible = true; s.add(q.full); shootAt(DKW.atlas, DC * 17, DC * 4, (row + h) * DC, s)
  }
  scene.add(q.full); [q.full.visible, q.shade.visible] = vis
}
const dkRow = k => k === 'sterpo' ? 8 : k === 'ceppo' ? 16 : 0
const dkSprite = (o, k) => DKW.spC.put(o.x, o.z, o.at > 0 ? 9 + Math.min(7, o.at * 8 | 0) : o.mv > .15 ? 1 + (Math.floor(o.ph / 6.2832 * 8) % 8 + 8) % 8 : 0, dkRow(k) + ((Math.round(o.yaw / (P / 4)) % 8) + 8) % 8, tone(o), o.dis, o.y)
function bakeDarkTrees() { const g = DKW.tree, s = new Scene(); s.matrixWorldAutoUpdate = false; for (let i = 0; i < TV; i++) { const [x, z] = spot((i + .5) * DTW / TS, 16 / TS); treeI.setXYZW(i, x, z, 1.02, i * 1.7) } g.instanceCount = TV; treeI.needsUpdate = true; g.mesh.visible = true; s.add(g.mesh); shootAt(DKW.tAtlas, DTW * TV, DTH, 0, s, true); scene.add(g.mesh) }
const faceT = new WebGLRenderTarget(96, 96, { minFilter: NearestFilter, magFilter: NearestFilter })
function faces() {                                                     // ritratti del menu: i modelli veri, nel trattamento scelto
  const px = new Uint8Array(96 * 96 * 4)
  const T0 = TS; CLS.forEach((c, i) => {
    const d = !!DK, n = d ? 96 : CELL; TS = !d ? 16 : LOOKS[look].shape === 'g' ? 41 : 46; const q = cast[c.id], s = new Scene(), [x, z] = spot(n / 2 / TS, (d ? 14 : 11) / TS), a = q.full.visible, e = q.shade?.visible; s.matrixWorldAutoUpdate = false
    q.begin(); q.put({ x, z, yaw: P / 4 - (d ? .35 : 0), ph: 0, mv: 0, at: 0, fl: 0, s: 1 }); q.end(); s.add(q.full); shootAt(faceT, n, n, 0, s); scene.add(q.full); q.full.visible = a; if (q.shade) q.shade.visible = e; gl.readRenderTargetPixels(faceT, 0, 0, n, n, px); TS = T0
    const v = d ? portrait(px, n, 27, 1, 42, 54, false, 1.6) : portrait(px, n, 18, 18, 30, 37, true, 1.1)
    v.className = 'face'; v.style.height = '78px'; const b = $('cls').children[i]; b.querySelector('.face')?.remove(); b.querySelector('.sk')?.after(v) ?? b.prepend(v)
  })
}
// Ritratto di una specie per le carte: una foto piccola per misurarla, poi una che riempie la casella. px parte dal basso
function mugshot(id, yaw = P / 4 - .35) {
  const q = cast[id] || beast(id), N = 96, px = new Uint8Array(N * N * 4), T0 = TS, vis = [q.full.visible, q.shade?.visible], s = new Scene(), lamps = U.uLC.value.map(v => v.clone()); s.matrixWorldAutoUpdate = false; s.add(q.full); U.uLC.value.forEach(v => v.set(0, 0, 0)); U.uZn.value = 0   // senza fuochi vicini: la carta è uguale ovunque la si apra;
  const snap = (t, X, Y) => { TS = t; const [x, z] = spot(X / t, Y / t), b = { px, n: N, x0: N, y0: N, x1: 0, y1: 0 }; q.begin(); q.put({ x, z, yaw, ph: 0, mv: 0, at: 0, fl: 0, s: 1 }); q.end(); shootAt(faceT, N, N, 0, s); gl.readRenderTargetPixels(faceT, 0, 0, N, N, px); for (let i = 0; i < N * N; i++) if (px[i * 4 + 3] > 20) { const u = i % N, v = i / N | 0; b.x0 = Math.min(b.x0, u); b.x1 = Math.max(b.x1, u); b.y0 = Math.min(b.y0, v); b.y1 = Math.max(b.y1, v) } return b }
  try { const a = snap(12, 48, 24), k = Math.min(90 / (a.x1 - a.x0 + 2), 90 / (a.y1 - a.y0 + 2), 6); return snap(12 * k, 48 - ((a.x0 + a.x1) / 2 - 48) * k, 48 - ((a.y0 + a.y1) / 2 - 24) * k) } finally { TS = T0; U.uZn.value = zone; U.uLC.value.forEach((v, i) => v.copy(lamps[i])); scene.add(q.full); q.full.visible = vis[0]; if (q.shade) q.shade.visible = vis[1] }
}
const lutT = new Data3DTexture(new Uint8Array(32 ** 3 * 4), 32, 32, 32); lutT.format = RGBAFormat; lutT.minFilter = lutT.magFilter = NearestFilter
function mist() { const v = lk().fog, m = Math.max(v[0], v[1], v[2]), g = m < .17 ? .17 / m : 1; U.uMist.value.set(v[0] * g, v[1] * g, v[2] * g); U.uFogA.value = opts.fog < 0 ? v[3] * (zone ? .25 : 1) : opts.fog * (zone ? .6 : 1) }   // nebbia dell'aspetto, o quella scelta nei Settings
const daylight = () => { const d = lk().T.day; tintDay(U.uDay.value, zone ? .3 : DK ? .8 : 1); if (!zone) { U.uDay.value.x *= d[0]; U.uDay.value.y *= d[1]; U.uDay.value.z *= d[2] } if (DK && top()) { const L = lk(), v = Math.max(0, Math.min(1, (30 - Math.hypot(camP.x, camP.z)) / 12)); U.uAmb.value.set(L.amb[0] * (1 + .7 * v), L.amb[1] * (1 + .7 * v), L.amb[2] * (1 + .7 * v)); U.uBm.value.w = L.reach[2] * (1 - .4 * v) } }   // sottoterra l'ora si sente appena, negli aspetti già bui la notte è meno fonda
function ambience() {
  if (!wd.M) return   // all'avvio l'aspetto si sceglie prima della mappa
  const L = lk(), c = zone === 1; U.uZn.value = zone; wd.paint(L, DKW?.tree, camP.x, camP.z)
  if (L.pal) { lutT.image.data = lut(L); lutT.needsUpdate = true; const c2 = DKW.tree.attributes.aC, q = v3of(L.col.bark); for (let j = 0; j < c2.count; j++) c2.setXYZW(j, ...q, 0); c2.needsUpdate = true; const f = c ? .55 : 1, g = c ? 1.15 : 1; U.uSunD.value.set(...L.sun).normalize(); U.uSunC.value.set(...L.sunC.map(v => v * (L.beam ? 1 : f))); U.uAmb.value.set(...L.amb.map(v => v * g)); U.uBm.value.set(L.beam || 0, ...L.reach); U.uFogC.value.set(L.fog[0], L.fog[1], L.fog[2]); U.uShD.value.set(...(c && !L.beam ? [0, 0, .5] : L.shade)); U.uMote.value.set(...L.mote) }
  else { U.uSunD.value.set(-.42, .72, -.56).normalize(); U.uSunC.value.set(.20, .19, .30); U.uAmb.value.set(.36, .33, .42); U.uBm.value.set(0, 8, 19, .7); U.uFogC.value.set(.04, .035, .06); U.uShD.value.set(0, 0, 0); U.uMote.value.set(.93, .84, .58) }
  mist(); daylight()
  gl.setRenderTarget(null); scenery()
}
// Villaggio, terre e dungeon. Il bottino a terra di una terra resta dov'era finché non si torna al villaggio
const left = new Map(); let armed = false, placed = ''
// Partita in corso: zona, villaggio o terra, seme della mappa (s), durezza (df: quante volte il boss è già caduto), progresso verso l'apertura del passaggio
const boss = () => foes[0]?.k.boss && !foes[0].dead ? foes[0] : null
var run, GOAL = [10, 1]
// town: dentro il villaggio. gate: il mausoleo è già stato aperto. at: dove si era in superficie
const newRun = () => ({ z: 0, town: true, land: 0, s: 1, df: 0, n: 0, open: false, gate: false, at: null, sap: 3, k: 0, t: 0 })
const top = () => !zone && !!run && land() === HOME, need_ = () => top() ? GUARD : GOAL[0]   // top: in superficie, villaggio e bosco insieme
// Passaggi: x, z, zona d'arrivo, come, aperto, raggio, terra. L'ultimo è sempre quello che si apre
const portals = () => zone ? [{ x: D2.EXIT[0], z: D2.EXIT[1] + .55, to: 0, how: 'back', open: true, stair: true }, { x: D2.DEEP[0], z: D2.DEEP[1] + .55, to: 0, how: 'home', open: run.open, stair: true }]
  : [...top() ? wd.M.exits.filter(e => e.bar).map(e => { const o = roadOpen(e.land); return { x: o ? e.x : e.bar[0], z: o ? e.z : e.bar[1], to: 0, how: 'road', land: e.land, open: o, r: o ? 2.3 : 3.4 } }) : [{ x: wd.M.back[0], z: wd.M.back[1], to: 0, how: 'out', open: true, r: 1.7 }], { x: D2.DOOR[0], z: D2.DOOR[1], to: 1, how: 'door', open: run.open, r: .75 }]
const placeName = r => (r.town ? 'The Village' : r.z ? INFO[r.land || 0].dg : INFO[r.land || 0].n) + (r.df && (r.z || r.land) ? ` · Threat ${r.df + 1}` : '')
const zoneName = () => placeName(run)
// Obiettivo: testo in alto e bersaglio della freccia, dallo stesso passo della missione (quest.js)
let aimed = { t: '' }
const aimText = () => (aimed = quest.step(C.id, { town: run.town, top: top(), zone, land: land(), open: run.open, n: run.n, goal: need_(), boss: boss() })).t
const goal = () => { const t = aimText(); if ($('goal').textContent !== t) $('goal').textContent = t }
let pin = null   // punto segnato sulla carta: la freccia va lì finché non ci si arriva
function aimAt() { const M = wd.M; if (pin && top()) return pin; switch (aimed.at) { case 'guide': return M.folk?.guida; case 'exit': return M.exits[aimed.land]; case 'door': return { x: D2.DOOR[0], z: D2.DOOR[1] }; case 'lair': return { x: D2.LAIR[0], z: D2.LAIR[1] }; case 'home': return zone ? run.open ? { x: D2.DEEP[0], z: D2.DEEP[1] } : null : M.back && { x: M.back[0], z: M.back[1] } } return null }
function unlock() { run.open = true; if (top()) run.gate = true; armed = false; scenery(); const p = portals().at(-1); goal(); say(zone ? 'The way out is open' : `${INFO[land()].door} is open`); snd(70, 1.1, 'sawtooth', .1, 45); snd(196, .9, 'triangle', .08, 392); if (!calm) shake = .35; puff(p.x, .6, p.z, hex(0xffc46a), 40, 4, 2, 1, 5); save() }
// how: 'door' e 'back' dall'ingresso e dalla scala, 'road' una strada verso una terra (to), 'out' da quella terra alla sua strada, 'home' al villaggio (to = 'fire' accanto al fuoco), 'keep' riprende la partita salvata, niente = pannello Settings
function goZone(z, how, to) {   // nel menu si guarda soltanto: la partita salvata non cambia
  if (mode === 'menu' || (mode === 'look' && lookFrom === 'menu')) { if (how !== 'keep') run = { ...newRun(), z, land: run.land || 0 } }
  run.s ||= 1; const from = land(); if (how === 'home') z = 0; if (how === 'back' && !run.land && !run.open) run.gate = true; if (how === 'out' || how === 'home') run.land = 0
  if (how === 'road' || (how === 'door' && !land())) { const l = how === 'road' ? to : 0, d = palIn(l); if (l) left.clear(); run.land = l; run.df = d ? d.df : quest.hard(C.id, l); run.s = d ? d.s : quest.seedOf(C.id, l); if (l && coop.on()) setTimeout(regroup, 900) }
  if (how !== 'keep') run.town = how === 'home'; run.z = z; const sky = !z && !run.land; if (sky) { run.s = 1; run.df = quest.hard(C.id, 0) } else run.town = false
  const at = z ? `d${land()}.${run.s}` : sky ? 'w' : `${land()}.${run.s}`, moved = at !== placed
  if (sky) { run.open = !!run.gate; if (moved && how !== 'keep') run.n = 0 } else if (how === 'back') { run.n = GOAL[0]; run.open = true } else if (how !== 'keep' && (how || moved)) { run.n = 0; run.open = false }
  if (moved && how && how !== 'keep') topUp()
  if (moved) { left.set(placed, drops); drops = left.get(at) || []; placed = at; zone = z; foes = []; bolts = []; shots = []; F.clear(); zones = []; graves = []; balms = []; G.dash = null; pin = null }
  wd.load(land(), run.s); z ? wd.under(land(), run.s) : sky && wd.free(); wd.use(z); if (moved) trimZoo()
  const M = wd.M, e = M.exits?.[from], ok = p => Array.isArray(p) && p.every(Number.isFinite) && M.inside(...p) > .5 && !near(...p, .4), p = z ? [D2.EXIT[0], D2.EXIT[1] + 2.6] : how === 'back' ? [D2.DOOR[0] + 1.7, D2.DOOR[1] + 1.7] : how === 'out' && e?.bar ? [e.bar[0] - e.bdir[0] * 6.5, e.bar[1] - e.bdir[1] * 6.5] : how === 'home' && to !== 'fire' && e ? [e.gate[0] * .72, e.gate[1] * .72] : sky ? how === 'keep' && ok(run.at) ? run.at : how === 'home' || run.town ? M.start : M.rest.bridge : how ? M.start : [0, 2.6]
  land_(p[0], p[1]); if (sky) { run.town = Math.hypot(...p) < VILLAGE + 2; if (moved) wild_.enter(run.gate) } settleFolk(); musicLand(run.town ? 'village' : land())
  if (moved) emit('zone', { zone, how, land: land(), town: !!run.town, seed: run.s, df: run.df })
  wd.nav().flow(hero.x, hero.z); ambience(); coop.arrive(); populate(); bossBar(); signs(); if (dressed) { zoneBtns(); if (mode === 'play') say(zoneName()) } goal()
  if (!calm) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'steps(6)' }); save()
}
const land_ = (x, z) => { hero.x = hero.lx = x; hero.z = hero.lz = z; hero.y = 0; camP.x = x; camP.z = z; pals.forEach((q, i) => { q.x = q.lx = x + .5 - (i & 1); q.z = q.lz = z + .7 }); armed = false }
const zoneBtns = () => { document.querySelectorAll('[data-zone]').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.zone === (zone ? 1 : run.town ? 2 : 0)); paint(b) }); $('z3').querySelector('span').textContent = INFO[land()].n }
// Superficie (roam.js): branchi al loro posto, luoghi, nebbia della carta
const wild_ = roam({
  hero: () => hero, M: () => wd.M, foes: () => foes, time: () => time, id: () => C.id, town: () => !!run.town, top, runs: () => runs(), get coop() { return coop },
  squad: h => squad(h.x, h.z, h.n, h), watch() { if (!run.open) { run.n = 0; goal() } },
  border(t) { run.town = t; musicLand(t ? 'village' : 0); if (dressed) zoneBtns(); goal(); save() },
  arrive(p) { if (mode === 'play') { say(p.n); if (opts.vol) { snd(196, 1.1, 'sine', .05, 294); snd(294, 1.4, 'triangle', .03, 392) } } }
})
// Partiti insieme per la stessa terra con mappe diverse: chi ha l'identificativo più alto raggiunge l'altro
function regroup() { if (!coop.on() || mode !== 'play' || !run.land || run.z || run.n || coop.here().length) return; const me = coop.NET.room()?.me; for (const p of coop.all()) { const d = p.on && tripOk(p.dove); if (d && !d.town && d.land === land() && p.id < me) return visit(d) } }
const away = e => { if ((e.x - hero.x) ** 2 + (e.z - hero.z) ** 2 < 2500) return false; for (const p of coop.here()) if ((e.x - p.x) ** 2 + (e.z - p.z) ** 2 < 2500) return false; return true }   // lontano da tutti: il branco si riforma vicino
const populate = () => { if (!coop.owner()) return; if (zone && !run.open && !boss()) rouse(bossOf(land()), ...D2.LAIR); if (top()) return wild_.adopt(); refill() }   // in compagnia ci pensa solo l'ospite del luogo
let shutAt = -9
// Quanto manca a un passaggio. Nei dungeon vale tutta la scala fino alla porta, da un lato all'altro: chi arriva di sbieco scivola lungo il muro ed esce lo stesso
const gap = q => q.stair ? Math.max(Math.abs(hero.x - q.x) - 1.05, hero.z - q.z - .05, q.z - 1.9 - hero.z) : Math.hypot(hero.x - q.x, hero.z - q.z) - q.r
function doorway() {
  let far = true; for (const q of portals()) { const d = gap(q); if (d < .5) far = false; if (!armed || G.dash || d > (q.open ? 0 : .6)) continue; if (q.open) return mode === 'play' || q.how !== 'road' ? goZone(q.to, q.how, q.land) : undefined; if (time - shutAt > 4) { shutAt = time; say(q.how === 'road' ? quest.lockText(q.land) : 'Sealed. ' + aimText(), true) } }
  if (far) armed = true
}
let asked = 0   // vale solo l'ultima richiesta: le altre, arrivate tardi, si fermano
async function setLook(i, quiet) {
  const L = LOOKS[i], q = ++asked; if (L.pal && !models) { quiet || say('Loading…', true); try { models = await (loading ||= loadModels('./modelli.bin')) } catch { loading = null; if (q === asked) say('Dark looks need a connection', true); return false } if (q !== asked) return false }
  look = i; ui.look = L; U.uDark.value = pU.uDark.value = L.pal ? 1 : 0; const a = pU
  a.uPaper.value.set(...L.paper); a.uInk.value.set(...L.ink); a.uRed.value.set(...L.red); a.uBlu.value.set(...L.blu); a.uInv.value = L.inv || 0
  if (L.pal) {
    buildDark(); DK = DKW; const w = DKW[L.shape] ||= {}; for (const k in TOY) w[k] ||= vatSpecies(models[L.shape][k], KIND[k] ? 'foe' : 'hero'); cast = w
    a.uDth.value = L.dth; a.uGrain.value = L.id === 'ash' ? .5 : 0; a.uRim.value.set(...v3of(L.rim))
    MATS.forEach((m, j) => DKW.uMat.value[j].set(...v3of(L.col[m] ?? 0x808080)));
    attire(); shotAt.dark = 0
  } else { DK = null; cast = TOY; scenery(); attire() }
  saved[0] = i; tintZoo(); resize(); reshoot(); ambience(); dress(); return true
}
let loading = null

// Arco del colpo e anello di fuoco
const v3 = new Vector3(), slashG = new BufferGeometry()
{ const p = [], u = [], N = 26; for (let i = 0; i < N; i++) for (const [a, o] of [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]]) { const t = a / N, an = 1.7 - 3.4 * t, r = o ? 2.05 : .95; p.push(Math.sin(an) * r, 1, Math.cos(an) * r); u.push(t, o) } slashG.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); slashG.setAttribute('uv', new BufferAttribute(new Float32Array(u), 2)) }
const slashP = { value: 2 }, ringP = { value: 2 }, ringC = { value: new Vector3(1, .62, .22) }
const slash = add(slashG, mat(S.slashVS, S.slashFS, { side: DoubleSide }, { uP: slashP }), 4), ring = add(new PlaneGeometry(8.4, 8.4).rotateX(-Math.PI / 2).translate(0, .12, 0), mat(S.slashVS, S.ringFS, {}, { uP: ringP, uCol: ringC }), 4)
const place = (m, x, z, yaw, k = 1, thin = 1) => { m.matrix.makeRotationY(yaw).scale(v3.set(k * thin, 1, k)).setPosition(x, 0, z); m.matrixWorld.copy(m.matrix) }

// Particelle: un solo buffer ad anello
const PN = 420, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 4), pv = new Float32Array(PN * 5), pG = new BufferGeometry()
const pA = new BufferAttribute(pp, 3).setUsage(DynamicDrawUsage), pB = new BufferAttribute(pc, 4).setUsage(DynamicDrawUsage); pG.setAttribute('position', pA); pG.setAttribute('aC', pB)
{ const m = new Points(pG, mat(S.partVS, S.partFS)); m.frustumCulled = false; m.renderOrder = 4; scene.add(m) }
let pi = 0
function puff(x, y, z, c, n, sp = 3, size = 2, life = .5, up = 2.5, grav = 9) {
  n = n * opts.part + R() | 0
  for (let i = 0; i < n; i++) { const k = pi = (pi + 1) % PN, a = R() * 6.28, s = sp * (.3 + R()); pp.set([x, y, z], k * 3); pc.set([c[0], c[1], c[2], size * (R() < .4 ? 1.5 : 1)], k * 4); pv.set([Math.cos(a) * s, up * (.4 + R()), Math.sin(a) * s, life * (.5 + R()), grav], k * 5) }
}
{ const p = new Float32Array(220 * 3); for (let i = 0; i < p.length; i += 3) { p[i] = rr(0, 36); p[i + 1] = rr(0, 5); p[i + 2] = rr(0, 36) } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); const m = new Points(g, mat(S.moteVS, S.moteFS)); m.frustumCulled = false; m.renderOrder = 4; scene.add(m) }

// Passata finale
const pU = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, uRes: { value: new Vector2() }, uHurt: { value: 0 }, uS: { value: 1 }, uMode: { value: 0 }, uPan: { value: new Vector2() }, uRange: { value: FAR }, uDark: { value: 0 }, uLut: { value: null }, uDth: { value: 0 }, uGrain: { value: 0 }, uRim: { value: new Vector3() }, uInv: { value: 0 }, uPaper: { value: new Vector3() }, uInk: { value: new Vector3() }, uRed: { value: new Vector3() }, uBlu: { value: new Vector3() }, uEdge: { value: 1 }, uFlat: { value: 0 }, uBri: { value: 1 }, uCon: { value: 1 } }
pU.uLut.value = lutT; lutT.needsUpdate = true
const post = new Scene(); { const m = new Mesh(new PlaneGeometry(2, 2), mat(S.postVS, S.postFS, { depthTest: false, depthWrite: false }, pU)); m.frustumCulled = false; post.add(m) }

// Impostazioni (settings.js): restano salvate con la partita
const opts = { ...DEFAULTS, tip: 0 }
let sized = ''
// Se i fotogrammi calano davvero la scena si disegna con meno texel; se non serve a nulla (risparmio energetico a 30) si torna indietro
const GRAIN = [[.85, 1.25, 1, 1.4], [.85, 1.5, 1, 1.9]], EASE = [1, 1.2, 1.45]; let ease = 0, slow = 0, was = 0, held = 0
function pace(fps) { if (mode !== 'play' || held > 2) return; if (was) { if (++slow < 4) return; if (fps < was * 1.12) { ease--; held = 3; resize() } was = 0; slow = 0; return } slow = fps < 48 ? slow + 1 : 0; if (slow >= 5 && ease < 2) { was = fps; slow = 0; ease++; held++; resize() } }
let typing = false
function resize() {
  if (typing) return                                                   // la tastiera del telefono copre la scena, non la rimpicciolisce
  unscroll()
  const { w, h } = screenSize(), d = Math.min(devicePixelRatio || 1, 4), L = LOOKS[look], k = [w, h, d, style, look, ease, opts.px].join(); if (k === sized) return; sized = k   // stessa misura: il canvas non si tocca
  document.documentElement.style.setProperty('--vh', h + 'px')
  // Lo stile, i Settings e il risparmio di pace() cambiano solo la grana (n = pixel veri per texel): T la compensa, così il lato corto mostra sempre short / L.T unità di mondo.
  // Incisione e arazzo: ogni texel occupa più pixel veri per far stare tratto e filo
  const s = Math.min(w, h), q0 = s / L.short, q = q0 * GRAIN[+!!L.pal][style] * EASE[ease] * opts.px * d, n = style < 2 ? Math.max(1, Math.round(q)) : Math.max(2, Math.round(q / 2) * 2), Z = style < 2 ? 1 : n > 5 ? n / 2 : n
  K = n / d; T = s / K * L.T / L.short; U.uT.value = T; U.uPs.value = T / L.T; W = Math.ceil(w / K / 2) * 2 + 2; H = Math.ceil(h / K / 2) * 2 + 2
  gl.setSize(W * Z, H * Z, false); rt.setSize(W, H); pU.uRes.value.set(W, H); pU.uS.value = Z
  canvas.style.width = W * K + 'px'; canvas.style.height = H * K + 'px'
  cam.left = -W / 2 / T; cam.right = W / 2 / T; cam.top = H / 2 / T; cam.bottom = -H / 2 / T; cam.updateProjectionMatrix()
  if (style === 1) TS = U.uTs.value = T / Math.ceil(T / (L.T * 1.2))   // sprite: fotografati alla misura dello schermo, o alla metà esatta se sono troppo grandi per la casella
  lootAtlas(); if (dressed) reshoot()
  const k2 = Math.max(1, Math.round(Math.min(q0, 1.9) * d)) / d; if (k2 !== ui.K) { ui.K = k2; dressed && dress() } if (dressed && mode === 'look') pan()
}
let dressed = false; resize(); watchSize(resize)

// ================= Suono minimo, sintetizzato
let ac, out, air, tune   // air: suono d'ambiente, tune: musica; nascono col primo tocco
function sound() { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (!out) { out = ac.createGain(); out.connect(ac.destination); air = soundscape(ac, out); tune = music(ac, out) } loud() }
const loud = () => { if (out) out.gain.setTargetAtTime((opts.vol / 4) ** 1.6, ac.currentTime, .05) }
function snd(f, t, type = 'square', vol = .05, to = f * .5) { if (!ac || !opts.vol) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + t); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(out); o.start(); o.stop(n + t) }

// Musica: il tema segue modalità, zona, custode e ora; i nemici vicini accendono lo strato del combattimento
let ear = 0
function playTune(dt) {
  if (!tune || !opts.vol) return; tune.level(opts.mus)
  if ((ear -= dt) < 0) {
    ear = .25; let n = 0; if (mode === 'play') for (const e of foes) if (!e.dead && (e.x - hero.x) ** 2 + (e.z - hero.z) ** 2 < 56) n += e.champ ? 3 : 1
    const b = boss(); tune.play(themeFor({ mode: mode === 'page' && !duelNow() ? pageFrom : mode, dungeon: zone === 1, boss: b?.wake ? b.rage ? 2 : 1 : 0 })); tune.fight(n / 6)
  }
  tune.tick(dt)
}
on('kill', e => { if (e.boss) tune?.play('victory') })

// ================= Gioco
const hero = { x: 0, z: 2.6, y: 0, yaw: .8, ph: 0, mv: 0, at: 0, fl: 0, s: 1, dis: 0 }
let G, foes = [], pals = [], drops = [], bolts = [], zones = [], graves = [], shots = [], mode = 'menu', time = 0, stop = 0, shake = 0, hurt = 0, blastL = 0, kills = 0
const camP = { x: 0, z: 2 }, input = { x: 0, y: 0, hit: false }, keys = {}
const P = Math.PI, pickOf = a => a[R() * a.length | 0]

// ---- Le cinque classi. Gli id restano quelli dei salvataggi già fatti. L'attacco dipende dall'arma: arms.js. Abilità e rete: web.js; sk = le tre sui tasti
const CLS = [
  {
    id: 'falconiera', n: 'Falconer', d: 'Bow and long range. The longer she hunts one enemy, the harder she hits it.', hp: 100, mp: 70, dmg: 15, arm: 6, move: 5, weapons: ['Willow Bow', 'Yew Bow', 'Recurve Bow'],
    ico: 'M6 3c9 2 13 9 12 18M6 3l12 18M3 21 17 7M17 7h-5M17 7v5'
  }, {
    id: 'boscaiolo', n: 'Barbarian', d: 'Two-handed axe and plenty of life. Strongest within arm’s reach.', hp: 140, mp: 45, dmg: 19, arm: 12, move: 4.6, weapons: ['Woodland Axe', 'Twin Hatchet', 'Log Cleaver'],
    ico: 'M4 20 14 10M12 5c4-3 8-2 8-2s1 6-3 9l-5-7ZM4 10a9 9 0 0 1 3-5M14 20a9 9 0 0 0 5-3'
  }, {
    id: 'becchino', n: 'Gravedigger', d: 'Raises the enemies they kill to fight on their side.', hp: 95, mp: 85, dmg: 12, arm: 4, move: 4.6, weapons: ['Worn Spade', 'Gravedigger’s Shovel', 'Bone Shovel'],
    ico: 'M12 3c4 4 6 7 6 11a6 6 0 0 1-12 0c0-4 2-7 6-11ZM10 14h.1M14 14h.1M11 18h2'
  }, {
    id: 'campanaro', n: 'Bellringer', d: 'Shield and hammer. Draws enemies away from friends, and can learn to heal them.', hp: 125, mp: 60, dmg: 20, arm: 26, move: 4.6, weapons: ['Bell Hammer', 'Bronze Maul', 'Bell Clapper'],
    ico: 'M5 4h11v6H5zM10 10v11M16 5l4 2-4 2'
  }, {
    id: 'fattucchiera', n: 'Sorceress', d: 'Fire, frost and teleport. Strong from afar, lowest life.', hp: 95, mp: 100, dmg: 19, arm: 8, move: 4.7, weapons: ['Crooked Staff', 'Alder Wand', 'Lightning-Struck Branch'],
    ico: 'M13 2 5 14h6l-1 8 9-13h-6z'
  }]
let ci = 0, C = CLS[0]; CLS.forEach((c, i) => { c.k = heroes[i]; c.sk = SKILLS[c.id].slice(0, 3) })

// ---- Zaino ed equipaggiamento: uno per classe, salvato sul telefono
const SAVE = 'torbaria-1'; let gear = {}, saved = [0, 0]
if (location.search.startsWith('?r=')) history.replaceState(null, '', location.pathname)
try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s?.ext) Object.assign(ext, s.ext); if (s?.opts) mend(Object.assign(opts, s.opts)); if (s?.gear && s.opts?.tip === undefined && Object.values(s.gear).some(g => g.bag.length || g.lv > 1)) opts.tip = 3; if (s?.gear) { gear = s.gear; for (const g of Object.values(gear)) for (const it of [...g.bag, ...g.over || [], ...Object.values(g.eq)]) it.n = english(it.n); for (const c of CLS) if (gear[c.id]) { const g = gear[c.id]; for (const it of [...g.bag, ...g.over || [], ...Object.values(g.eq)]) if (it.r === 3 && it.s === 'arma' && !usable(it, c.weapons)) it.n = uniqueFor(c.weapons); settle(g); g.lv ||= 1; g.xp ||= 0; climb(g); mendWeb(g, c.id) } ci = Math.min(4, Math.max(0, s.ci | 0)); saved = [Math.min(4, Math.max(0, s.look | 0)), Math.min(3, Math.max(0, s.style | 0))] } } catch { }
const mine = () => { const g = gear[C.id] ||= { eq: {}, bag: [] }; g.over ||= []; g.lv ||= 1; g.xp ||= 0; if (!g.web) mendWeb(g, C.id); return g }   // i salvataggi vecchi partono dal livello 1
const save = () => { if (mode !== 'menu' && run) { run.sap = G.sap; if (top() && mode !== 'dead') run.at = [Math.round(hero.x * 10) / 10, Math.round(hero.z * 10) / 10] } try { localStorage.setItem(SAVE, JSON.stringify({ ci, gear, look: saved[0], style, opts, ext })) } catch { } emit('save') }
const base = () => ({ sap: 3, atkT: 0, hitN: 9, blows: 0, atk: armOf(null, C.weapons), dash: null, inv: 0, cd: [0, 0, 0], cdm: [1, 1, 1], next: 0, whirl: 0, rage: 0, vow: 0, wk: 0 })
// Aspetto secondo l'equipaggiamento: si rifà solo ciò che è cambiato. Senza arma si tiene la prima della classe, come sul tasto d'attacco
function outfit(c) {
  const eq = gear[c.id]?.eq || {}, set = {}; for (const s of ['arma', 'testa', 'petto']) { const it = eq[s] || (s === 'arma' ? { s, r: 0, n: c.weapons[0] } : null); if (it) set[s] = { n: iconOf(it, c.weapons).replace('*', ''), r: it.r } }
  return [set, JSON.stringify(set)]
}
function attire() { for (const c of CLS) { const [set, key] = outfit(c), q = cast[c.id]; if (q.key === key) continue; q.key = key; q.fit(set); shotAt[DK ? 'dark' : 'toy'] = 0 } reshoot() }
function calc() {
  attire(); G.atk = armOf(mine().eq.arma, C.weapons)
  const t = total(mine().eq), L = coop.level(mine().lv), w = (G.W = tally(mine(), C.id)).st, gl = G.W.own.has('glass'); C.sk = mine().keys.map(k => A.BOOK[k])   // w: ciò che dà la rete
  G.mxh = Math.round((grown(C.hp, 'hp', L) + t.hp) * (1 + w.hp / 100) * (gl ? .85 : 1)); G.mxm = Math.round((grown(C.mp, 'mp', L) + t.mp) * (1 + w.mp / 100)); G.dmg = (grown(C.dmg, 'dmg', L) + t.dmg) * (1 + w.dmg / 100) * (gl ? 1.3 : 1); G.arm = C.arm + t.arm + w.arm; G.crit = .08 + (t.crit + w.crit) / 100; G.vel = 1 + (t.vel + w.vel) / 100
  G.move = C.move * (1 + (t.move + w.move) / 100); G.reg = 4 + t.reg + w.reg; G.furto = t.furto + w.furto; G.rec = 1 / (1 + (t.rec + w.rec) / 100); G.hp = Math.min(G.hp, G.mxh); G.mp = Math.min(G.mp, G.mxm)
}
function fresh() { G = { ...base(), hp: 1e9, mp: 1e9 }; calc() }

const KIND = Object.fromEntries(MONSTERS.map((m, i) => [m.id, { ...m, i, sp: m.spd, s: m.s || 1, m: TOY[m.id] }]))
let night = false; hear('night', d => { night = !!d.on })
const land = () => run?.land || 0                                       // terra in cui si gioca, o l'ultima visitata quando si è al villaggio
// Esemplari rari: uno ogni tanto, in ogni specie. Più grosso, contornato, col colore raro della sua specie, un nome e una dote
const TRAIT = [{ t: 'the Swift', f: k => { k.sp *= 1.55; k.wind *= .72 } }, { t: 'the Ironbound', f: k => { k.ward = .5 } }, { t: 'the Volatile', f: k => { k.boom = 1 } }]
const NAMES = ['Grist', 'Murkjaw', 'Old Thorn', 'Sallow', 'Hobble', 'Wick', 'Rotknot', 'Brine', 'Mother Burr', 'Cinderlip']; let sinceCh = 0
function crown(e) { gild(e, R() * NAMES.length | 0, R() * TRAIT.length | 0); e.s *= 1.42; e.hp *= 4.5; e.mx *= 4.5; e.dm *= 1.35; sinceCh = 0 }
function gild(e, ni, ti) {
  const T = TRAIT[ti], k = { ...e.k, r: e.k.r * 1.3, reach: e.k.far ? e.k.reach : e.k.reach * 1.25, xp: e.k.xp * 5, light: 0 }; T.f(k); e.k = k; const c = hex(k.rare); e.champ = { id: 1 + ni * TRAIT.length + ti, n: `${NAMES[ni]} ${T.t}`, sp: k.n, c: `rgb(${c.map(v => 90 + v * 165 | 0)})` }
}
function spawn(kind, x, z) {
  const k = KIND[kind], at = x !== undefined, up = PK.menace(coop.level(mine().lv), land(), coop.here().length), uh = up.hp * (k.boss ? PK.LORD.hp : 1) * (1 + .5 * run.df), ud = up.dmg * (k.boss ? PK.LORD.dmg : 1) * (1 + .3 * run.df); let n = 0; if (!at) {
  const c = zone ? hero : coop.someone(), q = c === hero ? wd.nav().place(R, (a, b) => !near(a, b, .8), zone ? 4 : 5, zone ? 11 : 9) : null; if (q) [x, z] = q; else if (zone) [x, z] = D2.DEEP; else { const g = wd.nav(); do { const a = R() * 6.28, d = 9 + R() * 4; x = c.x + Math.cos(a) * d; z = c.z + Math.sin(a) * d } while ((near(x, z, .8) || g.far[g.C(z) * g.N + g.C(x)] < 0) && ++n < 60); if (n >= 60) { x = c.x + 1; z = c.z + 1 } } }
  foes.push({ kind, k, x, z, yaw: 0, ph: R() * 6, mv: 0, at: 0, fl: 0, s: k.s * (.93 + R() * .14), dis: 0, hp: k.hp * uh, mx: k.hp * uh, dm: k.dmg * ud, dead: false, kx: 0, kz: 0, cd: R(), done: false, stun: 0, slow: 0, curse: 0 }); puff(x, .2, z, hex(0x6d5358), 10, 2, 2, .6); const e = foes.at(-1)
  if (!at && k.pack) for (let i = 0; i < k.pack; i++) { const a = i * 2.1 + R(), X = x + Math.cos(a) * .9, Z = z + Math.sin(a) * .9; spawn(kind, near(X, Z, .3) ? x : X, near(X, Z, .3) ? z : Z) }
  return e
}
function rouse(id, x, z) { const e = spawn(id, x, z); foes.splice(foes.indexOf(e), 1); foes.unshift(e); e.yaw = -2.4; return e }   // un boss sta sempre al primo posto
const near = wd.near, collide = wd.collide

let horde = opts.horde
const later = () => mine().lv > 1 || zone || run.df                     // le creature più dure arrivano dal livello 2
const kind = (lv = later() ? 99 : 1) => pick(foes, { land: land(), night, lv, horde: Math.max(horde, 12) })
// Un branco: un capo e i suoi, quasi sempre della stessa specie, raccolti in un punto lontano da tutti. Ogni tanto il capo è un campione
function pack(first) {
  const folk = [hero, ...coop.here()], any = () => zone ? D2.place(R, (a, b) => !near(a, b, .8)) : (() => { let x, z, n = 0; do { const a = R() * 6.28, d = 8 + Math.sqrt(R()) * 15; x = Math.cos(a) * d; z = Math.sin(a) * d } while (near(x, z, 1) && ++n < 30); return [x, z] })()
  const at = PK.site(any, folk, PK.homes(foes), zone ? [{ x: D2.LAIR[0], z: D2.LAIR[1] }] : []); if (!at) return false
  squad(at[0], at[1], PK.size(horde, first, R), { champ: !first && ++sinceCh > 3 && R() < .35 && !foes.some(e => e.champ) }); return true
}
// n bestie attorno a un punto. d: pericolo del posto (superficie), champ: il capo è un campione, guard: tengono chiuso il mausoleo
function squad(x, z, n, { d = -1, champ, guard } = {}) {
  if (!(horde > 0)) return []; const lv = d < 0 ? undefined : d > .3 || mine().lv > 1 || run.df ? 99 : 1, k0 = kind(lv), l = [], up = 1 + .55 * Math.max(0, d); for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R(), r = i ? 1 + R() * .9 : 0, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, ok = !near(X, Z, .4), e = spawn(i && R() < .25 ? kind(lv) : k0, ok ? X : x, ok ? Z : z); e.yaw = R() * 6.28
    e.hp *= PK.HARD.hp * up; e.mx *= PK.HARD.hp * up; e.dm *= PK.HARD.dmg * (1 + .3 * Math.max(0, d)); if (d >= 0) { e.hx = X; e.hz = Z; e.guard = !!guard } l.push(e)
  }
  if (champ) crown(l[0]); PK.band(l); return l
}
const packT = {}, refill = () => { if (coop.owner() && !top()) for (let i = PK.homes(foes).length, n = PK.shape(horde).packs; i < n; i++) if (!pack(!i && mine().lv < 3 && !run.df)) break }

let savedAt = 0
function gain(n) {
  const g = mine(); if (g.lv >= LVMAX) return; const { up, pt } = climb(g, n)
  if (up) { emit('level', { lv: g.lv, id: C.id }); topUp(); calc(); G.hp = G.mxh; G.mp = G.mxm; ringP.value = 0; ringC.value.set(1, .82, .36); place(ring, hero.x, hero.z, 0, .8); blastL = 1; puff(hero.x, .3, hero.z, hex(0xffe08a), 30, 2, 2, .9, 6, 5); say(`Level ${g.lv}${pt ? ' · skill point to spend' : ''}`); snd(392, .5, 'triangle', .09, 588); snd(588, .8, 'sine', .08, 1176); badge(); hud() }
  if (up || time - savedAt > 3) { savedAt = time; save() }
}
let fx = 0   // effetti per fotogramma: con cento nemici ne bastano pochi
function hitFoe(e, d, kx, kz, crit, from) {   // from: il compagno che ha colpito; niente = questo telefono
  if (e.dead || e.under) return; const far = coop.strike(e, d, kx, kz, crit); d = Math.max(1, Math.round(d * (e.k.ward || 1) * (e.shT > 0 ? .4 : 1))); e.fl = 1; if (!far) { e.hp -= d; const w = e.k.boss ? 0 : e.k.light ? 7 : 3; e.kx += kx * w; e.kz += kz * w; if (e.k.light && e.at < .6 && !e.act) e.at = 0 }
  if (++fx < 5) { puff(e.x, .9 * e.s, e.z, hex(0xffc46a), 3, 4, 1.5, .25); puff(e.x, .8 * e.s, e.z, hex(0x8a6a5c), 4, 3, 1.5, .5); if (!from) { num(e.x, 1.7 * e.s, e.z, d, crit); snd(180 + R() * 60, .09, 'square', .05, 70) } }
  if (far || e.hp > 0) return; coop.fell(e, from); if (coop.far(e)) return count(e)
  slain(e, from)
}
const count = e => { if (!e.k.boss && coop.owner() && !run.open && !zone && (!top() || e.guard) && ++run.n >= need_()) unlock(); else goal() }
// Un nemico è morto: ognuno ha il suo bottino, il suo oro e la sua esperienza. Chi non simula lo sa dall'ospite
// In compagnia un'arma su tre è di un amico che è qui: è l'occasione per dargliela
const armory = () => { const l = coop.here(), p = R() < .3 && l[R() * l.length | 0]; return p && CLS.find(c => c.id === p.cls)?.weapons || C.weapons }
function slain(e, from) {
  if (top()) wild_.fell(e)
  if (e.decoy) { e.dead = true; e.fl = .4; puff(e.x, .9, e.z, [.8, .95, 1], 12, 3, 1.5, .5, 3); snd(1400, .2, 'triangle', .05, 2600); return }
  {
    e.dead = true; e.fl = .4; kills++; spill(e); run.k++; emit('kill', { kind: e.kind, champ: !!e.champ, boss: !!e.k.boss, x: e.x, z: e.z }); gain(reward(e.k.xp * (e.k.boss ? 1 : PK.HARD.xp), run.df)); if (e.k.boss) fall(e); else count(e); Q.died(e); if (G.furto && !from) G.hp = Math.min(G.mxh, G.hp + G.furto)
    if (fx < 5) { puff(e.x, .6, e.z, hex(0xff8a3a), 10, 3.5, 1.5, .7, 4); snd(90, .3, 'sawtooth', .05, 30) }
    const big = !e.k.light && e.k.r >= .6; for (const [k, n] of shed({ champ: e.champ, boss: e.k.boss, big })) layGem(k, n, e.x, e.z, e.k.boss ? 1.6 : .7); for (let i = 0; i < (e.loot || 0); i++) phial(e)
    if (e.k.boom && coop.owner()) mark(e.x, e.z, 2.5, 1.1, e.dm * 1.6, 0xff5a2a)
    if (e.k.boss || e.champ && R() < .12) drops.push({ x: e.x, z: e.z + .6, t: 'pioggia', a: 0 })
    if (e.champ) { if (R() < .5) phial(e); const q = R(); lay(roll(armory(), true, q < .1 ? 3 : q < .5 ? 2 : 1), e.x, e.z); for (const t of ['vita', 'mana', 'mana']) drops.push({ x: e.x + R() - .5, z: e.z + R() - .5, t, a: 0 }); snd(294, .7, 'triangle', .08, 588) }
    else if ((kills === 3 && mine().lv < 3) || R() < (big ? .1 : .025)) lay(roll(armory(), true), e.x, e.z)   // pochi pezzi, ma migliori; a inizio gioco il terzo nemico ne lascia uno di sicuro
    else { const q = R(); if (q < .12) drops.push({ x: e.x, z: e.z, t: 'vita', a: 0 }); else if (q < .24) drops.push({ x: e.x, z: e.z, t: 'mana', a: 0 }); else if (q < .27) phial(e) }
  }
}
const strike = (e, m, kx = 0, kz = 0) => { const c = R() < G.crit; hitFoe(e, G.dmg * m * Q.edge(e, c) * (G.rage > 0 ? 1.35 : 1) * (e.curse > 0 ? 1.4 : 1) * (.85 + R() * .3) * (c ? 1.9 : 1), kx, kz, c) }
// Monete a terra: un mucchio vicino a un altro si unisce, così restano pochi disegni
function spill(e) {
  for (const n of purse({ xp: e.k.xp, champ: e.champ, boss: e.k.boss, df: run.df })) {
    const a = R() * 6.28, r = e.k.boss ? 1 + R() * 1.4 : e.champ ? .4 + R() * .8 : R() * .4, x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r, l = drops.filter(d => d.t === 'oro'), o = l.find(d => (d.x - x) ** 2 + (d.z - z) ** 2 < .3) || (l.length >= COINN && l[0])
    if (o) { o.n += n; o.a = Math.min(o.a, 1) } else { const free = !near(x, z, .3); drops.push({ x: free ? x : e.x, z: free ? z : e.z, t: 'oro', n, a: 0 }) }
  }
}
// Gemme a terra: arrivano da sole passando vicino, come l'oro; senza posto nello zaino restano lì
function layGem(k, n, x, z, r = .7) { const a = R() * 6.28, d = Math.sqrt(R()) * r, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, free = !near(X, Z, .3), o = drops.find(d => d.t === 'gemma' && d.k === k && (d.x - X) ** 2 + (d.z - Z) ** 2 < .2); if (o) o.n += n; else drops.push({ x: free ? X : x, z: free ? Z : z, t: 'gemma', k, n, a: 0 }); snd(1046, .25, 'triangle', .04, 1568) }
on('quest', () => goal())
on('gold', ({ n }) => { purseUI(); if (n < 0 || time - savedAt > 3) { savedAt = time; save() } })
const purseUI = () => { const t = gold().toLocaleString('en'); $('goldn').textContent = t; $('bagg').lastChild.textContent = t }
function lay(it, x, z, wait) {
  const old = drops.filter(d => d.it && !d.mine); if (old.length >= LOOTN) drops.splice(drops.indexOf(old.sort((a, b) => a.it.r - b.it.r)[0]), 1)
  drops.push({ x: x + (R() - .5) * .6, z: z + (R() - .5) * .6, it, a: 0, wait, mine: wait }); puff(x, .5, z, hex(RAR[it.r][2]), 8 + it.r * 8, 2, 2, .7, 5); if (it.r > 1) { snd(660, .5, 'sine', .09, 990); snd(990, .7, 'sine', .06, 1320) } else snd(500, .15, 'triangle', .05, 700)
}
// Custode della cripta: dorme finché non lo svegli. Tre colpi, tutti annunciati: schianto, radici sotto i piedi, corona di braci. Sotto metà vita accelera e chiama il branco
const up = e => { e.wake = true; say(`${e.k.n}, ${e.k.title}`); const q = $('boss').querySelector('span'); if (q) q.textContent = e.k.n; goal(); bossBar(); snd(58, 1.8, 'sawtooth', .12, 38); snd(116, 1.4, 'triangle', .08, 87); if (!calm) shake = .4 }
function keeper(e, dx, dz, d, df) {
  const t = F.tg(); if (!e.wake) { if (d < 7.5 && wd.nav().sees(e.x, e.z, t.x, t.z)) { up(e); e.cd = 1.2 } return 0 }
  if (!e.rage && e.hp < e.mx / 2) { e.rage = true; const M = MINDS[e.kind]; e.k = { ...e.k, sp: M ? e.k.sp * 1.3 : 2.6, wind: 1.2 }; nova1(e); if (M) M.turn(e); else for (let i = 0; i < 3; i++) { const a = i * 2.1; spawn('ratto', e.x + Math.cos(a) * 1.8, e.z + Math.sin(a) * 1.8) } say(M ? M.rage : 'The crown ignites'); e.cd = 1 }
  turn(e, Math.atan2(dx, dz), df * 4); if (e.cd > 0 || !wd.nav().sees(e.x, e.z, t.x, t.z)) return d > 2.6 ? 1 : 0; if (MINDS[e.kind]) { MINDS[e.kind].move(e, d); return 0 }
  const T = e.k.wind * .66, col = 0xff6a2a; e.at = .001; e.done = false; e.turnN = (e.turnN || 0) + 1
  if (d < 3.9 && e.turnN % 3) { e.act = null; mark(e.x + dx / d * 1.9, e.z + dz / d * 1.9, 2.5, T, e.dm, col) }
  else if (e.rage && e.turnN % 2) e.act = () => { nova1(e); for (let i = 0; i < 9; i++) spit(e, i / 9 * 6.283 + .2, 4.4) }
  else { e.act = null; const [vx, vz] = t === hero ? dir() : [0, 0], n = e.rage ? 5 : 3; for (let i = 0; i < n; i++) mark(t.x + vx * i * 1.5 + (R() - .5) * 1.2 * i, t.z + vz * i * 1.5 + (R() - .5) * 1.2 * i, 1.45, .95, e.dm * .8, col, i * .32) }
  return 0
}
const nova1 = e => { ringP.value = 0; ringC.value.set(1, .45, .14); place(ring, e.x, e.z, 0, 1.1); blastL = 1; snd(98, .9, 'sawtooth', .1, 49) }
function fall(e) {
  nova1(e); puff(e.x, 1.4, e.z, hex(0xffb45a), 70, 5, 2.5, 1.3, 6); if (!calm) shake = .5; F.clear(); shots = []; const l = e.k.land, q = R(), top = .1 + .015 * Math.min(8, run.df); lay(roll(armory(), true, q < top ? 4 : q < top + .34 || !quest.wins(C.id, l) ? 3 : 2, undefined, l), e.x, e.z); lay(roll(armory(), true, 2), e.x + .8, e.z); quest.slain(C.id, l); if (!l) { run.gate = false; run.n = 0 } snd(49, 2, 'sawtooth', .12, 30); snd(392, 1.6, 'sine', .1, 784); unlock(); bossBar()
}
let lb = -1
function bossBar() { const e = boss(), on = !!e?.wake; $('boss').hidden = !on; if (!on) { lb = -1; return } const v = Math.max(0, Math.round(e.hp / e.mx * 150) / 150); if (v === lb) return; lb = v; const w = $('boss').offsetWidth; if (!w) { lb = -1; return } const n = Math.round(w / ui.K), h = Math.round(22 / ui.K); vial($('bosshp'), n, h, v, 0xb0261c, time); $('bosshp').style.width = n * ui.K + 'px'; $('bosshp').style.height = h * ui.K + 'px' }
// Linfa: rara dai nemici, torna almeno a tre salendo di livello o cambiando zona. Al massimo cinque dosi
const SAPMAX = 5, phial = e => { drops.push({ x: e.x + .3, z: e.z, t: 'linfa', a: 0 }); snd(740, .3, 'sine', .05, 1110) }, topUp = () => { G.sap = Math.max(G.sap, 3) }
// Segni a terra: il cerchio si riempie, poi colpisce chi è ancora dentro
const WN = 64, wI = n => new InstancedBufferAttribute(new Float32Array(WN * n), n).setUsage(DynamicDrawUsage), warnI = wI(4), warnQ = wI(4), warnG = new InstancedBufferGeometry()
{ const q = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2); warnG.setAttribute('position', q.attributes.position); warnG.setIndex(q.index); warnG.setAttribute('iP', warnI); warnG.setAttribute('iQ', warnQ); warnG.instanceCount = 0; add(warnG, mat(S.warnVS, S.warnFS), 4) }
// Abilità dei nemici e dei boss (skills-foe.js, bosses.js): qui si presta loro il mondo
const EARTH = {
  hero, tell: (c, o) => coop.tell(c, o), back: (e, c) => coop.back(e, c), guest: () => coop.guest(), runs: () => runs(), R, puff, snd, near, spawn, damage: n => damage(n), turn: (o, a, k) => turn(o, a, k), G: () => G, foes: () => foes, pals: () => pals, live: () => mode === 'play', hud: () => hud(), say: (t, c) => say(t, true, c),
  wall: (x, z) => wd.wall(x, z), shake: v => { if (!calm) shake = Math.max(shake, v) }, ring(x, z, r, c) { ringP.value = 0; ringC.value.set(...c); place(ring, x, z, 0, r); blastL = .8 },
  shoot(e, { a = 0, sp, t, dm }) { const y = e.yaw + a, [p, q] = e.k.shot || [0xfff0c0, 0xff7a2e]; if (shots.length < 60) fire({ x: e.x + Math.sin(y) * .7, z: e.z + Math.cos(y) * .7, yaw: y, sp, t, dm, c1: hex(p), c2: hex(q) }); if (!a) snd(420, .18, 'triangle', .05, 160) }
}, fire = o => { shots.push(o); coop.tell('t', o) }, F = foeSkills(EARTH), MINDS = bossMinds(EARTH, F)
// Ruoli e abilità delle classi (roles.js, arts.js): lo stesso mondo, con in più i gesti dell'eroe
const Q = roles(Object.assign(EARTH, {
  KIND, KINDS: MONSTERS.map(m => m.id), cls: () => C.id, zone: () => zone, bolts: () => bolts, zones: () => zones, shots: () => shots, graves: () => graves, mates: () => coop.here(), tell2: a => coop.fx(a), aim: (...a) => aim(...a), face: r => face(r), aimStick: () => aimStick(), shock: (...a) => shock(...a), bolt, nova, dash, strike, hitFoe, collide, num,
  ready(id) { const i = mine().keys.indexOf(id); if (i >= 0) G.cd[i] = 0 },
  jump(d) { for (; d > .5; d -= .5) { const x = hero.x + Math.sin(hero.yaw) * d, z = hero.z + Math.cos(hero.yaw) * d; if (Math.hypot(x, z) < 24.8 && !near(x, z, .36)) { hero.x = x; hero.z = z; return } } }
})), A = arts(EARTH, Q)
const mark = (x, z, r, T, dm, col, wait = 0) => F.sign({ x, z, r, T, dm, wait, col: hex(col) })
// Giocare insieme (coop.js): il mondo che gli si presta. trip = dove si è, uguale per chi è nello stesso posto; visit = andare da un compagno
const trip = () => !run.z && !land() ? { z: 0, town: true, land: 0, s: 1, df: 0 } : { z: run.z, town: false, land: land(), s: run.s, df: run.df }
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b
const tripOk = d => !d ? null : d.town === true || (d.z === 0 && d.land === 0) ? { z: 0, town: true, land: 0, s: 1, df: 0 } : int(d.z, 0, 1) && int(d.land, 0, 4) && int(d.s, 1, 1e6) && int(d.df, 0, 12) ? { z: d.z, town: false, land: d.land, s: d.s, df: d.df } : null
// Un compagno già in quella terra: la strada è aperta anche a chi non l'ha sbloccata, e porta nella stessa mappa
function palIn(l) { if (coop.on()) for (const p of coop.all()) if (p.on && p.dove && !p.dove.town && p.dove.land === l) { const d = tripOk(p.dove); if (d) return d } return null }
const roadOpen = l => quest.isOpen(C.id, l) || !!palIn(l)
// Il passaggio che porta verso un compagno che è altrove (freccia di voci.js)
function toward(d) { const t = tripOk(d), P = portals(); if (!t) return null; if (top()) return t.town ? null : t.z && !t.land ? P.at(-1) : P.find(q => q.land === t.land && q.open); const same = !t.town && t.land === land() && t.s === run.s && t.df === run.df; if (same) return P.find(q => q.open && (q.how === 'door' || q.how === 'back')); return P.find(q => q.open && (q.how === 'home' || q.how === 'out')) || P.find(q => q.open && q.how === 'back') }
function visit(d) { const { k, t, gate } = run, s = G.sap, p = d.town && coop.all().find(p => p.on && tripOk(p.dove)?.town); run = { ...newRun(), k, t, gate, ...d, at: p ? [p.x + .8, p.z + .8] : null }; foes = []; pals = []; drops = []; left.clear(); placed = ''; bolts = []; shots = []; F.clear(); zones = []; graves = []; goZone(d.z, 'keep'); G.sap = s; G.inv = 2; hud() }
const coop = coopFor({
  hero, F, get D2() { return wd.nav() }, KIND, kinds: MONSTERS.map(m => m.id), lvmax: LVMAX, puff, damage, hitFoe, slain, gild, trip, tripOk, visit, shock: (...a) => shock(...a), pals: () => pals, looks: () => A.LOOKS, hearRole: (p, a) => Q.hear(p, a), foes: () => foes, shots: () => shots, bolts: () => bolts, zones: () => zones, mode: () => mode, G: () => G, gear: () => mine(), cls: () => C.id, run: () => run,
  say: (t, small) => say(t, small), name: () => cloud?.stato().nome || nick() || C.n, outfit: () => ({ ...outfit(C)[0], pt: SLOTS.map(s => Math.round(score(mine().eq[s]))) }), populate: () => populate(), wakeUp: e => up(e), enrage(e) { e.rage = true; nova1(e); say(MINDS[e.kind]?.rage || 'The crown ignites') }, calm() { const b = boss(); if (b?.wake && !b.act && !b.ride) { b.wake = b.rage = false; b.hp = b.mx; b.k = KIND[b.kind] } },
  quest(n, open) { run.n = n; if (open && !run.open) unlock(); else if (!open && run.open) { run.open = false; scenery() } goal() },
  recalc() { const h = G.hp / G.mxh, m = G.mp / G.mxm; calc(); if (G.hp > 0) { G.hp = Math.max(1, h * G.mxh); G.mp = m * G.mxm } hud() },
  shape: () => DK ? LOOKS[look].shape : 'toy', free(q) { for (const m of [q.full, q.shade]) if (m) { scene.remove(m); m.material.uniforms.uVat?.value.dispose(); m.material.dispose() } q.full.geometry.dispose() },
  // Un compagno: la sua classe con i suoi oggetti. Un nome sconosciuto lo lascia con l'arma di partenza
  body(cls, gear) {
    const c = CLS.find(c => c.id === cls) || CLS[0], q = DK ? vatSpecies(models[LOOKS[look].shape][c.id], 'hero') : c.k.again(), set = { arma: { n: c.weapons[0], r: 0 } }
    for (const s of ['arma', 'testa', 'petto']) { const it = gear?.[s]; if (it && Object.hasOwn(ITEMS, it.n) && (s !== 'arma' || ARMS[it.n]?.cls === c.id)) set[s] = { n: it.n, r: Number.isInteger(it.r) ? Math.min(3, Math.max(0, it.r)) : 0 } }
    try { q.fit(set) } catch { q.fit({}) } return q
  }
})
let wn = 0; const putMark = (x, z, r, p, yaw, sh, a, hue) => { if (wn < WN) { warnI.setXYZW(wn, x, z, r, p); warnQ.setXYZW(wn++, yaw, sh, a, hue) } }
function drawMarks() { wn = 0; F.paint(putMark); warnG.instanceCount = wn; warnI.needsUpdate = warnQ.needsUpdate = true }
function spit(e, a = 0, sp = 5.2) { if (shots.length > 40) return; const y = e.yaw + a; fire({ x: e.x + Math.sin(y) * .7, z: e.z + Math.cos(y) * .7, yaw: y, sp, t: 2.6, dm: e.k.boss ? e.dm * .55 : e.dm, c1: hex(e.k.shot ? e.k.shot[0] : e.k.boss ? 0xfff0c0 : 0xf2ffc0), c2: hex(e.k.shot ? e.k.shot[1] : e.k.boss ? 0xff7a2e : 0x9ee04a) }); if (!a) snd(260, .22, 'sine', .06, 520) }
function damage(n) {
  if (G.inv > 0 || mode !== 'play') return; n = Q.guard(n * 60 / (60 + G.arm) * (G.vow > 0 ? .6 : 1)); G.hp -= n; G.inv = .35; hero.fl = 1; hurt = 1; if (!calm) shake = .18; puff(hero.x, 1, hero.z, hex(0xe0484f), 8, 3, 2, .5); snd(120, .18, 'sawtooth', .07, 50); hud()
  if (G.hp <= 0) die()
}
// Morte: tutto si ferma, si riparte dall'inizio della zona. Il prezzo è il progresso verso il passaggio, mai lo zaino
function die() {
  G.hp = 0; hud(); letGo(); mode = 'dead'; snd(180, 1.4, 'sawtooth', .1, 40); snd(92, 1.8, 'triangle', .1, 46); document.body.classList.add('over'); $('dead').hidden = false; const s = Math.round(run.t)
  $('deadl').replaceChildren(...[['Fell in', zoneName()], ['Slain', run.k], ['Level', mine().lv], ['Time', `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`]].map(([a, b]) => { const l = el('li', 'st'); l.append(el('span', '', a), el('b', '', b)); return l })); $('deadv').hidden = !!run.town; for (const i of ['dsheet', 'rise', 'deadv', 'deadm']) paint($(i))
}
function rise(home) { if (top()) run.at = wild_.camp(hero.x, hero.z); $('dead').hidden = true; document.body.classList.remove('over'); if (coop.on()) { const s = G.sap; fresh(); G.sap = s; G.inv = 3; hero.fl = 0; pals = []; mode = 'play'; home === true ? goZone(0, 'home', 'fire') : goZone(run.z, 'keep'); hud(); return } foes = []; pals = []; bolts = []; shots = []; F.clear(); zones = []; graves = []; fresh(); run.n = 0; run.open = false; placed = ''; hero.fl = 0; mode = 'play'; home === true ? goZone(0, 'home', 'fire') : goZone(run.z, 'keep'); hud(); save() }
const aim = (r, x = hero.x, z = hero.z, not) => { let b = null, m = r * r; for (const e of foes) if (!e.dead && !e.under && !not?.has(e)) { const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < m) { m = d; b = e } } return b }
const face = r => { const e = aim(r); if (e) hero.yaw = Math.atan2(e.x - hero.x, e.z - hero.z); return e }
const dir = () => [RIGHT.x * input.x + sy * input.y, RIGHT.z * input.x + cy * input.y]
const aimStick = () => { if (Math.hypot(input.x, input.y) > .2) { const v = dir(); hero.yaw = Math.atan2(v[0], v[1]) } }
function bolt({ a = 0, sp, life, m, pierce = 1, home = 0, boom = 0, big = 0, col, arm = null }) { const y = hero.yaw + a; bolts.push({ x: hero.x + Math.sin(y) * .5, z: hero.z + Math.cos(y) * .5, yaw: y, sp, t: life, m, pierce, home, boom, big, arm, c1: hex(col[0]), c2: hex(col[1]), hit: new Set() }) }
function nova(r, m, col, each, push = .8, x = hero.x, z = hero.z) {
  ringP.value = 0; ringC.value.set(...hex(col)); place(ring, x, z, 0, r / 4); blastL = 1; coop.ring(x, z, r, col)
  for (const e of foes) { if (e.dead) continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1; if (d < r + e.k.r) { each && each(e); m ? strike(e, m, dx / d * push, dz / d * push) : e.fl = .5 } }
}
function dash(sp, t, col, o = {}) { aimStick(); G.dash = { sp, t, T: t, c: hex(col), ...o }; G.inv = Math.max(G.inv, t + .12); snd(700, .15, 'sine', .06, 250) }
function attack() { if (G.atkT > 0 || G.dash || G.whirl > 0) return; const A = G.atk; face(A.melee ? Math.max(3.7, A.r + .8) : A.r); G.atkT = A.t / G.vel; G.hitN = 0; G.blows++; snd(A.snd, .06 + A.t * .16, 'triangle', .05, A.snd * .4) }
// Effetti dell'arma su chi viene colpito
function touch(e, A) { if (e.under) return; if (A.stun) e.stun = Math.max(e.stun, A.stun); if (A.slow) e.slow = Math.max(e.slow, A.slow); if (A.leech) G.hp = Math.min(G.mxh, G.hp + A.leech); A.fx?.(e) }
const shock = (x, z, r, col) => { ringP.value = 0; ringC.value.set(...hex(col)); place(ring, x, z, 0, r / 4); blastL = Math.max(blastL, .6) }
// Un colpo in mischia: arco davanti, oppure schianto in un cerchio poco più avanti. Restituisce quanti ne prende
function blow(A) {
  const sx = Math.sin(hero.yaw), sz = Math.cos(hero.yaw), S = A.slam, cx = hero.x + (S ? sx * S[0] : 0), cz = hero.z + (S ? sz * S[0] : 0), r = S ? S[1] : A.r; let any = 0
  for (const e of foes) { if (e.dead) continue; const dx = e.x - cx, dz = e.z - cz, d = Math.hypot(dx, dz) || 1; if (d < r + e.k.r && (S || (dx * sx + dz * sz) / d > A.arc)) { const p = A.push < 0 && d < 1.5 ? 0 : A.push; strike(e, A.m, dx / d * p, dz / d * p); touch(e, A); any++ } }
  if (S) { shock(cx, cz, S[1], 0xffc86a); puff(cx, .1, cz, hex(0xb09a80), 14, 3.5, 2, .5); if (!calm) shake = Math.max(shake, .12); snd(62, .3, 'sawtooth', .08, 34) }
  if (A.toll && G.blows % A.toll[0] === 0) { nova(A.toll[1], A.toll[2], 0xffd970, null, 1.2); snd(392, 1, 'sine', .1, 386) }
  if (any) { G.mp = Math.min(G.mxm, G.mp + (2 + any) * A.t / .45 / A.hits); stop = A.t > .7 ? .075 : .045; if (!calm) shake = Math.max(shake, A.t > .7 ? .13 : .07) }
}
function skill(i) {
  const s = C.sk[i]; if (mode !== 'play' || G.cd[i] > 0) return; if (F.woe.hush > 0) { say('Silenced', true, '#c9b0ff'); return } if (G.mp < s.c) { say('Not enough mana', true); return }
  G.mp -= s.c; G.cd[i] = G.cdm[i] = s.cd * G.rec; s.f(); hud()
}
function sap() { if (tend.give()) return; if (mode !== 'play' || !G.sap || G.hp >= G.mxh) return; G.sap--; G.hp = Math.min(G.mxh, G.hp + G.mxh * SIP); puff(hero.x, .4, hero.z, hex(0xff7a86), 18, 1.6, 2, .8, 3, 2); snd(330, .3, 'sine', .08, 660); hud() }
// ---- Balsamo da campo: un cerchio che cura chi ci sta dentro. Gli altri lo sentono con l'evento heal {x, z, r, t, by}
let balms = []
const drip = (x, z, r = 3.6, t = 6, by = null) => { balms.push({ x, z, r, t, k: 0 }); ringP.value = 0; ringC.value.set(.5, 1, .55); place(ring, x, z, 0, r / 4); blastL = .8 }
function balm() { const g = mine(); if (mode !== 'play' || !g.balm) return; g.balm--; drip(hero.x, hero.z); snd(392, .7, 'sine', .09, 588); emit('heal', { x: hero.x, z: hero.z, r: 3.6, t: 6, by: 'me' }); if (coop.on()) coop.NET.send('balsamo', [hero.x, hero.z], 'here'); hud(); save() }
hear('net.balsamo', ({ d }) => { if (Array.isArray(d) && Number.isFinite(d[0]) && Number.isFinite(d[1]) && Math.abs(d[0]) < 120 && Math.abs(d[1]) < 120 && balms.length < 6) drip(d[0], d[1]) })
function soothe(dt) {
  for (let i = balms.length - 1; i >= 0; i--) {
    const b = balms[i]; if ((b.t -= dt) <= 0) { balms.splice(i, 1); continue } const inn = o => (o.x - b.x) ** 2 + (o.z - b.z) ** 2 < b.r * b.r
    if (inn(hero)) G.hp = Math.min(G.mxh, G.hp + G.mxh * .07 * dt); for (const p of pals) if (inn(p) && p.mx) p.hp = Math.min(p.mx, p.hp + p.mx * .07 * dt)
    const a = R() * 6.28, r = Math.sqrt(R()) * b.r; puff(b.x + Math.cos(a) * r, .1, b.z + Math.sin(a) * r, hex(R() < .5 ? 0xb8ff9a : 0xeaffd0), 1, .1, 2, .9, 1.6, -.2); puff(b.x + Math.cos(a * 3) * b.r, .05, b.z + Math.sin(a * 3) * b.r, hex(0x7ad86a), 1, 0, 2, .3, .2, 0)
  }
}
// ---- Abitanti: fermi al loro posto, si girano verso chi arriva e dicono qualcosa. Vicino compare il tasto Talk
let folk = [], near1 = null
function settleFolk() { const f = wd.M.folk; folk = f ? ORDER.map((id, i) => folk.find(q => q.kind === id) || { kind: id, k: FOLK[id], x: f[id].x, z: f[id].z, home: Math.atan2(-f[id].x, -f[id].z), yaw: Math.atan2(-f[id].x, -f[id].z), ph: i, mv: 0, at: 0, fl: 0, s: 1, dis: 0, say: '', sayT: 0, n: i }) : []; near1 = null }
let chest = null, ctx = '', roads = '', roadT = 0
function context(dt) {
  if (top() && (roadT -= dt) <= 0) { roadT = .5; const k = String([1, 2, 3, 4].filter(roadOpen)); if (k !== roads) { roads = k; scenery(); signs() } }
  let b = null, m = 2.5; for (const f of folk) {
    const dx = hero.x - f.x, dz = hero.z - f.z, d = Math.hypot(dx, dz); turn(f, d < 5 ? Math.atan2(dx, dz) : f.home, dt * 5); f.sayT -= dt; if (d < m) { m = d; b = f }
    if (d < 4.2 && !f.met) { f.met = true; const l = f.k.says; f.say = l[f.n++ % l.length]; f.sayT = 3.6 } else if (d > 7) f.met = false
    if (f.kind === 'fabbra') { if (d > 4 && f.at <= 0 && R() < dt * .5) f.at = .001; if (f.at > 0) { const w = f.at; f.at += dt / 1.1; if (w < .7 && f.at >= .7 && d < 14) { puff(f.x + Math.sin(f.yaw) * .9, .7, f.z + Math.cos(f.yaw) * .9, hex(0xffc46a), 6, 2.4, 1.5, .4, 2.5); if (opts.vol) snd(1240, .12, 'triangle', .03 * (1 - d / 16), 900) } if (f.at >= 1) f.at = 0 } }
  }
  near1 = b; chest = b ? null : wild_.chest(); const lock = !b && !zone && !run.open && mine().seals > 0 && Math.hypot(hero.x - D2.DOOR[0], hero.z - D2.DOOR[1]) < 3, t = b ? `Talk · ${b.k.n}` : chest ? 'Open the chest' : lock ? 'Unlock · 1 key' : ''
  if (t !== ctx) { ctx = t; $('act').hidden = !t; $('hint').classList.toggle('low', !!t); if (t) { $('actt').textContent = t; paint($('act')) } }
}
function act() { if (mode !== 'play') return; if (near1) return openTown(near1.kind); if (chest) return pry(chest); if (ctx) { const g = mine(); if (!(g.seals > 0) || run.open) return; g.seals--; run.n = need_(); unlock() } }
// Forziere di un segreto: si apre una volta sola per personaggio
function pry(s) { wild_.find(s.id); chest = null; const n = 90 + 30 * mine().lv, [gx, gz] = [s.x + 1.1, s.z + 1.1]; lay(roll(C.weapons, true, 2 + (R() < .35 ? 1 : 0), undefined, 0), gx, gz); drops.push({ x: gx + .7, z: gz - .4, t: 'oro', n, a: 0 }); layGem(['ruby', 'emerald', 'topaz'][wd.M.secrets.indexOf(s) % 3], 3, gx - .5, gz + .6); puff(s.x, .8, s.z, hex(0xffd27a), 36, 3, 2, 1, 4); snd(330, .5, 'triangle', .08, 660); snd(495, .8, 'sine', .06, 990); say(s.n); save() }
const TOWN = {
  id: () => C.id, weapons: () => C.weapons, bag: () => mine(), gems(k, n) { const l = gainGem(mine(), k, n); if (l) layGem(k, l, hero.x, hero.z) }, land, say: t => say(t, true), snd, iconOf: it => iconOf(it, C.weapons),
  pack: { items: () => { const g = mine(); return [...Object.values(g.eq).filter(Boolean), ...g.bag, ...g.over || []].filter(it => !isGem(it)) }, worn: it => mine().eq[it.s] === it, remove: it => { const g = mine(); if (g.eq[it.s] === it) delete g.eq[it.s]; else take(g, it) } },
  give(it) { it.new = 1; if (!stow(mine(), it)) lay(it, hero.x, hero.z, true) }, gain: n => gain(n), heal() { G.hp = G.mxh; G.mp = G.mxm; topUp() }, close: () => openTown(null),
  stock: k => k === 'sap' ? G.sap : mine()[k] | 0, stockUp(k) { if (k === 'sap') G.sap++; else mine()[k] = (mine()[k] | 0) + 1 }, sparks() { snd(1240, .14, 'triangle', .07, 880); snd(1660, .3, 'sine', .05, 1240); const f = folk.find(q => q.kind === 'fabbra'); if (f) puff(f.x, .9, f.z, hex(0xffc46a), 24, 3, 2, .7, 4) },
  changed() { calc(); paint($('hit')); badge(); hud(); goal(); save() }, el: (...a) => el(...a), skin, onTap, iconEl, paint: b => { paint($('tsheet')); b.querySelectorAll('button').forEach(q => paint(q)) }
}
let townP = null
function openTown(k) { if (k ? mode !== 'play' : mode !== 'town') return; if (k) { letGo(); mode = 'town'; sheet('town', true); townP ||= townPanel($('tsheet'), TOWN); townP.open(k); snd(330, .12, 'triangle', .05, 440) } else { mode = 'play'; sheet('town', false); goal(); hud(); save() } }
// Cartelli: nomi degli abitanti, delle strade e degli ingressi, sopra le cose vere
let plate_ = []
function signs() {
  const o = []; if (top()) { for (const e of wd.M.exits) { const op = roadOpen(e.land), a = `${INFO[e.land].dir} · ${INFO[e.land].n}`; o.push({ x: e.gate[0], y: 3.7, z: e.gate[1], a, b: e.land ? op ? '' : 'Barred' : 'Crow Bridge', far: 13 }); if (e.bar) o.push({ x: e.bar[0], y: 3.6, z: e.bar[1], a: INFO[e.land].n, b: op ? '' : 'Barred', far: 12 }) } for (const f of folk) o.push({ f, x: f.x, y: f.k.tall + .25, z: f.z, a: f.k.n, b: f.k.job, far: 9 }) }
  else if (!zone) o.push({ x: wd.M.ways[0][0][0], y: 3.1, z: wd.M.ways[0][0][1], a: 'Back to the woods', b: '', far: 13 })
  if (!zone) o.push({ x: D2.TOMB[0], y: 3.9, z: D2.TOMB[1], a: INFO[land()].dg, b: '', far: 13, door: 1 })
  plate_.forEach(q => q.e.remove()); plate_ = o.map(q => { const e = el('u', 'plate'), a = el('b', '', q.a), b = el('i', '', q.b); e.append(a, b); $('tags').append(e); return { ...q, e, s: '', on: false } })
}
function plates() {
  const live = mode === 'play' || mode === 'look'
  for (const q of plate_) {
    const on = live && (q.x - hero.x) ** 2 + (q.z - hero.z) ** 2 < q.far ** 2; if (on !== q.on) { q.on = on; q.e.style.opacity = on ? 1 : 0 } if (!on) continue
    const talk = q.f && q.f.sayT > 0 && (q.x - hero.x) ** 2 + (q.z - hero.z) ** 2 < 22, s = q.f ? talk ? q.f.say : q.b : q.door ? run.open ? 'Open' : 'Sealed' : q.b; if (s !== q.s) { q.s = s; q.e.lastChild.textContent = s; q.e.classList.toggle('says', !!talk) }
    let [x, y] = scr(q.x, q.y, q.z); if (talk) x = Math.max(118, Math.min(W * K - 118, x)); q.e.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-100%)`
  }
}
const turn = (o, to, k) => { let t = to - o.yaw; t = Math.atan2(Math.sin(t), Math.cos(t)); o.yaw += t * Math.min(1, k) }

function play(dt) {
  run.t += dt; G.inv -= dt; G.rage -= dt; G.mp = Math.min(G.mxm, G.mp + dt * G.reg); for (let i = 0; i < 3; i++) G.cd[i] -= dt; A.step(dt)
  if (input.hit) attack()
  let sp = G.move * F.hinder(dt); const wet = !zone && !hero.y && wd.wet(hero.x, hero.z) ? wd.M.liquid : ''; if (wet === 'lava') { sp *= .8; puff(hero.x, .1, hero.z, hex(0xffa03a), 1, 1.4, 2, .5, 3); damage(G.mxh * .07); if (mode !== 'play') return } else if (wet && wet !== 'ice') { sp *= .68; if (hero.mv > .3 && R() < .25) puff(hero.x, .1, hero.z, wd.col('edge'), 1, 1, 1, .4) } if (G.atkT > 0) sp *= G.atk.walk
  const [vx, vz] = dir(), m = Math.hypot(vx, vz), D = G.dash; hero.y = 0
  if (D) {
    D.t -= dt; const dx = Math.sin(hero.yaw), dz = Math.cos(hero.yaw); hero.x += dx * D.sp * dt; hero.z += dz * D.sp * dt; if (D.leap) hero.y = Math.sin(P * Math.max(0, D.t) / D.T) * 1.7; puff(hero.x, .6, hero.z, D.c, 2, .6, 2, .3, .5, 0)
    if (D.hit) for (const e of foes) if (!e.dead && !D.hit.has(e) && (e.x - hero.x) ** 2 + (e.z - hero.z) ** 2 < (e.k.r + .9) ** 2) { D.hit.add(e); e.stun = .6; strike(e, D.m, dx * 1.6, dz * 1.6) }
    if (D.t <= 0) { G.dash = null; hero.y = 0; D.end && D.end() }
  } else if (m > .12) { hero.x += vx * sp * dt; hero.z += vz * sp * dt; if (G.atkT <= 0 && G.whirl <= 0) turn(hero, Math.atan2(vx, vz), dt * 16) }
  hero.mv += ((m > .12 ? Math.min(1, m) : 0) - hero.mv) * Math.min(1, dt * 14); const ph = Math.floor(hero.ph / P); hero.ph += dt * 11 * (.3 + hero.mv * .8); if (hero.mv > .4 && !D && opts.vol && Math.floor(hero.ph / P) !== ph) air?.step(zone, !!wet && wet !== 'ice')
  hero.at = 0
  if (G.whirl > 0) {
    G.whirl -= dt; G.wk -= dt; hero.yaw += dt * 19; hero.at = .35; slashP.value = .55; place(slash, hero.x, hero.z, hero.yaw)
    if (G.wk <= 0) { G.wk = .2; for (const e of foes) { if (e.dead) continue; const dx = e.x - hero.x, dz = e.z - hero.z, d = Math.hypot(dx, dz) || 1; if (d < 2.4 + e.k.r) strike(e, .75, dx / d * .25, dz / d * .25) } snd(260, .1, 'triangle', .04, 150) }
  } else if (G.atkT > 0) {
    const A = G.atk; G.atkT -= dt; const P1 = Math.max(.001, Math.min(1, 1 - G.atkT / (A.t / G.vel))) * A.hits, n = Math.min(A.hits - 1, P1 | 0), p = hero.at = Math.max(.001, P1 - n), sx = Math.sin(hero.yaw), sz = Math.cos(hero.yaw)   // n: quale colpo dell'attacco, p: a che punto è
    if (A.melee) { if (p > .12 && p < .3 && !D) { hero.x += sx * 3 * dt; hero.z += sz * 3 * dt } slashP.value = A.slam ? 2 : A.arc < -.9 ? .55 : (p - .14) / .42; place(slash, hero.x, hero.z, hero.yaw + (A.arc < -.9 ? p * 7 : 0), A.r / 2.05, A.arc > .6 ? .38 : 1) } else slashP.value = 2
    if (p > .32 && G.hitN <= n) {
      G.hitN = n + 1; if (n) { face(A.r + .8); snd(A.snd * 1.15, .1, 'triangle', .05, A.snd * .5) }
      if (A.melee) blow(A); else { face(A.r); for (let i = 0; i < A.shots; i++) bolt({ ...A, arm: A, a: (i - (A.shots - 1) / 2) * A.fan }) }
    }
  } else slashP.value = 2
  if (G.rage > 0 && R() < dt * 24) puff(hero.x, .4, hero.z, hex(0xff7a4a), 1, .8, 2, .5, 2.5, 0)
  if (!hero.y) collide(hero, .34)
  soothe(dt); if (top()) wild_.herds(dt); else if (coop.owner() && !boss()?.wake && PK.due(packT, dt, PK.homes(foes).length, horde)) pack()
  bar()
}

// Nel pannello Look si cammina soltanto: i nemici restano fermi e non si combatte
function stroll(dt) { const [vx, vz] = dir(), m = Math.hypot(vx, vz), go = m > .12; if (go) { hero.x += vx * G.move * dt; hero.z += vz * G.move * dt; turn(hero, Math.atan2(vx, vz), dt * 16); collide(hero, .34) } hero.at = 0; hero.mv += ((go ? Math.min(1, m) : 0) - hero.mv) * Math.min(1, dt * 14); hero.ph += dt * 11 * (.3 + hero.mv * .8) }
let modeWas = 'menu'; const lookFrom_ = () => mode === 'play' || lookFrom !== 'menu'
const runs = () => mode === 'play' || (mode !== 'menu' && coop.on())       // in compagnia il mondo non si ferma mai
function update(dt) {
  if (mode !== modeWas) { emit('mode', { mode, was: modeWas }); modeWas = mode }
  fx = 0; coop.step(dt)
  if (keys.on) { input.x = (keys.d ? 1 : 0) - (keys.a ? 1 : 0); input.y = (keys.s ? 1 : 0) - (keys.w ? 1 : 0); const m = Math.hypot(input.x, input.y); if (m > 1) { input.x /= m; input.y /= m } }
  tend.step(dt); if (mode === 'play') play(dt); else if (mode === 'look') stroll(dt)
  if (mode === 'play' || mode === 'look') { wd.nav().flow(hero.x, hero.z); doorway(); if (top() && lookFrom_()) wild_.walk(dt); if (mode === 'play') context(dt) }
  hero.fl = Math.max(0, hero.fl - dt * 6)

  if (runs()) world(dt); if (mode === 'play') { tips(dt); deckOf.watch(foes, hero, time) }
  ambient(dt)
}
// Vicinanza a caselle: ogni nemico guarda solo chi gli sta attorno, non tutti gli altri
const CW = 3.4, crowd = new Map(), spare = []
function huddle() { for (const l of crowd.values()) { l.length = 0; spare.push(l) } crowd.clear(); for (const e of foes) { if (e.dead) continue; const k = Math.floor(e.x / CW) * 512 + Math.floor(e.z / CW); let l = crowd.get(k); if (!l) crowd.set(k, l = spare.pop() || []); l.push(e) } }
const passed = (b, st, o) => { const sx = Math.sin(b.yaw), sz = Math.cos(b.yaw), u = Math.max(-st, Math.min(0, (o.x - b.x) * sx + (o.z - b.z) * sz)); return (b.x + sx * u - o.x) ** 2 + (b.z + sz * u - o.z) ** 2 }
// Tutto ciò che vive: si ferma fuori dalla partita
function world(dt) {
  Q.step(dt)   // alleati, cure e caduti: roles.js

  // Nemici: al massimo 6 addosso, gli altri aspettano in cerchio e l'eroe resta visibile
  let close = 0; huddle(); const nav = wd.nav(); if (!coop.owner()) coop.mirror(dt); else for (let i = foes.length - 1; i >= 0; i--) {
    const e = foes[i]; if (!e) break; const k = e.k; if (!zone && !k.boss && !e.pk && away(e)) { foes.splice(i, 1); continue } const wild = !zone && e.hx !== undefined; e.fl = Math.max(0, e.fl - dt * 7); if (k.boss) { e.stun = Math.min(e.stun, .12); if (!e.wake && e.hp < e.mx) up(e) } e.stun -= dt; e.slow -= dt; e.curse -= dt; e.tint = e.stun > 0 || e.slow > 0 ? .5 : 0
    if (e.dead) { e.dis += dt * 2.2; if (e.dis >= 1) foes.splice(i, 1); continue } if (e.fade && (e.fade -= dt) <= 0) { e.dead = true; continue }
    if (e.shT > 0) { e.shT -= dt; if (R() < dt * 9) puff(e.x + (R() - .5) * k.r * 2, .2, e.z + (R() - .5) * k.r * 2, F.TINT[4], 1, .1, 2, .7, 2.2, 0) }
    let pr = coop.prey(e); if (pr && wild && pr.x * pr.x + pr.z * pr.z < 576) { pr = null; e.nap = true } const t = pr && PK.dozing(e, Math.hypot(pr.x - e.x, pr.z - e.z), () => nav.sees(e.x, e.z, pr.x, pr.z), foes) ? null : pr, idle = !t; let to = t || hero, dx = to.x - e.x, dz = to.z - e.z, d = Math.hypot(dx, dz) || 1; F.aim(to); const df = e.stun > 0 ? 0 : e.slow > 0 ? dt * .5 : dt
    for (const p of Q.crew()) { const q = Math.hypot(p.x - e.x, p.z - e.z); if (Q.draws(e, p, q, d)) { to = p; dx = p.x - e.x; dz = p.z - e.z; d = q || 1 } }
    e.cd -= df; e.sk -= df; let go = 0; if (e.act && !k.boss && e.stun > 0) F.halt(e)
    if (e.ride) { if (df) e.ride(df); if (!e.under) collide(e, k.r); continue }   // l'abilità muove la bestia
    if (e.at > 0) {
      if (!e.cried) { e.cried = true; opts.vol && air?.cry(k.voice || e.kind, d) }
      e.at += df / (e.wd || k.wind); if (k.far && e.at < .6 && !e.act) turn(e, Math.atan2(dx, dz), df * 5)
      if (e.at > .66 && !e.done && (k.boss || e.act)) { e.done = true; e.act?.(); if (k.boss && !calm) shake = Math.max(shake, .15) }
      else if (e.at > .66 && !e.done && k.far) { e.done = true; spit(e) }
      else if (e.at > .66 && !e.done) { e.done = true; puff(e.x + Math.sin(e.yaw) * k.reach * .7, .1, e.z + Math.cos(e.yaw) * k.reach * .7, hex(0xb09a80), 7, 2.5, 2, .4); if (d < k.reach + .35 && (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / d > .35) { if (to === hero) hero.y < .5 && damage(e.dm); else if (to !== t) { to.hp -= e.dm; to.fl = 1 } } }   // un compagno si controlla da sé
      if (e.at >= 1) { e.at = 0; e.act = null; e.wd = 0; e.cried = false; e.cd = k.boss ? e.rage ? .5 : 1 : .35 + R() * .6 }
    } else if (runs() && df && !idle) {
      if (!k.boss) turn(e, Math.atan2(dx, dz), df * 7)
      if (k.boss) go = keeper(e, dx, dz, d, df)
      else if (to === t && F.ready(e, d, horde) && nav.sees(e.x, e.z, to.x, to.z)) F.cast(e)
      else if (k.far) { const v = nav.sees(e.x, e.z, to.x, to.z); if (d < 4.2) go = -.9; else if (d > 7.4 || !v) go = 1; if (d < k.reach && v && e.cd <= 0) { e.at = .001; e.done = false; go = 0 } }
      else if (d < k.reach) { to === hero && close++; if (e.cd <= 0) { e.at = .001; e.done = false } } else if (to !== hero || close < (DK ? 4 : 6) || d > (DK ? 4.2 : 3.6)) go = 1; else if (d < (DK ? 3.6 : 3)) go = -.6
    }
    if (idle && wild && e.at <= 0 && !e.act) { const a = e.hx - e.x, b = e.hz - e.z, q = Math.hypot(a, b); if (q > 1.2) { go = .55; dx = a; dz = b; d = q; turn(e, Math.atan2(a, b), df * 5); if (e.hp < e.mx) e.hp = Math.min(e.mx, e.hp + e.mx * dt * .1) } }   // perso di vista l'eroe, torna al suo posto
    let ux = dx / d, uz = dz / d; if (go > 0 && to === t && d > 2 && !nav.sees(e.x, e.z, to.x, to.z)) { [ux, uz] = coop.way(to, e.x, e.z); turn(e, Math.atan2(ux, uz), df * 9) }
    let vx = go * ux, vz = go * uz
    const ci_ = Math.floor(e.x / CW), cj_ = Math.floor(e.z / CW); for (let gi = -1; gi < 2; gi++) for (let gj = -1; gj < 2; gj++) { const l = crowd.get((ci_ + gi) * 512 + cj_ + gj); if (l) for (const o of l) { if (o === e || o.dead) continue; const ox = e.x - o.x, oz = e.z - o.z, mn = (k.r + o.k.r) * (DK ? 1.75 : 1.15), q = ox * ox + oz * oz; if (q < mn * mn && q > 1e-5) { const l = Math.sqrt(q), f = (mn - l) * 3.2 / l; vx += ox * f; vz += oz * f } } }
    if (go > 0) { const s = near(e.x + vx * .9, e.z + vz * .9, k.r); if (s && !s.wall) { const sx = e.x - s.x, sz = e.z - s.z, side = vx * sz - vz * sx > 0 ? 1 : -1; vx += sz * side * .7; vz -= sx * side * .7 } }
    e.x += vx * k.sp * PK.HARD.pace * df + e.kx * dt; e.z += vz * k.sp * PK.HARD.pace * df + e.kz * dt; e.kx *= 1 - Math.min(1, dt * 9); e.kz *= 1 - Math.min(1, dt * 9)
    e.mv += (Math.abs(go) - e.mv) * Math.min(1, dt * 8); e.ph += df * 9 * (.25 + e.mv) / Math.sqrt(e.s); collide(e, k.r)
  }
  // Colpi in volo
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i]; b.t -= dt; if (b.home) { const e = aim(7, b.x, b.z, b.hit); if (e) turn(b, Math.atan2(e.x - b.x, e.z - b.z), dt * b.home) }
    const vx = Math.sin(b.yaw), vz = Math.cos(b.yaw), st = b.sp * dt; b.x += vx * st; b.z += vz * st
    if (b.big) puff(b.x, .9, b.z, R() < .5 ? b.c1 : b.c2, 4, .8, 3, .28, .6, 0); else for (let q = 0, z = b.arm?.size || 1; q < 4; q++) puff(b.x - vx * q * .17 * z, .95, b.z - vz * q * .17 * z, q ? b.c2 : b.c1, 1, .05, (q ? 1.4 : 2) * z, .07, 0, 0)
    let gone = b.t <= 0 || near(b.x, b.z, .1)
    for (const e of foes) if (!gone && !e.dead && !b.hit.has(e) && (e.x - b.x) ** 2 + (e.z - b.z) ** 2 < (e.k.r + .4) ** 2) { b.hit.add(e); if (b.ghost) { gone = b.hit.size >= b.pierce; continue } const A = b.arm, p = A?.push ?? .6; if (!b.boom) { strike(e, b.m, vx * p, vz * p); A && touch(e, A); G.mp = Math.min(G.mxm, G.mp + (A?.mp ?? 1.2)) } if (b.hit.size >= b.pierce) gone = true; else if (A?.chain) { const q = aim(A.chain, b.x, b.z, b.hit); if (q) { b.yaw = Math.atan2(q.x - b.x, q.z - b.z); b.t = A.chain / b.sp + .05 } else gone = true; break } }
    if (gone) { if (b.boom && b.ghost) shock(b.x, b.z, b.boom, 0xff9a3e); else if (b.boom) { nova(b.boom, b.m * 1.7, b.arm ? 0xb08a60 : 0xff9a3e, null, 1.2, b.x, b.z); if (b.arm) G.mp = Math.min(G.mxm, G.mp + b.arm.mp); if (!calm) shake = .16; puff(b.x, .6, b.z, b.c2, 24, 5, 2, .6); snd(110, .4, 'sawtooth', .09, 35) } else puff(b.x, .9, b.z, b.c2, 5, 3, 1.5, .3); bolts.splice(i, 1) }
  }
  F.step(dt); if (!runs()) return
  // Sputi: lenti e luminosi, si schivano camminando di lato. Quelli veloci contano su tutto il tratto appena percorso
  for (let i = shots.length - 1; i >= 0; i--) {
    const b = shots[i], st = b.sp * dt; b.t -= dt; b.x += Math.sin(b.yaw) * st; b.z += Math.cos(b.yaw) * st; const q = Math.sin(time * 22) * .06
    for (let j = 0; j < 4; j++) puff(b.x - Math.sin(b.yaw) * j * .11, .95 + q, b.z - Math.cos(b.yaw) * j * .11, j ? b.c2 : b.c1, 1, .08, j ? 2 : 3.2, .09, 0, 0); if (R() < .3) puff(b.x, .8, b.z, b.c2, 1, .3, 1.5, .4, -.4, 2)
    let gone = b.t <= 0 || near(b.x, b.z, .05); if (!gone && hero.y < .5 && G.inv <= 0 && passed(b, st, hero) < .3) { damage(b.dm); gone = true }
    if (!gone) for (const p of pals) if (!p.dis && (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < .3) { p.hp -= b.dm; p.fl = 1; gone = true }
    if (gone) { puff(b.x, .9, b.z, b.c2, 9, 2.5, 2, .4); shots.splice(i, 1) } if (!runs()) return
  }
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i]; z.t -= dt; z.k -= dt
    if (z.look) z.look(z); else for (let q = 0; q < 2; q++) { const a = R() * 6.28, r = Math.sqrt(R()) * z.r, x = z.x + Math.cos(a) * r, y = z.z + Math.sin(a) * r; puff(x, 2.6, y, hex(0xfff2c0), 1, .1, 2, .3, -9, 6); puff(x, 2.9, y, hex(0xe0a860), 1, .1, 1.4, .3, -9, 6) }
    if (z.k <= 0 && !z.ghost) { z.k = z.every; for (const e of foes) if (!e.dead && Math.hypot(e.x - z.x, e.z - z.z) < z.r + e.k.r) { if (z.m) strike(e, z.m); z.on?.(e, z) } if (!z.look) snd(420, .07, 'triangle', .04, 180) }
    if (z.t <= 0) zones.splice(i, 1)
  }
  // Bottino: sfere di vita e mana si attirano, gli oggetti si raccolgono passandoci sopra
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i], q = Math.hypot(d.x - hero.x, d.z - hero.z); d.a += dt
    if (d.it) {
      if (d.wait) { if (q > 2) d.wait = false; continue }
      if (q < 1.15 && d.a > .5 && mode === 'play') {
        if (!stow(mine(), d.it)) { if (!d.full || time - d.full > 3) { d.full = time; say('No room in the bag', true) } continue }
        d.it.new = 1; drops.splice(i, 1); say(itemName(d.it), true, RAR[d.it.r][1]); snd(520, .12, 'triangle', .07, 780); badge(); save(); emit('loot', { it: d.it })
      } continue
    }
    if (d.t === 'linfa' && (G.sap >= SAPMAX || mode !== 'play') || d.t === 'pioggia' && (tend.full() || mode !== 'play')) { if (d.a > (d.t === 'linfa' ? 40 : 90)) drops.splice(i, 1); continue }
    if (d.t === 'gemma') {
      const G1 = GEMS[d.k], stuck = d.full && time - d.full < 3; if (q < 2.4 && d.a > .4 && !stuck) { const v = Math.min(1, dt * 8); d.x += (hero.x - d.x) * v; d.z += (hero.z - d.z) * v } else if (R() < dt * 2) puff(d.x, .4, d.z, hex(G1.c), 1, .15, 1.5, .6, .9, 0)
      if (q < .7 && d.a > .4 && !stuck && mode === 'play') { const left = gainGem(mine(), d.k, d.n); if (left < d.n) { say(`${G1.n}${d.n - left > 1 ? ' ×' + (d.n - left) : ''}`, true, '#' + G1.c.toString(16).padStart(6, '0')); snd(1318, .14, 'triangle', .05, 1976); badge(); save() } if (left) { d.n = left; d.full = time; say('No room in the bag', true) } else drops.splice(i, 1) } else if (d.a > 120) drops.splice(i, 1)
      continue
    }
    if (d.t === 'oro') {                                                // oro: arriva da solo passando vicino
      if (q < 2.8 && d.a > .35) { const v = Math.min(1, dt * 9); d.x += (hero.x - d.x) * v; d.z += (hero.z - d.z) * v } else if (R() < dt * 1.5) puff(d.x, .4, d.z, hex(0xffe08a), 1, .1, 1.4, .5, .8, 0)
      if (q < .7 && d.a > .35 && mode === 'play') { drops.splice(i, 1); earn(d.n); num(hero.x, 1.9, hero.z, `+${d.n}`, true); snd(1180, .09, 'triangle', .05, 1560); snd(1560, .16, 'triangle', .035, 1980) } else if (d.a > 90) drops.splice(i, 1)
      continue
    }
    if (R() < dt * (d.t === 'linfa' ? 8 : 26)) puff(d.x, .25, d.z, hex(d.t === 'pioggia' ? 0x8affa0 : d.t !== 'mana' ? 0xff6a78 : 0x6fb4ff), 1, .25, 3, .6, 1.4, 0)
    if (q < 2.6 && d.a > .4) { d.x += (hero.x - d.x) * dt * 7; d.z += (hero.z - d.z) * dt * 7 }
    if (q < .8 && d.a > .4 && mode === 'play') {
      if (d.t === 'linfa') { G.sap++; say('Healing sap', true, '#ff9aa4') } else if (d.t === 'pioggia') tend.found(); else if (d.t === 'vita') G.hp = Math.min(G.mxh, G.hp + 14); else G.mp = Math.min(G.mxm, G.mp + 16)
      snd(600, .15, 'sine', .06, 900); drops.splice(i, 1); hud()
    } else if (d.a > (d.t === 'pioggia' ? 90 : d.t === 'linfa' ? 40 : 25)) drops.splice(i, 1)
  }
}
// Fuochi, particelle e camera: vanno avanti anche nei pannelli
function ambient(dt) {
  tickDay(dt, opts.time, mode === 'play' || mode === 'look'); daylight()
  if (opts.vol) air?.tick(dt, { zone, dark: DK ? 1 : 0 })
  for (const q of portals()) if (q.open && R() < dt * 16 && (q.x - hero.x) ** 2 + (q.z - hero.z) ** 2 < 200) puff(q.x + (R() - .5) * 1.1, .2, q.z + (R() - .5) * .5, hex(R() < .5 ? 0xffd27a : 0xff8a3a), 1, .2, 2, 1, 1.8, -.5)
  const tp = lk().T.puff; if (zone) { for (const [x, z, k] of D2.torches) if ((x - hero.x) ** 2 + (z - hero.z) ** 2 < 150 && R() < dt * 9) puff(x + (k ? .14 : 0) + (R() - .5) * .12, 1.85, z + (k ? 0 : .14) + (R() - .5) * .12, hex(tp[R() * 2 | 0]), 1, .15, 2, .45, 1.1, -1) }
  else for (const f of wd.fires) if (f[2] && R() < dt * 30 && (f[0] - hero.x) ** 2 + (f[1] - hero.z) ** 2 < 220) puff(f[0] + (R() - .5) * .5, f[2], f[1] + (R() - .5) * .5, hex(tp[R() * 2 | 0]), 1, .3, 3, .7, 2, -1)
  for (let k = 0; k < PN; k++) { const v = k * 5; if (pv[v + 3] <= 0) { pc[k * 4 + 3] = 0; continue } pv[v + 3] -= dt; pv[v + 1] -= pv[v + 4] * dt; pp[k * 3] += pv[v] * dt; pp[k * 3 + 1] = Math.max(.04, pp[k * 3 + 1] + pv[v + 1] * dt); pp[k * 3 + 2] += pv[v + 2] * dt }
  if (ringP.value < 1.6) ringP.value += dt * 2.6
  blastL = Math.max(0, blastL - dt * 2.4); hurt = Math.max(0, hurt - dt * 2.5); shake = Math.max(0, shake - dt)
  const f = 1 - Math.exp(-dt * 7), w = G.whirl > 0 ? 0 : .5, l = mode === 'look', up = l ? panY / (K * T) / sp : 0, rt = l ? panX / (K * T) : 0; camP.x += (hero.x + Math.sin(hero.yaw) * w * hero.mv + sy * up + cy * rt - camP.x) * f; camP.z += (hero.z + Math.cos(hero.yaw) * w * hero.mv + cy * up - sy * rt - camP.z) * f   // col pannello aperto l'eroe si sposta nella parte libera
}

const vis = e => Math.abs(e.x - camP.x) + Math.abs(e.z - camP.z) < 44   // più lontano è fuori dallo schermo
function draw() {
  // Camera agganciata alla griglia dei texel; il resto lo recupera il CSS, gratis
  wd.roll(camP.x, camP.z)
  const tx = camP.x, tz = camP.z, cx = (tx * RIGHT.x + tz * RIGHT.z) * T, cu = (tx * UP.x + tz * UP.z) * T
  let ix = Math.round(cx), iu = Math.round(cu); const fx = cx - ix, fu = cu - iu
  if (shake > 0 && opts.shake) { const q = shake * opts.shake * 22 * U.uPs.value; ix += Math.round((R() - .5) * q); iu += Math.round((R() - .5) * q) }
  const cb = tx * BACK.x + tz * BACK.z + 42
  cam.position.set(RIGHT.x * ix / T + UP.x * iu / T + BACK.x * cb, UP.y * iu / T + BACK.y * cb, RIGHT.z * ix / T + UP.z * iu / T + BACK.z * cb); cam.updateMatrixWorld()
  canvas.style.transform = `translate3d(${((-fx - 1) * K).toFixed(2)}px,${((fu - 1) * K).toFixed(2)}px,0)`
  const wrap = (v, n) => (v % n + n) % n, px = ix - (W >> 1), py = iu - (H >> 1); U.uPix.value.set(wrap(px, 4), wrap(py, 4)); pU.uPan.value.set(wrap(px, 240), wrap(py, 240))
  U.uTime.value = time; U.uHero.value.set(hero.x, 0, hero.z); U.uFoc.value.set(hero.x, 0, hero.z); U.uCam.value.set(tx, 0, tz); U.uHV.value.copy(v3.set(hero.x, .8, hero.z).applyMatrix4(cam.matrixWorldInverse))
  const LP = U.uLP.value, LC = U.uLC.value, fk = 1 + Math.sin(time * 11) * .04 + Math.sin(time * 17) * .03
  const lk_ = lk(), fi = wd.fire(hero.x, hero.z), fg = Math.max(0, Math.min(1, 1.9 - wd.fireD / 9))
  if (DK) { const a = lk_.hero, b = lk_.fire; LP[0].set(hero.x + (look === 1 ? .5 : 0), 1.9, hero.z + (look === 1 ? .9 : 0), a[3] * fk); LC[0].set(a[0], a[1], a[2]); LP[1].set(fi[0], 1.9, fi[1], b[3] * fk); LC[1].set(b[0] * fg, b[1] * fg, b[2] * fg) }
  else { LP[0].set(hero.x, 1, hero.z, 5.2 * fk); LC[0].set(.95, .62, .28); const t = lk_.T.fire; LP[1].set(fi[0], 1.1, fi[1], 6.5 * fk); LC[1].set(t[0] * fg, .5 * t[1] * fg, .2 * t[2] * fg) }
  if (zone) {                                                          // torcia più vicina al posto del braciere; l'eroe porta la sua luce
    let q = D2.torches[0], m = 1e9; for (const t of D2.torches) { const d = (t[0] - hero.x) ** 2 + (t[1] - hero.z) ** 2; if (d < m) { m = d; q = t } } const g = Math.max(0, 1 - Math.sqrt(m) / 13), c = lk_.fire || [1.2 * lk_.T.fire[0], .66 * lk_.T.fire[1], .30 * lk_.T.fire[2]], h = lk_.hero || [.95, .62, .30, 8]
    LP[1].set(q[0] + (q[2] ? .5 : 0), 1.8, q[1] + (q[2] ? 0 : .5), 8.5 * fk); LC[1].set(c[0] * g * 2.2, c[1] * g * 2.2, c[2] * g * 2.2); LP[0].set(hero.x + .4, 1.9, hero.z + .7, Math.max(8, h[3] * 1.15) * fk); const e = Math.max(1, .8 / Math.max(...h.slice(0, 3))); LC[0].set(h[0] * e, h[1] * e, h[2] * e)
  }
  const bs = boss(); if (bs && Math.hypot(bs.x - hero.x, bs.z - hero.z) < 14) { const q = (bs.wake ? bs.rage ? 1.7 : 1.25 : .6) * (DK ? 1 : .6); LP[1].set(bs.x + 1.1, 1.7, bs.z + 1.1, 7.5 * fk); const c = bs.k.glow; LC[1].set(q * c[0], q * c[1], q * c[2]) }   // la brace nel petto illumina il custode
  const b = bolts[0]; if (b) { LP[2].set(b.x, .9, b.z, b.big ? 4.5 : 3); const q = b.big ? 1.1 : .6; LC[2].set(b.c2[0] * q, b.c2[1] * q, b.c2[2] * q) } else if (shots[0]) { const b = shots[0]; LP[2].set(b.x, .9, b.z, 3); LC[2].set(b.c2[0] * .6, b.c2[1] * .6, b.c2[2] * .6) } else LC[2].set(0, 0, 0)
  const rc = ringC.value; LP[3].set(ring.matrix.elements[12], .6, ring.matrix.elements[14], 6.5); LC[3].copy(rc).multiplyScalar(1.4 * blastL)
  // Alberi: solo quelli in vista
  const sT = DK ? DKW.spT : spT, sC = DK ? DKW.spC : spC; if (style === 1) { sT.begin(); sC.begin() }
  let n = 0; const hw = W / 2 / T + 2.4, hh = H / 2 / T
  const spr = style === 1; if (!zone) wd.plant(tx, tz, hw, hh, RIGHT, UP, t => { if (spr) sT.put(t.x, t.z, (t.r * 9 | 0) % TV, 0); else if (n < MAXTREES) treeI.setXYZW(n++, t.x, t.z, t.s, t.r) })
  if (!spr) { treeNow().instanceCount = n; treeI.needsUpdate = true }
  let s = 0; blobI.setXYZ(s++, hero.x, hero.z, .5); for (const e of foes) if (s < 120 && !e.dead && !e.under && vis(e)) blobI.setXYZ(s++, e.x, e.z, e.k.r * 1.25); for (const e of Q.crew()) if (s < 124) blobI.setXYZ(s++, e.x, e.z, .48); for (const e of folk) if (vis(e)) blobI.setXYZ(s++, e.x, e.z, .5); for (const p of coop.here()) blobI.setXYZ(s++, p.x, p.z, .5)
  if (DK && style !== 1 && foes.length < 64) s = 0
  blobG.instanceCount = s; blobI.needsUpdate = true
  let l = 0; for (const d of drops) if (d.it && l < LOOTN) { const c = d.it.r ? hex(RAR[d.it.r][2]) : [.05, .04, .05]; lootI.setXYZW(l, d.x, d.z, d.a, [0, .55, 1, 1.6, 2.4][d.it.r]); lootK.setX(l, Math.max(0, IKEY.indexOf(iconOf(d.it, C.weapons)))); lootC.setXYZ(l++, c[0], c[1], c[2]) } else if ((d.t === 'linfa' || d.t === 'pioggia') && l < LOOTN) { const p = d.t === 'pioggia'; lootI.setXYZW(l, d.x, d.z, d.a, p ? 1 : .55); lootK.setX(l, IKEY.indexOf(p ? 'rain' : 'potion')); p ? lootC.setXYZ(l++, .3, .9, .4) : lootC.setXYZ(l++, .9, .25, .3) }
  for (const d of drops) if (d.t === 'oro' && l < LOOTM) { lootI.setXYZW(l, d.x, d.z, d.a, 0); lootK.setX(l, IKEY.indexOf(d.n < 12 ? 'coins' : 'hoard')); lootC.setXYZ(l++, .05, .04, .05) }   // le monete non hanno il fascio di luce degli oggetti
  for (const d of drops) if (d.t === 'gemma' && l < LOOTM) { const c = hex(GEMS[d.k].c); lootI.setXYZW(l, d.x, d.z, d.a, .35); lootK.setX(l, IKEY.indexOf(GEMS[d.k].n)); lootC.setXYZ(l++, c[0], c[1], c[2]) }
  lootG.instanceCount = l; lootK.needsUpdate = lootI.needsUpdate = lootC.needsUpdate = true
  for (const k in zoo) zoo[k].begin(); if (style === 1) for (const k of OLD5) cast[k].begin()
  if (style === 1) { asSprite(hero, C.id); for (const e of foes) if (!e.under && vis(e)) asSprite(e, e.kind); for (const e of Q.crew()) asSprite(e, e.kind); sC.end(); sT.end(); for (const k of OLD5) cast[k].end() }
  else { for (const k in cast) cast[k].begin(); cast[C.id].put(hero); for (const e of foes) if (!e.under && vis(e)) (cast[e.kind] || beast(e.kind)).put(e); for (const e of Q.crew()) (cast[e.kind] || beast(e.kind)).put(e); for (const k in cast) cast[k].end() }
  for (const e of folk) if (vis(e)) beast(e.kind).put(style === 1 ? jerky(e) : e); for (const k in zoo) zoo[k].end(); coop.draw(style === 1 ? jerky : null)
  drawMarks(); pA.needsUpdate = pB.needsUpdate = true; pU.uHurt.value = Math.max(hurt * .7, mode === 'play' && G.hp < G.mxh * .28 ? .45 + .15 * Math.sin(time * 5) : 0)
  gl.info.reset(); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(post, cam); tags()
}

// ================= HUD: il DOM cambia solo quando serve
let lh = -1, lm = -1, lx = -1
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e }
const svg = p => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), q = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); q.setAttribute('d', p); s.append(q); return s }
function bar() { cools(); bossBar(); boil(); const h = Math.round(G.hp / G.mxh * 200) / 200, m = Math.round(G.mp / G.mxm * 100) / 100; if (h !== lh) { lh = h; vials(); const sh = Math.ceil(Q.shell()); $('hpn').textContent = Math.ceil(G.hp) + (sh ? ` +${sh}` : '') } const g = mine(), x = g.lv * 1e6 + g.xp; if (x !== lx) { lx = x; vials(); $('lvn').textContent = coop.level(g.lv) > g.lv ? `${g.lv} (as ${coop.level(g.lv)})` : g.lv; $('xpn').textContent = g.lv < LVMAX ? `${g.xp}/${need(g.lv)}` : 'max' } if (m !== lm) { lm = m; vials(); $('mpn').textContent = Math.floor(G.mp); for (let i = 0; i < 3; i++) $('s' + i).classList.toggle('no', G.mp < C.sk[i].c) } }
// Vita e mana ribollono: si ridisegna solo il liquido, una barra alla volta, circa 11 volte al secondo ciascuna. Ferme con "riduci movimento"
const boils = {}; let boilAt = 0, boilN = 0
function boil() { const n = performance.now(); if (calm || n - boilAt < 45) return; boilAt = n; const i = boilN ^= 1, b = boils[i ? 'mp' : 'hp']; if (b) vial(...b, time + i * 3, true) }
const tube = (id, w, h, v, c, t, up) => { const n = Math.round(w / ui.K), m = Math.round(h / ui.K), e = $(id); if (n < 12 || m < 8) return; vial(e, n, m, v, c, t, up); if (up) boils[id] = [e, n, m, v, c]; e.style.width = n * ui.K + 'px'; e.style.height = m * ui.K + 'px' }
function vials() {
  const w = $('bars').offsetWidth, a = $('hp').parentNode, b = $('mp').parentNode, g = mine(); if (!w || lh < 0 || lm < 0) return
  tube('hp', a.offsetWidth, a.offsetHeight, lh, 0xc23028, time, true); tube('mp', b.offsetWidth, b.offsetHeight, lm, 0x2f78c0, time + 3, true); tube('xp', w, 19, g.lv < LVMAX ? g.xp / need(g.lv) : 1, 0xc8922e, 7)
}
function hud() { lh = lm = lx = lb = -1; bar(); vials(); $('sapn').textContent = G.sap; $('balm').hidden = $('balmn').hidden = !mine().balm; $('balmn').textContent = mine().balm || ''; $('sap').classList.toggle('no', !G.sap) }
{ const o = new ResizeObserver(() => vials()); for (const e of [$('bars'), $('hp').parentNode, $('mp').parentNode]) o.observe(e) }   // girando il telefono le fiale prendono subito la misura nuova
let st; function say(t, small, col) { const m = $('msg'); m.textContent = t; m.style.color = col || ''; m.className = small ? 'on small' : 'on'; clearTimeout(st); st = setTimeout(() => m.className = '', small ? 1300 : 2200) }
const cds = [0, 0, 0]; function cools() { for (let i = 0; i < 3; i++) { const f = G.cd[i] > 0 ? Math.ceil(G.cd[i] / G.cdm[i] * 18) / 18 : 0; if (f !== cds[i]) { cds[i] = f; $('s' + i).querySelector('.cd').style.clipPath = `inset(${((1 - f) * 100).toFixed(1)}% 0 0 0)` } } }   // l'ombra segue la ricarica vera
const nums = Array.from({ length: 16 }, () => { const s = el('b'); $('nums').append(s); return s }); let ni = 0
const scr = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x * .5 + .5) * W * K - K, (.5 - v3.y * .5) * H * K - K] }
function num(x, y, z, t, c) { const [px, py] = scr(x, y, z), s = nums[ni = (ni + 1) % 16]; s.textContent = t; s.className = c ? 'crit' : ''; s.animate([{ transform: `translate(${px}px,${py}px) scale(1.25)`, opacity: 1 }, { transform: `translate(${px + (R() - .5) * 30}px,${py - 42}px) scale(1)`, opacity: 0 }], { duration: 650, easing: 'ease-out' }) }
// Nomi degli oggetti a terra: i dieci più vicini, impilati se si coprono
const chTag = el('u'); $('tags').append(chTag)
const tag = Array.from({ length: 10 }, () => { const s = el('u'); $('tags').append(s); return s })
// Primi passi: tre suggerimenti, ognuno sparisce quando si è fatto ciò che dice, e non tornano più
const TIPS = ['Drag on the left to walk', 'Hold the big button to strike', 'Open the Bag to wear what you found']
let walked = 0, px0 = 0, pz0 = 0, tipOn = -2
function tips(dt) {
  if (opts.tip > 2) { if (tipOn !== -1) { tipOn = -1; $('hint').hidden = true } return }
  if (opts.tip === 0) { const d = Math.hypot(hero.x - px0, hero.z - pz0); if (d < 1) walked += d; px0 = hero.x; pz0 = hero.z; if (walked > 3) opts.tip = 1 } else if (opts.tip === 1 && kills > 0) opts.tip = 2
  const n = opts.tip === 2 && !mine().bag.length ? -1 : opts.tip; if (n === tipOn) return; tipOn = n; $('hint').hidden = n < 0; if (n >= 0) { $('hintt').textContent = TIPS[n]; paint($('hint')) } save()
}
// Freccia su griglia 19x19: sedici direzioni ridisegnate, mai pixel ruotati
function arrow(g, n, color) {
  const S = 19, im = g.createImageData(S, S), u = n * P / 8, c = Math.cos(u), s = Math.sin(u), col = hex(color), on = (x, y) => { const p = x * c + y * s, q = Math.abs(-x * s + y * c); return (p > -1 && p < 7.5 && q < (7.5 - p) * .72) || (p <= -1 && p > -7 && q < 1.7) }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x - 9, Y = y - 9, i = (y * S + x) * 4, f = on(X, Y); if (!f && !on(X + 1, Y) && !on(X - 1, Y) && !on(X, Y + 1) && !on(X, Y - 1)) continue; const l = f ? on(X, Y - 1) ? 1 : 1.35 : 0; for (let j = 0; j < 3; j++) im.data[i + j] = f ? Math.min(255, col[j] * 255 * l) : 10; im.data[i + 3] = 255 }
  g.putImageData(im, 0, 0)
}
// Freccia a pixel attorno all'eroe: verso il passaggio aperto, o verso il custode finché dorme
const wayC = $('way'), wayX = wayC.getContext('2d'); let wayA = -1, wayL = ''
function compass() {
  let t = mode === 'play' ? aimAt() : null; const dim = !!aimed.dim
  if (pin && t === pin && Math.hypot(pin.x - hero.x, pin.z - hero.z) < 5) { pin = null; say('You are here', true) }
  if (!t || Math.hypot(t.x - hero.x, t.z - hero.z) < (dim ? 9 : 4)) { if (wayA !== -1) { wayA = -1; wayC.style.opacity = 0 } return }
  { const [x, z] = wd.nav().trail(t.x, t.z); t = { x, z } } const [hx, hy] = scr(hero.x, .8, hero.z), [tx, ty] = scr(t.x, .8, t.z), a = Math.atan2(ty - hy, tx - hx), n = (Math.round(a / (P / 8)) + 16) % 16, k = `${n}${dim}${ui.look.id}`
  if (k !== wayL) { wayL = k; arrow(wayX, n, dim ? 0x9a8f80 : 0xffc65a); wayC.style.width = wayC.style.height = 19 * ui.K + 'px' }
  const r = Math.min(W, H) * K * .27 + Math.sin(time * 4) * 3, w = 19 * ui.K / 2; wayA = n; wayC.style.opacity = dim ? .75 : 1; wayC.style.transform = `translate(${Math.round(hx + Math.cos(a) * r - w)}px,${Math.round(hy + Math.sin(a) * r - w)}px)`
}
function tags() {
  compass(); plates(); voci.tags(); chart.mini(1 / 60)
  const ch = mode === 'play' && foes.find(e => e.champ && !e.dead); if (ch) { if (chTag.o !== ch) { chTag.o = ch; chTag.textContent = ch.champ.n; chTag.style.color = ch.champ.c } const [x, y] = scr(ch.x, (ch.k.tall || 1.9) * ch.s * 1.08 + .15, ch.z); chTag.style.opacity = 1; chTag.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-100%)` } else if (chTag.o !== null) { chTag.o = null; chTag.style.opacity = 0 }
  const l = mode === 'play' ? drops.filter(d => d.it && (d.x - hero.x) ** 2 + (d.z - hero.z) ** 2 < 90).slice(-10) : [], put = []
  tag.forEach((s, i) => {
    const d = l[i]; if (!d) { if (s.d) { s.d = null; s.style.opacity = 0 } return }
    if (s.d !== d) { s.d = d; s.textContent = itemName(d.it); s.style.color = RAR[d.it.r][1]; s.style.opacity = 1; s.w = d.it.n.length * 3.4 + 10 }
    let [x, y] = scr(d.x, 1.15, d.z); for (const q of put) if (Math.abs(q[0] - x) < q[2] + s.w && Math.abs(q[1] - y) < 19) y = q[1] - 19; put.push([x, y, s.w])
    s.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-100%)`
  })
}

// ================= Classi: scelta e pulsanti
const keysUI = () => C.sk.forEach((s, j) => { const b = $('s' + j); paint(b); b.setAttribute('aria-label', `${s.n}: ${s.d}, ${s.c} mana`) })
// La rete è cambiata: un'abilità appena messa su un tasto parte in ricarica
function rearm() { const was = C.sk; calc(); C.sk.forEach((s, i) => { if (s !== was[i]) G.cd[i] = G.cdm[i] = s.cd * G.rec }); keysUI(); badge(); hud(); save() }
function setClass(i) {
  ci = i; C = CLS[i]; run = mine().run || newRun(); run.land = INFO[run.land] ? run.land : 0; run.s = Math.max(1, run.s | 0); run.df = Math.max(0, Math.min(12, run.df | 0)); if (run.town === undefined) { run.town = false; const w = quest.world(C.id).wins; w[0] = Math.max(w[0], run.df | 0) } menuUI(); fresh(); stale(); paint($('hit'))
  keysUI()
  document.querySelectorAll('#cls button').forEach((b, j) => { b.setAttribute('aria-pressed', j === i); paint(b) }); const w = $('who'); w.replaceChildren(el('b', '', `${C.n}. `), C.d)
  $('sks').replaceChildren(...C.sk.map(s => { const l = el('li'), q = el('i'), t = el('span'); skin(q, disc(s, .66)); t.append(el('b', '', s.n), ' ' + s.d); l.append(q, t); return l })); badge(); hud()
}
// Chi ha una partita in corso la riprende; zaino e livello restano anche cominciandone una nuova
function menuUI() { const r = mine().run; $('go').lastChild.textContent = r ? 'Continue' : 'Play'; $('newrun').hidden = !r; $('where').textContent = r ? `Level ${mine().lv} · ${placeName(r)}` : `Level ${mine().lv}`; if (dressed) requestAnimationFrame(() => { paint($('go')); paint($('newrun')) }) }
CLS.forEach((c, i) => { const b = el('button'); b.append(el('span', '', c.n)); onTap(b, () => { setClass(i); save() }); $('cls').append(b) })

// ================= Interfaccia: tutto è disegnato a pixel nella materia dell'aspetto (ui.js)
const num16 = h => parseInt(h.slice(1), 16), disc = (s, k = .6) => () => ({ kind: 'disc', fill: mix(num16(s.bg), ui.look.ui.field, .38), glyph: s.ico, k })
function dress() {
  if (!dressed) return; const u = ui.look.ui, r = document.documentElement.style; for (const [k, v] of [['tx', u.text], ['dim', u.dim], ['hi', u.hi], ['bg', u.bg]]) r.setProperty('--' + k, v); document.querySelector('meta[name=theme-color]').content = u.bg; document.body.dataset.style = style; document.body.dataset.look = ui.look.id
  chart?.flush(); repaint(); for (const [id, k, n] of [['bagb', 'bag', 24], ['pauseb', 'pause', 24], ['lookb', 'lantern', 24], ['mapb', 'map', 24]]) { $(id).querySelector('.pix')?.remove(); $(id).querySelector('.sk').after(iconEl(k, n)) }
  for (const [id, p, c] of [['life', 'M12 20 4 11.500a4.700 4.700 0 0 1 8-5 4.700 4.700 0 0 1 8 5Z', 0xe8604e], ['mana', 'M12 3 6.500 12.500a6.300 6.300 0 1 0 11 0Z', 0x5fa8ea]]) $(id).querySelector('i').replaceChildren(iconEl(p, 18, true, c))   // cuore e goccia: il colore non è l'unico segnale
  document.querySelectorAll('#looks [data-look]').forEach((b, i) => b.setAttribute('aria-pressed', i === look)); document.querySelectorAll('#looks [data-kind]').forEach((b, i) => b.setAttribute('aria-pressed', i === style)); document.querySelectorAll('#looks button').forEach(paint); $('lookn').textContent = `${ui.look.n} · ${STYLES[style][0]}: ${ui.look.d}`; panelUI?.(true)
  $('purse').firstChild.replaceChildren(iconEl('coin', 16)); $('bagg').firstChild.replaceChildren(iconEl('coin', 24)); purseUI()
  const n = Math.round(116 / ui.K), m = Math.round(54 / ui.K); faces(); hud(); party.dress(); if (mode === 'bag') bagUI()
}
const weaponIcon = () => { const w = mine().eq.arma; return w ? iconOf(w, C.weapons) : C.weapons[0] }
function suitUp() {                                                     // una volta sola: aggancia le tele
  skin($('hit'), () => ({ kind: 'disc', fill: mix(0xa03a26, ui.look.ui.field, .25), bust: weaponIcon(), seed: 3 })); for (let i = 0; i < 3; i++) skin($('s' + i), () => ({ ...disc(C.sk[i])(), seed: i + 5 })); skin($('sap'), () => ({ kind: 'disc', item: 'potion', k: .68, seed: 9, ...tend.look() })); hold(tend.rain, tend.pour)
  skin($('ring'), () => ({ kind: 'disc', on: true, seed: 2 })); skin($('knob'), () => ({ kind: 'disc', fill: ui.look.ui.frame, seed: 4 })); for (const id of ['resume', 'plook', 'pchg', 'lreset', 'bagb', 'pauseb', 'lookb', 'best', 'tidy', 'chg', 'bagx', 'go', 'newrun', 'lookm', 'mute', 'full', 'reload', 'reload2', 'lookx', 'rise', 'deadv', 'phome', 'deadm', 'pinset']) skin($(id), id === 'go' || id === 'best' || id === 'rise' || id === 'resume' ? { hot: true, fill: 0x7a2a1c } : {})
  document.querySelectorAll('#cls button').forEach((b, i) => skin(b, { seed: i })); skin($('det'), { hole: true }); skin($('lsheet'), {}); skin($('dsheet'), {}); skin($('psheet'), {}); skin($('hint'), {}); skin($('sapn'), { thin: true })
  LOOKS.forEach((L, i) => { const b = el('button'); b.dataset.look = i; b.append(el('span', '', L.n)); skin(b, () => ({ look: L, item: ['Willow Bow', 'Woodland Axe', 'Bone Shovel', 'Bronze Maul', 'Crooked Staff'][i], k: .5 })); b.style.color = L.ui.text; onTap(b, async () => { if (await setLook(i)) { save(); snapSoon(60) } }); $('lrow').append(b) })
  ;['Moss Treads', 'lantern', 'Wicker Hood'].forEach((item, i) => { const b = $('z' + i); b.dataset.zone = i; skin(b, { item, k: .6, left: true }); onTap(b, () => { if (i === 2 ? !run.town : i !== zone || run.town) i === 2 ? (goZone(0, 'home', 'fire'), snapSoon()) : (goZone(i), snapSoon()) }) }); skin($('z3'), {}); onTap($('z3'), () => { const n = [0, 1, 2, 3, 4].filter(l => lookFrom === 'menu' || quest.isOpen(C.id, l)), l = n[(n.indexOf(land()) + 1) % n.length]; if (run.town || l !== land()) { if (lookFrom !== 'menu') { run.df = quest.hard(C.id, l); run.s = quest.seedOf(C.id, l) } run.land = l; goZone(zone); snapSoon() } }) 
  skin($('act'), { hot: true, fill: 0x7a2a1c }); skin($('tsheet'), {}); skin($('balm'), () => ({ kind: 'disc', item: 'balm', k: .7, seed: 11 })); skin($('lring'), () => ({ kind: 'disc', on: true, seed: 2 })); skin($('lknob'), () => ({ kind: 'disc', fill: ui.look.ui.frame, seed: 4 }))
  STYLES.forEach(([n, d], i) => { const b = el('button'); b.dataset.kind = i; b.setAttribute('aria-label', `${n}: ${d}`); b.append(el('canvas', 'shot'), el('span', '', n)); skin(b, { style: i }); onTap(b, () => { setStyle(i); save() }); $('srow').append(b) }); panelUI = settingsPanel({ sliders: $('sliders'), el, opts, change: tweak, done: save, fog: () => LOOKS[look].fog?.[3] || 0 }); dressed = true; tweak()
}
// Anteprime degli stili: la scena di adesso, disegnata davvero in ognuno dei quattro e ritagliata attorno all'eroe
let snapT = 0; const snapSoon = (t = 350) => { clearTimeout(snapT); snapT = setTimeout(snaps, t) }
function snaps(i = 0) {                                                // uno stile per volta, per non fermare la scena
  const c = document.querySelectorAll('#srow .shot')[i], w = c?.offsetWidth, h = c?.offsetHeight; if (!w || mode !== 'look') return; const was = style, sh = shake; shake = 0
  const use = i => { style = i; pU.uMode.value = Math.max(0, i - 1); hatch(); scenery(); resize() }; use(i); draw()
  const [x, y] = scr(hero.x, .8, hero.z), q = canvas.width / (W * K), d = Math.min(3, devicePixelRatio || 1); c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(canvas, (x + K - w / 2) * q, (y + K - h / 2) * q, w * q, h * q, 0, 0, c.width, c.height)
  use(was); shake = sh; draw(); if (i < 3) snapT = setTimeout(snaps, 40, i + 1)
}
let lookFrom = 'menu', panelUI = null, panX = 0, panY = 0   // panX, panY: quanto spostare l'inquadratura perché il pannello non copra l'eroe
function pan() { const r = $('lsheet').getBoundingClientRect(), { w, h } = screenSize(), side = r.width < w * .7; panX = side ? (w - r.left) / 2 : 0; panY = side ? 0 : (h - r.top) / 2 }
// Una voce dei Settings è cambiata: quasi tutte sono uniform, quindi si vedono al fotogramma dopo
function tweak(k) {
  hatch(); U.uPart.value = opts.part; pU.uEdge.value = opts.edge; pU.uBri.value = opts.bri; pU.uCon.value = opts.con; $('fps').hidden = !opts.fps; $('mutet').textContent = opts.vol ? 'Sound on' : 'Sound off'; loud()
  if (k === 'px') resize(); else if (k === 'fog') mist(); else if (k === 'shake') { if (!calm) shake = .3 } else if (k === 'vol') snd(440, .15, 'triangle', .08, 660)
  else if (k === 'horde') { horde = opts.horde; if (foes.length > horde) foes.length = horde; else refill() }
}
const pinRow = () => { const [t, b] = cloud?.pin.testo() || ['', '']; $('pinn').textContent = t; $('pinset').hidden = !b; if (b) { $('pinset').lastChild.textContent = b; paint($('pinset')) } }   // riga del PIN in Settings
function openLooks(on) { if (on === !$('looks').hidden) return; if (on) { lookFrom = mode; mode = 'look' } else mode = lookFrom; input.hit = false; input.x = input.y = 0; $('looks').hidden = !on; document.body.classList.toggle('choosing', on); if (lookFrom === 'pause') { $('pause').hidden = on; document.body.classList.toggle('over', !on); if (!on) sheet('pause', true) } if (on) document.body.classList.remove('menu'); else if (lookFrom === 'menu') document.body.classList.add('menu'); if (on) { dress(); pinRow(); pan(); snapSoon() } else if (lookFrom === 'play') hud() }
// Ricarica totale: via cache e service worker, poi la pagina si riscarica da capo. Zaino e scelte restano salvati
async function reloadAll() {
  save(); let up = false; try { up = (await fetch(location.pathname + '?p=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(6000) })).ok } catch { } if (!up) return say('Reload needs a connection', true)   // senza server si resta in partita
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister() } catch { } try { await fetch('./modelli.bin', { cache: 'reload' }) } catch { } location.replace(location.pathname + '?r=' + Date.now())
}

// ================= Zaino
let sel = null
const badge = () => { const g = mine(), n = g.bag.filter(i => i.new).length; $('bagn').textContent = (n || '') + (g.pts ? '+' : ''); $('bagn').hidden = !n && !g.pts }
const pct = v => (v > 0 ? '+' : '') + String(Math.round(v * 10) / 10)
function bagUI() {
  const g = mine(); bagV.draw(); const used = g.bag.reduce((n, it) => { const [w, h] = sizeOf(it); return n + w * h }, 0); $('bagt').textContent = `${C.n} · ${used}/${COLS * ROWS}`
  const D = $('detb'); D.replaceChildren()
  if (sel && isGem(sel)) {
    const it = sel, G1 = GEMS[it.k], h = el('h2', '', `${it.n} ×${it.q}`), r = el('div', 'row'), b = el('button', '', 'Drop'), big = iconEl(it.n, 58); h.style.color = '#' + G1.c.toString(16).padStart(6, '0'); big.classList.add('big'); skin(b, {}); onTap(b, () => leave(it)); r.append(b)
    D.append(big, h, el('p', 'kind', 'Gem'), r, el('p', '', `Smiths and traders take it as payment. Forged into gear it adds ${STAT[G1.st][0]}.`))
  } else if (sel) {
    const it = sel, now = g.eq[it.s], on = now === it, can = usable(it, C.weapons), h = el('h2', '', itemName(it)); h.style.color = RAR[it.r][1]; const big = iconEl(iconOf(it, C.weapons), 58); big.classList.add('big'); D.append(big, h, el('p', 'kind', `${SLOTN[it.s]} · ${RAR[it.r][0]}${GEMS[it.g] ? ` · ${GEMS[it.g].n} set` : ''}${can ? '' : ` · only for the ${ownerOf(it)}`}`)); const ul = el('ul')
    for (const k in STAT) { const a = it.st[k] || 0, b = on ? a : now?.st[k] || 0; if (!a && !b) continue; const l = el('li', '', a ? `${pct(a)}${STAT[k][1]} ${STAT[k][0]}` : STAT[k][0]); if (!on && a !== b) l.append(el('em', a > b ? 'up' : 'dn', ` ${a > b ? '▲' : '▼'}${Math.abs(a - b)}`)); ul.append(l) }
    if (it.s === 'arma') {                                              // come attacca, a confronto con l'arma in mano
      const A = armOf(it, C.weapons), B = traits(G.atk); D.append(el('p', 'kind', A.about)); traits(A).forEach(([n, v, q], i) => { const l = el('li', 'st'), b = B[i]?.[2]; l.append(el('span', '', n), el('b', '', v)); if (!on && can && q && b && Math.abs(q - b) > .01) l.lastChild.append(el('em', q > b ? 'up' : 'dn', q > b ? ' ▲' : ' ▼')); ul.append(l) })
    }
    D.append(ul); if (!on && now) D.append(el('p', 'kind', `Replaces: ${itemName(now)}`)); const r = el('div', 'row'), bt = (t, f, c) => { const b = el('button', c, t); skin(b, c ? { hot: true, fill: 0x7a2a1c } : {}); onTap(b, f); r.append(b) }
    if (on) bt('Take off', () => takeOff(g, it.s) ? done() : say('No room in the bag', true), 'main'); else if (can) bt('Equip', () => putOn(it), 'main'); const W1 = worth(it), pay1 = `${W1.gold} gold${W1.n ? ` + ${W1.n} ${GEMS[W1.k].n}` : ''}`; if (!on) { let sure = it.r < 2; bt('Salvage', () => { if (!sure) { sure = true; return say(`Tap Salvage again to break it for ${pay1}`, true) } scrap([it]) }) } bt('Drop', () => leave(it)); ul.before(r); if (!on) r.after(el('p', 'kind', `Salvage gives ${pay1}.`))
  } else {
    const old = surplus(g, it => usable(it, C.weapons)); if (old.length) {   // pulizia in due tocchi: solo pezzi superati, mai gli unici
      const w = old.map(worth), n = w.reduce((a, q) => a + q.n, 0), b = el('button', 'wide', `Salvage ${old.length} weaker item${old.length > 1 ? 's' : ''}`), note = `Gives ${w.reduce((a, q) => a + q.gold, 0)} gold${n ? ` and ${n} gem${n > 1 ? 's' : ''}` : ''}. Unique items are kept.`; let sure = 0
      skin(b, { hot: true, fill: 0x7a2a1c }); onTap(b, () => { if (!sure) { sure = 1; b.lastChild.textContent = 'Tap again to salvage'; paint(b); setTimeout(() => { if (b.isConnected) { sure = 0; b.lastChild.textContent = `Salvage ${old.length} weaker item${old.length > 1 ? 's' : ''}`; paint(b) } }, 2600) } else scrap(old) }); D.append(b, el('p', 'kind', note))
    }
    const near = drops.filter(d => d.it && d.wait); if (near.length) { D.append(el('h2', '', 'Left at your feet')); for (const d of near) { const r = el('div', 'rk'), t = el('span', '', itemName(d.it)), b = el('button', 'back', 'Take back'); t.style.color = RAR[d.it.r][1]; skin(b, {}); onTap(b, () => { if (!stow(g, d.it)) return say('No room in the bag', true); drops.splice(drops.indexOf(d), 1); done() }); r.append(iconEl(iconOf(d.it, C.weapons), 40), t, b); D.append(r) } }
    const wb = el('button', 'wide', g.pts ? `Skills · ${g.pts} point${g.pts > 1 ? 's' : ''} to spend` : 'Skills'); skin(wb, g.pts ? { hot: true, fill: 0x7a2a1c } : {}); onTap(wb, () => openWeb()); D.prepend(wb)
    D.append(el('h2', '', 'Stats')); const ul = el('ul'); for (const [n, v] of [['Level', g.lv < LVMAX ? `${g.lv} (${g.xp}/${need(g.lv)})` : g.lv], ['Damage', Math.round(G.dmg)], ['Life', G.mxh], ['Mana', G.mxm], ['Armor', `${G.arm} (−${Math.round(100 - 6000 / (60 + G.arm))}% damage)`], ['Crit chance', Math.round(G.crit * 100) + '%'], ['Blows per second', (G.vel * G.atk.hits / G.atk.t).toFixed(1)], ['Reach', G.atk.r.toFixed(1) + ' m'], ['Mana per second', G.reg], ['Life per kill', G.furto]]) { const l = el('li', 'st'); l.append(el('span', '', n), el('b', '', v)); ul.append(l) } D.append(ul, el('p', 'kind', g.bag.length ? 'Tap an item to compare it.' : 'Your bag is empty. Enemies drop items: walk over them to pick them up.'))
  }
}
function scrap(list) { const g = mine(); let au = 0, n = 0; for (const it of list) { const r = salvage(g, it); if (!r) continue; au += r.gold; n += r.n; if (r.left) layGem(r.k, r.left, hero.x, hero.z) } earn(au); say(`+${au} gold${n ? ` · ${n} gem${n > 1 ? 's' : ''}` : ''}`, true, '#ffe08a'); done() }
const ownerOf = it => CLS.find(c => c.id === ARMS[formOf(it, C.weapons)].cls).n
const putOn = it => { if (isGem(it)) return say('Gems are for smiths and traders', true); if (!usable(it, C.weapons)) return say(`Only the ${ownerOf(it)} can use it`, true); wear(mine(), it) ? done() : say('No room for what you take off', true) }
// A terra restano fino a venti oggetti propri: non spariscono per far posto ad altro bottino
const leave = it => { if (drops.filter(d => d.mine).length >= 20) return say('Too many things on the ground here', true); if (take(mine(), it)) { lay(it, hero.x, hero.z, true); done() } }
const bagV = bagView({ gear: mine, cls: () => C, sel: () => sel, pick: it => { sel = it; it.new = 0; bagUI() }, wear: putOn, ground: leave, done: () => done(), say: t => say(t, true) })
function done() { sel = null; calc(); paint($('hit')); hud(); save(); badge(); bagUI(); snd(420, .1, 'triangle', .06, 620) }
function openBag(on) { if (mode !== (on ? 'play' : 'bag')) return; mode = on ? 'bag' : 'play'; sel = null; bagV.stop(); input.hit = false; input.x = input.y = 0; $('bag').hidden = !on; if (on) { if (opts.tip === 2) { opts.tip = 3; $('hint').hidden = true; tipOn = -1 } calc(); bagUI() } else { for (const i of mine().bag) i.new = 0; badge(); save() } }
onTap($('bagb'), () => openBag(true)); onTap($('bagx'), () => openBag(false))
onTap($('best'), () => { wearBest(mine(), it => usable(it, C.weapons)); done() }); onTap($('tidy'), () => { tidy(mine()); done() })
// Due tocchi per lasciare la partita: il primo chiede conferma e scade da solo
function twice(b, f) { let t = 0; const l = b.querySelector('span:last-child') || b, was = l.textContent, off = () => { clearTimeout(t); t = 0; l.textContent = was; paint(b) }; onTap(b, () => { if (t) { off(); f() } else { l.textContent = 'Leave this run?'; paint(b); t = setTimeout(off, 2600) } }) }
twice($('chg'), () => { openBag(false); toMenu() })
const sheet = (id, on) => { $(id).hidden = !on; document.body.classList.toggle('over', on); if (on) { paint($(id).firstElementChild); $(id).querySelectorAll('button').forEach(b => paint(b)) } }
function pause(on) { if (on ? mode !== 'play' : mode !== 'pause') return; if (on) { letGo(); mode = 'pause' } else mode = 'play'; $('phome').hidden = !!run.town; sheet('pause', on); if (!on) hud() }
onTap($('pauseb'), () => pause(true)); onTap($('resume'), () => pause(false)); onTap($('plook'), () => openLooks(true)); twice($('pchg'), () => { sheet('pause', false); toMenu() })
onTap($('lreset'), () => { Object.assign(opts, DEFAULTS); for (const k of ['px', 'fog', 'horde']) tweak(k); panelUI(true); save() })
onTap($('rise'), () => rise()); onTap($('deadv'), () => rise(true)); onTap($('phome'), () => { pause(false); if (!run.town) goZone(0, 'home', 'fire') }); onTap($('deadm'), () => { rise(); toMenu() })
// Grimorio, scambi e gioco di carte (grimoire.js, table.js): il mondo aspetta fermo, poi si torna da dove si era
let pageFrom = 'menu'; function cardPage(on) { if (on ? !['menu', 'play', 'pause', 'bag'].includes(mode) : mode !== 'page') return false; if (on) { letGo(); $('msg').className = ''; pageFrom = mode; mode = 'page' } else { mode = pageFrom; if (mode === 'play') hud(); else if (mode === 'bag') bagUI(); emit('mode', { mode, was: 'page' }) } return true }   // a pagina aperta update() è fermo: il ritorno va detto da qui, lo aspetta cloud.js
Object.assign(services, { openTrade, openDuel })   // il banco delle carte al villaggio
cardPages({ page: cardPage, shot: mugshot, skill: id => F.SKILLS[BY[id].skill], say, snd, save: () => save() })
webPage({ page: cardPage, gear: mine, cls: () => C, say, snd, changed: rearm })
function toMenu() { coop.leave(); save(); mode = 'menu'; document.body.classList.add('menu'); attire(); faces(); menuUI(); $('newrun').hidden || paint($('newrun')) }

// ================= Comandi: joystick che nasce dove appoggi il pollice
const stick = $('stick'), knob = $('knob'), pad = $('pad'); let sid = null, ox = 0, oy = 0; const RAD = 46
pad.addEventListener('pointerdown', e => { if (sid !== null) return; sid = e.pointerId; pad.setPointerCapture(sid); ox = e.clientX; oy = e.clientY; stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; stick.classList.add('on'); keys.on = false })
pad.addEventListener('pointermove', e => { if (e.pointerId !== sid) return; let x = e.clientX - ox, y = e.clientY - oy; const m = Math.hypot(x, y); if (m > RAD) { x *= RAD / m; y *= RAD / m } knob.style.transform = `translate(${x}px,${y}px)`; input.x = x / RAD; input.y = y / RAD })
const off = e => { if (e.pointerId !== sid) return; sid = null; input.x = input.y = 0; knob.style.transform = ''; stick.classList.remove('on'); stick.style.left = stick.style.top = '' }
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, off)
const hold = (b, dn, up) => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('dn'); paint(b); dn() }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('dn'); paint(b); up && up() }) }
hold($('hit'), () => { input.hit = true; if (mode === 'play') attack() }, () => input.hit = false)
for (let i = 0; i < 3; i++) hold($('s' + i), () => skill(i)); hold($('sap'), sap); hold($('balm'), balm); onTap($('act'), act)
const KM = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd' }
addEventListener('keydown', e => {
  if (e.code === 'KeyM' && mode === 'play') { if (!e.repeat) chart.show(true); return } if (e.code === 'KeyI' || (e.code === 'Escape' && mode === 'bag')) { if (!e.repeat) openBag(mode !== 'bag'); return } if (e.code === 'Escape' && mode === 'look') return openLooks(false); if (e.code === 'Escape' && mode === 'town') return openTown(null); if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) pause(mode !== 'pause'); return } if (mode !== 'play') return
  if (KM[e.code]) { keys[KM[e.code]] = 1; keys.on = true; e.preventDefault() } else if (e.code === 'Space' || e.code === 'KeyJ') { input.hit = true; e.preventDefault() } else if (!e.repeat) { if (e.code === 'KeyK' || e.code === 'Digit1') skill(0); if (e.code === 'KeyL' || e.code === 'Digit2') skill(1); if (e.code.startsWith('Shift') || e.code === 'Digit3') skill(2); if (e.code === 'KeyQ' || e.code === 'Digit4') sap(); if (e.code === 'KeyR' || e.code === 'Digit5') balm(); if (e.code === 'KeyE' || e.code === 'Enter') act() }
})
addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = 0; if (e.code === 'Space' || e.code === 'KeyJ') input.hit = false })
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('.scroll')) e.preventDefault() }, { passive: false })
const start = keep => {
  if (!keep || !mine().run) mine().run = newRun(); run = mine().run; foes = []; pals = []; drops = []; bolts = []; shots = []; F.clear(); zones = []; graves = []; kills = 0; fresh(); left.clear(); placed = ''; Object.assign(hero, { yaw: .8, at: 0, fl: 0, mv: 0 }); G.sap = run.sap; goZone(run.z, 'keep'); mode = 'play'; document.body.classList.remove('menu'); hud(); save()
}
// L'audio va sbloccato dentro il tocco; iOS lo interrompe quando l'app va in secondo piano, quindi si riprende al rientro
const wake = () => { if (ac && ac.state !== 'running') ac.resume().catch(() => { }) }
let asking = false
const play1 = async keep => { if (asking) return; sound(); wake(); asking = true; const q = installPopup(false, el, svg); dressPopup(); await q; asking = false; party.enter(keep) }
onTap($('go'), () => play1(true)); onTap($('newrun'), () => play1(false))
$('full').hidden = !canInstall(); onTap($('full'), () => { installPopup(true, el, svg); dressPopup() })
function dressPopup() { const b = document.querySelector('.install>div'); if (!b) return; skin(b, {}); b.querySelectorAll('button').forEach(x => skin(x, x.className.includes('main') ? { hot: true, fill: 0x7a2a1c } : {})); b.querySelectorAll('li span').forEach(x => skin(x, { hole: true, thin: true })) }
onTap($('lookb'), () => openLooks(true)); onTap($('lookm'), () => openLooks(true)); onTap($('lookx'), () => openLooks(false)); onTap($('pinset'), () => cloud?.pin.premi().then(pinRow)); onTap($('reload'), reloadAll); onTap($('reload2'), reloadAll)
addEventListener('pointerup', () => { ac || sound(); wake() })   // il primo tocco nel menu accende la musica
{ // cursore piccolo del pannello Look
  const p = $('lpad'), k = $('lknob'); let id = null; const mv = e => { if (e.pointerId !== id) return; const b = p.getBoundingClientRect(); let x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; const m = Math.hypot(x, y); if (m > 28) { x *= 28 / m; y *= 28 / m } k.style.transform = `translate(${x}px,${y}px)`; input.x = x / 28; input.y = y / 28 }, up = e => { if (e.pointerId !== id) return; id = null; input.x = input.y = 0; k.style.transform = '' }
  p.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; p.setPointerCapture(id); keys.on = false; mv(e) }); p.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(t, up); addEventListener('blur', () => { id = null; k.style.transform = '' })
}
const letGo = () => { if (mode !== 'menu') save(); sid = null; input.hit = false; input.x = input.y = 0; for (const k in keys) keys[k] = 0; knob.style.transform = ''; stick.classList.remove('on'); stick.style.left = stick.style.top = ''; document.querySelectorAll('.bt.dn').forEach(b => { b.classList.remove('dn'); paint(b) }) }
document.addEventListener('visibilitychange', () => { if (!document.hidden) return wake(); mode === 'play' ? pause(true) : letGo(); ac?.suspend?.() }); addEventListener('pagehide', letGo)
// Safari: niente lente, selezione o doppio tocco trascinando il dito (bug WebKit 231161)
for (const b of [canvas, pad, ...document.querySelectorAll('.bt')]) b.addEventListener('touchstart', e => e.preventDefault(), { passive: false })
onTap($('mute'), () => { opts.vol = opts.vol ? 0 : 4; tweak('vol'); save() })

// ================= Ciclo
let last = 0, acc = 0, fr = 0, cpu = 0
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden) { last = t; return }
  let dt = Math.min(.05, (t - last) / 1000 || 0); acc += t - last; last = t; playTune(dt); deals.step(); if (mode === 'bag' || mode === 'page') { acc = fr = cpu = 0; if (coop.on()) { time += dt; update(dt) } return } const a = performance.now()
  time += dt; if (stop > 0) { stop -= dt; dt *= .08 } update(dt); draw(); cpu += performance.now() - a
  if (++fr >= 30) { const r = gl.info.render; stats = { fps: Math.round(30000 / acc), cpu: +(cpu / 30).toFixed(2), calls: r.calls, tris: r.triangles, res: `${W}×${H}`, out: `${canvas.width}×${canvas.height}` }; pace(stats.fps); $('fps').textContent = `${stats.fps} fps · CPU ${stats.cpu} ms · ${stats.calls} draw · ${Math.round(r.triangles / 1000)}k tri`; acc = fr = cpu = 0 }
}
let stats = {}
// Appiglio per le prove automatiche
window.__demo = { web: { WEBS, SKILLS, open: openWeb, mend: mendWeb, rearm, Q, A }, gems: { GEMS, gain: gainGem, count: gemCount, spend: spendGems, layGem, gem }, snaps, hurtMe: damage, cards: { ...deckOf, openGrimoire, openDuel, openTrade, duelNow, duel, close: closeCards, idle: cardsIdle, mugshot }, coop, get tend() { return tend }, get deals() { return deals }, get ask() { return ask }, bus: ext, scr, save, visit, party: () => party, voci: () => voci, cloud: () => cloud, pace, ease: () => ease, sound: () => ({ ac, out, tune }), gain, opts, pause, run: () => run, portals, goZone, zone: () => zone, D2, setLook, openLooks, LOOKS, look: () => [look, style], openSettings: openLooks, tune: (k, v) => { opts[k] = v; tweak(k); panelUI() }, day: () => daytime, setDay: t => { (ext.ora ||= {}).t = t }, isNight, ready: () => ready, view: () => { const s = screenSize(); return { w: (cam.right - cam.left) * s.w / (W * K), h: (cam.top - cam.bottom) * s.h / (H * K), K, T, TS } }, setStyle, setClass, CLS, setHorde: n => { horde = n; if (foes.length > n) foes.length = n; refill() }, stats: () => stats, foes: () => foes, pals: () => pals, drops: () => drops, bolts: () => bolts, shots: () => shots, boss, marks: () => F.marks, crown, mark, gear: () => mine(), lay, roll, hero, state: () => ({ ...G, mode, foes: foes.length, kills }), spawn, draw, step: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { time += dt; update(dt) } draw() }, input, skill, openBag, bagUI, calc, set: o => Object.assign(G, o), fields: () => F.fields, woe: F.woe, foeSkills: F, cast: (e, id) => F.cast(e, id), rouse, slay: (e, d = 1e9) => hitFoe(e, d, 0, 0), hear, zoo, MONSTERS, KIND, wd, folk: () => folk, openTown, act, balm, balms: () => balms, drip, quest, services, INFO, aim: () => [aimed, aimAt()], placeName, ext, stow, mine: () => mine(), where: () => ({ zone, town: !!run.town, land: land(), seed: run.s, df: run.df, open: run.open }), setWorld, wild: wild_, get chart() { return chart }, pin: p => p === undefined ? pin : pin = p, put(x, z) { land_(x, z); camP.x = x; camP.z = z; wd.nav().flow(x, z); wd.roll(x, z, true) }, die, rise, fall, setNight: v => { night = !!v }, night: () => night, setLand: (n, keep) => { run.land = n; run.town = false; if (keep) return; foes = []; shots = []; F.clear(); if (!keep) goZone(zone, 'keep') }, land, gold: { gold, earn, pay }, bag: { settle, stow, take, wear, tidy, plan, best: () => { wearBest(mine(), it => usable(it, C.weapons)); calc() } }, tick: dt => { time += dt; update(dt) } }
// Porta la partita in un punto preciso del mondo: chi gioca insieme manda where() e gli altri lo ripetono
function setWorld({ zone: z = 0, town = false, land: l = 0, seed: s = 1, df = 0, open = false }) { Object.assign(run, { town, land: l, s, df, n: open ? GOAL[0] : 0, open, gate: open, at: null }); placed = ''; goZone(z, 'keep') }
let ready = false, cloud = null; if (!SOLO) cloud = startCloud({ key: SAVE, el, mode: () => mode, max: { lv: LVMAX } })   // salvataggio sul server, per nome. SOLO: la demo senza server, vedi build.mjs
else { const p = el('p', '', 'Demo for one player. Your game is saved on this device.'); p.id = 'solo'; document.querySelector('#menu .row').before(p) }
// Giocare insieme: pannello delle stanze e voci
const nick = () => { try { return pulisciNome(localStorage.getItem('torbaria-nick')) } catch { return '' } }
// Carta (chart.js). Dove si è e dove sono gli altri, anche da un dungeon o da un'altra terra: lì vale il suo ingresso in superficie
const spotOf = (d, p) => { if (d.town || (!d.z && !d.land)) return p; const M = landOf(0), e = M.exits[d.land], where = d.z ? INFO[d.land].dg : INFO[d.land].n; return { x: d.land ? e.bar[0] : M.door[0], z: d.land ? e.bar[1] : M.door[1], yaw: p.yaw, inside: where } }
const chart = chartFor({
  who: () => C.id, top, pageOn: cardPage, say: t => say(t, true), fog: () => wild_.fog(), found: id => wild_.found(id), roadOpen, lock: l => quest.lockText(l), folk: k => FOLK[k], goal: () => aimText(), pin: () => pin, setPin: p => { pin = p },
  where: () => spotOf(trip(), hero), aim: () => { if (!top()) return null; const p = pin; pin = null; const t = aimAt(); pin = p; return t && !(t.x === 0 && t.z === 0) ? t : null },
  friends: () => coop.on() ? coop.all().filter(p => p.on && p.zone !== LOBBY).flatMap(p => { const d = tripOk(p.dove); if (!d) return []; const s = spotOf(d, p); return [{ id: p.id, slot: p.slot, n: p.name, sub: s.inside ? 'in ' + s.inside : '', x: s.x, z: s.z, yaw: p.yaw, inside: s.inside }] }) : []
})
const voci = voices({ coop, el, hero, scr, arrow, snd, say, size: screenSize, mode: () => mode, typing: v => { typing = v; if (v) letGo(); else resize() }, gate: toward })
// Pozioni date agli amici e ampolla che cura tutti (cure.js)
const tend = tending({ coop, Q, hero, el, G: () => G, mode: () => mode, puff, snd, say, hud, ring: shock, save })
// Domande in alto, scambi e doni fra amici (chiedi.js, scambio.js)
const ask = questions({ el, snd, mode: () => mode }), deals = trades({ coop, hero, scr, say, snd, ask, save, gear: k => gear[k], cls: () => C.id, classes: () => CLS, weapons: () => C.weapons, icon: it => iconOf(it, C.weapons), mode: () => mode, muted: p => voci.muted(p), done: () => { badge(); if (mode === 'bag') bagUI(); purseUI() } })
const party = roomPanel({
  coop, el, voices: voci, deals: () => deals, say, mode: () => mode, hold: pause, wake: () => { sound(); wake() }, lv: () => mine().lv, lvmax: LVMAX, start: (d, keep = true) => { start(keep); if (d) visit(d) }, visit, tripOk, placeName, classes: CLS.map(c => c.n), cls: () => ci, setClass, known: id => { const i = Math.max(0, CLS.findIndex(c => c.id === id)); return { n: CLS[i].n, ico: CLS[i].weapons[0] } },
  cloudName: () => cloud?.stato().nome, nick, setNick: n => { try { localStorage.setItem('torbaria-nick', n) } catch { } }
})
suitUp(); setClass(ci); const want = saved[0]; await setLook(0); saved[0] = want; setStyle(saved[1]); goZone(run.z, 'keep'); requestAnimationFrame(frame); if (want) await setLook(want, true); ready = true; wd.warm().catch(() => { }); party.arrive().catch(() => { })   // se la rete manca la scelta resta salvata
if (!models) (loading ||= loadModels('./modelli.bin')).then(m => { models = m }, () => { loading = null })   // in sottofondo: così il primo cambio è immediato
