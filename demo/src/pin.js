// Finestra del PIN: quattro caselle e un tastierino disegnato, così su iPhone non sale la tastiera. Regole in cloud.js e server/pin.js
import { onTap } from './screen.js'
import { skin } from './ui.js'
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e }
let aperta = null
export const pinAperto = () => !!aperta
// nuovo: si sceglie (cifre visibili, si conferma con Save), altrimenti si scrive quello di prima e parte da solo alla quarta cifra
// prova(pin) → '' se va bene, altrimenti il messaggio da mostrare. Risolve true, oppure false se si annulla
export function chiediPin({ titolo, testo, nuovo, annulla, prova }) {
  aperta?.(false)
  return new Promise(ok => {
    const root = el('div', 'sheet scroll veil'), pan = el('div'), sx = el('div', 'pl'), h = el('h2', '', titolo), caselle = el('div', 'pc'), nota = el('p', 'pn'), tasti = el('div', 'pt'), via = el('button', '', annulla); let pin = '', fermo = false
    root.id = 'pin'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', titolo); nota.setAttribute('role', 'status'); caselle.setAttribute('role', 'img')
    const q = [0, 1, 2, 3].map(() => { const c = el('b'); c.append(el('span')); skin(c, { hole: true }); caselle.append(c); return c.querySelector('span') })
    const mostra = () => { q.forEach((c, i) => c.textContent = i < pin.length ? nuovo ? pin[i] : '◆' : ''); caselle.setAttribute('aria-label', `${pin.length} of 4 digits`); if (salva) salva.disabled = pin.length < 4, salva.classList.toggle('no', pin.length < 4) }
    const fine = v => { if (aperta !== fine) return; aperta = null; removeEventListener('keydown', giu, true); root.remove(); ok(v) }
    const manda = async () => { if (fermo || pin.length < 4) return; fermo = true; nota.textContent = 'One moment'; const e = await prova(pin); fermo = false; if (aperta !== fine) return; if (!e) return fine(true); nota.textContent = e; if (!nuovo) pin = ''; mostra() }
    const cifra = n => { if (fermo || pin.length > 3) return; pin += n; nota.textContent = ''; mostra(); if (pin.length === 4 && !nuovo) manda() }, togli = () => { if (!fermo) { pin = pin.slice(0, -1); mostra() } }
    const tasto = (t, f, o = {}, nome) => { const b = el('button', '', t); if (nome) b.setAttribute('aria-label', nome); skin(b, o); onTap(b, f); tasti.append(b); return b }
    for (let i = 1; i < 10; i++) tasto(String(i), () => cifra(i)); tasto('Del', togli, {}, 'Delete the last digit'); tasto('0', () => cifra(0)); const salva = nuovo ? tasto('Save', manda, { hot: true, fill: 0x7a2a1c }) : (tasti.append(el('i')), null)
    const giu = e => { e.stopImmediatePropagation(); if (/^\d$/.test(e.key)) cifra(e.key); else if (e.key === 'Backspace') togli(); else if (e.key === 'Escape') fine(false); else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') manda() }
    skin(pan, {}); skin(via, {}); onTap(via, () => { if (!fermo) fine(false) }); sx.append(h, el('p', '', testo), caselle, nota, via); pan.append(sx, tasti); root.append(pan); document.body.append(root); addEventListener('keydown', giu, true); aperta = fine; document.activeElement?.blur?.(); mostra()
  })
}
