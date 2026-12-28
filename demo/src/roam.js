// Vita in superficie: i branchi hanno posti propri, i luoghi si annunciano arrivando, la carta ricorda ciò che si è visto.
// Un branco nasce quando qualcuno è entro 35 unità, si toglie oltre 50 e, se lo si uccide, torna dopo qualche minuto. Li muove solo chi ospita (coop.js).
import { band } from './packs.js'
import { emit } from './bus.js'
import { world } from './quest.js'
import { WSPAN, VILLAGE } from './wild.js'
export const IN = 35, OUT = 50, BACK = 420, GUARD = 3
// ---- Nebbia: 40x40 caselle da 6 unità, un bit ciascuna, in un testo corto
export const FOG = 40, CELL = WSPAN / FOG
const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', LEN = Math.ceil(FOG * FOG / 6)
export function unfog(s) { const o = new Uint8Array(FOG * FOG); if (typeof s === 'string') for (let i = 0; i < Math.min(s.length, LEN); i++) { const v = B.indexOf(s[i]); if (v > 0) for (let b = 0; b < 6; b++) if (v >> b & 1 && i * 6 + b < o.length) o[i * 6 + b] = 1 } return o }
export function fogText(o) { let s = ''; for (let i = 0; i < LEN; i++) { let v = 0; for (let b = 0; b < 6; b++) if (o[i * 6 + b]) v |= 1 << b; s += B[v] } return s }
// Salvataggio arrivato da fuori: tiene solo ciò che ha senso. Usato anche da risana() in cloud.js
export function tidyWorld(w, ids = ['hollow', 'den', 'sunk']) { if (w.seen !== undefined) { if (typeof w.seen !== 'string' || w.seen.length > LEN || /[^\w-]/.test(w.seen)) delete w.seen } if (w.found !== undefined) w.found = Array.isArray(w.found) ? ids.filter(i => w.found.includes(i)) : []; return w }

export function roam(W) {
  let t = 0, t2 = 0, here = null, seen = null, whose = '', cell = -1, first = true
  const M = () => W.M(), crowd = () => [W.hero(), ...W.coop.here()]
  const near = (x, z, m = 1e9) => { let b = null; for (const h of M().herds || []) { const d = Math.hypot(h.x - x, h.z - z); if (d < m) { m = d; b = h } } return b }
  const R = {
    // Entrando in superficie nessun branco è ancora al suo posto. gate: mausoleo già aperto, i guardiani non servono
    enter(gate) { for (const h of M().herds) { h.pk = 0; if (h.guard && !gate) h.back = 0 } first = true; here = null; cell = -1; t = 0 },
    herds(dt) {
      if ((t -= dt) > 0 || !W.coop.owner() || !W.runs()) return; t = .3; const folk = crowd(), foes = W.foes(), now = W.time()
      for (const h of M().herds) {
        let d = 1e9; for (const p of folk) d = Math.min(d, Math.hypot(p.x - h.x, p.z - h.z))
        if (h.pk) { let n = 0; for (const e of foes) if (e.pk === h.pk && !e.dead) n++; if (!n) { h.pk = 0; h.back = now + BACK } else if (d > OUT) { for (let i = foes.length - 1; i >= 0; i--) if (foes[i].pk === h.pk) foes.splice(i, 1); h.pk = 0 } }
        else if (d < IN && now >= (h.back || 0) && (d > 17 || first || !h.back)) { if (d < 9 && !first) continue; const l = W.squad(h); if (l.length) { h.pk = l[0].pk; if (h.guard) W.watch() } }
      }
      first = false
    },
    // Chi diventa ospite riconosce i branchi che vede: tornano al posto più vicino
    adopt() { const g = new Map(); for (const e of W.foes()) if (!e.pk && !e.dead && !e.k.boss) { const h = near(e.x, e.z, 22); if (h) (g.get(h) || g.set(h, []).get(h)).push(e) } for (const [h, l] of g) { h.pk = band(l); for (const e of l) { e.nap = false; e.hx = h.x; e.hz = h.z; e.guard = !!h.guard } } },
    // Vale per tutti, ospite o no: se poi ospiterà un altro, il branco ucciso non rinasce subito
    // Chi ospita conosce i branchi: conta solo il proprio, così un nemico inseguito fin là o evocato non svuota il branco di un altro posto
    fell(e) { const h = W.coop.owner() ? M().herds.find(h => h.pk && h.pk === e.pk) : near(e.x, e.z, 24); if (h && !W.foes().some(o => o !== e && !o.dead && Math.hypot(o.x - h.x, o.z - h.z) < 14)) h.back = W.time() + BACK },
    // Luogo in cui ci si trova, confine del villaggio, nebbia che si apre
    walk(dt) {
      if ((t2 -= dt) > 0) return; t2 = .2; const m = M(), r = Math.hypot(W.hero().x, W.hero().z), town = r < VILLAGE + (W.town() ? 3.5 : .5); if (town !== W.town()) W.border(town)
      let p = null, b = 1e9; for (const q of [...m.places, ...m.secrets]) { const d = Math.hypot(q.x - W.hero().x, q.z - W.hero().z), k = q.see || 5.5; if (d < k * (here === q ? 1.25 : 1) && d / k < b) { b = d / k; p = q } } if (p !== here) { here = p; if (p) { W.arrive(p); emit('place', { id: p.id }) } }
      const c = Math.floor((W.hero().z + WSPAN / 2) / CELL) * FOG + Math.floor((W.hero().x + WSPAN / 2) / CELL), f = R.fog(); if (c === cell) return; cell = c; let ch = false
      for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const x = c % FOG + i, z = (c / FOG | 0) + j; if (i * i + j * j < 9.5 && x >= 0 && z >= 0 && x < FOG && z < FOG && !f[z * FOG + x]) { f[z * FOG + x] = 1; ch = true } } if (ch) world(W.id()).seen = fogText(f)
    },
    fog() { if (whose !== W.id() || !seen) { whose = W.id(); const w = tidyWorld(world(whose)); seen = unfog(w.seen); cell = -1 } return seen },
    forget() { seen = null },
    place: () => here, found: id => (world(W.id()).found || []).includes(id), find(id) { const w = world(W.id()); (w.found ||= []).includes(id) || w.found.push(id) },
    chest() { if (W.top()) for (const s of M().secrets) if ((s.x - W.hero().x) ** 2 + (s.z - W.hero().z) ** 2 < 6 && !R.found(s.id)) return s; return null },
    // Dopo una caduta: il luogo già visto più vicino, ma non proprio lì
    camp(x, z) { const f = R.fog(), m = M(); let b = m.places[0], q = 1e9; for (const p of m.places) { const d = Math.hypot(p.x - x, p.z - z), k = Math.floor((p.z + WSPAN / 2) / CELL) * FOG + Math.floor((p.x + WSPAN / 2) / CELL); if (d > 15 && d < q && (f[k] || p.id === 'village')) { q = d; b = p } } return b.id === 'village' ? m.start : m.rest[b.id] || [b.x, b.z] }
  }
  return R
}
