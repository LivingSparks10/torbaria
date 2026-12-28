// Tavolo di Three Wells e banco degli scambi, sulla pagina di grimoire.js. Le regole stanno in duel.js e cards.js, qui solo ciò che si vede e si tocca.
import { emit } from './bus.js'
import { onTap, screenSize } from './screen.js'
import { skin, paint } from './ui.js'
import * as C from './cards.js'
import * as D from './duel.js'
import { host, el, button, card, page, header, close, onSize, name } from './grimoire.js'
const { BY, SIGNS } = C, VERB = ['blunts', 'catches', 'wears down'], STAKES = [0, 5, 20, 50, 100]
const who = npc => typeof npc === 'object' && npc ? { lv: 1, ...npc, id: npc.id || npc.n } : C.RIVALS[npc] || { id: String(npc), n: String(npc), lv: 1 }
let table = null   // partita in corso
// La pagina si ridisegna a ogni mossa: si lascia il tavolo solo se non è la partita stessa a ridisegnarsi
const bye = () => { if (table?.keep) { table.keep = false; return } clearTimeout(table?.timer); table = null; emit('cards', { on: false }) }

// ---- Prima della partita: regole, mazzo e posta
export function openDuel(npc = 'wick', opt = {}) {
  const foe = who(npc), b = page(`Three Wells · ${foe.n}`, 'duel', { done: bye }); if (!b) return false; emit('cards', { on: true }); table = { foe, opt }; if (opt.net) return begin(0)
  const all = C.collection().sort((a, q) => C.weight(...q) - C.weight(...a)), pick = new Set(all.slice(0, C.DECK)), max = Math.min(C.gold(), C.left(foe.id, foe.lv)); let stake = opt.stake ?? 0; if (stake > max) stake = 0
  const rules = el('ol', 'rules'); for (const t of ['Lay cards into three wells, three a side. After the first card, each side lays two in a row.', 'Stone blunts Claw, Claw catches Wisp, Wisp wears down Stone. If the last card laid against you there is beaten, it sinks to half its weight.', 'The heavier side holds the well; an even one goes to whoever opened. Hold two wells to win.']) rules.append(el('li', '', t))
  const seg = el('div', 'seg'), bs = STAKES.map(n => { const q = button(n ? String(n) : 'No gold', () => { stake = n; bs.forEach((x, i) => { x.setAttribute('aria-pressed', STAKES[i] === n); paint(x) }) }); q.disabled = n > max; q.classList.toggle('no', n > max); q.setAttribute('aria-pressed', n === stake); seg.append(q); return q })
  const go = button('Play', () => { opt.stake = stake; begin(stake, [...pick]) }, true); go.id = 'dgo'
  const n = el('h3'), row = el('div', 'row'), tell = () => { const m = C.DECK - pick.size; n.textContent = `Your nine${m ? ` · ${m} lent by the village` : ''}` }; tell()
  for (const q of all.slice(0, 40)) { const e = el('button', 'pick'); e.setAttribute('aria-pressed', pick.has(q)); e.append(card(...q, 52)); onTap(e, () => { if (pick.has(q)) pick.delete(q); else if (pick.size < C.DECK) pick.add(q); else return host().say('Nine cards at most: tap one to leave it out', true); e.setAttribute('aria-pressed', pick.has(q)); tell() }); row.append(e) }
  const bar = el('div', 'bar'); bar.append(el('span', '', `Stake · you have ${C.gold()} gold`), seg, go); b.append(rules, bar, el('p', 'dim', `${foe.n} can lose ${C.left(foe.id, foe.lv)} more gold today.`), n, row); return true
}

