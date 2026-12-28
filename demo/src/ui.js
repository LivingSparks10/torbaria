// Interfaccia disegnata a pixel: ogni piastra e pulsante è un rilievo (altezze) illuminato dall'alto a sinistra,
// ridotto alla tavolozza dell'aspetto e poi passato nello stesso trattamento dello stile (retino, inchiostro, maglia).
// Gli oggetti no: sono pixel art con colori propri (sprites.js), un pixel del disegno per ogni pixel dell'interfaccia, uguali in ogni aspetto e stile.
import { LOOKS, lut, N3 } from './looks.js'
import { figure, heart } from './icons.js'
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5), clamp = (v, a, b) => v < a ? a : v > b ? b : v, rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255]
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v }
export const ui = { look: LOOKS[0], style: 0, K: 2 }
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b), v = p.map((x, i) => Math.round(x * (1 - t) + q[i] * t)); return v[0] << 16 | v[1] << 8 | v[2] }
// Fa disegnare qualcosa con un altro aspetto o stile, poi rimette quello attuale
export const withLook = (L, st, f) => { const a = ui.look, b = ui.style; ui.look = L ?? a; ui.style = st ?? b; try { return f() } finally { ui.look = a; ui.style = b } }
export function portrait(px, n, x0, y0, w, h, pure, gain = 1.2) { const C = new Float32Array(w * h * 3), a = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((n - 1 - y - y0) * n + x + x0) * 4, k = y * w + x; if (px[s + 3] > 20) { a[k] = 1; for (let i = 0; i < 3; i++) C[k * 3 + i] = Math.min(255, px[s + i] * gain + 10) } } return finish(w, h, C, a, pure) }

// ---- Ultimo passaggio: buf = colore pieno 0..255 + copertura. Uscita alla risoluzione dello stile
function finish(w, h, col, a, pure) {   // pure: colori veri, senza ridurli alla tavolozza dell'aspetto
  const L = ui.look, st = ui.style, Z = st > 1 ? 2 : 1, c = document.createElement('canvas'); c.width = w * Z; c.height = h * Z
  const x = c.getContext('2d'), im = x.createImageData(w * Z, h * Z), d = im.data, T = lut(L, 1), q = (r, g, b) => (clamp(r / 255 * (N3 - 1) + .5, 0, N3 - 1) | 0) + (clamp(g / 255 * (N3 - 1) + .5, 0, N3 - 1) | 0) * N3 + (clamp(b / 255 * (N3 - 1) + .5, 0, N3 - 1) | 0) * N3 * N3
  const P = L.paper.map(v => v * 255), I = L.ink.map(v => v * 255)
  for (let y = 0, o = 0; y < h * Z; y++) for (let i = 0; i < w * Z; i++, o += 4) {
    let sx = i / Z | 0, sy = y / Z | 0
    if (st === 3) sy = clamp(Math.floor((y - (i % 2 ? 0 : 1)) / Z), 0, h - 1)          // punto a maglia: le due metà sono sfalsate
    const k = sy * w + sx; if (!a[k]) continue; let r = col[k * 3], g = col[k * 3 + 1], b = col[k * 3 + 2]
    if (pure && st !== 2) { const f = st === 3 ? (.74 + .3 * hash(sx, sy)) * (y % 2 ? .8 : 1.12) : 1; r *= f; g *= f; b *= f } else if (st < 2) { const n = B[(sx & 3) + (sy & 3) * 4] * 22, t = q(r + n, g + n, b + n) * 4; r = T[t]; g = T[t + 1]; b = T[t + 2] }
    else if (st === 2) {
      const l = (r * .32 + g * .53 + b * .15) / 255, dk = L.inv ? l * 2.1 + .12 : 1 - l * 1.25, mx = Math.max(r, g, b), sat = mx ? (mx - Math.min(r, g, b)) / mx : 0
      const ink = Math.abs(((i + y) / 5 % 1) - .5) * 2 < (dk - .22) * 1.05 || (dk > .62 && Math.abs(((i - y + 500) / 5 % 1) - .5) * 2 < (dk - .55) * 1.7) || dk > .93
      const t = L.inv ? 0 : sat * .55; if (ink) [r, g, b] = I; else { const z = 235 / Math.max(60, mx); r = P[0] * (1 - t) + r * z * t; g = P[1] * (1 - t) + g * z * t; b = P[2] * (1 - t) + b * z * t }
      if (L.inv && ink && sat > .62 && l > .25) { r = r * .5 + col[k * 3] * .6; g = g * .5 + col[k * 3 + 1] * .6; b = b * .5 + col[k * 3 + 2] * .6 }
    } else { const t = q(r * 1.06, g * 1.06, b * 1.06) * 4, f = (.74 + .3 * hash(sx, sy)) * (y % 2 ? .8 : 1.12); r = T[t] * f + 5; g = T[t + 1] * f + 5; b = T[t + 2] * f + 5 }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255
  }
  x.putImageData(im, 0, 0); return c
}

