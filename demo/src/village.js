// Gli abitanti del villaggio e il loro pannello: chi parla, cosa dice, cosa si può fare da ognuno.
// Le carte e gli assistenti arrivano da altri file: si registrano in services (openTrade, openDuel, openHeal) e qui compare il loro pulsante.
import { gold, earn } from './gold.js'
import { INFO } from './lands.js'
import { RAR, SLOTN, STAT } from './items.js'
import { RIVALS } from './cards.js'
import { GEMS, KINDS, count } from './gems.js'
import * as shop from './shop.js'
import * as quest from './quest.js'
export const services = {}
// ================= Corpi: stessa ricetta delle bestie (beasts.js). La sagoma dice il mestiere anche da lontano
const legs = b => b.pair(q => { const g = q > 0 ? 'gS' : 'gD'; b.box(g, 'd', [.13 * q, .3, 0], [.2, .56, .22]).box(g, 'e', [.13 * q, .07, .05], [.22, .14, .34]) }), eyes = (b, y, z) => b.pair(q => b.box('testa', 'e', [.07 * q, y, z], [.05, .05, .03]))
export const FOLK = {
  fabbra: {                                                              // fucina: spalle larghe, grembiule di cuoio, maglio più grande della testa
    n: 'Ingva', job: 'Forge', rig: 'bipede', o: { hip: .58, sh: 1.28, sw: .42, lx: .15, hd: 1.42, el: .92, cast: 'lancio' }, tall: 2.05,
    pal: { a: [0x7a4030, 'cloth'], b: [0x4f3224, 'leather'], c: [0xc98a62, 'skin'], d: [0x3b3036, 'robe'], e: [0x231a1c, 'hair'], f: [0x8a8f98, 'metal'], g: [0xff9a3e, 'e_eye'], h: [0x7a4c30, 'wood'] },
    parts(b) { b.box('corpo', 'a', [0, .98, 0], [.72, .74, .44], { taper: 1.2 }).box('corpo', 'b', [0, .8, .2], [.56, .92, .1]).box('testa', 'c', [0, 1.62, .02], [.34, .36, .34]).box('testa', 'a', [0, 1.79, -.03], [.4, .14, .42]).ball('testa', 'e', [0, 1.6, -.22], [.16, .22, .14]); eyes(b, 1.64, .2); legs(b); b.pair(q => b.box(q > 0 ? 'bS' : 'bD', 'c', [.46 * q, 1.1, 0], [.22, .46, .24]).box(q > 0 ? 'aS' : 'aD', 'b', [.47 * q, .76, 0], [.26, .4, .28])).box('aD', 'h', [-.47, .56, .5], [.08, .08, 1.1]).box('aD', 'f', [-.47, .56, 1.02], [.34, .52, .32]).box('aD', 'g', [-.47, .56, 1.2], [.2, .3, .04]) },
    says: ['Bring me iron and coin, in that order.', 'Dull edges bury good people.', 'Two poor blades make one honest one.'], says0: 'The fire is up. What needs mending?'
  },
  erborista: {                                                           // pozioni: cappello largo a punta, veste a campana, fiala accesa
    n: 'Pell', job: 'Remedies', rig: 'fluttuante', o: { h: .7, sh: 1.24, sw: .24, hd: 1.42 }, tall: 2.6,
    pal: { a: [0x3f5a48, 'gown'], b: [0x2c3f38, 'robe'], c: [0xd8b08a, 'skin'], d: [0xd8a83c, 'gold'], e: [0x231a1c, 'hair'], g: [0xff6a78, 'e_magic'] },
    parts(b) { b.tube('corpo', 'a', [[0, .02, 0], [0, .5, 0], [0, 1.05, 0], [0, 1.36, 0]], [.52, .36, .22, .24], 8).tube('corpo', 'd', [[0, .82, 0], [0, .92, 0]], [.3, .3], 8).box('testa', 'c', [0, 1.55, .02], [.28, .32, .28]).tube('testa', 'b', [[0, 1.7, 0], [0, 1.76, 0]], [.66, .62], 9).tube('testa', 'b', [[0, 1.74, 0], [.04, 2.1, -.05], [.2, 2.5, -.16]], [.3, .17, 0], 7).tube('testa', 'd', [[0, 1.76, 0], [0, 1.84, 0]], [.31, .29], 7); eyes(b, 1.56, .17); b.pair(q => b.tube(q > 0 ? 'bS' : 'bD', 'a', [[.24 * q, 1.26, 0], [.4 * q, 1, .22], [.34 * q, .96, .46]], [.1, .12, .15], 6)).ball('bD', 'g', [-.34, 1.08, .56], [.13, .15, .13]).tube('bD', 'd', [[-.34, 1.2, .56], [-.34, 1.34, .56]], [.05, .06], 6) },
    says: ['Red for blood, green for company.', 'Do not sniff that one.', 'Sap keeps. People do not.'], says0: 'Everything here is fresh. Mostly.'
  },
  carte: {                                                               // carte: basso e tondo, mantello a scacchi, un ventaglio di carte aperto
    n: 'Tam Quill', job: 'Cards', rig: 'bipede', o: { hip: .46, sh: 1.0, sw: .36, lx: .13, hd: 1.12, el: .72, cast: 'croce' }, tall: 1.85,
    pal: { a: [0xb03f34, 'tabard'], b: [0x3f6fa0, 'cloth'], c: [0xd8a078, 'skin'], d: [0x3b3036, 'robe'], e: [0x231a1c, 'hair'], f: [0xf0e2bc, 'bone'], g: [0xd8a83c, 'gold'] },
    parts(b) { b.ball('corpo', 'a', [0, .74, .02], [.46, .44, .42], { seg: 8 }).ball('corpo', 'b', [0, .98, -.1], [.42, .26, .38], { seg: 8 }).box('corpo', 'g', [0, .74, .42], [.16, .16, .06]).ball('testa', 'c', [0, 1.3, .02], [.2, .22, .2]).box('testa', 'e', [0, 1.24, .18], [.3, .05, .06]).tube('testa', 'b', [[0, 1.42, 0], [0, 1.58, 0], [.16, 1.72, 0]], [.26, .22, .1], 8).ball('testa', 'g', [.24, 1.72, 0], .07); eyes(b, 1.34, .2); legs(b); b.pair(q => b.tube(q > 0 ? 'bS' : 'bD', 'b', [[.36 * q, 1, 0], [.5 * q, .78, .16], [.4 * q, .74, .42]], [.11, .12, .09], 6)); for (let i = -2; i < 3; i++) b.box('bD', i % 2 ? 'a' : 'f', [-.4 + i * .12, 1.0 - Math.abs(i) * .04, .5 + i * .01], [.17, .34, .02], { rz: -i * .24 }) },
    says: ['Every beast fits on a card. Eventually.', 'I never cheat before noon.', 'That one is worth two of these.'], says0: 'Pull up a chair. Or stand, the chairs are cards.'
  },
  cura: {                                                                // assistenti: bastone ricurvo, cappuccio chiaro e un uccello sulla spalla
    n: 'Marn', job: 'Companions', rig: 'bipede', o: { hip: .6, sh: 1.22, sw: .26, lx: .12, hd: 1.38, el: .86, cast: 'lancio' }, tall: 2.1,
    pal: { a: [0x5f8a4c, 'cloth'], b: [0xd8ceb6, 'bone'], c: [0xa8704a, 'skin'], d: [0x4f3a2e, 'robe'], e: [0x231a1c, 'hair'], f: [0x7a4c30, 'wood'], g: [0xe8b04a, 'e_lamp'] },
    parts(b) { b.tube('corpo', 'a', [[0, .42, 0], [0, .8, 0], [0, 1.3, 0]], [.4, .3, .28], 7).tube('corpo', 'b', [[0, 1.2, 0], [0, 1.36, 0]], [.36, .2], 8).box('testa', 'c', [0, 1.52, .05], [.26, .3, .24]).ball('testa', 'b', [0, 1.57, -.04], [.25, .27, .24], { seg: 7 }); eyes(b, 1.53, .18); legs(b); b.pair(q => b.box(q > 0 ? 'bS' : 'bD', 'a', [.32 * q, 1.04, 0], [.17, .42, .2]).box(q > 0 ? 'aS' : 'aD', 'c', [.33 * q, .74, .02], [.13, .3, .14])).tube('aD', 'f', [[-.36, .02, .28], [-.36, 1.7, .28], [-.36, 1.98, .36], [-.36, 2.02, .56], [-.36, 1.86, .62]], [.04, .045, .04, .04, .03], 5).ball('corpo', 'b', [.32, 1.5, 0], [.12, .15, .2]).ball('corpo', 'b', [.32, 1.68, .1], .1).tube('corpo', 'g', [[.32, 1.68, .18], [.32, 1.66, .3]], [.04, 0], 4).fin('corpo', 'e', [[.32, 1.5, -.14], [.4, 1.42, -.42], [.24, 1.42, -.42]]) },
    says: ['Sit. Let me look at that leg.', 'The rare ones glow. You will know.', 'They only stay if you are kind.'], says0: 'Anyone with four legs is welcome here. You too.'
  },
  guida: {                                                               // missioni: alto, mantello lungo e lanterna in cima all'asta
    n: 'Wren', job: 'Errands', rig: 'bipede', o: { hip: .72, sh: 1.46, sw: .27, lx: .12, hd: 1.64, el: 1.06, cast: 'lancio' }, tall: 2.5,
    pal: { a: [0x3a4a66, 'gown'], b: [0x26304a, 'robe'], c: [0xc49a78, 'skin'], d: [0x3b3036, 'leather'], e: [0xd8d4cc, 'bone'], f: [0x7a4c30, 'wood'], g: [0xffc65a, 'e_lamp'], h: [0xc8963c, 'gold'] },
    parts(b) { b.tube('corpo', 'a', [[0, .2, -.04], [0, .8, -.02], [0, 1.5, 0]], [.42, .32, .28], 7).box('corpo', 'h', [0, 1.4, .24], [.12, .12, .05]).box('testa', 'c', [0, 1.78, .06], [.25, .3, .22]).tube('testa', 'b', [[0, 1.56, -.02], [0, 1.82, -.04], [0, 2.06, -.12]], [.32, .27, .02], 7).box('testa', 'e', [0, 1.66, .18], [.2, .16, .08]); b.pair(q => b.box('testa', 'd', [.06 * q, 1.82, .18], [.04, .05, .03])); legs(b); b.pair(q => b.box(q > 0 ? 'bS' : 'bD', 'b', [.34 * q, 1.26, 0], [.18, .48, .22]).box(q > 0 ? 'aS' : 'aD', 'c', [.36 * q, .94, .02], [.12, .3, .13])).tube('aS', 'f', [[.42, .02, .26], [.42, 2.3, .26], [.42, 2.4, .5]], [.04, .04, .03], 5).ball('aS', 'g', [.42, 2.18, .5], [.11, .15, .11]).box('aS', 'h', [.42, 2.36, .5], [.2, .06, .2]) },
    says: ['Five roads. Only one of them is safe, and it leads here.', 'Mind the bell. If it rings, run.', 'I keep the board. Someone has to read it.'], says0: ''
  }
}
export const ORDER = Object.keys(FOLK)

