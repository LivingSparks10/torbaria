// Domande che non fermano il gioco: una striscia in alto con due tasti e i secondi che restano. Una alla volta, le altre aspettano; si vede solo mentre si gioca.
//   ask({ id, t, sub, icon, b: [[testo, f, evidente]], s: secondi, end }) · off(id) la toglie senza chiamare nulla · end() quando il tempo finisce
import { onTap } from './screen.js'
import { skin, paint, iconEl } from './ui.js'
export function questions(W) {
  const { el } = W, box = el('div'), row = [], now = () => performance.now(); let cur = null, left = -1, shown = false; box.id = 'ask'; box.hidden = true; box.setAttribute('role', 'alertdialog'); skin(box, {}); document.getElementById('hint').parentNode.append(box)
  const clock = el('em', 'kind')
  function fill() {
    cur = row[0] || null; box.querySelectorAll(':scope>:not(.sk)').forEach(e => e.remove()); if (!cur) return; left = -1; const t = el('span', 'tx'), r = el('span', 'bs'); t.append(el('b', '', cur.t)); if (cur.sub) t.append(el('em', 'kind', cur.sub)); clock.textContent = ''; t.append(clock)
    for (const [n, f, hot] of cur.b) { const q = cur, b = el('button', '', n); skin(b, hot ? { hot: true, fill: 0x7a2a1c } : {}); onTap(b, () => { off(q.id); f?.() }); r.append(b) } if (cur.icon) box.append(iconEl(cur.icon, 34)); box.append(t, r); box.setAttribute('aria-label', cur.t); if (!box.hidden) dress()
  }
  const dress = () => { paint(box); box.querySelectorAll('.skin').forEach(paint); under() }
  // Dove finisce la striscia: le scritte grandi (#msg) si mettono sotto e non la coprono, qualunque sia la sua altezza
  const under = () => document.documentElement.style.setProperty('--askb', shown && cur ? box.offsetTop + box.offsetHeight + 8 + 'px' : '0px'); addEventListener('resize', () => requestAnimationFrame(under))
  function ask(q) { off(q.id); q.till = q.s ? now() + q.s * 1000 : 0; row.push(q); if (row.length > 4) { const o = row.splice(1, 1)[0]; o.end?.() } if (row[0] === q) { fill(); W.snd(587, .16, 'triangle', .05, 784) } step() }
  function off(id) { const i = row.findIndex(q => q.id === id); if (i < 0) return; row.splice(i, 1); if (!i) fill(); step() }
  // Chiamata a ogni fotogramma: tocca la pagina solo quando cambia il secondo o la visibilità
  function step() {
    for (let i = row.length - 1; i >= 0; i--) { const q = row[i]; if (q.till && q.till < now()) { off(q.id); q.end?.() } }
    const v = !!cur && W.mode() === 'play'; if (v !== shown) { shown = v; box.hidden = !v; v ? dress() : under() }
    if (v && cur.till) { const s = Math.ceil((cur.till - now()) / 1000); if (s !== left) { left = s; clock.textContent = `${s} s` } }
  }
  return { ask, off, step, open: () => cur?.id || '', box }
}