// ---- Oggetti: la figura di icons.js su una tela, al centro di w x h. Mai ingrandita, ridotta o ricolorata
const stamps = new Map()
export function stamp(key, w, h, up = 0) {                             // up: la figura può uscire di tanto dal riquadro
  const id = [key, w, h, up].join(); let c = stamps.get(id); if (c) return c; const f = figure(key, w + up, h + up); c = document.createElement('canvas'); c.width = w; c.height = h
  c.getContext('2d').putImageData(new ImageData(f.px, f.w), (w - f.w) >> 1, (h - f.h) >> 1); stamps.set(id, c); if (stamps.size > 120) stamps.delete(stamps.keys().next().value); return c
}
export const icon = (key, n) => stamp(key, n, n)
// Primo piano dell'arma dentro un tondo di raggio r: la figura grande, centrata sulla parte che conta
function bust(key, n) {
  const id = 'b' + key + n; let c = stamps.get(id); if (c) return c; const f = figure(key, 99), r = n / 2, x0 = (n - f.w) >> 1, y0 = f.h <= n ? (n - f.h) >> 1 : Math.round(r - heart(key)), im = new ImageData(n, n); c = document.createElement('canvas'); c.width = c.height = n
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = x - x0, j = y - y0; if (i < 0 || j < 0 || i >= f.w || j >= f.h || Math.hypot(x + .5 - r, y + .5 - r) > r) continue; im.data.set(f.px.subarray((j * f.w + i) * 4, (j * f.w + i) * 4 + 4), (y * n + x) * 4) } c.getContext('2d').putImageData(im, 0, 0); stamps.set(id, c); return c
}

