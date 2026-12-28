// Pagina della rete di abilità: tutto schermo, si trascina e si ingrandisce col dito. Regole e dati in web.js
// webPage(h): h = { page(on) ferma e riprende il gioco, gear(), cls(), say, snd, changed() ricalcola dopo ogni scelta }
import { onTap } from './screen.js'
import { ui, skin, paint, iconEl, mix } from './ui.js'
import { WEBS, SKILLS, ROLES, KINDN, budget, cost, known, canTake, within, takeNode, canDrop, dropNode, clearWeb, setKey } from './web.js'
const SIZE = { root: 62, stat: 48, rank: 54, twist: 54, art: 68, sign: 70 }, SHAPE = { root: 'round', stat: 'round', rank: 'octagon', twist: 'octagon', art: 'cartouche', sign: 'rough' }, HALF = 420, ZMIN = 44 / 48, ZMAX = 1.8
const EYE = 'M4 12s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5ZM12 11v2', CHECK = 'M5 13l4 5L19 6', num16 = h => parseInt(h.slice(1), 16)
// Colori: ogni strada ha quello della sua abilità, ogni statistica il suo. Accesi qui, spenti nel fondo dei nodi non presi
const VIVID = { '#7a8b34': 0xb4d23c, '#96642a': 0xf4a22e, '#24686a': 0x2cc8c0, '#8b3a2c': 0xf2583a, '#4a7a4c': 0x58cc62, '#6a4a86': 0xb070ec, '#6a523c': 0xdc9c80, '#3f6fb0': 0x4c92f6, '#3f7f86': 0x62c4f2, '#3f86a8': 0x74d8ff }
const TINT = { dmg: 0xff8048, hp: 0xf4505a, arm: 0xb4c0d0, crit: 0xffd84a, vel: 0xbce24a, mp: 0x5aa2ff, reg: 0x5cd4f0, move: 0x5ee0a4, furto: 0xe8487a, rec: 0xc692f8, heal: 0x70e480, pal: 0xa4d67c }, GOLD = 0xffcf4a
const ZONES = ['a', 'ab', 'b', 'bc', 'c', 'ca'], ORDER = ['a', 'b', 'c', 'ab', 'bc', 'ca'], css = c => '#' + c.toString(16).padStart(6, '0')
const vivid = s => VIVID[s.bg] ?? num16(s.bg), zone = id => id === 'root' ? GOLD : vivid(SKILLS[cls][ORDER.indexOf(id.split('.')[0])]), hue = n => n.kind === 'root' || n.kind === 'sign' ? GOLD : n.st ? TINT[n.st] : zone(n.id)
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e }, HOT = { hot: true, fill: 0x7a2a1c }
const button = (t, f, hot, c) => { const b = el('button', c, t); skin(b, hot ? HOT : {}); onTap(b, f); return b }
let H, root, head, view, world, lines, side, nodes = new Map(), sel = null, slot = -1, cls = '', V = { x: 0, y: 0, z: 1 }
const skillOf = id => SKILLS[cls].find(s => s.id === id), disc = s => () => ({ kind: 'disc', fill: mix(vivid(s), ui.look.ui.field, .5), frame: mix(vivid(s), ui.look.ui.frame, .35), glyph: s.ico, ink: mix(vivid(s), 0xffffff, .6), k: .62 }), pts = n => `${n} point${n === 1 ? '' : 's'}`

export function webPage(h) {
  H = h; root = el('div', 'veil'); root.id = 'web'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Skills')
  head = el('header'); view = el('div', 'wv'); world = el('div', 'ww'); lines = el('canvas', 'pix'); side = el('div', 'scroll wd'); world.append(lines); view.append(world); root.append(head, view, side); document.body.append(root); drag()
  let was = ''; new ResizeObserver(() => { const k = root.clientWidth + 'x' + root.clientHeight; if (root.hidden || k === was) return; was = k; move() }).observe(root)
  addEventListener('keydown', e => { if (root.hidden) return; if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) close() } if (['Tab', 'Enter', 'Space'].includes(e.code)) e.stopPropagation(); else e.stopImmediatePropagation() }, true)
}
export function openWeb() {
  if (!H.page(true)) return false; root.hidden = false; const c = H.cls().id; sel = null; slot = -1; V = { x: 0, y: 0, z: c === cls ? V.z : 1 }; cls = c; build(); fill(); move(); return true
}
function close() { if (root.hidden) return; root.hidden = true; H.page(false) }

