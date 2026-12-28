// Rete delle abilità: solo dati e regole, niente grafica. Pagina: webui.js. Effetti in gioco: arts.js e roles.js. Spiegazione: docs/abilita.md
// Ogni classe ha tre rami (a b c, uno per abilità di partenza) e tre incroci (ab bc ca) con le abilità nuove, raggiungibili dai due rami accanto.
//   ramo:    1 grado · l r statistiche · 2 grado · x y varianti · m statistica · z segno (il nodo più grande)
//   incrocio: s statistica · k abilità nuova · v la sua variante · o statistica che chiude l'anello esterno
// Nel salvataggio: g.web nodi presi, in ordine d'acquisto · g.keys le tre abilità sui tasti · g.pts punti liberi, sempre ricavati dagli altri due
import { LVMAX, POINTS } from './growth.js'
export const COST = { rank: 1, stat: 1, twist: 2, art: 3, sign: 3 }
export const KINDN = { root: 'Root', rank: 'Rank', stat: 'Attribute', twist: 'Change', art: 'New skill', sign: 'Sign' }

// ---- Statistiche: nome, unità, valore di un nodo, segno. hp, mp e dmg sono percentuali del totale; heal cure date, pal vita e danno degli alleati
export const GIFT = {
  dmg: ['Keen Edge', '% damage', 6, 'M5 19 19 5M14 5h5v5M5 14l5 5'], hp: ['Deep Roots', '% life', 7, 'M12 20 4 11.500a4.700 4.700 0 0 1 8-5 4.700 4.700 0 0 1 8 5Z'], arm: ['Thick Bark', ' armor', 8, 'M5 5l7-2 7 2v7c0 5-4 8-7 9-3-1-7-4-7-9Z'],
  crit: ['Sharp Eye', '% crit chance', 4, 'M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6ZM12 11v2'], vel: ['Quick Hands', '% attack speed', 6, 'M4 7l6 5-6 5M12 7l6 5-6 5'], mp: ['Still Water', '% mana', 9, 'M12 3 6.500 12.500a6.300 6.300 0 1 0 11 0Z'],
  reg: ['Slow Spring', ' mana per second', 1, 'M12 3v9M8 8l4 4 4-4M4 17c3-3 5 3 8 0s5 3 8 0'], move: ['Light Step', '% move speed', 4, 'M7 4h5l1 8 6 4v3H7Z'], furto: ['Red Moss', ' life per kill', 2, 'M12 4v16M4 12h16'],
  rec: ['Short Breath', '% cooldown recovery', 6, 'M12 4a8 8 0 1 0 8 8M12 8v4l3 2'], heal: ['Warm Hands', '% healing given', 12, 'M8 20v-6H4v-4h4V4h6v6h6v4h-6v6Z'], pal: ['Long Leash', '% ally life and damage', 10, 'M7 21V9a5 5 0 0 1 10 0v12M10 10h.1M14 10h.1M7 16h10']
}
// ---- Le abilità: le prime tre si hanno da subito, le altre stanno negli incroci. c mana, cd ricarica
const DASH = 'm5 5 7 7-7 7M13 5l7 7-7 7', S = (id, n, d, c, cd, bg, ico, up) => ({ id, n, d, c, cd, bg, ico, up })
export const SKILLS = {
  falconiera: [
    S('multi', 'Multishot', 'five arrows at once', 14, 1.1, '#7a8b34', 'M12 21V5M9 8l3-4 3 4M10 20 4 9M4 13V9l4 1M14 20l6-11M20 13V9l-4 1', 'four more arrows'),
    S('rain', 'Rain of Arrows', 'covers an area for two seconds', 20, 4, '#96642a', 'M6 3v9M4 9l2 4 2-4M12 7v9M10 13l2 4 2-4M18 3v9M16 9l2 4 2-4M5 21h14', 'much wider and longer'),
    S('dash', 'Dash', 'quick burst, briefly untouchable', 8, .8, '#24686a', DASH, 'longer reach'),
    S('nail', 'Long Nail', 'one heavy arrow at a single target, six times your damage', 22, 3.5, '#8b3a2c', 'M4 20 20 4M13 4h7v7M4 20l1-6M4 20l6-1'),
    S('snare', 'Reed Snare', 'a trap at your feet: whoever steps in is held and takes 40% more', 14, 5, '#4a7a4c', 'M4 12a8 5 0 1 0 16 0 8 5 0 1 0-16 0M8 12l2-6M12 13V5M16 12l-2-6'),
    S('kite', 'Kite Whistle', 'a carrion kite hunts the strongest enemy for 14 seconds', 24, 12, '#6a4a86', 'M2 8c5-2 8 1 10 5 2-4 5-7 10-5-3 1-4 4-6 6l-4 5-4-5C6 12 5 9 2 8Z')],
  boscaiolo: [
    S('whirl', 'Whirlwind', 'spins and mows down anyone close', 13, 1.8, '#8b3a2c', 'M12 12a2 2 0 1 1 2 2 5 5 0 1 1 3-5 8 8 0 1 0-4 10', 'spins much longer'),
    S('cry', 'War Cry', 'stuns, then 35% more damage for 6 seconds', 11, 7, '#96642a', 'M4 10v4l5 1 7 5V4L9 9zM19 9c1 2 1 4 0 6', 'louder, and the rage lasts longer'),
    S('leap', 'Leap Attack', 'lands with a shockwave', 12, 2, '#24686a', 'M12 3v10M8 9l4 5 4-5M3 19l4-2 2 3 3-4 3 4 2-3 4 2', 'much wider shockwave'),
    S('rift', 'Split Ground', 'a crack runs forward: hurts and stuns everyone on it', 14, 3, '#6a523c', 'M3 5h7l-3 5 6 1-4 5 6 1-2 5M15 4h6M18 10h3'),
    S('bark', 'Barkhide', 'five seconds of half damage, and blows hurt whoever deals them', 15, 11, '#4a7a4c', 'M5 5l7-2 7 2v7c0 5-4 8-7 9-3-1-7-4-7-9ZM9 8v7M12 7v10M15 8v7'),
    S('axe', 'Homeward Axe', 'flies through everyone, then comes back', 12, 2.2, '#3f6fb0', 'M9 20 15 6M13 4c4-2 7 0 7 4l-6 1ZM4 13a8 8 0 0 1 4-8M4 5v0M8 5H4')],
  becchino: [
    S('raise', 'Raise the Fallen', 'two of the fallen rise and fight for you for 25 seconds, up to four', 22, 2.5, '#4a7a4c', 'M12 21v-9M12 12C8 12 6 9 6 5M12 12c4 0 6-3 6-7M6 8 3 6M18 8l3-2M7 21h10', 'two more allies, longer life'),
    S('souls', 'Seeking Spirits', 'three spirits that chase enemies', 13, .7, '#3f7f86', 'M7 9a3 3 0 1 0 .1 0M17 7a3 3 0 1 0 .1 0M12 16a3 3 0 1 0 .1 0', 'two more spirits'),
    S('curse', 'Curse', 'nearby enemies slow down and take 40% more', 15, 5, '#6a4a86', 'M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6ZM12 9v6', 'much wider and longer'),
    S('exhume', 'Dig Up the Worst', 'the strongest of the fallen rises, bigger than before, for 22 seconds', 30, 14, '#8b3a2c', 'M6 21V10a6 6 0 0 1 12 0v11M9 11h.1M15 11h.1M10 16h4M4 21h16M12 1v2'),
    S('ribs', 'Rib Dance', 'bones circle you for six seconds and cut whoever comes close', 16, 9, '#96642a', 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2'),
    S('meal', 'Hollow Meal', 'eats a fallen enemy, or an ally: heals you and bursts where it lay', 10, 4, '#24686a', 'M4 11h16c0 5-3 8-8 8s-8-3-8-8ZM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4')],
  campanaro: [
    S('nova', 'Holy Nova', 'wave of light that pushes back and stuns', 18, 2.4, '#96642a', 'M6 17c2-2 2-5 2-8a4 4 0 0 1 8 0c0 3 0 6 2 8zM10 20h4M3 6c-1 2-1 4 0 6M21 6c1 2 1 4 0 6', 'much wider wave'),
    S('aura', 'Holy Aura', 'for 8 seconds heals you and friends close by, shields you and burns enemies', 20, 9, '#3f6fb0', 'M12 3v18M6 9h12M5 5l2 2M19 5l-2 2M5 19l2-2M19 19l-2-2', 'much wider and longer'),
    S('charge', 'Charge', 'shield first, runs over anyone in the way', 10, 1.4, '#24686a', 'M9 4h9v8c0 4-4 7-4.500 8C13 19 9 16 9 12zM2 8h4M2 13h4', 'much longer charge'),
    S('mend', 'Mending Light', 'heals you and every ally within 6 m for a quarter of their life', 22, 6, '#4a7a4c', 'M9 20v-6H4v-5h5V4h6v5h5v5h-5v6Z'),
    S('vow', 'Stone Vow', 'every enemy near turns on you, and for five seconds you cannot fall', 18, 16, '#6a523c', 'M4 21h16M6 21V9l6-6 6 6v12M12 9v6M9 12h6'),
    S('bell', 'Struck Bell', 'a bell falls on an enemy: hard blow and a long stun', 20, 5, '#8b3a2c', 'M12 2v3M6 17c2-2 2-4 2-7a4 4 0 0 1 8 0c0 3 0 5 2 7ZM4 21h4M10 21h4M16 21h4')],
  fattucchiera: [
    S('fire', 'Fireball', 'explodes on contact', 16, .8, '#8b3a2c', 'M16 3.500a4.500 4.500 0 1 0 .1 0M11 10 3 18M13 14l-6 7M8 7l-5 5', 'much bigger blast'),
    S('frost', 'Frost Nova', 'ice all around: freezes, then slows', 20, 3.2, '#3f86a8', 'M12 2v20M3 7l18 10M21 7 3 17M9 4l3 3 3-3M9 20l3-3 3 3', 'much wider, freezes longer'),
    S('tele', 'Teleport', 'vanishes and reappears further ahead', 12, 1, '#6a4a86', 'M5 21V8a7 7 0 0 1 14 0v13M9 21c0-6 6-6 6-12M12 5h.1', 'much further away'),
    S('comet', 'Ember Fall', 'a burning rock lands where the enemy stands: wide and very hard', 28, 5, '#96642a', 'M14 14a5 5 0 1 0 .1 0M10 13 4 3M14 11 12 3M8 17 2 11'),
    S('hail', 'Hail Court', 'hail beats an area for four seconds and slows', 24, 7, '#3f6fb0', 'M5 9a4 4 0 0 1 4-5 5 5 0 0 1 9 2 3 3 0 0 1 0 5H6ZM7 15v1M12 15v1M17 15v1M9 20v1M14 20v1'),
    S('spark', 'Stray Lightning', 'jumps from one enemy to the next, six times', 14, 1.6, '#7a8b34', 'M3 4l6 4-3 3 7 2-2 4 9 4M17 4l3 3M20 12h1')]
}
// ---- Ruolo di ogni classe: un vantaggio che c'è sempre, senza punti (roles.js)
export const ROLES = {
  falconiera: ['Hunter', 'Each hit in a row on the same enemy does 8% more, up to 64%. Not within 3 m.'], boscaiolo: ['Brawler', '40% more damage within 3 m. A kill at that distance gives back 3% of your life.'],
  becchino: ['Summoner', 'One in five enemies that die near you gets up again on your side for 12 seconds.'], campanaro: ['Defender', 'Enemies you strike turn on you and leave your allies alone. Each enemy close to you takes 6% off the damage you suffer, up to 36%.'],
  fattucchiera: ['Artillery', '40% more damage to anything further than 4.5 m, and each of those hits gives back a little mana.']
}
// ---- Contenuto dei nodi. ramo: [statistiche l r m, variante x, variante y, segno z] · incrocio: [s, o, variante v]. Variante: [codice, nome, testo]
const NET = {
  falconiera: {
    a: ['dmg crit dmg', ['narrow', 'Tight Quiver', 'Multishot flies in a narrow beam: every arrow on one target, each a little weaker.'], ['barbs', 'Barbed Heads', 'Multishot arrows leave a wound that bleeds for three seconds.'], ['quarry', 'Marked Quarry', 'Your streak on one enemy grows twice as fast and reaches 120%.']],
    b: ['vel mp reg', ['swarm', 'Following Cloud', 'Rain of Arrows moves with the enemy it was called on.'], ['nailed', 'Nailed Down', 'Rain of Arrows slows, and its first volley stuns.'], ['ridge', 'High Ground', '25% more damage to anything further than 6 m.']],
    c: ['move hp crit', ['parting', 'Parting Shot', 'Dash ends with three arrows at the nearest enemy.'], ['second', 'Second Wind', 'Every kill makes Dash ready again.'], ['cold', 'Cold Blood', 'After four seconds without being hit, crits do half as much again.']],
    ab: ['dmg', 'crit', ['draw', 'Clean Kill', 'If Long Nail kills, it is ready at once and its mana comes back.']], bc: ['rec', 'vel', ['three', 'Three Snares', 'Reed Snare throws three traps in front of you.']], ca: ['hp', 'move', ['talons', 'Hooked Talons', 'The kite hits twice as hard and stuns.']],
    lay: [-90, .0012], more: ['a.m ca.v', 'b.2 ab.s']
  },
  boscaiolo: {
    a: ['hp vel dmg', ['undertow', 'Undertow', 'Whirlwind drags enemies towards you.'], ['harvest', 'Red Harvest', 'Whirlwind heals you for every enemy it cuts.'], ['price', 'Blood Price', 'The less life you have, the harder you hit: up to 50% more.']],
    b: ['arm hp furto', ['echo', 'Second Shout', 'War Cry comes back a second later, harder.'], ['chest', 'Bared Chest', 'War Cry gives you a shield worth a fifth of your life.'], ['crowd', 'Crowd Fury', '6% more damage for every enemy within 3.5 m, up to 48%.']],
    c: ['move dmg crit', ['after', 'Aftershock', 'Leap Attack sends out two more waves, each wider.'], ['hunt', 'Long Hunt', 'Leap Attack lands on the furthest enemy in reach and hits it twice as hard.'], ['refuse', 'Not Yet', 'Once a minute, a blow that would kill you leaves you standing.']],
    ab: ['dmg', 'hp', ['ember', 'Burning Crack', 'Split Ground keeps burning for three seconds.']], bc: ['arm', 'arm', ['splinter', 'Splinters', 'When Barkhide ends it bursts, harder for every blow it took.']], ca: ['vel', 'dmg', ['pair', 'Pair of Axes', 'Homeward Axe throws two, and they hit harder on the way back.']],
    lay: [90, 0], more: ['b.m bc.v', 'c.2 ca.s']
  },
  becchino: {
    a: ['pal hp pal', ['guard', 'Grave Guard', 'Those who rise have twice the life and draw enemies to themselves.'], ['breath', 'Last Breath', 'When an ally falls apart it bursts.'], ['open', 'Open Graves', 'Twice as many enemies rise by themselves, and they last twice as long.']],
    b: ['dmg mp reg', ['split', 'Split Souls', 'A spirit that kills becomes two new spirits.'], ['thirst', 'Thirsty Souls', 'Each spirit that hits gives you back 1.5% of your life.'], ['herd', 'Shepherd', '5% more damage for you and your allies for each ally standing.']],
    c: ['rec mp dmg', ['pass', 'Catching Word', 'When a cursed enemy dies, the curse jumps to those around it.'], ['rot', 'Slow Rot', 'The curse also eats away at them, second after second.'], ['tithe', 'Soul Tithe', 'Your allies take a third of the damage meant for you.']],
    ab: ['pal', 'pal', ['tireless', 'No Rest', 'Every enemy that dies near you gives all allies two more seconds.']], bc: ['arm', 'reg', ['lattice', 'Bone Lattice', 'Rib Dance also stops missiles.']], ca: ['hp', 'dmg', ['banquet', 'Banquet', 'Hollow Meal makes every fallen enemy around you burst.']],
    lay: [-90, -.0016], more: ['a.2 ab.s', 'c.m bc.v']
  },
  campanaro: {
    a: ['arm hp arm', ['calling', 'Calling Bell', 'Holy Nova pulls enemies in instead of pushing them away.'], ['shell', 'Bright Shell', 'Holy Nova gives you a shield for every enemy it touches.'], ['wallz', 'Low Wall', 'Each enemy close to you takes off 9% of the damage instead of 6, up to 54%.']],
    b: ['heal mp heal', ['warm', 'Warm Circle', 'Holy Aura heals half as much again, and heals friends as much as you.'], ['harsh', 'Harsh Light', 'Holy Aura burns twice as hard and what it burns heals you.'], ['hands', 'Open Hands', 'Your healing is 50% stronger. What is left over becomes a shield.']],
    c: ['move dmg hp', ['plough', 'Plough', 'Charge carries along everyone it hits.'], ['shut', 'Closed Door', 'After Charge you take half damage for three seconds.'], ['answer', 'Straight Answer', 'Every blow you take strikes back at the enemies close to you.']],
    ab: ['hp', 'heal', ['well', 'Wellspring', 'Mending Light leaves a pool that keeps healing for six seconds.']], bc: ['reg', 'arm', ['amends', 'Amends', 'When Stone Vow ends you get back half of the life it cost you.']], ca: ['dmg', 'rec', ['thrice', 'Three Tolls', 'Struck Bell rings three times.']],
    lay: [-90, 0], more: ['a.m ab.v', 'b.m bc.v', 'c.m ca.v']
  },
  fattucchiera: {
    a: ['dmg mp dmg', ['ground', 'Burning Ground', 'Fireball leaves fire where it bursts.'], ['split3', 'Split Ember', 'Fireball breaks into three smaller ones.'], ['third', 'Every Third', 'Every third skill costs nothing, and for two seconds you do 40% more.']],
    b: ['mp hp reg', ['cast', 'Far Winter', 'Frost Nova rises around the enemy you aim at.'], ['brittle', 'Brittle', 'Frozen enemies take 50% more.'], ['glass', 'Glass Heart', '30% more damage, 15% less life.']],
    c: ['move rec crit', ['double', 'Left Behind', 'Teleport leaves a double that bursts.'], ['step', 'Storm Step', 'Lightning strikes around you where you reappear.'], ['skin', 'Mana Skin', 'A third of every blow is paid in mana instead of life.']],
    ab: ['dmg', 'dmg', ['shower', 'Shower', 'Ember Fall brings four smaller rocks with it.']], bc: ['mp', 'reg', ['drift', 'Drifting Court', 'Hail Court follows the enemies.']], ca: ['crit', 'rec', ['fork', 'Forked', 'Stray Lightning splits in two, and each jumps ten times.']],
    lay: [90, .002], more: ['a.m ca.v', 'b.m ab.v', 'c.2 bc.s']
  }
}
// ---- Costruzione: posizioni in unità di pagina (il centro è 0, 0) e vicini
const WAYS = ['1 l', '1 r', 'l 2', 'r 2', 'l x', 'r y', 'x m', 'y m', '2 m', 'm z'], AT = { 1: [0, 76], l: [-27, 142], r: [27, 142], 2: [0, 168], x: [-25, 216], y: [25, 216], m: [0, 250], z: [0, 330], s: [0, 150], k: [0, 232], v: [0, 306], o: [0, 374] }
export const WEBS = Object.fromEntries(Object.entries(NET).map(([cls, N]) => {
  const list = [], by = {}, sk = SKILLS[cls], add = (id, kind, ang, o) => { const [da, r] = AT[id.split('.')[1]] || [0, 0], a = (ang + da) * Math.PI / 180 + r * N.lay[1], n = { id, kind, cost: COST[kind] || 0, x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r), near: [], ...o }; list.push(n); by[id] = n }
  const link = (a, b) => { by[a].near.push(b); by[b].near.push(a) }, gift = (id, ang, k, big = 1) => { const [n, u, v, ico] = GIFT[k]; add(id, 'stat', ang, { n, st: k, v: Math.round(v * big), ico, d: `+${Math.round(v * big)}${u}` }) }, twist = (id, ang, [flag, n, d], kind, ico) => add(id, kind, ang, { n, flag, d, ico })
  add('root', 'root', 0, { n: ROLES[cls][0], d: ROLES[cls][1] })
  'abc'.split('').forEach((b, i) => {
    const g = N.lay[0] + i * 120, [st, x, y, z] = N[b], s = sk[i], [l, r, m] = st.split(' '); for (const k of [1, 2]) add(`${b}.${k}`, 'rank', g, { n: `${s.n} ${k === 1 ? 'II' : 'III'}`, rank: i, art: s.id, ico: s.ico, d: `${s.n}: ${s.up}.` })
    gift(b + '.l', g, l); gift(b + '.r', g, r); gift(b + '.m', g, m); twist(b + '.x', g, x, 'twist', s.ico); twist(b + '.y', g, y, 'twist', s.ico); by[b + '.x'].art = by[b + '.y'].art = s.id; twist(b + '.z', g, z, 'sign', 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z'); link('root', b + '.1'); for (const w of WAYS) link(...w.split(' ').map(q => `${b}.${q}`))
  })
  ;['ab', 'bc', 'ca'].forEach((j, i) => {
    const g = N.lay[0] + i * 120 + 60, [st, out, v] = N[j], s = sk[3 + i], [p, q] = j; gift(j + '.s', g, st); add(j + '.k', 'art', g, { n: s.n, art: s.id, gives: s.id, ico: s.ico, d: `${s.d[0].toUpperCase()}${s.d.slice(1)}.` }); twist(j + '.v', g, v, 'twist', s.ico); by[j + '.v'].art = s.id; gift(j + '.o', g, out, 1.5)
    link(p + '.r', j + '.s'); link(j + '.s', q + '.l'); link(j + '.s', j + '.k'); link(p + '.y', j + '.k'); link(j + '.k', q + '.x'); link(j + '.k', j + '.v'); link(j + '.v', j + '.o'); link(p + '.z', j + '.o'); link(j + '.o', q + '.z')
  })
  for (const w of N.more) link(...w.split(' ')); return [cls, { list, by, total: list.reduce((a, n) => a + n.cost, 0) }]
}))

// ---- Regole. budget: punti dati dal livello · cost: punti spesi
export const budget = lv => Math.min(LVMAX, Math.max(1, lv | 0)) * POINTS - POINTS
export const cost = (cls, web) => web.reduce((a, id) => a + WEBS[cls].by[id].cost, 0)
const touches = (cls, set, id) => id !== 'root' && WEBS[cls].by[id].near.some(q => q === 'root' || set.has(q))
// Solo nodi veri, una volta sola, collegati al centro e pagati: l'ordine d'acquisto resta, quindi ogni inizio della lista è una rete valida
export function tidyWeb(cls, web, pts) {
  const { by } = WEBS[cls], left = [...new Set((Array.isArray(web) ? web : []).filter(id => typeof id === 'string' && id !== 'root' && Object.hasOwn(by, id)))], out = [], set = new Set()
  for (let i = 0; i < left.length;) { const id = left[i]; if (touches(cls, set, id) && by[id].cost <= pts) { pts -= by[id].cost; out.push(id); set.add(id); left.splice(i, 1); i = 0 } else i++ } return out
}
// Mette in regola la rete di un salvataggio qualsiasi. I tre gradi di prima (g.rk) valevano un punto l'uno: diventano i nodi di grado, che ne danno due, e i punti che avanzano tornano liberi
export function mendWeb(g, cls) {
  const pts = budget(g.lv); let web = g.web
  if (!Array.isArray(web)) { const need = [[], [], []]; (Array.isArray(g.rk) ? g.rk : []).slice(0, 3).forEach((r, i) => { const b = 'abc'[i]; if (r > 0) need[i].push(b + '.1'); if (r > 2) need[i].push(b + '.l', b + '.2') }); web = need.sort((a, b) => b.length - a.length).flat() }
  g.web = tidyWeb(cls, web, pts); delete g.rk; g.pts = pts - cost(cls, g.web); g.keys = mendKeys(cls, g.web, g.keys); return g
}
// Quali abilità si possono mettere sui tasti
export const known = (cls, web) => SKILLS[cls].filter((s, i) => i < 3 || web.some(id => WEBS[cls].by[id].gives === s.id))
function mendKeys(cls, web, keys) {
  const ok = known(cls, web).map(s => s.id), out = [null, null, null]; if (Array.isArray(keys)) for (let i = 0; i < 3; i++) if (ok.includes(keys[i]) && !out.includes(keys[i])) out[i] = keys[i]
  return out.map((k, i) => k || (out[i] = ok.find(q => !out.includes(q))))
}
// Mette un'abilità su un tasto; se era già su un altro i due si scambiano
export function setKey(g, cls, id, slot) { if (!(slot in g.keys) || !known(cls, g.web).some(s => s.id === id)) return false; const was = g.keys.indexOf(id); if (was >= 0) g.keys[was] = g.keys[slot]; g.keys[slot] = id; return true }
export const canTake = (g, cls, id) => { const n = WEBS[cls].by[id]; return !!n && !g.web.includes(id) && n.cost <= g.pts && touches(cls, new Set(g.web), id) }
export const within = (g, cls, id) => touches(cls, new Set(g.web), id)
export function takeNode(g, cls, id) { if (!canTake(g, cls, id)) return false; g.web.push(id); g.pts -= WEBS[cls].by[id].cost; return true }
// Si restituisce un nodo solo se gli altri restano collegati al centro
export const canDrop = (g, cls, id) => g.web.includes(id) && tidyWeb(cls, g.web.filter(q => q !== id), 1e9).length === g.web.length - 1
export function dropNode(g, cls, id) { if (!canDrop(g, cls, id)) return false; g.web = g.web.filter(q => q !== id); mendWeb(g, cls); return true }
export function clearWeb(g, cls) { g.web = []; return mendWeb(g, cls) }
// Ciò che la rete dà in gioco
export function tally(g, cls) {
  const st = Object.fromEntries(Object.keys(GIFT).map(k => [k, 0])), rk = [0, 0, 0], own = new Set()
  for (const id of tidyWeb(cls, g.web, 1e9)) { const n = WEBS[cls].by[id]; if (n.st) st[n.st] += n.v; if (n.kind === 'rank') rk[n.rank] += 2; if (n.flag) own.add(n.flag); if (n.gives) own.add(n.gives) } return { st, rk, own }
}