// ---- Materie: colore e rugosità
const mats = {
  wood: (x, y) => { const g = noise(x * .06 + 3, y * .55), k = noise(x * .16, y * 1.6); return [.72 + g * .42 + (k > .72 ? -.24 : 0), g * .8 + (k > .72 ? -.7 : 0)] },
  iron: (x, y) => { const r = noise(x * .14, y * .14), p = hash(x, y); return [.74 + r * .4 + (p > .93 ? -.25 : 0), noise(x * .5, y * .5) * .7 + (p > .95 ? -.8 : 0), r > .62 ? [1.32, .82, .55] : null] },
  stone: (x, y) => { const c = Math.abs(noise(x * .09 + 7, y * .09) - .5) < .022, s = noise(x * .4, y * .4); return [(c ? .5 : .78) + s * .34, s * .9 - (c ? 1.4 : 0)] },
  gilt: (x, y) => { const s = noise(x * .3, y * .3), w = noise(x * .09, y * .09); return [.7 + s * .4 - (w > .66 ? .3 : 0), s * .8 + Math.sin((x + y) * .9) * .22] },
  bone: (x, y) => { const p = hash(x, y), c = Math.abs(noise(x * .07 + 2, y * .16) - .5) < .02, s = noise(x * .25, y * .25); return [(c ? .45 : .8) + s * .28 - (p > .94 ? .3 : 0), s * .9 - (c ? 1.2 : 0) - (p > .94 ? .8 : 0)] }
}
// Sagome: distanza dal bordo, positiva dentro
function edge(shape, x, y, w, h, seed) {
  const cx = Math.abs(x - w / 2 + .5), cy = Math.abs(y - h / 2 + .5), hw = w / 2 - .5, hh = h / 2 - .5
  if (shape === 'round') return Math.min(w, h) / 2 - .5 - Math.hypot(cx, cy)
  if (shape === 'octagon') return Math.min(hw - cx, hh - cy, (hw + hh - cx - cy) * .7071 - Math.min(hw, hh) * .41)
  if (shape === 'cartouche') { const r = Math.min(hw, hh), q = r * .30, d = Math.hypot(cx - hw, cy - hh); return Math.min(hw - cx, hh - cy, d - q) }
  if (shape === 'rough') { const a = Math.atan2(y - h / 2, x - w / 2); return Math.min(w, h) / 2 - 1.2 - Math.hypot(cx, cy) - (noise(Math.cos(a) * 2.6 + 9 + seed, Math.sin(a) * 2.6 + 9) - .3) * Math.min(w, h) * .11 }
  const m = ui.look.ui.mat, k = m === 'bone' ? noise(x * .22 + seed, y * .22) * 2.4 : m === 'stone' ? noise(x * .3 + seed, y * .3) * 1.500 : m === 'wood' ? (y < h / 2 ? 0 : 0) + noise(x * .12 + seed, y > h / 2 ? 9 : 2) * 1.3 : 0      // piastra
  const cut = m === 'iron' ? (hw + hh - cx - cy) * .7071 - 2.2 : m === 'gilt' ? Math.hypot(cx - hw, cy - hh) - 3.4 : 99; return Math.min(hw - cx, hh - cy, cut) - k
}
const cache = new Map()
export const flush = () => cache.clear()
// kind: 'plate' o la sagoma dell'aspetto ('disc') · fill: colore del fondo · on: premuto o scelto · cut: buca invece che rilievo
export function plate(w, h, { kind = 'plate', fill, on = false, thin = false, hot = false, hole = false, seed = 0, fw, frame } = {}) {
  const key = [ui.look.id, ui.style > 1 ? ui.style : 0, frame, w, h, kind, fill, on, thin, hot, hole, seed, fw].join(); if (cache.has(key)) return cache.get(key)
  const U = ui.look.ui, sh = kind === 'disc' ? U.shape : kind, f = fw || (thin ? 2 : Math.min(w, h) > 40 && kind === 'disc' ? 5 : 3.5), M = mats[U.mat], fr = rgb(frame ?? (hot ? U.trim : U.frame)), fl = rgb(ui.style === 2 && !on && kind !== 'disc' && (fill === undefined || hole) ? 0x080607 : fill ?? U.field), tr = rgb(U.trim)
  const H = new Float32Array((w + 2) * (h + 2)), C = new Float32Array(w * h * 3), a = new Uint8Array(w * h), at = (x, y) => (y + 1) * (w + 2) + x + 1
  const orn = (x, y) => {                                            // chiodi, perle, nocche: a seconda della materia
    if (thin || hole) return 0; const r = U.mat === 'bone' ? 1.900 : 1.500
    if (kind === 'disc') { const n = U.mat === 'gilt' ? 4 : 8, A = Math.atan2(y - h / 2 + .5, x - w / 2 + .5), k = Math.round(A / 6.2832 * n + .5) - .5, R0 = Math.min(w, h) / 2 - f * .62 - (U.shape === 'octagon' ? 1.200 : .5), d = Math.hypot(x + .5 - w / 2 - Math.cos(k / n * 6.2832) * R0, y + .5 - h / 2 - Math.sin(k / n * 6.2832) * R0); return w < 26 ? 0 : clamp(r - d, 0, 1) }
    if (Math.min(w, h) < 15) return 0; const i = U.mat === 'gilt' ? 5.5 : 3.500, d = Math.hypot(Math.abs(x - w / 2 + .5) - w / 2 + i, Math.abs(y - h / 2 + .5) - h / 2 + i); return clamp(r - d, 0, 1)
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = edge(sh, x, y, w, h, seed); if (d < 0) { H[at(x, y)] = -1; continue }
    const k = y * w + x, inF = d < f, m = M(x + seed * 31, y + seed * 17); a[k] = 1; let c = inF ? fr : fl, v = m[0], z
    if (inF) z = hole ? d * .9 : Math.sin(clamp(d / f, 0, 1) * 3.1416) * 2.6 + m[1] * .8; else z = (on ? -1.6 : hole ? -2.4 : -.8) + m[1] * (hole ? .5 : .75)
    if (!inF && kind === 'disc') z += Math.sqrt(Math.max(0, d - f)) * (on ? -.35 : .5)                          // fondo bombato, incavato se premuto
    if (inF && d < 1) v *= .42; if (!inF && d < f + 1.2) v *= .5
    const o = orn(x, y); if (o) { z += o * 2.400; c = tr; v = .9 }
    if (U.mat === 'bone' && !thin && !hole && kind !== 'disc' && inF && (y < f || y > h - f - 1) && x % 7 === 3) { v *= .55; z -= 1 }
    if (U.mat === 'stone' && inF && y < h * .4 && noise(x * .35 + seed, 3) * f > d - .4) { v = 1.3; c = tr }                                  // brina sul bordo alto
    H[at(x, y)] = z; const t = m[2] && inF && !o ? m[2] : null; for (let i = 0; i < 3; i++) C[k * 3 + i] = c[i] * v * (t ? t[i] : 1)
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x; if (!a[k]) continue; const gx = H[at(x + 1, y)] - H[at(x - 1, y)], gy = H[at(x, y + 1)] - H[at(x, y - 1)], l = (gx * .5 + gy * .72) / Math.hypot(gx, gy, 2), q = 1 + l * .95 - y / h * .16 + (on ? .16 : 0), s = l > .62 ? (l - .62) * 150 : 0
    for (let i = 0; i < 3; i++) C[k * 3 + i] = clamp(C[k * 3 + i] * q + s, 0, 255)
  }
  const r = finish(w, h, C, a); cache.set(key, r); if (cache.size > 160) cache.delete(cache.keys().next().value); return r
}
// Segni delle abilità: il tracciato diventa un intarsio in rilievo nel colore della finitura
export function glyph(path, n, color) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(n / 24, n / 24); x.lineCap = x.lineJoin = 'round'; x.lineWidth = Math.max(2.6, 24 / n * 1.7); x.stroke(new Path2D(path))
  const s = x.getImageData(0, 0, n, n).data, col = new Float32Array(n * n * 3), a = new Uint8Array(n * n), o = (i, j) => i >= 0 && j >= 0 && i < n && j < n && s[(j * n + i) * 4 + 3] > 105, t = rgb(color ?? parseInt(ui.look.ui.hi.slice(1), 16))
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (o(i, j)) { const f = !o(i - 1, j) || !o(i, j - 1) ? 1.15 : !o(i + 1, j) || !o(i, j + 1) ? .62 : .92; a[k] = 1; for (let q = 0; q < 3; q++) col[k * 3 + q] = Math.min(255, t[q] * f) } else if (o(i - 1, j) || o(i, j - 1) || o(i - 1, j - 1) || o(i + 1, j)) { a[k] = 1; col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = 9 } }
  return finish(n, n, col, a)
}
// Fiala: vetro dentro una montatura, il liquido ha un pelo dell'acqua e delle bolle. up: in piedi, si riempie dal basso e ribolle: il pelo si agita, le bolle salgono, si gonfiano e scoppiano in schiuma
export function vial(cv, w, h, v, color, t = 0, up = false) {
  const c = rgb(color), key = [w, h, color, ui.style, ui.look.n].join(), base = cv.base?.key === key ? cv.base.p : plate(w, h, { hole: false, fill: 0x0c0a0b, seed: color & 7 }), C = new Float32Array(w * h * 3), a = new Uint8Array(w * h), p = up ? 3 : 5, q = up ? 5 : 3, x0 = p, x1 = w - p, y0 = q, y1 = h - q, X = Math.min((up ? y1 - y0 : x1 - x0) * v, up ? y1 - y0 - 3 : 1e9); cv.base = { key, p: base }
  const wave = up ? m => Math.sin(m * .9 + t * 5.3) * .9 + Math.sin(m * 1.7 - t * 7.1) * .7 + (noise(m * .8, t * 5) - .5) * 2.4 : m => Math.sin(m * 1.1 + t) * .8, foam = up ? 3 : 1.5
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = y * w + x, u = up ? (x - x0) / (x1 - x0 - 1) : (y - y0) / (y1 - y0 - 1), l = up ? y1 - 1 - y : x - x0, m = up ? x : y, e = Math.min(X + (v > 0 ? wave(m) : 0), up ? y1 - y0 : 1e9); let f; if (l < e) { f = u < .28 ? 1.35 : u > .75 ? .5 : .85; f += (noise(l * .22 - t * .6, m * .5) - .5) * .5; if (l > e - 1.500) f = 1.7; else if (l > e - foam && hash(x + (t * 9 | 0) * 7, y) > .55) f = 1.35; if (!up && hash(x + (t * 2 | 0), y) > .985) f = 1.9 } else f = u < .2 ? .28 : .11; a[k] = 1; for (let i = 0; i < 3; i++) C[k * 3 + i] = clamp(c[i] * f + (f > 1.3 ? 26 : 0), 0, 255) }
  // Bolle: ognuna sale nella sua corsia, più in fretta vicino al pelo; le grandi sono anelli col lume in alto a sinistra
  if (up && X > 4) for (let i = 0, N = Math.max(4, X / 6 | 0); i < N; i++) {
    const s = t * (.35 + hash(i, 3) * .5) + hash(i, 5), q = s % 1, n = Math.floor(s), r = q > .35 && hash(i, n + 9) > .25 ? 1 : 0, l = q * (.4 + .6 * q) * X, x = Math.round(x0 + r + hash(i, n + 1) * (x1 - x0 - 1 - 2 * r) + Math.sin(t * 4 + i) * .6), y = Math.round(y1 - 1 - l)
    for (let b = -r; b <= r; b++) for (let d = -r; d <= r; d++) { const px = x + d, py = y + b; if (px < x0 || px >= x1 || py < y0 || py >= y1 || y1 - 1 - py > X) continue; const f = !r ? 1.75 : d === 0 && b === 0 ? .5 : d + b < 0 ? 2 : Math.abs(d) + Math.abs(b) === 2 ? 0 : 1.3; if (f) for (let k = 0; k < 3; k++) C[(py * w + px) * 3 + k] = clamp(c[k] * f + (f > 1.3 ? 58 : 0), 0, 255) }
  }
  if (cv.width !== base.width || cv.height !== base.height) { cv.width = base.width; cv.height = base.height } const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base, 0, 0); g.drawImage(finish(w, h, C, a), 0, 0)
}

