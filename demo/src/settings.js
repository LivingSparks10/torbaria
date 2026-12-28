// Pannello Settings: una sola lista di voci, disegnate nella materia dell'aspetto. main.js dice cosa fare quando una cambia.
import { onTap } from './screen.js'
import { ui, skin, paint, vial, mix } from './ui.js'
// fog -1: la nebbia che vuole l'aspetto
export const DEFAULTS = { time: 0, px: 1, bri: 1, con: 1, hat: 1, edge: 1, fog: -1, part: 1, shake: 1, fps: true, vol: 4, mus: 4, horde: 12 }
const pc = v => Math.round(v * 100) + '%'
const SLIDERS = [['bri', 'Brightness', .5, 1.6, .05, pc], ['con', 'Contrast', .5, 1.6, .05, pc], ['px', 'Pixel size', .6, 2, .1, pc], ['hat', 'Dithering', 0, 2, .1, pc], ['edge', 'Outlines', 0, 2, .1, pc], ['fog', 'Fog', 0, 1, .05, pc], ['part', 'Particles', 0, 2, .1, pc], ['shake', 'Screen shake', 0, 2, .1, pc], ['vol', 'Volume', 0, 5, 1, v => v ? '◆'.repeat(v) + '◇'.repeat(5 - v) : 'Off'], ['mus', 'Music', 0, 5, 1, v => v ? '◆'.repeat(v) + '◇'.repeat(5 - v) : 'Off']]
const PICKS = [['time', 'Time of day', [['Auto', 0], ['Day', 1], ['Night', 2]]], ['fps', 'Frame counter', [['On', true], ['Off', false]]], ['horde', 'Enemies', [['Few', 12], ['Many', 40], ['Swarm', 100]]]]
// Salvataggi di prima: la scossa era un sì o no
export function mend(o) { if (!o.pk) { o.pk = 1; o.horde = DEFAULTS.horde }   // coi branchi si riparte da pochi nemici
  if (typeof o.shake === 'boolean') o.shake = +o.shake; for (const [k, , a, b] of SLIDERS) { const v = o[k]; if (!Number.isFinite(v)) o[k] = DEFAULTS[k]; else if (!(k === 'fog' && v < 0)) o[k] = Math.min(b, Math.max(a, v)) } for (const [k, , l] of PICKS) if (!l.some(q => q[1] === o[k])) o[k] = DEFAULTS[k]; return o }

export function settingsPanel({ sliders, el, opts, change, done, fog }) {
  const all = [], val = k => k === 'fog' && opts.fog < 0 ? fog() : opts[k]
  for (const [k, n, a, b, s, txt] of SLIDERS) {
    const e = el('div', 'sl'), c = el('canvas'), v = el('b'); e.append(c, el('span', '', n), v); e.tabIndex = 0; e.dataset.opt = k
    for (const [q, w] of [['role', 'slider'], ['aria-label', n], ['aria-valuemin', a], ['aria-valuemax', b]]) e.setAttribute(q, w)
    let last = ''
    const draw = force => {
      const x = val(k), w = Math.round(e.offsetWidth / ui.K), h = Math.round(30 / ui.K), key = [x, w, h, ui.look.id, ui.style].join(); if (!w || (key === last && !force)) return; last = key
      v.textContent = txt(x); e.setAttribute('aria-valuenow', x); e.setAttribute('aria-valuetext', v.textContent); vial(c, w, h, (x - a) / (b - a), mix(ui.look.ui.trim, 0x1a1210, .45), 3); c.style.width = w * ui.K + 'px'; c.style.height = h * ui.K + 'px'
    }
    const set = x => { x = +(Math.round(Math.min(b, Math.max(a, x)) / s) * s).toFixed(2); if (x === val(k)) return; opts[k] = x; draw(); change(k) }
    // Il dito che scorre la lista non deve cambiare i valori: si aspetta che il gesto sia di lato, oppure un tocco fermo
    let id = null, x0 = 0, y0 = 0, on = false; const at = x => { const r = c.getBoundingClientRect(), p = 5 * ui.K; set(a + (x - r.left - p) / (r.width - 2 * p) * (b - a)) }
    e.addEventListener('pointerdown', q => { if (id !== null) return; id = q.pointerId; x0 = q.clientX; y0 = q.clientY; on = q.pointerType === 'mouse'; if (on) { e.setPointerCapture(id); at(x0) } })
    e.addEventListener('pointermove', q => { if (q.pointerId !== id) return; const dx = Math.abs(q.clientX - x0); if (!on && dx > 6 && dx > Math.abs(q.clientY - y0)) { on = true; e.setPointerCapture(id) } if (on) at(q.clientX) })
    e.addEventListener('pointerup', q => { if (q.pointerId !== id) return; id = null; if (on || Math.hypot(q.clientX - x0, q.clientY - y0) < 8) at(q.clientX); done(k) })
    for (const t of ['pointercancel', 'lostpointercapture']) e.addEventListener(t, q => { if (q.pointerId === id) { id = null; done(k) } })
    e.addEventListener('keydown', q => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[q.key]; if (d) { q.preventDefault(); q.stopPropagation(); set(val(k) + d * s); done(k) } })
    sliders.append(e); all.push(draw)
  }
  for (const [k, n, list] of PICKS) {
    const e = el('div', 'pk'), r = el('div', 'seg'); e.dataset.opt = k; r.setAttribute('role', 'group'); r.setAttribute('aria-label', n); e.append(el('span', '', n), r)
    const bs = list.map(([t, x]) => { const q = el('button', '', t); skin(q, { thin: true }); onTap(q, () => { opts[k] = x; change(k); done(k); all.forEach(f => f()) }); r.append(q); return q })
    if (k === 'time') sliders.prepend(e); else sliders.append(e)
    all.push(force => bs.forEach((q, i) => { const p = String(list[i][1] === opts[k]); if (force || q.getAttribute('aria-pressed') !== p) { q.setAttribute('aria-pressed', p); paint(q) } }))
  }
  const refresh = force => all.forEach(f => f(force)); new ResizeObserver(() => refresh()).observe(sliders); return refresh
}
