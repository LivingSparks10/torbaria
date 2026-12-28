// Pagina a tutto schermo delle carte e grimorio: disegna le carte a pixel nella materia dell'aspetto, col ritratto preso dal modello vero.
// main.js passa in cardPages solo ciò che serve; il gioco e gli scambi, sulla stessa pagina, stanno in table.js
import { on } from './bus.js'
import { onTap } from './screen.js'
import { ui, skin, plate, portrait, glyph, mix } from './ui.js'
import * as C from './cards.js'
const { BY, MONSTERS, LANDS, GRADES, FINISH, SIGNS, SIGN } = C
let H = null, root, body, head, back = null, after = null   // back: cosa fa il tasto in alto · after: pulizia quando la pagina cambia
export const host = () => H
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e }
export const button = (t, f, hot) => { const b = el('button', '', t); skin(b, hot ? { hot: true, fill: 0x7a2a1c } : {}); onTap(b, f); return b }

// ---- Ritratti: fotografia del modello una volta sola per aspetto, poi ridotta alla misura che serve
const shots = new Map(), drawn = new Map(); let era = ''
const fresh = () => { const k = [ui.look.id, ui.style, ui.K].join(); if (k !== era) { if (era.split(',')[0] !== ui.look.id) shots.clear(); drawn.clear(); era = k } }
const shot = id => {
  let s = shots.get(id); if (s) return s; const { px, n, x0, y0, x1, y1 } = H.shot(id), w = x1 - x0 + 1, h = y1 - y0 + 1, d = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) d.set(px.subarray(((y1 - y) * n + x0) * 4, ((y1 - y) * n + x1 + 1) * 4), y * w * 4); shots.set(id, s = { d, w, h }); return s
}
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255], GROUND = [0x7a4a2c, 0x35524c, 0x6a3322, 0x7c6b50, 0x4a5a72], FRAME = [0x7d5342, 0xc07a3c, 0xb9c3cd, 0xe6a42c, 0x7fd8c4]
export const SIGNP = ['M12 3 20 8 18 19 6 20 3 10ZM8 11l4 3 4-4', 'M5 4c0 8 1 12 4 17M12 3c-1 8 0 12 2 17M19 4c-1 7-1 10 0 15', 'M12 3c5 5 6 8 5 12-1 4-9 5-10 0-1-4 3-4 3-7 3 1 4 4 2 6']
// La figura intera col suo fondo: terra della specie, sole o luna secondo l'ora. Una sagoma nera se è ancora da scoprire
function scene(id, w, h, f, known) {
  const m = BY[id], s = shot(id), n = Math.max(w, h), B = new Uint8Array(n * n * 4), dark = !!ui.look.pal, k = Math.min((w - 4) / s.w, (h - 5) / s.h, 1.6), fw = Math.max(1, Math.round(s.w * k)), fh = Math.max(1, Math.round(s.h * k)), X0 = (w - fw) >> 1, Y0 = h - fh - 2, a = new Uint8Array(w * h), c = new Float32Array(w * h * 3)
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {              // media sull'area: resta leggibile anche a venti pixel
    const u0 = x / k, u1 = Math.max(u0 + 1, (x + 1) / k), v0 = y / k, v1 = Math.max(v0 + 1, (y + 1) / k); let r = 0, g = 0, b = 0, q = 0, t = 0
    for (let v = v0 | 0; v < v1 && v < s.h; v++) for (let u = u0 | 0; u < u1 && u < s.w; u++) { const i = (v * s.w + u) * 4; t++; if (s.d[i + 3] > 20) { q++; r += s.d[i]; g += s.d[i + 1]; b += s.d[i + 2] } }
    if (q > t * .4 && Y0 + y >= 0) { const j = (Y0 + y) * w + X0 + x; a[j] = 1; c[j * 3] = r / q; c[j * 3 + 1] = g / q; c[j * 3 + 2] = b / q }
  }
  const G = rgb(GROUND[m.land]), U = rgb(m.hue), rev = f === 2, gain = (dark ? 1.75 : 1.4) * (ui.style === 2 && !ui.look.inv ? .72 : 1), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[y * w + x], R = w * .15, cx = w * .8, cy = h * .2
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = ((n - 1 - y) * n + x) * 4, sx = rev ? w - 1 - x : x, j = (y * w + sx) * 3, floor = y > h * .78 + Math.sin(x * .5 + m.land) * 1.2; let p
    if (on(sx, y)) {
      const l = (c[j] * .3 + c[j + 1] * .55 + c[j + 2] * .15) * gain, rim = !on(sx - 1, y) || !on(sx, y - 1)
      p = !known ? (rim ? [92, 86, 100] : [15, 13, 17]) : f === 3 ? [40 + l * 1.25, 18 + l * .95, l * .42] : f === 4 ? (rim ? [190, 160, 235] : [l * .34 + 10, l * .26 + 6, l * .5 + 18]) : [c[j] * gain, c[j + 1] * gain, c[j + 2] * gain]
    } else if (on(sx - 1, y) || on(sx + 1, y) || on(sx, y - 1) || on(sx, y + 1)) p = [6, 5, 8]
    else {
      const v = y / h, q = known ? .28 : .1; p = G.map((e, i) => (floor ? e * .62 : e * (.34 + .34 * v)) * (1 - q) + U[i] * q * (floor ? .4 : .75))
      const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (m.when !== 'any' && d < R && !(m.when === 'night' && Math.hypot(x + .5 - cx - R * .5, y + .5 - cy + R * .3) < R * .85)) p = m.when === 'day' ? [250, 206, 120] : [196, 210, 236]
      if (!known) p = p.map(e => e * .8); if (rev) p = p.map(e => 232 - e * .75); if (f === 4) p = [p[0] * .3 + 12, p[1] * .22 + 6, p[2] * .4 + 26]
      if (f === 3) p = [p[0] * .5 + 70, p[1] * .45 + 44, p[2] * .25 + 8]; if (f === 1 && (x + y) % 9 < 2) p = p.map(e => e * 1.35 + 14)
      if (ui.style === 2) p = p.map(e => ui.look.inv ? e * .2 : 205 + e * .2)   // incisione: fondo pulito, il tratto resta alla figura
    }
    for (let i = 0; i < 3; i++) B[o + i] = Math.max(0, Math.min(255, p[i])); B[o + 3] = 255
  }
  return portrait(B, n, 0, 0, w, h, !dark || !!f || !known, 1)
}
function draw(cv, id, c, w, h, known) {
  const key = [id, c, w, h, known].join(); let r = drawn.get(key)
  if (!r) {
    const g = c === null ? 0 : C.grade(c), f = c === null ? 0 : C.finish(c), mini = w < 30, e = mini ? 2 : 4, foot = mini ? 6 : Math.round(h * .13), W = w - 2 * e, S = h - e - foot
    const p = plate(w, h, { frame: c === null ? undefined : mix(FRAME[g], ui.look.ui.frame, .18), fw: mini ? 2 : 3 + (g > 2), thin: mini, seed: BY[id].land }), Z = p.width / w
    r = el('canvas'); r.width = p.width; r.height = p.height; const x = r.getContext('2d'), rect = (col, X, Y, a, b) => { x.fillStyle = col; x.fillRect(X * Z, Y * Z, a * Z, b * Z) }; x.drawImage(p, 0, 0); x.drawImage(scene(id, W, S, f, known), e * Z, e * Z)
    if (c !== null) {                                                      // rombi in basso: il grado, da uno a cinque. Tacche: il livello
      const u = mini ? 3 : 5, m = u >> 1, y = h - foot + Math.round((foot - u) / 2) - mini, x0 = Math.round((w - (g + 1) * (u + 1) + 1) / 2)
      for (const [col, dy] of [['#080607', 1], [ui.look.ui.hi, 0]]) for (let i = 0; i <= g; i++) for (let j = 0; j < u; j++) { const q = m - Math.abs(j - m); rect(col, x0 + i * (u + 1) + m - q, y + j + dy, q * 2 + 1, 1) }
      const t = Math.max(3, W * .16 | 0), l = C.level(c); for (let i = 0; i < 3; i++) { const X = e + 1 + i * (t + 1), Y = h - foot - 3; rect('#080607', X, Y, t, 2); if (i < l) rect('#fff2cc', X, Y, t, 1) }
      const k = mini ? 9 : 13; x.drawImage(glyph(SIGNP[SIGN[id]], k), (w - e - k) * Z, (mini ? h - foot - k - 1 : e + 1) * Z)
    }
    drawn.set(key, r); if (drawn.size > 160) drawn.delete(drawn.keys().next().value)
  }
  cv.width = r.width; cv.height = r.height; cv.getContext('2d').drawImage(r, 0, 0); cv.done = true
}
// Si disegna solo ciò che entra nello schermo, pochi millisecondi per fotogramma: aprire il grimorio non blocca il telefono
const queue = new Set(); let busy = 0
const pump = () => { const t = performance.now(); fresh(); for (const e of queue) { queue.delete(e); if (e.isConnected) draw(e.cv, ...e.what); if (performance.now() - t > 7) break } busy = queue.size ? requestAnimationFrame(pump) : 0 }
const IO = new IntersectionObserver(l => { for (const { target: t, isIntersecting: i } of l) if (i) { IO.unobserve(t); queue.add(t) } if (queue.size) busy ||= requestAnimationFrame(pump) }, { rootMargin: '120px' })
let sheen = ''; function shine() { if (sheen) return; const n = 48, c = el('canvas'), x = c.getContext('2d'), col = ['#ff9ad055', '#ffe08a66', '#9affc855', '#8ad0ff66', '#ffffff99']; c.width = c.height = n; for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const d = (i + y) % n >> 1; if (d < 10) { x.fillStyle = col[d >> 1]; x.fillRect(i, y, 1, 1) } } sheen = c.toDataURL(); root.style.setProperty('--sheen', `url(${sheen})`) }
export const name = (id, c) => `${BY[id].n}, ${GRADES[C.grade(c)]}${C.finish(c) ? ' ' + FINISH[C.finish(c)] : ''} level ${C.level(c)}`
// Una carta larga w px CSS. c null: specie senza carta (vista) o sagoma (da scoprire). heft: peso da mostrare se è cambiato
export function card(id, c, w, { known = true, heft } = {}) {
  fresh(); shine(); const W = Math.round(w / ui.K), h = Math.round(W * 1.4), f = c === null ? 0 : C.finish(c), e = el('span', 'mc' + (f ? ' f' + f : '')), cv = el('canvas', 'pix'); e.style.width = cv.style.width = W * ui.K + 'px'; e.style.height = cv.style.height = h * ui.K + 'px'
  e.setAttribute('role', 'img'); e.setAttribute('aria-label', !known ? 'Undiscovered creature' : c === null ? BY[id].n : `${name(id, c)}, weight ${heft ?? C.weight(id, c)}, ${SIGNS[SIGN[id]]}`); e.cv = cv; e.what = [id, c, W, h, known]; e.append(cv)
  if (c !== null) { if (f) e.append(el('i')); e.append(el('b', w < 60 ? 'sm' : '', heft ?? C.weight(id, c))) }
  if (drawn.has(e.what.join())) draw(cv, ...e.what); else IO.observe(e); return e
}
export const idle = () => !queue.size && !busy && ![...root.querySelectorAll('.mc')].some(e => { const r = e.getBoundingClientRect(); return !e.cv.done && e.offsetWidth && r.top < innerHeight && r.bottom > 0 })