// ---- Aggancio al DOM: una tela dietro al contenuto, ridisegnata quando cambia misura, stato, aspetto o stile
const SK = new Map(), size = el => { const k = ui.K; return [Math.max(4, Math.round(el.offsetWidth / k)), Math.max(4, Math.round(el.offsetHeight / k))] }
export function paint(el) {
  const s = SK.get(el); if (!s || !el.offsetWidth) return; const o = typeof s.o === 'function' ? s.o(el) : s.o; withLook(o.look, o.style, () => draw(el, s.c, o))
}
function draw(el, c, o) {
  const [w, h] = size(el), sel = el.getAttribute('aria-pressed') === 'true', p = plate(w, h, { ...o, ...(sel && { fill: mix(ui.look.ui.field, ui.look.ui.trim, .30), frame: undefined }), on: sel || el.classList.contains('dn'), hot: o.hot || sel }), Z = p.width / w, fit = q => { q.width = p.width; q.height = p.height; q.style.width = w * ui.K + 'px'; q.style.height = h * ui.K + 'px'; return q.getContext('2d') }
  const g = fit(c); g.drawImage(p, 0, 0); g.imageSmoothingEnabled = false; const dn = el.classList.contains('dn') ? 1 : 0, put = (i, n, x) => g.drawImage(i, x * Z, (((h - n) >> 1) + dn) * Z, n * Z, n * Z), side = Math.min(w, h)
  if (o.stamp) g.drawImage(stamp(o.stamp, w, h, 4), 0, 0, w * Z, h * Z); if (o.bust) { const n = side - 10; put(bust(o.bust, n), n, (w - n) >> 1) }
  if (o.item || o.glyph) { const k = Math.round(side * (o.k || .62)), n = o.item ? Math.max(k, Math.min(20, side - 2)) : k, i = o.item ? icon(o.item, n) : glyph(o.glyph, n, o.ink); if (o.item) put(i, n, o.left ? Math.round((h - n) / 2) + 1 : (w - n) >> 1); else g.drawImage(i, (o.left ? Math.round((h - n) / 2) + 1 : (w - n) >> 1) * Z, (((h - n) >> 1) + dn) * Z) }
  const cd = el.querySelector('.cd'); if (cd) { const q = fit(cd); q.drawImage(p, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#050405'; q.fillRect(0, 0, p.width, p.height); q.globalCompositeOperation = 'destination-out'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x + y) & 3) === 0) q.fillRect(x * Z, y * Z, Z, Z) }   // ricarica: ombra a retino
}
const RO = new ResizeObserver(l => { for (const e of l) paint(e.target) })
export function skin(el, o = {}) {
  let s = SK.get(el); if (!s) { s = { c: document.createElement('canvas') }; s.c.className = 'sk'; s.c.setAttribute('aria-hidden', 'true'); SK.set(el, s); el.classList.add('skin'); RO.observe(el) } s.o = o; if (s.c.parentNode !== el) el.prepend(s.c); paint(el); return el
}
export const repaint = () => { for (const el of [...SK.keys()]) if (el.isConnected) paint(el); else { RO.unobserve(el); SK.delete(el) } }
// Tela singola con un oggetto, per testi ed elenchi
export function iconEl(key, css, isGlyph, ink) { const n = Math.round(css / ui.K), c = isGlyph ? glyph(key, n, ink) : icon(key, n); c.style.width = c.style.height = n * ui.K + 'px'; c.className = 'pix'; c.setAttribute('aria-hidden', 'true'); return c }