// ---- Partita. net: { seed, decks, first, me, send([carta, pozzo]) }: due telefoni con lo stesso seme, ognuno manda le sue mosse e passa
// quelle dell'altro a move. digest dice se le due partite sono uguali. In rete niente posta: l'oro in palio lo deve tenere il server
function begin(stake, list) {
  const T = table, { foe, opt } = T, net = opt.net, seed = net?.seed ?? opt.seed ?? Math.random() * 2 ** 31 | 0, me = net?.me ?? 0, mine = net ? null : C.deck(list, seed)
  Object.assign(T, { me, stake: net ? 0 : stake, seed, sel: -1, last: null, asked: false, ended: false, wait: opt.fast ? 0 : 850, st: D.newDuel(net || { seed, decks: [mine, C.rivalDeck(foe.lv, seed ^ 0x5bd1, mine)], first: opt.first ?? (seed >> 3 & 1) }) })
  T.api = { move: (h, w) => T === table && T.st.turn !== me && D.legal(T.st, h, w) && (lay(h, w), true), digest: () => D.digest(T.st), state: () => T.st }
  T.note = T.st.turn === me ? 'You open. Pick a card, then a well.' : `${foe.n} opens.`; show(); turn(); return T.api
}
function lay(h, w) {
  const T = table, r = D.play(T.st, h, w); if (!r) return; const mine = r.me === T.me, n = BY[r.card.id].n, s = host().snd; T.sel = -1; T.last = r.card; T.asked = false
  T.note = r.sunk ? `${n} ${VERB[r.card.s]} ${BY[r.sunk.id].n}: ${r.sunk.w} becomes ${D.heft(r.sunk)}.` : mine ? `You lay ${n}.` : `${T.foe.n} lays ${n}.`
  s(mine ? 260 : 200, .14, 'triangle', .08, mine ? 180 : 130); if (r.sunk) s(140, .45, 'sine', .1, 50); if (mine) T.opt.net?.send?.([h, w]); show(); turn()
}
function turn() {
  const T = table; if (!T) return; clearTimeout(T.timer); if (T.st.over) T.timer = setTimeout(() => T === table && end(), T.wait)
  else if (T.st.turn !== T.me && !T.opt.net) T.timer = setTimeout(() => T === table && lay(...D.think(T.st, T.foe.lv, T.seed)), T.wait * 1.2)
}
function show() {
  const T = table, st = T.st, me = T.me, my = !st.over && st.turn === me, say = t => { T.note = t; show() }; T.keep = true
  const b = page(`Three Wells · ${T.foe.n}`, 'duel play', { label: st.over ? 'Leave' : 'Give up', done: bye, onBack: () => { if (st.over || T.asked) { if (!T.ended) settle(st.win === me); close() } else { T.asked = true; say(`Tap Give up again to leave${T.stake ? ' and lose the stake' : ''}.`) } } })
  const { w: SW, h: SH } = screenSize(), wide = SW > SH, cs = getComputedStyle(b.parentNode), px = k => parseFloat(cs[k]) || 0, W = SW - px('paddingLeft') - px('paddingRight'), B = SH - px('paddingTop') - px('paddingBottom'); b.parentNode.classList.add(wide ? 'wide' : 'tall')
  const hw = wide ? Math.max(48, Math.min(76, (B - 90) * .3 / 1.4)) : Math.min(84, (W - 24) / 4), cw = Math.floor(wide ? Math.min((B - 138 - hw * 1.4) / 2.8, (W - 40) / 9 - 8) : Math.min(50, (W - 110) / 6, (B - hw * 1.4 - 190) / 4.2))
  header(el('span', 'dim', `${T.stake ? `Stake ${T.stake} gold · ` : ''}They hold ${st.hands[1 - me].length + st.piles[1 - me].length} cards`))
  const wells = el('div', 'wells'), held = my && T.sel >= 0 ? st.hands[me][T.sel] : null
  st.wells.forEach((q, i) => {
    const w = el('button', 'well'), can = my && q[me].length < D.SIDE, prey = held && can ? D.prey(st, held, i) : null, a = D.sum(q[me]), z = D.sum(q[1 - me]), na = held && can ? a + held.w : a, nz = prey ? z - prey.w + Math.ceil(prey.w / 2) : z
    const side = p => { const s = el('div', 'side'); for (let k = 0; k < D.SIDE; k++) { const c = q[p][k]; if (!c) { const v = el('span', 'slot'); v.style.width = cw + 'px'; v.style.height = cw * 1.4 + 'px'; s.append(v); continue } const e = card(c.id, c.c, cw, { heft: D.heft(c) }); if (c.sunk) e.classList.add('sunk'); if (c === prey) e.classList.add('prey'); if (T.last === c) e.classList.add('laid'); s.append(e) } return s }
    const mid = el('div', 'mid'), num = (t, v, n, lead) => { const b = el('b', (n < v ? 'less' : n > v ? 'more' : '') + (lead ? ' lead' : '')); b.append(el('small', '', t), n !== v ? ` ${v}→${n}` : ` ${v}`); return b }; mid.append(num('They', z, nz, z > a), num('You', a, na, a > z))   // il rombo segna chi tiene il pozzo adesso
    skin(w, { hole: true, hot: !!held && can, seed: i }); w.setAttribute('aria-label', `Well ${i + 1}: theirs ${z}, yours ${a}`); w.append(side(1 - me), mid, side(me)); wells.append(w)
    onTap(w, () => { if (!my) return; if (T.sel < 0) return say('Pick a card first.'); if (!can) return say('Your side of that well is full.'); lay(T.sel, i) })
  })
  const note = el('p', 'note', T.note), hand = el('div', 'hand' + (my ? '' : ' off')); note.setAttribute('role', 'status')
  st.hands[me].forEach((c, i) => { const e = el('button', 'pick'); e.setAttribute('aria-pressed', i === T.sel); e.append(card(c.id, c.c, hw)); onTap(e, () => { if (!my) return; T.sel = T.sel === i ? -1 : i; T.asked = false; say(T.sel < 0 ? 'Pick a card, then a well.' : `${BY[c.id].n}: ${SIGNS[c.s]} ${VERB[c.s]} ${SIGNS[(c.s + 1) % 3]}. Now tap a well.`) }); hand.append(e) })
  T.last = null; b.append(wells, note, hand); onSize(() => { show(); if (T.ended) end() })
}
function settle(win) { const T = table; T.ended = true; if (!T.stake) return; const n = win ? T.stake : -Math.min(T.stake, C.gold()); C.pay(-n); C.won(T.foe.id, n); host().save() }
function end() {
  const T = table, r = D.score(T.st), win = r.win === T.me, s = host().snd, o = el('div', 'end'), k = el('div'), row = el('div', 'row')
  if (!T.ended) { settle(win); emit('duel', { win, foe: T.foe.id, stake: T.stake, net: !!T.opt.net }); if (win) { s(392, .5, 'triangle', .09, 588); s(588, .8, 'sine', .08, 1176) } else s(180, 1, 'sawtooth', .06, 60) }
  skin(k, {}); k.append(el('h2', '', win ? 'You hold the wells' : `${T.foe.n} holds the wells`), el('p', '', `Wells ${r.wells[T.me]} to ${r.wells[1 - T.me]} · weight ${r.tot[T.me]} to ${r.tot[1 - T.me]}`)); if (T.stake) k.append(el('p', 'hi', `You ${win ? 'win' : 'lose'} ${T.stake} gold`))
  if (!T.opt.net) row.append(button('Again', () => openDuel(T.foe, { ...T.opt, seed: undefined, first: undefined }), true)); row.append(button('Leave', close)); k.append(row); o.append(k); document.querySelector('#cards .bd').append(o)
}
export const duel = D
export const duelNow = () => table?.st ? { ...table.api, foe: table.foe, stake: table.stake, me: table.me, ended: table.ended } : null