// ---- Vista: spostamento e ingrandimento. V.x e V.y: punto della rete al centro della vista
function move() { V.z = Math.min(ZMAX, Math.max(ZMIN, V.z)); const r = HALF - 60; V.x = Math.min(r, Math.max(-r, V.x)); V.y = Math.min(r, Math.max(-r, V.y)); world.style.transform = `translate(${(view.clientWidth / 2 - V.x * V.z).toFixed(1)}px,${(view.clientHeight / 2 - V.y * V.z).toFixed(1)}px) scale(${V.z.toFixed(3)})` }
function zoom(k, X, Y) { const b = view.getBoundingClientRect(), dx = X - b.left - b.width / 2, dy = Y - b.top - b.height / 2, z = Math.min(ZMAX, Math.max(ZMIN, V.z * k)); V.x += dx / V.z - dx / z; V.y += dy / V.z - dy / z; V.z = z }
function see(n) { const w = view.clientWidth / 2 / V.z - 45, h = view.clientHeight / 2 / V.z - 45; V.x = Math.min(n.x + w, Math.max(n.x - w, V.x)); V.y = Math.min(n.y + h, Math.max(n.y - h, V.y)); move() }   // il nodo scelto resta tutto in vista
let far = false   // il dito ha trascinato: non è un tocco su un nodo
function drag() {
  const P = new Map(); let sx = 0, sy = 0
  view.addEventListener('pointerdown', e => { if (!P.size) { far = false; sx = e.clientX; sy = e.clientY } else far = true; P.set(e.pointerId, [e.clientX, e.clientY]) })
  view.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return; if (!far) { if (Math.hypot(e.clientX - sx, e.clientY - sy) <= 12) return; far = true; p[0] = e.clientX; p[1] = e.clientY; view.setPointerCapture(e.pointerId); return }
    const q = [...P.entries()].find(([id]) => id !== e.pointerId)?.[1], n = P.size > 1 ? 2 : 1; V.x -= (e.clientX - p[0]) / V.z / n; V.y -= (e.clientY - p[1]) / V.z / n
    if (q) { const a = Math.hypot(p[0] - q[0], p[1] - q[1]), b = Math.hypot(e.clientX - q[0], e.clientY - q[1]); if (a > 8) zoom(b / a, (e.clientX + q[0]) / 2, (e.clientY + q[1]) / 2) } p[0] = e.clientX; p[1] = e.clientY; move()
  })
  const off = e => P.delete(e.pointerId); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, off, true);   // non lostpointercapture: scatta anche quando il dito passa dal nodo alla vista
  addEventListener('blur', () => P.clear())
  view.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); move() }, { passive: false })
}

