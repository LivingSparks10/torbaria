// Scambio fra due giocatori, dono di un oggetto e proposta quando ciò che si trova serve più a un amico. Il passaggio dei beni sta in patto.js, la spiegazione in docs/scambi.md.
// Tutto viaggia con l'evento 'patto' { k, ... }: inv invito · ven accettato · via lascio o rifiuto · off la mia offerta · ok confermo quell'accordo · toc sono ancora qui · don dono; pro si no gra chi sono di patto.js
// I dati arrivano da altri: offerte solo attraverso pulisci, nomi solo con textContent, inviti con un limite per mittente
import { on as hear, store } from './bus.js'
import { onTap } from './screen.js'
import { mix, paint, skin, ui } from './ui.js'
import { el, button, card, page, header, close, name } from './grimoire.js'
import { SLOTS, SLOTN, RAR, STAT, score, genuine } from './items.js'
import { GEMS, KINDS, count, isGem } from './gems.js'
import { usable } from './arms.js'
import * as C from './cards.js'
import { gold, earn, pay } from './gold.js'
import { MAXC, MAXI, chiave, impronta, nulla, nuovo, patti, pulisci, raddrizza, vuoto } from './patto.js'
export const TIME = 20
const now = () => performance.now(), paper = r => ({ hole: true, thin: true, fill: r ? mix(ui.look.ui.field, RAR[r][2], .2) : undefined, frame: r ? mix(ui.look.ui.frame, RAR[r][2], .85) : undefined })

