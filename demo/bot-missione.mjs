// Gioca la prima missione con la tastiera vera (WASD, spazio, abilità, E) e coi tocchi sui pannelli
import { kit } from './bot-kit.mjs'
const { p, E, W, done } = await kit(+process.env.PORT || 9004), T0 = Date.now(), T = () => ((Date.now() - T0) / 1000 | 0) + 's'
await p.tap('#go'); await W(600); await E(l => { const F = window.__f = { n: 0, max: 0, over20: 0, over34: 0 }; let t = performance.now(); const f = q => { const d = q - t; t = q; if (__demo.state().mode === 'play') { F.n++; F.max = Math.max(F.max, d); if (d > 20) F.over20++; if (d > 34) F.over34++ } requestAnimationFrame(f) }; requestAnimationFrame(f); return __demo.setLook(l) }, +(process.argv[2] || 0)); const down = new Set()
const keys = async want => { for (const k of down) if (!want.has(k)) { await p.keyboard.up(k); down.delete(k) } for (const k of want) if (!down.has(k)) { await p.keyboard.down(k); down.add(k) } }
const info = () => E(() => { const D = __demo, h = D.hero, [a, t] = D.aim(), n = D.wd.nav(), s = D.state(); let to = null; if (t) { const [x, z] = n.trail(t.x, t.z); to = [x - h.x, z - h.z] } const at = [h.x, h.z]; let f = null, m = 9; for (const e of D.foes()) if (!e.dead) { const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < m) { m = d; f = [e.x - h.x, e.z - h.z, d] } } return { at, a: a.at, g: a.t, to, end: t && Math.hypot(t.x - h.x, t.z - h.z), f, w: D.where(), m: s.mode, hp: s.hp / s.mxh, sap: s.sap, guard: (q => { if (!q) return; if (Math.hypot(q.x - h.x, q.z - h.z) < 4) return [q.x - h.x, q.z - h.z]; const [x, z] = n.trail(q.x, q.z); return [x - h.x, z - h.z] })(D.foes().find(e => e.guard && !e.dead)), talk: !document.getElementById('act').hidden && document.getElementById('act').textContent.startsWith('Talk'), lv: D.mine().lv, boss: D.boss()?.hp, bossAt: D.boss() && [D.boss().x - h.x, D.boss().z - h.z], oro: D.ext.borsa?.oro | 0 } })
const dir = ([x, z]) => { const sx = (x - z), sy = (x + z), l = Math.hypot(sx, sy) || 1, s = new Set(); if (sx / l > .38) s.add('KeyD'); if (sx / l < -.38) s.add('KeyA'); if (sy / l > .38) s.add('KeyS'); if (sy / l < -.38) s.add('KeyW'); return s }
let side = 0, tick = 0, qui = [0, 0], quando = 0, giro = 0, via = new Set(); let last = '', deaths = 0, stuck = 0, px = 0
const tap = async t => { const b = p.locator('#tsheet button', { hasText: t }).first(); await b.tap(); await W(250) }
while (Date.now() - T0 < 420000) {
  const i = await info(); if (i.g !== last && !/: \d/.test(i.g)) { console.log(T(), i.g, 'lv', i.lv, 'oro', i.oro, JSON.stringify(i.w)); last = i.g }
  if (Date.now() - tick > 25000) { tick = Date.now(); console.log(T(), i.g, i.m, 'hp', i.hp.toFixed(2), 'lv', i.lv, 'oro', i.oro, 'boss', i.boss | 0, 'fine', i.end | 0, 'at', i.at.map(v => v.toFixed(1)).join(), 'verso', i.to && i.to.map(v => v.toFixed(1)).join(), 'guardia', i.guard && i.guard.map(v => v.toFixed(1)).join(), 'nemico', i.f && i.f.map(v => v.toFixed(1)).join(), 'tasti', [...down].join(), 'morti', deaths) }
  if (i.m === 'dead') { deaths++; await keys(new Set()); await W(1500); await p.tap('#rise'); await W(400); continue }
  if (i.w.town && i.a === 'guide' && i.talk) { await keys(new Set()); await p.keyboard.press('KeyE'); await W(400); if (/reward/.test(i.g)) { await tap('Take the reward'); const r = await E(() => ({ t: document.querySelector('#tsheet .line').textContent, bag: __demo.mine().bag.map(b => [b.n, b.r]), wins: __demo.quest.wins(__demo.CLS[0].id, 0), open: [0, 1, 2].map(l => __demo.quest.isOpen(__demo.CLS[0].id, l)) })); console.log(T(), 'PREMIO', JSON.stringify(r), 'morti', deaths); break } await tap('Accept'); await tap('On my way'); continue }
  if (i.hp < .4 && i.sap) await p.keyboard.press('KeyQ')
  const want = new Set(), fight = !i.w.town && i.f && i.f[2] < 7, go = i.to || (i.bossAt && i.a === null ? i.bossAt : null)
  if (fight) { want.add('Space'); if (Math.random() < .15) await p.keyboard.press(['Digit1', 'Digit2', 'Digit3'][Math.random() * 3 | 0]) }
  const roam = !i.w.zone && !i.w.town && !i.w.open && i.guard && i.end < 22
  if (fight && i.f[2] < 2.6) dir([-i.f[0] + i.f[1] * .9, -i.f[1] - i.f[0] * .9]).forEach(k => want.add(k))
  else if (!fight && roam) dir(i.guard).forEach(k => want.add(k))
  else if (!fight || !roam) if (go && !(i.a === null && i.bossAt && Math.hypot(...i.bossAt) < 4)) dir(go).forEach(k => want.add(k))
  { const q = i.at[0] + i.at[1] * 3; if (Math.abs(q - px) < .02 && [...want].some(k => k !== 'Space')) stuck++; else if (stuck < 9) stuck = Math.max(0, stuck - 1); px = q; if (stuck > 8) { stuck++; for (const k of ["KeyW", "KeyA", "KeyS", "KeyD"]) want.delete(k); want.add(["KeyA", "KeyD", "KeyW", "KeyS"][side]); if (stuck > 16) { stuck = 0; side = (side + 1) % 4 } } }
  // Fermo da tre secondi contro qualcosa: gira al largo per un po', in una direzione a caso
  if (fight || Math.hypot(i.at[0] - qui[0], i.at[1] - qui[1]) > 2) { qui = i.at; quando = Date.now() } else if (Date.now() - quando > 3000) { quando = Date.now(); giro = Date.now() + 700 + Math.random() * 900; const a = Math.random() * 6.28; via = dir([Math.cos(a), Math.sin(a)]) }
  if (Date.now() < giro) { for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) want.delete(k); via.forEach(k => want.add(k)) }
  await keys(want); await W(70)
}
await keys(new Set()); console.log(await E(() => JSON.stringify([__demo.wd.cost, __demo.wd.size(), window.__f])))
console.log(T(), 'fine', JSON.stringify(await info())); await done()