// ---- Nodi: la sagoma dice il tipo, il segno l'abilità o la statistica
function build() {
  for (const b of nodes.values()) b.remove(); nodes = new Map()
  for (const n of WEBS[cls].list) {
    const b = el('button', 'wn'), d = SIZE[n.kind]; b.style.cssText = `left:${n.x - d / 2}px;top:${n.y - d / 2}px;width:${d}px;height:${d}px`; b.dataset.id = n.id
    const seed = n.id.charCodeAt(0) + n.id.length; skin(b, () => { const on = n.id === 'root' || H.gear().web.includes(n.id), c = hue(n), U = ui.look.ui; return { kind: SHAPE[n.kind], fill: mix(c, U.field, on ? .3 : .74), frame: mix(zone(n.id), U.frame, on ? .1 : .5), ink: mix(c, 0xffffff, on ? .72 : .22), hot: on, glyph: n.id === 'root' ? EYE : n.ico, k: n.kind === 'art' ? .6 : .56, seed } })
    onTap(b, () => { if (far) return; H.snd(520, .06, 'triangle', .04, 640); sel = sel === n.id ? null : n.id; slot = -1; fill(); see(n) }); world.append(b); nodes.set(n.id, b)
  }
}
// ---- Fondo: sei spicchi di colore a retino, uno per abilità, più fitti dove passano i nodi
let soil = null, soilK = ''
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
function ground(N) {
  const k = cls + N; if (k === soilK) return soil; soilK = k; soil = el('canvas'); soil.width = soil.height = N; const g = soil.getContext('2d'), im = g.createImageData(N, N), D = im.data, h = N / 2
  const C = ZONES.map(z => { const n = WEBS[cls].by[z.length > 1 ? z + '.k' : z + '.m'], c = zone(n.id), r = Math.hypot(n.x, n.y); return [n.x / r, n.y / r, c >> 16, c >> 8 & 255, c & 255] })
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = (x - h) / h, Y = (y - h) / h, r = Math.hypot(X, Y), i = (y * N + x) * 4; if (r > .98) continue; const v = Math.min(1, r * 3) * Math.min(1, (.98 - r) * 2.4), b = (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16
    let best = -9, two = -9, p = 0, q = 0; for (let j = 0; j < 6; j++) { const d = (C[j][0] * X + C[j][1] * Y) / (r || 1); if (d > best) { two = best; q = p; best = d; p = j } else if (d > two) { two = d; q = j } }
    const c = C[(best - two) * 2.2 + .5 > b ? p : q], a = Math.floor(v * 3 + b) / 3; D[i] = c[2]; D[i + 1] = c[3]; D[i + 2] = c[4]; D[i + 3] = a * 62
  }
  g.putImageData(im, 0, 0); return soil
}
// ---- Strade fra i nodi, a pixel: piena e spessa se presa, intera se ci si può andare, a tratti se ancora lontana
function roads() {
  const K = ui.K, N = Math.round(HALF * 2 / K), g = lines.getContext('2d'), own = new Set(['root', ...H.gear().web]), by = WEBS[cls].by; lines.width = lines.height = N; lines.style.width = lines.style.height = N * K + 'px'; lines.style.left = lines.style.top = -HALF + 'px'
  const path = (a, b, f) => { const out = Math.hypot(a.x, a.y) > 240 && Math.hypot(b.x, b.y) > 240 && Math.hypot(a.x - b.x, a.y - b.y) > 200 ? .3 : 0, mx = (a.x + b.x) / 2 * (1 + out), my = (a.y + b.y) / 2 * (1 + out), n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) * 1.3 / K); for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; f(Math.round((u * u * a.x + 2 * u * t * mx + t * t * b.x + HALF) / K), Math.round((u * u * a.y + 2 * u * t * my + t * t * b.y + HALF) / K), i) } }
  g.drawImage(ground(N), 0, 0)
  for (const pass of [0, 1]) for (const a of WEBS[cls].list) for (const q of a.near) if (a.id < q) {
    const b = by[q], n = own.has(a.id) + own.has(q); if (!pass) { g.fillStyle = '#050405'; path(a, b, (x, y) => g.fillRect(x - 2, y - 2, n === 2 ? 5 : 4, n === 2 ? 5 : 4)); continue }
    const ca = zone(a.id === 'root' ? b.id : a.id), cb = zone(b.id === 'root' ? a.id : b.id), len = Math.hypot(a.x - b.x, a.y - b.y) * 1.3 / K, tone = n === 2 ? .3 : 0, A = css(mix(ca, 0xffffff, tone)), B = css(mix(cb, 0xffffff, tone))
    g.globalAlpha = n === 2 ? 1 : n ? .9 : .6; path(a, b, (x, y, i) => { g.fillStyle = i * 2 < len ? A : B; if (n || i % 7 < 4) g.fillRect(x - 1, y - 1, n === 2 ? 3 : 2, n === 2 ? 3 : 2) }); g.globalAlpha = 1
  }
}

