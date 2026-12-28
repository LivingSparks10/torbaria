// Stanze. Chi preme Play vede quelle aperte e sceglie se entrare o averne una sua; se non ce ne sono gioca subito, in una stanza nuova che gli altri vedranno. Poi codice, link, chi c'è. La simulazione sta in coop.js.
import { onTap } from './screen.js'
import { skin, paint, iconEl } from './ui.js'
import { on as hear } from './bus.js'
import { pulisciCodice, pulisciNome } from './nomi.js'
const ERR = { offline: 'No connection to the server', no_room: 'No room with this code', room_full: 'This room is full: four players at most', server_full: 'Too many rooms right now, try again later', slow: 'Too many tries, wait a moment' }
const PEOPLE = 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 11a3 3 0 1 0-1-5.800M17.500 14c2.500.5 4 2.500 4 5.500'

export function roomPanel(W) {
  const { coop, el } = W, $ = id => document.getElementById(id), hot = { hot: true, fill: 0x7a2a1c }
  const box = el('div', 'sheet scroll veil'), pan = el('div'), body = el('div', 'col'); box.id = 'room'; box.hidden = true; pan.append(body); box.append(pan); document.body.append(box); skin(pan, {})
  let link = '', busy = false, note = '', timer = 0, from = '', rooms = null, browse = false, fresh = true, ticks = 0; const list = el('div', 'col rooms'); let wasL = ''
  const bt = (t, f, o = {}) => { const b = el('button', '', t); skin(b, o); onTap(b, f); return b }, row = (...l) => { const r = el('div', 'row'); r.append(...l); return r }
  const url = () => `${location.origin}${location.pathname}?room=${coop.code()}`
  const say = t => { note = t; const n = box.querySelector('.note'); if (n) n.textContent = t }
  async function copy() { try { await navigator.clipboard.writeText(url()); say('Link copied') } catch { const i = el('input'); i.value = url(); i.readOnly = true; box.querySelector('.note')?.replaceChildren(i); i.select(); try { document.execCommand('copy') } catch { } } }
  async function share() { if (!navigator.share) return copy(); try { await navigator.share({ title: 'Torbaria', text: `Play Torbaria with me. Room ${coop.code()}`, url: url() }) } catch (e) { if (e.name !== 'AbortError') copy() } }

  async function go(f) {
    if (busy) return; busy = true; say('Connecting…'); W.wake()
    try { const dove = await f(); note = ''; link = ''; busy = false; return dove } catch (e) { busy = false; say(ERR[e.message] || ERR.offline); throw e }
  }
  // Stanze aperte adesso, dal server; null se non risponde. I dati si controllano: arrivano da altri giocatori
  async function look() {
    try {
      const r = await fetch('/stanze', { cache: 'no-store', signal: AbortSignal.timeout(2500) }), l = r.ok && await r.json(); if (!Array.isArray(l)) return null
      return l.slice(0, 60).map(o => ({ c: pulisciCodice(o?.c), n: Math.min(4, Math.max(1, o?.n | 0)), lv: Math.min(W.lvmax, Math.max(1, o?.lv | 0)), cls: Array.isArray(o?.cls) ? o.cls.slice(0, 4).map(String) : [] })).filter(o => o.c && o.c !== coop.code())
    } catch { return null }
  }
  const refresh = async () => { const l = await look(); if (l) rooms = l; fill() }
  // Prima di entrare si dice sempre a che livello si giocherà
  const levels = o => { const me = W.lv(); return o.lv > me ? `Careful: you are level ${me} and will play at level ${o.lv} while you stay` : o.lv < me ? `Everyone in there will play at your level, ${me}` : 'Same level as you' }
  function fill() {
    const k = JSON.stringify([rooms, W.lv()]); if (k === wasL && list.firstChild) return; wasL = k; const l = []
    for (const o of rooms || []) { const r = el('div', 'rk'), t = el('span'), full = o.n > 3, names = o.cls.map(c => W.known(c)); t.append(el('b', '', `Room ${o.c} · Level ${o.lv}`), el('em', 'kind', `${o.n} of 4 · ${names.map(c => c.n).join(', ')}`), el('em', o.lv > W.lv() ? 'kind warn' : 'kind', full ? 'This room is full' : levels(o))); r.append(iconEl(names[0]?.ico || W.known('').ico, 30), t); if (!full) r.append(bt('Join', () => join(o.c), hot)); l.push(r) }
    if (!l.length) l.push(el('p', '', rooms ? 'No other rooms open right now' : 'Looking for rooms…')); list.replaceChildren(...l); if (!box.hidden) requestAnimationFrame(() => list.querySelectorAll('.skin').forEach(paint))
  }
  // Una stanza tutta per sé: dal menu si gioca subito e la stanza si apre in sottofondo, così senza rete non si aspetta
  function own() { if (W.mode() !== 'menu') return go(() => coop.create()).then(() => { browse = false; draw() }, () => { }); show(false); W.start(null, fresh); coop.create().catch(() => { }) }
  const join = code => { const i = box.querySelector('#rcode'), c = pulisciCodice(typeof code === 'string' ? code : i ? i.value : link); if (!c) return say('The code has four letters'); return go(async () => (await coop.join(c, !!link && c === link)).dove).then(d => { show(false); if (from === 'menu') W.start(d); else if (d) W.visit(d) }, () => { refresh() }) }

  function outside() {
    const l = [el('h2', '', link ? 'Join your friends' : 'Rooms')]
    if (from === 'menu' && link) { const c = el('div', 'row cl'); W.classes.forEach((n, i) => { const b = el('button', '', n); skin(b, () => ({ thin: true, on: i === W.cls() })); b.setAttribute('aria-pressed', i === W.cls()); onTap(b, () => { W.setClass(i); draw() }); c.append(b) }); l.push(el('p', '', 'Choose your class'), c) }
    if (!W.cloudName()) { const b = el('label', 'fld'), i = el('input'); i.id = 'rname'; i.maxLength = 16; i.placeholder = 'Your name'; i.value = W.nick(); for (const [k, v] of [['autocomplete', 'off'], ['autocorrect', 'off'], ['spellcheck', 'false'], ['enterkeyhint', 'done']]) i.setAttribute(k, v); field(i); i.addEventListener('blur', () => { const n = pulisciNome(i.value); if (n || !i.value.trim()) W.setNick(n); i.value = W.nick() }); b.append(el('span', '', 'Name'), i); skin(b, { hole: true }); l.push(b) }
    const c = el('label', 'fld code'), i = el('input'); i.id = 'rcode'; i.maxLength = 6; i.placeholder = 'ABCD'; i.value = link; for (const [k, v] of [['autocomplete', 'off'], ['autocorrect', 'off'], ['autocapitalize', 'characters'], ['spellcheck', 'false'], ['enterkeyhint', 'go'], ['aria-label', 'Room code']]) i.setAttribute(k, v); field(i, join); i.addEventListener('input', () => { i.value = i.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) }); c.append(el('span', '', 'Code'), i); skin(c, { hole: true })
    if (link) l.push(row(c, bt('Join', join, hot))); else { fill(); l.push(list, bt('New room, without them', own, rooms?.length ? {} : hot), row(c, bt('Enter', join))); l.at(-2).lastChild.textContent = rooms?.length ? 'New room, without them' : 'New room' }
    l.push(el('p', 'note', note), bt('Back', () => { link = ''; if (browse) { browse = false; return draw() } show(false) })); return l
  }
  function field(i, enter) { i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { i.blur(); enter?.() } }); i.addEventListener('keyup', e => e.stopPropagation()); i.addEventListener('blur', () => scrollTo(0, 0)) }
  function inside() {
    const l = [el('h2', '', 'Your room'), el('p', 'big', coop.code())]; l[1].setAttribute('aria-label', 'Code ' + [...coop.code()].join(' '))
    l.push(row(bt('Share link', share, hot), bt('Copy link', copy)), el('p', 'note', note || (coop.down() ? 'Weak connection, coming back…' : coop.all().length ? '' : 'Send the link or the code: up to four players')))
    for (const p of coop.all()) {
      const r = el('div', 'rk'), t = el('span'), c = W.known(p.cls), away = p.zone !== coop.place(), d = W.tripOk(p.dove); t.append(el('b', '', p.name), el('em', 'kind', `${c.n} · Level ${p.lvl}${p.on ? away && d ? ' · ' + W.placeName(d) : '' : ' · reconnecting'}`)); r.classList.add('mates'); r.append(iconEl(c.ico, 30), t)
      if (away && d && p.on) r.append(bt('Go to', () => { show(false); W.visit(d) })); const near = W.deals().here(p.id) && !W.voices.muted(p); if (near && from !== 'menu') for (const [n, f, h] of W.deals().choices(p)) r.append(bt(n, () => { show(false); f() }, h ? hot : {})); const m = bt(W.voices.muted(p) ? 'Unmute' : 'Mute', () => { W.voices.mute(p); draw() }); r.append(m); l.push(r)
    }
    if (!coop.all().length) { l.push(row(bt('Other rooms', () => { browse = true; note = ''; draw(); refresh() }), bt('Back to game', () => show(false), hot))); return l }
    l.push(row(bt('Leave room', () => { coop.leave(); note = ''; show(false); W.say('You play on alone', true) }), bt('Back to game', () => show(false), hot))); return l
  }
  let was = ''
  function draw(quiet) {
    const k = JSON.stringify([!!coop.code(), browse, !!rooms?.length, coop.down(), coop.place(), coop.all().map(p => [p.id, p.name, p.lvl, p.on, p.zone, W.voices.muted(p), !!W.deals().here(p.id)])]); if (quiet && k === was) return; was = k
    body.replaceChildren(...(coop.code() && !browse ? inside() : outside())); requestAnimationFrame(() => { paint(pan); body.querySelectorAll('.skin').forEach(paint) })
  }
  function show(on) {
    if (on === !box.hidden) return; if (on) { from = W.mode(); note = ''; if (from === 'play' || from === 'pause') W.hold(true) } else if (W.mode() === 'pause') W.hold(false)
    box.hidden = !on; document.body.classList.toggle('over', on && from !== 'menu'); clearInterval(timer); browse = false; if (on) { draw(); const out = () => !coop.code() || browse; if (out() && !link) refresh(); ticks = 0; timer = setInterval(() => { if (!out()) draw(true); else if (!link && !busy && ++ticks % 5 === 0) refresh() }, 700) } else document.activeElement?.blur?.()
  }
  hear('party', () => { if (!box.hidden) draw(true); badge() }); hear('mode', ({ mode }) => { if (mode === 'play' && !box.hidden) { box.hidden = true; clearInterval(timer) } badge() })

  // Nel menu, nella pausa e, solo in compagnia, un tasto in alto col numero di giocatori
  const m = bt('Rooms', () => { fresh = true; show(true) }); m.id = 'together'; $('lookm').before(m); const p = bt('Rooms', () => show(true)); $('plook').after(p); if (SOLO) m.hidden = p.hidden = true
  const f = el('button'); f.id = 'friends'; f.hidden = true; f.setAttribute('aria-label', 'Your room'); const num = el('span', '', '1'); f.append(num); skin(f, {}); onTap(f, () => show(true)); $('top').prepend(f)
  function badge() { const on = coop.on(); if (f.hidden !== on) { const n = String(coop.all().length + 1); if (num.textContent !== n) { num.textContent = n; paint(f) } return } f.hidden = !on; document.body.classList.toggle('coop', on); p.lastChild.textContent = on ? 'Your room' : 'Rooms'; num.textContent = coop.all().length + 1; dress(); paint(p) }
  function dress() { f.querySelector('.pix')?.remove(); f.querySelector('.sk')?.after(iconEl(PEOPLE, 24, true)); paint(f) }
  return {
    show, dress, badge, open: () => !box.hidden,
    // Il tasto Play: se c'è una stanza con un posto libero si sceglie, altrimenti si gioca subito
    async enter(keep) { fresh = keep; if (SOLO || coop.code()) return W.start(null, keep); rooms = await look(); if (W.mode() !== 'menu') return; if (rooms?.some(o => o.n < 4)) { link = ''; show(true) } else if (rooms) own(); else W.start(null, keep) },
    // All'avvio: dopo una ricarica si torna da soli al proprio posto; da un link, o tardi, si apre l'ingresso col codice già scritto
    async arrive() {
      if (SOLO) return
      const q = pulisciCodice(new URLSearchParams(location.search).get('room')); if (q) history.replaceState(null, '', location.pathname); const u = pulisciCodice(coop.before())
      if (u && (!q || q === u)) { const r = await coop.resume(); if (r) { from = 'menu'; W.start(r.dove); return } } if (q || u) { link = q || u; if (W.mode() === 'menu') show(true) }
    }
  }
}