// ---- Pagina: una sola per grimorio, scambi e gioco. done: quando si chiude o cambia · onBack: tasto in alto, di norma chiude
export function page(t, cls, { done, onBack, label = 'Close' } = {}) {
  const f = after; after = null; f?.(); if (root.hidden) { if (!H.page(true)) return null; root.hidden = false }
  after = done; back = onBack || close; redraw = null; root.className = 'scroll veil ' + cls; root.setAttribute('aria-label', t); body.replaceChildren(); head.replaceChildren(el('h2', '', t), button(label, () => back())); root.scrollTop = 0; return body
}
export const header = (...e) => head.lastChild.before(...e)
export function close() { if (root.hidden) return; const f = after; after = redraw = null; f?.(); body.replaceChildren(); root.hidden = true; H.page(false); H.save() }
let redraw = null; export const onSize = f => { redraw = f }

// ---- Grimorio: una pagina a parte. Le carte non sono oggetti e non occupano mai lo zaino
const HOUR = { day: 'by daylight', night: 'after dark', any: 'at any hour' }
export function openGrimoire(id, at = 0) {
  C.readNews(); label(); if (id && BY[id]) return detail(id, at)
  const b = page('Grimoire', 'grim'); if (!b) return false; const common = MONSTERS.filter(m => !m.boss), boss = MONSTERS.filter(m => m.boss), n = l => l.filter(m => C.seen(m.id)).length; header(el('span', 'dim', `${n(common)}/${common.length} creatures · ${n(boss)}/${boss.length} bosses`))
  const part = (t, l) => {
    const g = el('div', 'sps'); for (const m of l) {
      const know = C.seen(m.id), q = el('button', 'sp'); q.dataset.id = m.id; q.append(card(m.id, C.cards(m.id)[0] ?? null, 84, { known: know }), el('span', '', know ? m.n : 'Unknown'))
      if (!know) q.append(el('em', 'dim', m.boss ? 'sleeps below' : HOUR[m.when])); else if (C.pair(m.id)) q.append(el('em', 'hi', 'Can fuse')); onTap(q, () => detail(m.id, root.scrollTop)); g.append(q)
    } b.append(el('h3', '', t), g)
  }
  LANDS.forEach((t, i) => part(t, common.filter(m => m.land === i))); part('Bosses', boss); root.scrollTop = at; onSize(() => openGrimoire(null, root.scrollTop)); return true
}
function detail(id, at, sel = 0, pop) {
  const m = BY[id], know = C.seen(id), l = C.cards(id), c = l[sel] ?? null, b = page(know ? m.n : 'Unknown', 'grim', { label: 'Back', onBack: () => openGrimoire(null, at) }); if (!b) return false
  const d = el('div', 'one'), t = el('div', 'txt'), big = card(id, c, 168, { known: know }); if (pop) big.classList.add('pop'); d.append(big, t); b.append(d); onSize(() => detail(id, at, sel))
  t.append(el('p', 'dim', `${m.boss ? 'Boss of the ' : ''}${LANDS[m.land]} · ${m.boss ? 'sleeps below' : HOUR[m.when]}`)); if (!know) { t.append(el('p', '', m.boss ? 'Something sleeps under this land. Find its lair and wake it.' : 'You have not met this creature yet. Look for it in its land, at its hour.')); return true }
  if (m.title) t.append(el('p', 'hi', m.title)); t.append(el('p', '', m.about)); const k = H.skill?.(id); if (k?.n) t.append(el('p', '', `${k.n}. ${k.about || ''}`)); t.append(el('p', 'dim', `Slain ${C.kills(id)} · sign ${SIGNS[SIGN[id]]}`))
  if (c === null) { t.append(el('p', '', 'No card yet. Every kill leaves one.')); return true }
  const g = C.grade(c), v = C.level(c), f = C.finish(c); t.append(el('p', 'hi', `${GRADES[g]}${f ? ' · ' + FINISH[f] : ''} · level ${v} · weight ${C.weight(id, c)}`), el('p', 'dim', v < C.LV ? `Copies ${C.exp(c)}/${C.step(g, v + 1)} to level ${v + 1}` : g < 4 ? 'Full. Two full cards of this grade fuse into a better one.' : 'Nothing is above a Relic.'))
  const p = C.pair(id); if (p) { const q = button(`Fuse into ${GRADES[C.grade(p[0]) + 1]}`, () => { const n = C.fuse(id); if (n === null) return; H.save(); H.snd(294, .7, 'triangle', .09, 588); H.snd(440, .9, 'sine', .07, 880); detail(id, at, Math.max(0, C.cards(id).indexOf(n)), true) }, true); q.classList.add('fuse'); t.append(q) }
  if (l.length > 1) { const r = el('div', 'row'); l.forEach((x, i) => { const q = el('button', 'pick'); q.setAttribute('aria-pressed', i === sel); q.append(card(id, x, 52)); onTap(q, () => detail(id, at, i)); r.append(q) }); t.append(r) }
  return true
}