// ---- Testata, stato dei nodi e riquadro con la scelta
function fill() {
  const g = H.gear(), C = H.cls(), t = el('h2', '', C.n), back = el('button', '', 'Take back all'); t.append(el('em', 'dim', ` ${ROLES[cls][0]}`)); let sure = 0
  skin(back, {}); back.disabled = !g.web.length; back.classList.toggle('no', !g.web.length); onTap(back, () => { if (!sure) { sure = setTimeout(() => { sure = 0; if (back.isConnected) { back.lastChild.textContent = 'Take back all'; paint(back) } }, 2600); back.lastChild.textContent = 'Tap again'; return paint(back) } clearTimeout(sure); const was = [...g.keys]; clearWeb(g, cls); H.snd(240, .4, 'triangle', .08, 120); done(was) })
  const p = el('b', g.pts ? 'hi' : 'dim', g.pts ? `${pts(g.pts)} to spend` : 'No points left'); p.id = 'webp'; p.setAttribute('role', 'status'); head.replaceChildren(t, p, back, button('Close', close))
  for (const [id, b] of nodes) {
    const n = WEBS[cls].by[id], on = id === 'root' || g.web.includes(id), can = !on && canTake(g, cls, id), near = !on && within(g, cls, id); b.className = `wn skin ${on ? 'own' : near ? can ? 'can' : 'near' : 'far'}${id === sel ? ' sel' : ''}`; b.querySelector('.pip')?.remove(); if (on && id !== 'root') { const c = iconEl(CHECK, 18, true); c.classList.add('pip'); b.append(c) }
    b.setAttribute('aria-label', `${n.n}, ${KINDN[n.kind]}, ${on ? 'yours' : can ? 'can be taken' : near ? 'not enough points' : 'not reached yet'}`); paint(b)
  }
  roads(); side.replaceChildren(...(sel ? node(g, WEBS[cls].by[sel]) : keys(g))); side.scrollTop = 0
}
function done(was) { H.changed(); if (was.join() !== H.gear().keys.join()) H.say(`Keys: ${H.gear().keys.map(k => skillOf(k).n).join(', ')}`, true); fill() }
function node(g, n) {
  const name = el('h3', '', n.n); name.style.color = css(mix(hue(n), 0xffffff, .3))
  const out = [name, el('p', 'dim', n.kind === 'root' ? 'What you are, without spending anything' : `${KINDN[n.kind]}${n.art && n.kind !== 'art' ? ' · ' + skillOf(n.art).n : ''}`), el('p', '', n.d)], s = n.art && skillOf(n.art), has = g.web.includes(n.id), row = el('div', 'row')
  if (n.kind === 'art') out.push(el('p', 'dim', `${s.c} mana · ready again in ${s.cd} s`)); if (n.kind === 'root') return out
  if (!has) { if (canTake(g, cls, n.id)) row.append(button(`Take · ${pts(n.cost)}`, () => { const was = [...g.keys]; if (!takeNode(g, cls, n.id)) return; H.snd(392, .3, 'triangle', .09, 588); H.snd(588, .5, 'sine', .07, 880); done(was) }, true, 'main')); else out.push(el('p', 'dim', within(g, cls, n.id) ? `Costs ${pts(n.cost)}, you have ${g.pts}.` : `Costs ${pts(n.cost)}. Take a node next to it first.`)) }
  else if (canDrop(g, cls, n.id)) row.append(button(`Give back · ${pts(n.cost)}`, () => { const was = [...g.keys]; dropNode(g, cls, n.id); H.snd(300, .2, 'triangle', .06, 200); done(was) })); else out.push(el('p', 'dim', 'Other nodes hang from this one: give those back first.'))
  if (row.childNodes.length) out.push(row)
  if (s && known(cls, g.web).includes(s) && n.kind !== 'twist') { const k = el('div', 'row'), at = g.keys.indexOf(s.id); g.keys.forEach((_, i) => { const b = button(`${i + 1}`, () => { const was = [...g.keys]; if (setKey(g, cls, s.id, i)) done(was) }); b.setAttribute('aria-label', `Put ${s.n} on key ${i + 1}`); b.setAttribute('aria-pressed', i === at); paint(b); k.append(b) }); out.push(el('p', 'dim', at < 0 ? 'Put it on key' : `On key ${at + 1}. Move it to`), k) }
  return out
}
// Senza nodo scelto: i tre tasti. Toccandone uno si sceglie l'abilità che ci va
function keys(g) {
  const row = el('div', 'row ks'), out = [el('h3', '', 'Your three keys'), row]; g.keys.forEach((id, i) => { const s = skillOf(id), b = el('button', 'wk'); b.setAttribute('aria-pressed', i === slot); b.setAttribute('aria-label', `Key ${i + 1}: ${s.n}`); skin(b, disc(s)); onTap(b, () => { slot = slot === i ? -1 : i; fill() }); const c = el('span', 'wc'); c.append(b, el('em', '', s.n)); row.append(c) })
  if (slot < 0) return [...out, el('p', 'dim', 'Tap a key to change its skill, or a node to read it.'), el('p', 'dim', `${cost(cls, g.web)} of ${budget(g.lv)} points spent. Each level gives one. You can take them back at any time.`)]
  const free = known(cls, g.web).filter(s => s.id !== g.keys[slot]); out.push(el('p', 'dim', `Key ${slot + 1} becomes`)); for (const s of free) { const b = el('button', 'pk'), i = el('i'), t = el('span'); skin(b, {}); skin(i, disc(s)); t.append(el('b', '', s.n), el('em', 'dim', s.d)); b.append(i, t); onTap(b, () => { const was = [...g.keys]; if (setKey(g, cls, s.id, slot)) { slot = -1; done(was) } }); out.push(b) } return out
}
