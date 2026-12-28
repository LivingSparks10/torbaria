// Parlarsi e trovarsi: nomi e vita sopra i compagni, freccia verso chi è fuori schermo, chat rapida, testo scritto, corvi.
// Ciò che scrivono gli altri entra nella pagina solo con textContent, corto e con un limite di frequenza per mittente.
import { onTap } from './screen.js'
import { ui, skin, paint, iconEl, vial } from './ui.js'
import { on as hear, emit } from './bus.js'
export const QUICK = ['Go!', 'Wait', 'Attack!', 'Defend', 'Heal me'], RAVEN = ['On my way', 'Where are you?', 'Come to me', 'Wait for me', 'Found the boss', 'I need healing', 'Follow me', 'Thank you'], MAXT = 120
const BUBBLE = 'M4 5h16v11H11l-4 4v-4H4ZM8 9h8M8 12h5', EAR = 14, PRONTE = { chat: 700, detto: 900, corvo: 1200 }
// Testo di un altro giocatore: niente a capo né caratteri di controllo o di direzione, al massimo 120
export const clean = s => typeof s === 'string' ? s.slice(0, MAXT * 2).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\p{M}{3,}/gu, '').replace(/\s+/g, ' ').trim().slice(0, MAXT) : ''

export function voices(W) {
  const { coop, el, hero } = W, $ = id => document.getElementById(id), layer = $('tags'), cards = new Map(), heard = new Map(), silenced = new Set(), sent = {}, flights = []
  const key = p => p.name.toLowerCase(), muted = p => silenced.has(key(p))
  // ---- Fumetti
  const bubble = () => { const b = el('q'); b.style.opacity = 0; layer.append(b); return b }, mineB = { b: bubble(), t: 0 }
  function put(c, t, s) { c.b.textContent = t; c.t = performance.now() + (s || Math.min(9000, 2600 + t.length * 70)); c.b.style.opacity = 1; W.snd(520, .08, 'triangle', .04, 700) }
  // ---- Un cartellino per compagno: nome, vita, freccia
  function card(p) {
    let c = cards.get(p.id); if (c) return c; const n = el('u', 'mate'), t = el('b'), v = el('canvas'), a = el('canvas', 'warr'), l = el('u', 'mate'); a.width = a.height = 19; n.append(t, v); layer.append(n, a, l); cards.set(p.id, c = { n, nm: t, v, a, l, b: bubble(), t2: 0, hp: -1, k: '' }); return c
  }
  const lose = (id, c) => { for (const e of [c.n, c.a, c.l, c.b]) e.remove(); cards.delete(id) }, hide = e => { if (e.style.opacity !== '0') e.style.opacity = 0 }, at = (e, x, y, tr) => { e.style.opacity = 1; e.style.transform = `translate(${x | 0}px,${y | 0}px) ${tr}` }
  function tags() {
    const now = performance.now(), show = W.mode() === 'play', all = coop.all(), { w, h } = W.size(); if (!coop.on() && !cards.size && !flights.length && mineB.b.style.opacity === '0') return
    for (const [id, c] of cards) if (!all.some(p => p.id === id)) lose(id, c)
    if (mineB.t > now && show) { const [x, y] = W.scr(hero.x, 2.5, hero.z); at(mineB.b, x, y, 'translate(-50%,-100%)') } else hide(mineB.b)
    all.forEach((p, i) => {
      const c = card(p), near = p.zone === coop.place(), dead = p.st & 2, label = p.name + (dead ? ' ✝' : p.st & 1 ? ' …' : !p.on ? ' ?' : ''); if (c.k !== label) { c.k = label; c.nm.textContent = label; c.l.textContent = p.name }
      if (!show || !p.on && !near) { hide(c.n); hide(c.a); hide(c.l); hide(c.b); return }
      let to = near ? p : W.gate(p.dove), [x, y] = to ? W.scr(to.x, near ? 2.15 : 1, to.z) : [0, 0]; const out = to && (x < 24 || y < 34 || x > w - 24 || y > h - 10)
      if (near && !out) {
        const q = Math.max(0, Math.min(1, p.hp / (p.mxh || 1))), v = Math.round(q * 20); if (v !== c.hp || c.K !== ui.K) { c.hp = v; c.K = ui.K; const n = Math.round(58 / ui.K), m = Math.max(8, Math.round(11 / ui.K)); vial(c.v, n, m, q, 0xc23028, i); c.v.style.width = n * ui.K + 'px'; c.v.style.height = m * ui.K + 'px' }
        at(c.n, x, y, 'translate(-50%,-100%)'); hide(c.a); hide(c.l); if (c.b_ > now) at(c.b, x, y - 34, 'translate(-50%,-100%)'); else hide(c.b)
      } else {
        hide(c.n); hide(c.b); if (!to || !out && !near) { hide(c.a); hide(c.l); return }
        // Freccia fra l'eroe e il bordo: ogni compagno ha il suo cerchio, così non si coprono
        const [hx, hy] = W.scr(hero.x, .8, hero.z), a = Math.atan2(y - hy, x - hx), n = (Math.round(a / (Math.PI / 8)) + 16) % 16, k = `${n}${ui.look.id}${near}`, r = Math.min(w, h) * .3 + i * 34; if (c.ak !== k) { c.ak = k; W.arrow(c.a.getContext('2d'), n, near ? 0x8fd0ff : 0xb9a6e8) }
        const s = 19 * ui.K, X = hx + Math.cos(a) * r, Y = hy + Math.sin(a) * r; c.a.style.width = c.a.style.height = s + 'px'; at(c.a, X - s / 2, Y - s / 2, ''); at(c.l, X, Y + (Math.sin(a) > .3 ? s * .5 : -s * .5), Math.sin(a) > .3 ? 'translate(-50%,0)' : 'translate(-50%,-100%)'); if (c.b_ > now) at(c.b, X, Y - s * .5 - 18, 'translate(-50%,-100%)')
      }
    })
    fly(now)
  }
  // ---- Corvi: partono dal mittente, spariscono verso il compagno, e a lui arrivano dal lato di chi li manda
  const CORVO = [['.......XX.....', '......XXXX....', '..X..XXXXX....', '...XXXXXXXXX..', '....XXXXXXXXXo', '..XXXXXXXX....', '....XX........'], ['..............', '..............', '..XXXXXXXXX...', '.XXXXXXXXXXXo.', '...XXXXXXXX...', '.....XXXX.....', '......XX......']]
  const fogli = []; function raven(cv, f) { if (!fogli.length) for (const p of CORVO) { const c = el('canvas'); c.width = 16; c.height = 9; const g = c.getContext('2d'); for (const [ink, ox] of [['#d8cfae', 1], ['#16131c', 0]]) p.forEach((r, y) => [...r].forEach((q, x) => { if (q === '.') return; if (ox) { g.fillStyle = ink; g.fillRect(x, y, 3, 3) } })); p.forEach((r, y) => [...r].forEach((q, x) => { if (q !== '.') { g.fillStyle = q === 'o' ? '#e8b440' : '#1a1622'; g.fillRect(x + 1, y + 1, 1, 1) } })); fogli.push(c) } const g = cv.getContext('2d'); g.clearRect(0, 0, 16, 9); g.drawImage(fogli[f], 0, 0) }
  function launch(a, b, T, end) { if (flights.length > 5) return end?.(); const cv = el('canvas', 'raven'); cv.width = 16; cv.height = 9; layer.append(cv); flights.push({ cv, a, b, t0: performance.now(), T, end, f: -1 }); W.snd(300, .22, 'sawtooth', .04, 190); setTimeout(() => W.snd(280, .26, 'sawtooth', .035, 170), 260) }
  function fly(now) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const q = flights[i], t = (now - q.t0) / q.T; if (t >= 1) { q.cv.remove(); flights.splice(i, 1); q.end?.(); continue }
      const [ax, ay] = q.a(), [bx, by] = q.b(), e = t * t * (3 - 2 * t), x = ax + (bx - ax) * e, y = ay + (by - ay) * e - Math.sin(t * Math.PI) * 46, f = (now / 130 | 0) % 2, s = Math.max(2, Math.round(ui.K * 1.6)); if (q.f !== f) { q.f = f; raven(q.cv, f) } q.cv.style.width = 16 * s + 'px'; q.cv.style.height = 9 * s + 'px'; at(q.cv, x - 8 * s, y - 5 * s, bx < ax ? 'scaleX(-1)' : '')
    }
  }
  const edge = p => { const { w, h } = W.size(), [hx, hy] = W.scr(hero.x, 1, hero.z), near = p && p.zone === coop.place(), [x, y] = near ? W.scr(p.x, 1, p.z) : [hx - 300, hy - 260], d = Math.hypot(x - hx, y - hy) || 1, k = Math.min(d, Math.max(w, h) * .62) / d; return [hx + (x - hx) * k, hy + (y - hy) * k] }, me = () => W.scr(hero.x, 1.9, hero.z)
  const scroll = el('div', 'note2'); scroll.hidden = true; let tS = 0; skin(scroll, {}); const sFrom = el('b'), sText = el('span'); scroll.append(sFrom, sText); $('hint').parentNode.append(scroll)
  function deliver(name, t) { sFrom.textContent = name + ': '; sText.textContent = t; scroll.hidden = false; paint(scroll); clearTimeout(tS); tS = setTimeout(() => { scroll.hidden = true }, 5500); W.snd(660, .3, 'sine', .06, 880); emit('raven', { from: name, t }) }

  // ---- In arrivo. Ogni mittente: al massimo 5 messaggi ogni 5 secondi
  function from(id) { const p = coop.all().find(p => p.id === id); if (!p || muted(p)) return null; const l = (heard.get(id) || []).filter(t => t > performance.now() - 5000); if (l.length >= 5) return null; l.push(performance.now()); heard.set(id, l); return p }
  const speak = (p, t) => { const c = card(p); put(c, t); c.b_ = c.t }
  hear('net.chat', ({ from: f, d }) => { const t = QUICK[d], p = t && from(f); if (p && p.zone === coop.place()) { speak(p, t); if (d === 4) p.asks = performance.now() } })
  hear('net.detto', ({ from: f, d }) => { const t = clean(d), p = t && from(f); if (p && p.zone === coop.place() && Math.hypot(p.x - hero.x, p.z - hero.z) < EAR * 1.3) speak(p, t) })
  hear('net.corvo', ({ from: f, d }) => { const t = RAVEN[d], p = t && from(f); if (p) { const far = p.zone !== coop.place() ? 40 : Math.hypot(p.x - hero.x, p.z - hero.z), { name } = p; launch(() => edge(p), me, 900 + Math.min(1800, far * 45), () => deliver(name, t)) } })
  hear('net.lost', ({ type }) => { if (type === 'corvo') W.say('The raven came back: nobody there', true) })

  // ---- In partenza
  const ok = k => { const t = performance.now(); if (t - (sent[k] || -1e9) < PRONTE[k]) return false; sent[k] = t; return true }
  function quick(i) { if (ok('chat') && coop.NET.send('chat', i, 'here')) put(mineB, QUICK[i]) }
  function speakUp(s) { const t = clean(s); if (!t || !ok('detto')) return false; if (!coop.here().some(p => Math.hypot(p.x - hero.x, p.z - hero.z) < EAR)) W.say('Nobody close enough to hear. Send a raven', true); coop.NET.send('detto', t, 'here'); put(mineB, t); return true }
  function send(p, i) { if (!ok('corvo')) return W.say('One raven at a time', true); const l = p ? [p] : coop.all(); for (const q of l) if (coop.NET.send('corvo', i, q.id)) launch(me, () => edge(q), 1100); }

  // ---- Tasto e riquadro: frasi pronte, scrivere, corvi
  const b = el('button', 'bt'); b.id = 'talk'; b.hidden = true; b.setAttribute('aria-label', 'Talk'); skin(b, () => ({ kind: 'disc', glyph: BUBBLE, k: .6, seed: 11 })); $('hit').before(b)
  const box = el('div'); box.id = 'talkb'; box.hidden = true; $('hit').before(box); let page = '', who = null
  const bt = (t, f, o) => { const x = el('button', '', t); skin(x, o || { thin: true }); onTap(x, f); return x }
  function open(p, w) {
    page = p; who = w || null; box.hidden = !p; b.setAttribute('aria-expanded', !!p); if (!p) return; const l = coop.all()
    box.replaceChildren(...(p === 'quick' ? [...QUICK.map((t, i) => bt(t, () => { quick(i); open('') })), bt('Write…', write, { hot: true, fill: 0x2f4a5a }), bt('Raven…', () => l.length > 1 ? open('whom') : open('raven', l[0]), { hot: true, fill: 0x3a3050 })]
      : p === 'whom' ? [...l.map(q => bt(q.name, () => open('raven', q))), bt('Everyone', () => open('raven'))] : RAVEN.map((t, i) => bt(t, () => { send(who, i); open('') }))))
    requestAnimationFrame(() => box.querySelectorAll('button').forEach(paint))
  }
  onTap(b, () => open(page ? '' : 'quick')); hear('mode', ({ mode }) => { if (mode !== 'play') { open(''); inp.blur() } })
  // Scrivere: il campo sta sempre appena sopra la tastiera (visualViewport) e la scena sale quanto basta per vedere l'eroe
  const bar = el('div'); bar.id = 'writeb'; bar.hidden = true; const fld = el('label', 'fld'), inp = el('input'); inp.maxLength = MAXT; inp.placeholder = 'Say something'; for (const [k, v] of [['autocomplete', 'off'], ['enterkeyhint', 'send'], ['aria-label', 'Message']]) inp.setAttribute(k, v); fld.append(inp); skin(fld, { hole: true }); bar.append(fld, bt('Send', () => shut(true), { hot: true, fill: 0x7a2a1c })); document.body.append(bar)
  let full = 0
  function fit() { if (bar.hidden) return; const v = window.visualViewport, h = v ? v.height : innerHeight, top = v ? v.offsetTop : 0; bar.style.transform = `translateY(${Math.round(top + h - bar.offsetHeight)}px)`; document.documentElement.style.setProperty('--vy', `${Math.round(top - (full - h) / 2)}px`) }
  function write() { open(''); full = W.size().h; W.typing(true); bar.hidden = false; document.body.classList.add('typing'); inp.value = ''; inp.focus(); fit(); requestAnimationFrame(() => bar.querySelectorAll('.skin').forEach(paint)) }
  function shut(go) { if (bar.hidden) return; if (go) speakUp(inp.value); bar.hidden = true; document.body.classList.remove('typing'); document.documentElement.style.removeProperty('--vy'); inp.blur(); scrollTo(0, 0); W.typing(false) }
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) shut(true); else if (e.key === 'Escape') shut() }); inp.addEventListener('keyup', e => e.stopPropagation()); inp.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== inp) shut() }, 120)); for (const t of ['resize', 'scroll']) window.visualViewport?.addEventListener(t, fit)
  hear('party', () => { const on = coop.on(); b.hidden = !on; if (!on) { open(''); shut(); mineB.t = 0 } else paint(b) })
  return { tags, muted, mute: p => { const k = key(p); silenced.has(k) ? silenced.delete(k) : silenced.add(k); const c = cards.get(p.id); if (c) c.b_ = 0 }, quick, speakUp, send, open, write, last: () => sText.textContent, flights }
}