// ---- Scambi col villaggio: le offerte cambiano a ogni alba
export function openTrade(npc = 'tansy') {
  const p = who(npc), b = page(`Trade · ${p.n}`, 'trade'); if (!b) return false; onSize(() => openTrade(npc)); header(el('span', 'dim', `${C.gold()} gold`)); const g = el('div', 'deals')
  C.offers(p.id).forEach((o, i) => {
    const [give, want, gold, done] = o, r = el('div', 'deal'), t = el('div', 'txt'), a = el('div', 'two'), coin = n => el('b', 'coin', `${n} gold`), ok = C.can(o), k = give ? C.cards(give[0]).length : 0; skin(r, { hole: true, seed: i })
    a.append(want ? card(...want, 62) : coin(gold), el('span', 'arrow', '→'), give ? card(...give, 62) : coin(-gold)); t.append(el('p', '', `You give ${want ? name(...want) : gold + ' gold'}.`), el('p', 'hi', `You get ${give ? name(...give) : -gold + ' gold'}.`)); if (give) t.append(el('p', 'dim', k ? `You already own ${k} of these.` : 'You have none of these.'))
    const q = button(done ? 'Done' : ok ? 'Trade' : want && !C.has(...want) ? 'Card gone' : gold > C.gold() ? 'Not enough gold' : 'No room', () => { if (!C.accept(p.id, i)) return; host().snd(420, .1, 'triangle', .06, 620); host().save(); openTrade(npc) }, ok); q.disabled = !ok; q.classList.toggle('no', !ok); t.append(q); r.append(a, t); g.append(r)
  })
  b.append(el('p', 'dim', 'New offers at every dawn.'), g); return true
}