// ================= Pannello. G = { el, skin, paint, onTap, iconEl, iconOf, say, snd, id, weapons, gear, pack, sap, setSap, run, gain, lay, heal, changed, close }
export function townPanel(box, G) {
  const { el, skin, onTap } = G; let who = null, tab = 'up', pickA = null, note = ''
  const btn = (t, f, { hot, off, sub } = {}) => { const b = el('button', 'tb' + (off ? ' off' : '')); b.append(el('span', '', t)); if (sub) b.append(el('em', '', sub)); skin(b, hot ? { hot: true, fill: 0x7a2a1c } : {}); if (off) b.setAttribute('aria-disabled', true); onTap(b, f); return b }
  const coin = n => { const s = el('em', 'coin' + (gold() < n ? ' dn' : '')); s.append(G.iconEl('coin', 16), n.toLocaleString('en')); return s }
  const priced = (t, n, f, o) => { const b = btn(t, f, { ...o, off: o?.off || gold() < n }); b.append(coin(n)); return b }
  const stone = (k, n, short) => { const s = el('em', 'coin' + (short ? ' dn' : '')); s.append(G.iconEl(GEMS[k].n, 20), String(n)); s.setAttribute('aria-label', `${n} ${GEMS[k].n}`); return s }
  const billed = (t, c, f) => { const r = shop.affords(G.bag(), c), b = btn(t, f, { off: r !== 'ok' }); b.append(coin(c.gold)); for (const [k, n] of Object.entries(c.gems)) b.append(stone(k, n, count(G.bag(), k) < n)); return b }
  const gemRow = () => { const r = el('div', 'stones'); for (const k of KINDS) r.append(stone(k, count(G.bag(), k))); return r }
  const poor = why => { note = why === 'gem' ? 'Not enough gems. Bosses and champions drop them, and broken gear gives some back.' : 'Not enough gold. Beasts carry some, bosses carry more.'; G.snd(140, .18, 'square', .05, 90); draw() }
  const ok = t => { note = t; G.snd(520, .16, 'triangle', .07, 780); G.changed(); draw() }
  const stats = it => Object.entries(it.st).map(([k, v]) => `${v > 0 ? '+' : ''}${v}${STAT[k][1]} ${STAT[k][0]}`).join(' · ')
  const grows = (it, st) => Object.keys(st).map(k => `${it.st[k] === st[k] ? '' : `${it.st[k] || 0} → `}${st[k]}${STAT[k][1]} ${STAT[k][0]}`).join(' · ')
  const itemRow = (it, right, sub) => { const r = el('div', 'rk'), t = el('span'), b = el('b', '', shop.itemName(it)); b.style.color = RAR[it.r][1]; t.append(b, el('em', 'kind', sub || `${RAR[it.r][0]} · ${SLOTN[it.s]}${G.pack.worn(it) ? ' · worn' : ''}`)); r.append(G.iconEl(G.iconOf(it), 40), t); if (right) r.append(right); return r }
  const PAGES = {
    fabbra(B) {
      const row = el('div', 'tabs'); for (const [k, n] of [['up', 'Improve'], ['set', 'Gems'], ['melt', 'Fuse'], ['arms', 'Arms']]) { const b = btn(n, () => { tab = k; pickA = null; note = ''; draw() }, { hot: tab === k }); b.setAttribute('aria-pressed', tab === k); row.append(b) } B.append(row, gemRow())
      if (tab === 'arms') { const id = G.id(), l = shop.wares(id, G.weapons(), quest.world(id).wins.reduce((a, q) => a + q, 0)); B.append(el('p', 'kind', l.length ? 'For gold and stones. New pieces come in whenever a road gets safer.' : 'All sold. Clear a road and the carts will bring more.')); l.forEach((it, i) => B.append(itemRow(it, billed('Buy', shop.wareCost(it), () => { const r = shop.buyWare(G.bag(), l, i); if (typeof r === 'string') return poor(r); G.give(r); ok(`${r.n} is yours.`) }), stats(it)))); return }
      const all = G.pack.items(); if (!all.length) return B.append(el('p', 'kind', 'You carry nothing to work on. Come back with something bent.'))
      if (tab === 'up') { B.append(el('p', 'kind', 'Each step makes a piece stronger, up to +5.')); for (const it of all) { const c = shop.upCost(it), up = (it.up || 0) + 1; B.append(itemRow(it, c ? billed('+1', c, () => { const r = shop.upgrade(G.bag(), it); r === 'ok' ? (G.sparks(), ok(`${shop.itemName(it)} is ready.`)) : poor(r) }) : el('b', 'kind', 'Finished'), c ? grows(it, shop.forged(it, up)) : stats(it))) } return }
      if (tab === 'set') {
        if (!pickA) { B.append(el('p', 'kind', 'Each piece holds one gem. A new one takes the place of the old.')); for (const it of all) B.append(itemRow(it, btn('Choose', () => { pickA = it; note = ''; draw() }), it.g ? `${GEMS[it.g].n} set · ${stats(it)}` : stats(it))); return }
        B.append(itemRow(pickA, btn('Undo', () => { pickA = null; note = ''; draw() }), pickA.g ? `${GEMS[pickA.g].n} set` : 'No gem set'))
        for (const k of KINDS) { const q = GEMS[k], r = el('div', 'rk'), t = el('span'); t.append(el('b', '', q.n), el('em', 'kind', `+${shop.gemGift(k, pickA.r)}${STAT[q.st][1]} ${STAT[q.st][0]}`)); r.append(G.iconEl(q.n, 40), t, pickA.g === k ? el('b', 'kind', 'Set') : billed('Set', shop.setCost(pickA, k), () => { const a = pickA, w = shop.setGem(G.bag(), a, k); w === 'ok' ? (G.sparks(), ok(`${q.n} set in ${a.n}.`)) : poor(w) })); B.append(r) } return
      }
      B.append(el('p', 'kind', pickA ? `Now the second ${RAR[pickA.r][0].toLowerCase()} item. You get one ${RAR[pickA.r + 1][0].toLowerCase()} ${SLOTN[pickA.s].toLowerCase()} item.` : 'Pick the first item. Both must be of the same rarity: the result is one step rarer and keeps the first one’s slot.'))
      if (pickA) B.append(itemRow(pickA, btn('Undo', () => { pickA = null; note = ''; draw() })))
      const list = all.filter(it => pickA ? shop.canFuse(pickA, it) : it.r < 4 && all.some(q => shop.canFuse(it, q))); if (!list.length) B.append(el('p', 'kind', pickA ? 'Nothing else of that rarity.' : 'You need two items of the same rarity.'))
      for (const it of list) B.append(itemRow(it, pickA ? priced('Fuse', shop.meltCost(it.r), () => { const a = pickA, r = shop.fuse(a, it, G.weapons(), G.land()); if (typeof r === 'string') return poor(r); G.pack.remove(a); G.pack.remove(it); pickA = null; G.give(r); G.sparks(); ok(`The fire gives back ${r.n}.`) }) : btn('Choose', () => { pickA = it; note = ''; draw() })))
    },
    erborista(B) { for (const g of shop.GOODS) { const n = G.stock(g.id), full = n >= g.max, r = el('div', 'rk'), t = el('span'); t.append(el('b', '', `${g.n} · ${n}/${g.max}`), el('em', 'kind', g.d)); r.append(G.iconEl(g.icon, 40), t, full ? el('b', 'kind', 'Full') : priced('Buy', g.price, () => { const q = shop.buy(g.id, G.stock(g.id)); q === 'ok' ? (G.stockUp(g.id), ok(`${g.n}, wrapped twice.`)) : q === 'full' ? ok('You cannot carry more of that.') : poor() })); B.append(r) } },
    carte(B) {
      const s = services, row = (t, d, b) => { const r = el('div', 'rk'), c = el('span'); c.append(el('b', '', t), el('em', 'kind', d)); r.append(c, b); B.append(r) }, go = f => () => { G.close(); f() }
      if (!s.openTrade && !s.openDuel) return B.append(el('p', 'kind', 'The deck is still drying. Bring me names and faces: every beast you put down will have its card.'))
      if (s.openTrade) row('Swap cards', 'New offers every day.', btn('Trade', go(() => s.openTrade({ id: 'quill', n: f_().n, lv: 2 })), { hot: true }))
      if (s.openDuel) for (const r of Object.values(RIVALS)) row(`Three Wells with ${r.n}`, ['', 'Plays for fun, mostly.', 'Knows the odds.', 'Has never been seen to lose.'][r.lv], btn('Play', go(() => s.openDuel(r.id))))
    },
    cura(B) { if (services.openHeal) B.append(btn('Look after my companions', () => { G.close(); services.openHeal('cura') }, { hot: true })); else B.append(el('p', 'kind', 'You walk alone, for now. Out there, in the far corners, a few of them are waiting for someone.')); B.append(btn('Rest by the fire', () => { G.heal(); ok('You feel whole again.') }, { sub: 'Free' })) },
    guida(B) {
      const id = G.id(), s = quest.quests(id), q = s.q
      if (q?.won) { const p = quest.pay(q.land, s.done[q.land]); B.append(el('h2', '', quest.title(q.land, s.done[q.land])), el('p', '', quest.thanks(q.land)), el('p', 'kind', `Reward: ${quest.promise(q.land, s.done[q.land])}, ${p.xp} experience`), btn('Take the reward', () => { const r = quest.claim(id, G.weapons()); if (!r) return; earn(r.gold); G.gems(r.k, r.gems); G.give(r.it); G.gain(r.xp); ok(`${r.it.n} is yours, with ${r.gold} gold and ${r.gems} × ${GEMS[r.k].n}.`) }, { hot: true })); return }
      if (q) { B.append(el('h2', '', quest.title(q.land, s.done[q.land])), el('p', '', quest.plea(q.land, s.done[q.land])), el('p', 'kind', `${INFO[q.land].dir} road, ${INFO[q.land].n}. Reward: ${quest.promise(q.land, s.done[q.land])}`), btn('On my way', G.close, { hot: true }), btn('Set this errand aside', () => { quest.leave(id); note = ''; draw() })); return }
      INFO.forEach((I, l) => { const open = quest.isOpen(id, l), n = s.done[l], r = el('div', 'rk'), t = el('span'); t.append(el('b', '', open ? quest.title(l, n) : I.n), el('em', 'kind', open ? `${I.dir}, ${I.n}${n || quest.wins(id, l) ? ` · threat ${quest.hard(id, l) + 1}` : ''}. ${quest.promise(l, n)}` : quest.lockText(l))); r.append(t); if (open) r.append(btn('Accept', () => { quest.accept(id, l); ok(quest.plea(l, n)) }, { hot: true })); B.append(r) })
    }
  }
  const f_ = () => FOLK[who]
  function draw() {
    const f = FOLK[who], y = box.querySelector('.tbody')?.scrollTop || 0; box.replaceChildren(); const hd = el('div', 'hd'), g = el('em', 'purse'), x = btn('Leave', G.close); g.append(G.iconEl('coin', 24), gold().toLocaleString('en')); hd.append(el('h2', '', `${f.n} · ${f.job}`), g, x)
    const B = el('div', 'tbody'), l = el('p', 'line', note || (who === 'guida' ? quest.quests(G.id()).done.some(v => v) ? 'Back in one piece. Good. The board is never empty.' : 'You are new. Good, the old ones stopped coming back.' : f.says0)); l.setAttribute('role', 'status'); box.append(hd, l, B); PAGES[who](B); G.paint(box); B.scrollTop = y
  }
  return { open(k) { who = k; tab = 'up'; pickA = null; note = ''; draw() }, draw, who: () => who }
}
