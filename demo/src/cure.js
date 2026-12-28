// Curare gli amici con le pozioni. Un tasto solo: quando un amico ferito è vicino, quello della pozione cambia e la dà a lui.
//   sorso    evento 'sorso' { n } all'amico: beve lui, sul suo telefono, e risponde { r: n, ok }. Se non ne aveva bisogno, se n'è andato o non risponde, la dose torna indietro
//   pioggia  ampolla rara (boss sempre, campioni ogni tanto), al massimo due: cura metà vita a tutti entro 7 m. Il suo tasto si vede solo quando se ne ha una. In store('cure')
// La cura a mana che resta accesa è Holy Aura del Bellringer (arts.js). Gli assistenti si dichiarano con Q.kin (roles.js): valgono come amici per tutte le cure.
import { on as hear, store } from './bus.js'
import { skin, paint, ui, mix } from './ui.js'
export const SIP = .38, RAINS = 2, NEAR = 5.5
const H = Math.hypot, ROSE = [1, .48, .53], LEAF = [.55, 1, .6], ASK = 12000, WAIT = 5000

export function tending(W) {
  const { coop, Q, hero, el, puff, snd, say } = W, $ = id => document.getElementById(id), given = new Map(), drunk = new Map(), bag = () => { const s = store('cure', { n: 0 }); s.n = Math.min(RAINS, Math.max(0, s.n | 0)); return s }
  let who = null, key = '', t = 0, uid = 0, seen = -1
  const word = el('b', '', ''), rain = el('button', 'bt'), left = el('em'); word.id = 'sapw'; word.hidden = true; rain.id = 'rain'; rain.hidden = true; rain.append(left); $('sapn').after(word, rain)
  skin(rain, () => ({ kind: 'disc', item: 'rain', k: .68, seed: 12, fill: mix(0x2f6a3c, ui.look.ui.field, .4) }))

  // Chi ha più bisogno: un amico vicino e sotto il 70%, messo peggio di me. Se ha chiesto aiuto ("Heal me") basta che gli manchi qualcosa
  function weakest() {
    const g = W.G(); if (!g.sap) return null; const me = g.hp / g.mxh; let b = null, m = 2
    const v = (o, hp, mx, asked) => { const f = hp / (mx || 1); if (H(o.x - hero.x, o.z - hero.z) < NEAR && f < (asked ? .95 : .7) && (asked || f < me - .08 && me > .3) && f - (asked ? 1 : 0) < m) { m = f - (asked ? 1 : 0); b = o } }
    for (const p of coop.here()) if (p.on && !(p.st & 2) && ![...given.values()].some(q => q.id === p.id)) v(p, p.hp, p.mxh, performance.now() - (p.asks ?? -1e9) < ASK)
    for (const o of Q.kinfolk()) v(o, o.hp, o.mx); return b
  }
  const label = o => o.name || o.n || 'friend'
  function show(o) {
    who = o; const k = o ? label(o) : ''; if (k === key) return; key = k; word.hidden = !o; word.textContent = o ? `Give ${k}` : ''; $('sap').classList.toggle('give', !!o); $('sap').setAttribute('aria-label', o ? `Give healing sap to ${k}` : 'Healing sap'); paint($('sap'))
  }
  const back = (n, why) => { const q = given.get(n); if (!q) return; given.delete(n); W.G().sap++; W.hud(); if (why) say(why(q.name), true) }
  // Il tasto della pozione: vero se l'ha data a qualcuno, altrimenti main.js la fa bere all'eroe
  function give() {
    const o = who, g = W.G(); if (!o || W.mode() !== 'play' || !g.sap) return false; const dx = o.x - hero.x, dz = o.z - hero.z
    if (o.id !== undefined && coop.here().includes(o)) { uid = uid % 1e6 + 1; if (!coop.NET.send('sorso', { n: uid }, o.id)) { say('Weak connection…', true); return true } given.set(uid, { id: o.id, name: label(o), t: performance.now() }); o.asks = undefined } else { o.hp = Math.min(o.mx, o.hp + o.mx * SIP); say(`${label(o)} drinks`, true, '#ff9aa4') }
    g.sap--; hero.yaw = Math.atan2(dx, dz); for (let i = 1; i < 9; i++) puff(hero.x + dx * i / 9, .9 + Math.sin(i / 9 * 3.14) * .8, hero.z + dz * i / 9, ROSE, 2, .2, 2.4, .25 + i * .05, .3, 0); snd(420, .22, 'sine', .07, 840); W.hud(); show(null); t = .3; return true
  }
  hear('net.sorso', ({ from, d }) => {
    if (!d || typeof d !== 'object') return; const now = performance.now()
    if (Number.isInteger(d.r)) { const q = given.get(d.r); if (!q || q.id !== from) return; if (d.ok === 1) { given.delete(d.r); say(`${q.name} drinks`, true, '#ff9aa4'); snd(660, .2, 'sine', .06, 990) } else back(d.r, n => `${n} did not need it`); return }
    const p = coop.here().find(p => p.id === from); if (!p || !Number.isInteger(d.n)) return; const l = drunk.get(from) || drunk.set(from, { n: 0, t: -1e9, ok: 0 }).get(from)
    if (l.n !== d.n) { const g = W.G(), m = W.mode(); l.n = d.n; l.ok = 0; if (now - l.t > 700 && m !== 'dead' && m !== 'menu' && g.hp > 0 && g.hp < g.mxh && H(p.x - hero.x, p.z - hero.z) < NEAR * 2) { l.t = now; l.ok = 1; Q.heal(g.mxh * SIP); puff(hero.x, .4, hero.z, ROSE, 18, 1.6, 2, .8, 3, 2); snd(330, .3, 'sine', .08, 660); say(`${p.name} gave you a potion`, true, '#ff9aa4'); W.hud() } }
    coop.NET.send('sorso', { r: d.n, ok: l.ok }, from)
  })
  hear('net.lost', ({ to, type }) => { if (type === 'sorso') for (const [n, q] of given) if (q.id === to) back(n, n => `${n} is gone, you keep the potion`) })
  hear('party', () => { for (const id of drunk.keys()) if (!coop.all().some(p => p.id === id)) drunk.delete(id) })

  // Ampolla di pioggia
  function pour() {
    const s = bag(), g = W.G(); if (W.mode() !== 'play' || !s.n) return; const hurt = o => o.hp < (o.mxh ?? o.mx) - 1 && H(o.x - hero.x, o.z - hero.z) < 7
    if (g.hp >= g.mxh - 1 && !coop.here().some(hurt) && !Q.kinfolk().some(hurt) && !Q.alive().some(hurt)) return say('Everyone here is well', true)
    s.n--; Q.mend(7, .5); W.ring(hero.x, hero.z, 7, 0xa8ffb0); for (let i = 0; i < 60; i++) { const a = i * 2.4, r = Math.sqrt(i / 60) * 6.6; puff(hero.x + Math.cos(a) * r, 2.6 + i % 5 * .3, hero.z + Math.sin(a) * r, LEAF, 1, .1, 2.2, .7, -4, 1) } snd(523, .8, 'sine', .09, 784); snd(1046, .9, 'triangle', .04, 523); count(); W.save()
  }
  function count() { const n = bag().n; if (n === seen) return; seen = n; rain.hidden = !n; left.textContent = n > 1 ? n : ''; rain.setAttribute('aria-label', 'Rain flask: heals everyone nearby'); if (n) paint(rain) }
  function step(dt) {
    if ((t -= dt) > 0) return; t = .12; count(); show(W.mode() === 'play' ? weakest() : null); const now = performance.now(); for (const [n, q] of given) if (now - q.t > WAIT) back(n)
  }
  return {
    give, pour, step, rain, who: () => who, full: () => bag().n >= RAINS, found() { bag().n++; say('Rain flask: heals everyone around you', true, '#a8ffb0'); count() },
    look: () => who ? { fill: 0x2f9a50, hot: true, on: true } : {}
  }
}
