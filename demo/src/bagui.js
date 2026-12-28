// Zaino a schermo: griglia che scorre, oggetti grandi quanto le loro caselle, trascinamento. Le regole stanno in bag.js.
// Col dito: uno scorrimento verticale scorre, tenere fermo un attimo o tirare di lato solleva l'oggetto. Col mouse si trascina subito.
import { SLOTS, SLOTN, RAR, score } from './items.js'
import { COLS, ROWS, sizeOf, settle, plan, move, wear } from './bag.js'
import { usable } from './arms.js'
import { isGem } from './gems.js'
import { iconOf } from './icons.js'
import { ui, skin, plate, mix } from './ui.js'
import { onTap } from './screen.js'
const $ = id => document.getElementById(id), HOLD = 210, EDGE = 40
const SICO = { testa: 'M5 18v-6a7 7 0 0 1 14 0v6H5ZM5 13h14M12 5v8', petto: 'M8 4 4 7l2 4v9h12v-9l2-4-4-3c-1 2-7 2-8 0Z', mani: 'M8 21v-5l-4-5 2-1 3 3V5h2v6V3h2v8V5h2v8l1-4h2l-1 7-2 5z', piedi: 'M8 3h6v10l6 4v4H6V13z', collo: 'M5 3c0 7 4 9 7 9s7-2 7-9M12 12l4 4-4 5-4-5z' }
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e }
// o: gear() equipaggiamento · cls() classe · sel() oggetto scelto · pick(it) scelto col tocco · done() qualcosa è cambiato · ground(it) lasciato a terra · say(testo)
export function bagView(o) {
  const root = $('bag'), host = $('grid'), inner = $('gridin'), wait = $('over'), eq = $('eq'), det = $('det'), thumb = $('gridbar'), of = new WeakMap(), els = new Map()
  const floor = document.createElement('canvas'), mark = el('i', 'mark'), ghost = el('div', 'ghost'), drop = el('div', 'ground', 'Let go here to leave it on the ground'); floor.className = 'pix'; mark.hidden = ghost.hidden = drop.hidden = true; inner.append(floor, mark); root.append(ghost); det.append(drop)
  let u = 44, tiled = ''
  const paper = it => { const c = RAR[it.r][2]; return { hole: true, thin: true, fill: it.r ? mix(ui.look.ui.field, c, .20) : undefined, frame: it.r ? mix(ui.look.ui.frame, c, .85) : mix(ui.look.ui.frame, ui.look.ui.field, .5) } }
  function piece(b, it) {
    b.setAttribute('aria-label', isGem(it) ? `${it.n}, ${it.q}` : `${it.n}, ${RAR[it.r][0]}`); o.sel() === it ? b.setAttribute('aria-pressed', true) : b.removeAttribute('aria-pressed'); of.set(b, it); b.querySelectorAll('em').forEach(e => e.remove())
    if (isGem(it)) { b.append(el('em', 'qt', it.q)); if (it.new) b.append(el('em', 'nw', '')); return b }
    if (o.gear().eq[it.s] !== it) { if (!usable(it, o.cls().weapons)) b.append(el('em', 'no', '✕')); else if (score(it) - score(o.gear().eq[it.s]) > .5) b.append(el('em', 'up', '▲')); if (it.new) b.append(el('em', 'nw', '')) }
    return b
  }
  const square = it => { const b = el('button', 'cell'); piece(b, it); skin(b, () => ({ ...paper(it), item: iconOf(it, o.cls().weapons), k: .84 })); onTap(b, () => o.pick(it)); return b }
  const empty = s => { const b = el('button', 'cell void'); b.disabled = true; b.setAttribute('aria-label', SLOTN[s] + ', empty'); return skin(b, () => ({ hole: true, thin: true, glyph: s === 'arma' ? o.cls().ico : SICO[s], k: .6, ink: mix(ui.look.ui.field, parseInt(ui.look.ui.dim.slice(1), 16), .38) })) }
  function measure() {                                                  // caselle di un numero intero di pixel grossi, almeno 44 px
    const cols = $('cols'), side = getComputedStyle(cols).gridTemplateColumns.split(' ').length > 1, w = cols.clientWidth - (side ? eq.offsetWidth + 28 + 190 : 8), n = Math.floor(Math.min(w / COLS, side ? 48 : 56) / ui.K)
    u = (side ? Math.max(n, Math.ceil(44 / ui.K)) : n) * ui.K; $('gridw').style.width = u * COLS + 'px'; inner.style.height = u * ROWS + 'px'; inner.style.width = u * COLS + 'px'
    const k = [u, ui.K, ui.look.id, ui.style].join(); if (k === tiled) return; tiled = k; const m = Math.round(u / ui.K), Z = plate(m, m, { hole: true, thin: true }).width / m, x = (floor.width = m * COLS * Z, floor.height = m * ROWS * Z, floor.getContext('2d'))
    for (let i = 0; i < COLS * ROWS; i++) x.drawImage(plate(m, m, { hole: true, thin: true, seed: i * 7 % 5, frame: mix(ui.look.ui.frame, ui.look.ui.field, .55) }), i % COLS * m * Z, (i / COLS | 0) * m * Z); floor.style.width = u * COLS + 'px'; floor.style.height = u * ROWS + 'px'
  }
  function draw() {
    const g = settle(o.gear()); eq.replaceChildren(...SLOTS.map(s => { const b = g.eq[s] ? square(g.eq[s]) : empty(s); b.dataset.slot = s; return b })); measure()
    wait.hidden = !g.over.length; wait.replaceChildren(...g.over.length ? [el('p', 'kind', `${g.over.length} waiting for room: make space and they come in, or wear them`), ...g.over.map(square)] : [])
    for (const [it, b] of els) if (!g.bag.includes(it)) { b.remove(); els.delete(it) }
    for (const it of g.bag) {
      let b = els.get(it); const [w, h] = sizeOf(it); if (!b) { els.set(it, b = el('button', 'itm')); onTap(b, () => o.pick(it)) }
      b.style.cssText = `left:${it.x * u}px;top:${it.y * u}px;width:${w * u}px;height:${h * u}px`; piece(b, it); b.isConnected || inner.append(b); skin(b, () => ({ ...paper(it), stamp: iconOf(it, o.cls().weapons) }))
    }
    bar()
  }
  const bar = () => { const a = host.clientHeight, b = host.scrollHeight; thumb.hidden = b <= a + 1; thumb.style.height = Math.max(24, a * a / b) + 'px'; thumb.style.transform = `translateY(${host.scrollTop / Math.max(1, b - a) * (a - Math.max(24, a * a / b))}px)` }
  host.addEventListener('scroll', bar, { passive: true })

  // ---- Trascinamento
  let p = null, d = null                                                // p: dito giù su un oggetto · d: oggetto sollevato
  const inR = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
  function lift() {
    clearTimeout(p.timer); const it = p.it, [w, h] = sizeOf(it), r = p.b.getBoundingClientRect(), grid = els.has(it); d = { it, w, h, id: p.id, x: p.x, y: p.y, x0: p.x0, y0: p.y0, gx: grid ? p.x0 - r.left : w * u / 2, gy: grid ? p.y0 - r.top : h * u / 2, up: p.mouse ? 0 : h === 1 ? 30 : 10, b: p.b, to: null }
    p = null; try { root.setPointerCapture(d.id) } catch { } d.b.classList.add('gone'); ghost.hidden = false; ghost.style.width = w * u + 'px'; ghost.style.height = h * u + 'px'; skin(ghost, () => ({ ...paper(it), stamp: iconOf(it, o.cls().weapons) })); drop.hidden = false; root.classList.add('drag')
    if (o.gear().eq[it.s] !== it && usable(it, o.cls().weapons)) eq.querySelector(`[data-slot=${it.s}]`)?.classList.add('aim'); aim(); requestAnimationFrame(roll)
  }
  function aim() {
    const R = root.getBoundingClientRect(), H = host.getBoundingClientRect(), I = inner.getBoundingClientRect(), x = d.x - d.gx, y = d.y - d.gy - d.up; ghost.style.transform = `translate(${x - R.left}px,${y - R.top}px)`; d.to = null
    const overDet = inR(det.getBoundingClientRect(), d.x, d.y), overEq = inR(eq.getBoundingClientRect(), d.x, d.y); drop.classList.toggle('hot', overDet); eq.classList.toggle('hot', overEq)
    if (overDet) d.to = ['drop']; else if (overEq) d.to = ['wear']; else if (inR(H, d.x, d.y)) {
      const cx = Math.max(0, Math.min(COLS - d.w, Math.round((x - I.left) / u))), cy = Math.max(0, Math.min(ROWS - d.h, Math.round((y - I.top) / u))), q = plan(o.gear().bag, d.it, cx, cy)
      mark.hidden = false; mark.className = 'mark' + (q ? '' : ' bad'); mark.textContent = q ? q.length ? '⇄' : '' : '✕'; mark.style.cssText = `left:${cx * u}px;top:${cy * u}px;width:${d.w * u}px;height:${d.h * u}px`; d.to = ['move', cx, cy, !!q]; return
    } mark.hidden = true
  }
  function roll() {                                                     // vicino al bordo la griglia scorre da sola
    if (!d) return; const H = host.getBoundingClientRect(); if (d.x > H.left && d.x < H.right && Math.hypot(d.x - d.x0, d.y - d.y0) > 12) { const v = d.y < H.top + EDGE ? d.y - H.top - EDGE : d.y > H.bottom - EDGE ? d.y - H.bottom + EDGE : 0; if (v) { host.scrollTop += Math.max(-9, Math.min(9, v * .25)); aim() } } requestAnimationFrame(roll)
  }
  function end(keep) {
    const q = d; d = null; if (!q) return; q.b.classList.remove('gone'); ghost.hidden = mark.hidden = drop.hidden = true; root.classList.remove('drag'); eq.classList.remove('hot'); eq.querySelector('.aim')?.classList.remove('aim'); if (!keep) return
    if (Math.hypot(q.x - q.x0, q.y - q.y0) < 12) return o.pick(q.it); const g = o.gear(), [k, x, y, ok] = q.to || []
    if (k === 'move') { if (!ok || !move(g, q.it, x, y)) return o.say('No room there'); o.done() } else if (k === 'drop') o.ground(q.it); else if (k === 'wear' && g.eq[q.it.s] !== q.it) o.wear(q.it)
  }
  root.addEventListener('pointerdown', e => { if (p || d || e.button > 0) return; const b = e.target.closest('.itm,.cell'), it = b && of.get(b); if (!it) return; p = { b, it, id: e.pointerId, mouse: e.pointerType === 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; if (!p.mouse) p.timer = setTimeout(() => p && lift(), HOLD) })
  root.addEventListener('pointermove', e => {
    if (d) { if (e.pointerId === d.id) { d.x = e.clientX; d.y = e.clientY; aim() } return } if (!p || e.pointerId !== p.id) return; p.x = e.clientX; p.y = e.clientY; const dx = Math.abs(p.x - p.x0), dy = Math.abs(p.y - p.y0)
    if (p.mouse ? dx + dy > 6 : dx > 10 && dx > dy * 1.4 || eq.contains(p.b) && dx + dy > 12) lift(); else if (dy > 9 && !p.mouse) { clearTimeout(p.timer); p = null }
  })
  const loose = keep => e => { if (p?.id === e.pointerId) { clearTimeout(p.timer); p = null } if (d?.id === e.pointerId) end(keep) }
  root.addEventListener('pointerup', loose(true)); root.addEventListener('pointercancel', loose(false))
  root.addEventListener('touchmove', e => { if (d && e.cancelable) e.preventDefault() }, { passive: false })   // con l'oggetto in mano la pagina non scorre
  return { draw, stop() { if (p) clearTimeout(p.timer); p = null; end(false) }, cell: () => u, wear }
}