export function trades(W) {
  const { coop, say, ask: Q } = W, libro = () => store('patti', { io: '', a: {}, r: [] }), send = (d, to) => coop.NET.send('patto', d, to), endings = []
  raddrizza(libro(), C.valid, W.classes().map(c => c.id))
  const P = patti({
    libro, zaino: k => W.gear(k), salva: () => W.save(), manda: send, ora: () => Date.now(), gioca: q => W.playing?.(q) || false, torna: (q, a) => W.resume?.(q, a), oro: { gold, earn: n => earn(n, true), pay: n => pay(n, true) },
    carte: { has: (id, c, n = 1) => C.cards(id).filter(x => x === c).length >= n, lose: C.lose, gain: C.gain },
    esito(q, how, e) { W.done(); if (endings.some(f => f(q, how, e))) return; if (how === 'si') { snd(true); say(e.nome ? `Trade done with ${e.nome}` : 'Trade done', true, '#ffe08a') } else if (how === 'no') say('It fell through: your things are back', true); else if (how === 'manca') say('That is no longer in your bag', true); else if (how === 'scaduto') say(`${e.nome || 'Your friend'} never came back: your things are back`, true) }
  })
  const snd = good => { if (good) { W.snd(523, .25, 'triangle', .07, 784); W.snd(784, .4, 'sine', .06, 1046) } else W.snd(220, .3, 'triangle', .06, 150) }
  const mate = id => coop.all().find(p => p.id === id), here = id => coop.here().find(p => p.id === id && p.on), last = new Map(), calm = (id, k, ms) => { const h = id + k, t = now(); if (t - (last.get(h) ?? -1e9) < ms) return false; last.set(h, t); return true }

  // ---- Scambio aperto. T: t codice · io = decido io · mia/sua offerte con le loro versioni · okM/okS accordo confermato · fine quando scade
  let T = null, tab = 'things', info = null, asked = null
  const accordo = () => { const [a, b, x, y] = T.io ? [T.vm, T.vs, T.mia, T.sua] : [T.vs, T.vm, T.sua, T.mia]; return `${T.t}.${a.toString(36)}.${b.toString(36)}.${impronta(chiave(x) + chiave(y))}` }
  function invite(p) {
    if (T || asked) return say('One trade at a time', true); if (!here(p.id)) return say(`${p.name} is not here`, true); const t = nuovo(); if (!send({ k: 'inv', t, w: P.pegno(t) }, p.id)) return say('Weak connection…', true)
    asked = { t, id: p.id, n: p.name }; Q.ask({ id: 'inv', t: `Asking ${p.name} to trade`, s: TIME, b: [['Cancel', () => { send({ k: 'via', t }, p.id); asked = null }]], end: () => { send({ k: 'via', t }, p.id); asked = null; say(`${p.name} did not answer`, true) } })
  }
  function open(t, p, io, w) {
    T = { t, id: p.id, n: p.name, io, w, mia: nulla(), sua: nulla(), vm: 0, vs: 0, okM: '', okS: '', cls: W.cls(), fine: now() + TIME * 1000, wait: 0, seal: 0, tocco: 0 }; tab = 'things'; info = null
    const b = page(`Trade with ${p.name}`, 'baratto', { label: 'Leave', done: left }); if (!b) { send({ k: 'via', t }, p.id); T = null; return false } T.b = b; build(); return true
  }
  // La pagina si è chiusa, in qualunque modo: se il patto non è fatto non è successo niente
  function left() { const o = T; T = null; if (!o || o.over) return; if (o.q) P.ritira(o.q); send({ k: 'via', t: o.t }, o.id) }
  function end(text, good) { if (!T) return; const o = T; if (o.q && !good) P.ritira(o.q); o.over = true; T = null; close(); if (text) { say(text, true, good ? '#ffe08a' : undefined); snd(good) } }
  const again = () => { T.fine = now() + TIME * 1000 }
  function changed() {                                                  // la mia offerta è cambiata: i sì di prima non valgono più
    if (T.q) { P.ritira(T.q); T.q = '' } T.vm++; T.okM = T.okS = ''; again(); if (!send({ k: 'off', t: T.t, v: T.vm, b: T.mia }, T.id)) return end('Connection lost. Nothing changed hands'); draw()
  }
  function touch() { if (!T) return; again(); if (now() - T.tocco > 3000) { T.tocco = now(); send({ k: 'toc', t: T.t }, T.id) } }
  function confirm() {
    if (!T || T.seal || T.wait > now()) return; if (vuoto(T.mia) && vuoto(T.sua)) return tell('Nothing to trade yet: tap something of yours.'); if (!P.trova(T.cls, T.mia)) return tell('Some of that is no longer in your bag.')
    T.okM = accordo(); touch(); if (T.io) { T.q = T.okM; P.apri(T.q, { m: T.mia, n: T.sua, k: T.cls, nome: T.n }) } if (!send({ k: 'ok', t: T.t, q: T.okM }, T.id)) return end('Connection lost. Nothing changed hands'); seal(); draw()
  }
  // Tutti e due d'accordo. Chi non decide mette da parte i suoi beni e chiede il verdetto
  function seal() {
    if (!T.okM || T.okM !== T.okS || T.okM !== accordo() || T.seal) return; T.seal = now(); T.fine = now() + 6000; if (T.io) return
    T.q = T.okM; if (!P.impegna(T.q, T.w, { m: T.mia, n: T.sua, k: T.cls, nome: T.n }, T.id)) { T.q = ''; end('Some of that is no longer in your bag') }
  }
  endings.push((q, how, e) => { if (!T || T.q !== q) return false; if (how === 'si') end(`Trade done with ${T.n}`, true); else end(how === 'manca' ? 'That is no longer in your bag' : 'It fell through: nothing changed hands'); return true })

  // ---- Messaggi
  hear('net.patto', ({ from, d }) => {
    if (!d || typeof d !== 'object' || Array.isArray(d) || typeof d.k !== 'string') return; if (P.ricevi(d, from)) return; const p = mate(from); if (!p || typeof d.t !== 'string' || !/^[a-z0-9]{12}$/.test(d.t)) return
    if (d.k === 'inv') {
      if (typeof d.w !== 'string' || d.w.length > 40 || W.muted(p) || !here(from) || !calm(from, 'inv', 1500)) return; if (T || asked || W.busy?.()) return send({ k: 'via', t: d.t, o: 1 }, from); const no = () => { last.set(from + 'inv', now() + 8000); send({ k: 'via', t: d.t }, from) }
      return Q.ask({ id: 'patto' + from, t: `${p.name} wants to trade`, s: TIME, b: [['Trade', () => { const p = here(from); if (!p) return say('Too late, they are gone', true); if (T) return no(); if (open(d.t, p, false, d.w)) send({ k: 'ven', t: d.t }, from) }, true], ['No', no]] })
    }
    if (d.k === 'don') return gift(p, d)
    if (d.k === 'via') { Q.off('patto' + from); if (asked?.t === d.t && asked.id === from) { asked = null; Q.off('inv'); say(d.o === 1 ? `${p.name} is busy` : `${p.name} would rather not`, true) } if (T?.t === d.t && T.id === from) end(T.seal && !T.io ? 'They left: it settles by itself' : `${p.name} left. Nothing changed hands`); const g = given.get(d.t); if (g?.id === from) { given.delete(d.t); P.ritira(g.q); say(`${p.name} leaves it to you`, true) } return }
    if (d.k === 'ven') { if (asked?.t !== d.t || asked.id !== from) return; asked = null; Q.off('inv'); if (T || !open(d.t, p, true, '')) send({ k: 'via', t: d.t }, from); return }
    if (!T || T.t !== d.t || T.id !== from) return
    if (d.k === 'off') {
      if (!Number.isSafeInteger(d.v) || d.v <= T.vs || d.v > 1e6 || T.seal && !T.io) return; const b = pulisci(d.b, C.valid); if (!b) return end('That offer makes no sense. Nothing changed hands')
      if (T.q) { P.ritira(T.q); T.q = '' } T.seal = 0; T.vs = d.v; T.sua = b; T.okM = T.okS = ''; T.wait = now() + 1000; info = null; again(); W.snd(440, .1, 'triangle', .05, 520); draw()
    } else if (d.k === 'ok') { if (d.q !== accordo()) return; T.okS = d.q; again(); W.snd(660, .12, 'triangle', .05, 660); seal(); draw() } else if (d.k === 'toc') { if (calm(from, 'toc', 1000)) again() }
  })
  hear('net.lost', ({ to, type }) => { if (type !== 'patto') return; if (asked?.id === to) { asked = null; Q.off('inv'); say('They are gone', true) } if (T?.id === to) end('They are gone. Nothing changed hands') })
  const cut = () => { if (asked) { asked = null; Q.off('inv') } if (T) end(T.seal && !T.io ? 'Line lost: it settles as soon as you meet again' : 'Line lost. Nothing changed hands') }
  hear('net.down', cut); hear('net.left', cut); hear('party', () => { if (T && !mate(T.id)?.on) end(`${T.n} is gone. Nothing changed hands`) })

  // ---- Pagina: ciò che do, ciò che ricevo, le mie cose
  const icon = it => W.icon(it), line = it => Object.entries(it.st).map(([k, v]) => `${STAT[k][0]} +${v}${STAT[k][1]}`).join(', ')
  function about(it, theirs) { const w = W.weapons(); let t = `${it.n} · ${RAR[it.r][0]} ${SLOTN[it.s].toLowerCase()} · ${line(it)}`; if (theirs) { const d = score(it) - score(W.gear(T.cls).eq[it.s]); t += !usable(it, w) ? ' · your class cannot use it' : d > .5 ? ' · better than yours' : ' · not better than yours' } return t }
  const tell = t => { info = t; const n = T?.b.querySelector('.note'); if (n) n.textContent = t }
  const cell = (key, qt, label, f, c) => { const b = el('button', 'cell'); skin(b, () => ({ ...paper(c || 0), item: key, k: .84 })); if (qt) b.append(el('em', 'qt', qt)); b.setAttribute('aria-label', label); onTap(b, () => { touch(); f() }); return b }
  const purse = (n, f) => { const b = el('button', 'cell'); skin(b, () => ({ hole: true, thin: true, item: 'coins', k: .8 })); b.append(el('em', 'qt', n)); b.setAttribute('aria-label', `${n} gold`); onTap(b, () => { touch(); f() }); return b }
  const flat = (q, f, w = 46) => { const b = el('button', 'pick'); b.setAttribute('aria-pressed', true); b.append(card(...q, w)); onTap(b, () => { touch(); f() }); return b }
  function strip(b, mine) {
    const r = el('div', 'cells'), M = f => () => { if (T.seal) return; f(); changed() }
    b.i.forEach((it, i) => r.append(cell(icon(it), 0, `${mine ? 'Take back' : 'See'} ${it.n}`, mine ? M(() => { T.mia.i.splice(i, 1); info = about(it) }) : () => tell(about(it, true)), it.r)))
    for (const [k, n] of Object.entries(b.g)) r.append(cell(icon({ s: 'gemma', r: 0, n: GEMS[k].n }), n, `${n} ${GEMS[k].n}`, mine ? M(() => { delete T.mia.g[k] }) : () => tell(`${n} ${GEMS[k].n}`)))
    if (b.o) r.append(purse(b.o, mine ? M(() => { T.mia.o = 0 }) : () => tell(`${b.o} gold`))); b.c.forEach((q, i) => r.append(flat(q, mine ? M(() => { T.mia.c.splice(i, 1) }) : () => tell(`${name(...q)} · worth ${C.worth(...q)} gold · you have ${C.cards(q[0]).length}`), 40)))
    if (!r.firstChild) r.append(el('span', 'dim', mine ? 'Tap something of yours' : 'Nothing yet')); return r
  }
  function things() {
    const g = W.gear(T.cls), r = el('div', 'cells'), put = f => { if (T.seal) return; f(); changed() }
    if (tab === 'things') {
      const used = [...T.mia.i]; for (const it of [...g.bag, ...g.over || []].filter(it => !isGem(it))) { const c = genuine(it); if (!c) continue; const j = used.findIndex(u => chiave({ ...nulla(), i: [u] }) === chiave({ ...nulla(), i: [c] })); if (j >= 0) { used.splice(j, 1); continue } r.append(cell(icon(it), 0, `Offer ${it.n}`, () => { info = about(c); if (T.mia.i.length >= MAXI) return tell(`${MAXI} pieces at most`); put(() => T.mia.i.push(c)) }, it.r)) }
      if (!r.firstChild) r.append(el('span', 'dim', 'Your bag has nothing else to give.'))
    } else if (tab === 'gems') {
      for (const n of [10, 50, 200]) { const b = button(`+${n} gold`, () => { touch(); const o = Math.min(gold(), T.mia.o + n); if (o === T.mia.o) return tell('That is all your gold'); put(() => { T.mia.o = o }) }); r.append(b) }
      for (const k of KINDS) { const n = count(g, k), left = n - (T.mia.g[k] || 0); if (n) r.append(cell(icon({ s: 'gemma', r: 0, n: GEMS[k].n }), left, `Offer one ${GEMS[k].n}, ${left} left`, () => { if (left < 1 || (T.mia.g[k] || 0) > 98) return; put(() => { T.mia.g[k] = (T.mia.g[k] || 0) + 1 }) })) }
    } else {
      const used = T.mia.c.map(String); for (const q of C.collection().sort((a, b) => C.finish(b[1]) - C.finish(a[1]) || C.weight(...b) - C.weight(...a))) { const j = used.indexOf(String(q)); if (j >= 0) { used.splice(j, 1); continue } r.append(flat(q, () => { info = `${name(...q)} · worth ${C.worth(...q)} gold`; if (T.mia.c.length >= MAXC) return tell(`${MAXC} cards at most`); put(() => T.mia.c.push(q)) }, 52)) }
      if (!r.firstChild) r.append(el('span', 'dim', 'No cards yet: every kill leaves one.'))
    } return r
  }
  let clock, go
  function build() { clock = el('b', 'clock'); go = button('Confirm', confirm, true); go.classList.add('conf'); header(clock, go); draw() }
  function draw() {
    if (!T) return; const b = T.b, y = b.querySelector('.mine')?.scrollTop || 0, side = (t, o, mine, ok) => { const d = el('div', 'side2' + (ok ? ' yes' : '')); skin(d, { hole: true }); d.append(el('h3', '', t), strip(o, mine), el('em', 'state', ok ? '✓ Confirmed' : ' ')); return d }
    const tabs = el('div', 'seg'); for (const [k, t] of [['things', 'Items'], ['gems', 'Gems & gold'], ['cards', 'Cards']]) { const q = button(t, () => { if (!T) return; touch(); tab = k; draw() }); q.setAttribute('aria-pressed', tab === k); tabs.append(q) }
    const two = el('div', 'twos'), low = el('div', 'low'), mine = el('div', 'mine'); two.append(side('You give', T.mia, true, !!T.okM), side('You get', T.sua, false, !!T.okS)); mine.append(things()); low.append(tabs, el('p', 'note', info || (T.seal ? 'Sealing the trade…' : T.okM ? `Waiting for ${T.n} to confirm` : T.okS ? `${T.n} agrees. Confirm if you do too` : 'Tap to add or take back. Both must confirm.')), mine)
    b.replaceChildren(two, low); mine.scrollTop = y; left_ = -1; ready = null; tick(); requestAnimationFrame(() => b.querySelectorAll('.skin').forEach(paint))
  }
  let left_ = -1, ready = null
  function tick() {
    if (!T) return; const s = Math.max(0, Math.ceil((T.fine - now()) / 1000)); if (s !== left_) { left_ = s; clock.textContent = `${s} s`; clock.classList.toggle('few', s < 6) }
    const r = !T.seal && !T.okM && T.wait < now(); if (r !== ready) { ready = r; go.disabled = !r; go.classList.toggle('no', !r) } if (T.fine < now()) end(T.seal && !T.io ? 'Weak line: it settles by itself in a moment' : 'Time ran out. Nothing changed hands')
  }

  // ---- Dono: un oggetto solo, decide chi dona. L'altro prende o lascia
  const given = new Map()
  function give(p, it) {
    const i = genuine(it); if (!i || !here(p.id)) return say('They are gone', true); const t = nuovo(), q = t + '.d', b = { ...nulla(), i: [i] }; P.apri(q, { m: b, n: nulla(), k: W.cls(), nome: p.name, dono: i.n }); given.set(t, { q, id: p.id, till: now() + (TIME + 6) * 1000 })
    if (send({ k: 'don', t, w: P.pegno(q), b }, p.id)) say(`You hold it out to ${p.name}`, true); else { P.ritira(q); given.delete(t) }
  }
  function gift(p, d) {
    const b = pulisci(d.b, C.valid), q = d.t + '.d', no = () => send({ k: 'via', t: d.t }, p.id); if (!b || b.i.length !== 1 || b.o || b.c.length || Object.keys(b.g).length || typeof d.w !== 'string' || d.w.length > 40 || W.muted(p) || !calm(p.id, 'don', 1500)) return; const [it] = b.i
    Q.ask({ id: 'don' + d.t, t: `${p.name} offers you ${it.n}`, sub: line(it), icon: icon(it), s: TIME, end: no, b: [['Take', () => { P.impegna(q, d.w, { m: nulla(), n: b, k: W.cls(), nome: p.name, dono: it.n }, p.id) }, true], ['No', no]] })
  }
  endings.push((q, how, e) => { if (!q.endsWith('.d')) return false; const mio = given.delete(q.split('.')[0]) || vuoto(e.n); if (how === 'si') { snd(true); say(mio ? `${e.nome} takes ${e.m.i[0]?.n || 'it'}` : `${e.n.i[0]?.n || 'It'} is yours, from ${e.nome}`, true, '#ffe08a') } else if (how === 'manca') say('That is no longer in your bag', true); else if (!mio) say('Too late: it is gone', true); return true })

  // Trovato qualcosa: se a un amico qui vicino serve più che a me, lo si propone. I suoi punti per posto arrivano col suo aspetto (pt)
  const gain = (it, p) => { const w = W.classes().find(c => c.id === p.cls)?.weapons, pt = p.gear?.pt, v = Array.isArray(pt) ? pt[SLOTS.indexOf(it.s)] : NaN; return !w || !Number.isFinite(v) || !usable(it, w) ? 0 : score(it) - v }
  hear('loot', ({ it }) => {
    if (!coop.on() || isGem(it) || T || !genuine(it)) return; const me = usable(it, W.weapons()) ? Math.max(0, score(it) - score(W.gear(W.cls()).eq[it.s])) : 0; let b = null, m = Math.max(3, me + 4); for (const p of coop.here()) if (p.on && !W.muted(p)) { const g = gain(it, p); if (g > m) { m = g; b = p } }
    if (!b || !calm('', 'loot', 4000)) return; const p = b, n = b.name, id = b.id; Q.ask({ id: 'loot', t: `${it.n} would help ${n} more`, sub: line(it), icon: icon(it), s: 12, b: [['Give', () => { const p = here(id); p ? give(p, it) : say(`${n} is gone`, true) }, true], ['Keep']] })
  })

  // ---- Toccare un amico vicino, o il suo nome nell'elenco della stanza
  const NEAR = 6, choices = p => [['Trade', () => invite(p), true], ...W.play ? [['Play cards', () => W.play(p)]] : []]
  function menu(p) { Q.ask({ id: 'mate', t: p.name, s: 8, b: [...choices(p), ['Close']] }) }
  let d0 = null; addEventListener('pointerdown', e => { d0 = W.mode() === 'play' && coop.here().length && !e.target.closest?.('button') ? { x: e.clientX, y: e.clientY, t: now(), id: e.pointerId } : null }, true)
  addEventListener('pointerup', e => {
    const d = d0; d0 = null; if (!d || e.pointerId !== d.id || now() - d.t > 350 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || W.mode() !== 'play') return; let b = null, m = 46
    for (const p of coop.here()) if (p.on && Math.hypot(p.x - W.hero.x, p.z - W.hero.z) < NEAR) { const [x, y] = W.scr(p.x, 1, p.z), q = Math.hypot(e.clientX - x, (e.clientY - y) * .8); if (q < m) { m = q; b = p } } if (b) menu(b)
  }, true)
  let tP = 0, tS = 0, tip = false
  function step() {
    Q.step(); tick(); const t = now(); if (t < tP) return; tP = t + 700; for (const [k, g] of given) if (g.till < t) { given.delete(k); P.ritira(g.q); say('No answer: you keep it', true) }
    if (t > tS) { tS = t + 3000; P.scadenze(); if (coop.on() && !coop.down()) P.domanda() }
    if (!tip && !libro().tip && W.mode() === 'play' && coop.here().some(p => p.on && Math.hypot(p.x - W.hero.x, p.z - W.hero.z) < 4)) { tip = true; libro().tip = 1; say('Tap a friend to trade', true, '#ffe08a') }
  }
  return { P, step, invite, give, choices, menu, here, endings, open: () => T && { t: T.t, mia: T.mia, sua: T.sua, okM: T.okM, okS: T.okS, left: (T.fine - now()) / 1000 }, send }
}