// ---- Aggancio: pulsanti nel menu e in pausa, avviso della prima carta di una specie e dei tipi rari
const tabs = []; const label = () => { const n = C.news(); for (const b of tabs) b.lastChild.textContent = n ? `Grimoire · ${n} new` : 'Grimoire' }
export function cardPages(h) {
  C.mend(); H = h; root = el('div', 'scroll veil'); root.id = 'cards'; root.hidden = true; root.setAttribute('role', 'dialog'); head = el('header'); body = el('div', 'bd'); root.append(head, body); document.body.append(root)
  for (const id of ['plook', 'lookm']) { const b = el('button'); b.dataset.grim = 1; b.append(el('span', '', 'Grimoire')); skin(b, {}); onTap(b, () => openGrimoire()); document.getElementById(id).after(b); tabs.push(b) } label()
  on('card', o => { label(); if (o.f && o.isNew) H.say(`${FINISH[o.f]} card: ${BY[o.id].n}`, true, '#ffe08a'); else if (o.first) H.say(`New card: ${BY[o.id].n}`, true) })
  let was = ''; new ResizeObserver(() => { const k = root.clientWidth + 'x' + root.clientHeight; if (root.hidden || k === was) return; const first = !was; was = k; if (!first) redraw?.() }).observe(root)
  addEventListener('keydown', e => { if (root.hidden) return; if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) back() } if (['Tab', 'Enter', 'Space'].includes(e.code)) e.stopPropagation(); else e.stopImmediatePropagation() }, true)
}
