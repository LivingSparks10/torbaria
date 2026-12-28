// Armi: tutto ciò che cambia l'attacco sta qui. La forma (il nome di base) decide portata, ritmo, colpo ed effetto; la rarità cambia solo le statistiche.
//   t durata del colpo in secondi · r portata · m danno di ogni colpo · hits colpi per attacco · shots proiettili insieme, aperti di fan radianti
//   mischia: arc = coseno del mezzo arco (-1 cerchio intero), slam [distanza, raggio] = schianto davanti, push spinta (negativa tira)
//   tiro: sp velocità, pierce nemici attraversati, home quanto insegue, chain raggio del salto, boom raggio dello scoppio
//   effetti: stun, slow in secondi, leech vita per colpo, toll [ogni quanti attacchi, raggio, danno] = onda · walk passo mentre si attacca
const A = (cls, about, o) => ({ cls, about, hits: 1, shots: 1, fan: 0, pierce: 1, push: .6, walk: .38, ...o })
const GOLD = [0xfff2c0, 0xe0a860], SOUL = [0xd6ffd0, 0x7ae08a]
export const ARMS = {
  'Willow Bow': A('falconiera', 'Quick single arrows', { t: .38, r: 11, sp: 18, m: 1, col: GOLD, snd: 620, walk: .45 }),
  'Yew Bow': A('falconiera', 'Slow heavy arrows that pass through three enemies', { t: .72, r: 13.5, sp: 24, m: 1.8, pierce: 3, push: 1.7, col: [0xffffff, 0xd8b070], size: 1.5, snd: 380, walk: .25 }),
  'Recurve Bow': A('falconiera', 'Three arrows in a fan, deadly up close', { t: .56, r: 7.5, sp: 16, m: .5, shots: 3, fan: .15, push: .5, col: [0xfff0b0, 0xe08a4a], snd: 700 }),
  'Woodland Axe': A('boscaiolo', 'A wide arc that mows down a crowd', { t: .5, r: 2.35, melee: 1, arc: -.15, m: 1, push: 1.3, snd: 240 }),
  'Twin Hatchet': A('boscaiolo', 'Two fast cuts, and you keep moving', { t: .62, r: 2, melee: 1, arc: .2, m: .62, hits: 2, push: .35, snd: 330, walk: .7 }),
  'Log Cleaver': A('boscaiolo', 'One huge blow that throws enemies back and stuns', { t: .95, r: 2.9, melee: 1, arc: .3, m: 2, push: 2.6, stun: .4, snd: 150, walk: .22 }),
  'Worn Spade': A('becchino', 'A spirit that bends toward enemies', { t: .44, r: 9, sp: 12, m: 1.05, home: 3, col: SOUL, snd: 330 }),
  'Gravedigger’s Shovel': A('becchino', 'Throws grave dirt that bursts on contact', { t: .85, r: 7, sp: 10, m: 1.2, boom: 1.7, col: [0xd8c0a0, 0x8a6a4c], snd: 140, walk: .25 }),
  'Bone Shovel': A('becchino', 'Two hunting spirits that feed you', { t: .52, r: 8, sp: 9.5, m: .58, shots: 2, fan: .5, home: 7, leech: 1, col: [0xfff6e0, 0xc8b890], snd: 420 }),
  'Bell Hammer': A('campanaro', 'A steady swing in front of you', { t: .42, r: 2.1, melee: 1, arc: .05, m: 1, push: 1, snd: 300 }),
  'Bronze Maul': A('campanaro', 'Slams the ground ahead and stuns', { t: .9, r: 3.1, melee: 1, slam: [1.5, 1.6], m: 2.1, push: 1.2, stun: .5, snd: 110, walk: .22 }),
  'Bell Clapper': A('campanaro', 'A long narrow lash that pulls enemies in', { t: .55, r: 3.9, melee: 1, arc: .84, m: 1.2, push: -1.6, snd: 500 }),
  'Crooked Staff': A('fattucchiera', 'Frost bolts that pass through two enemies', { t: .4, r: 10, sp: 15, m: .95, pierce: 2, col: [0xe6fbff, 0x7fd8ff], snd: 880 }),
  'Alder Wand': A('fattucchiera', 'A rapid stream of small seeking sparks', { t: .24, r: 6.5, sp: 14, m: .58, home: 2.5, push: .3, col: [0xeaffd8, 0x8fd860], size: .75, snd: 1050, walk: .7 }),
  'Lightning-Struck Branch': A('fattucchiera', 'Lightning that jumps between four enemies', { t: .75, r: 11, sp: 26, m: 1.65, pierce: 4, chain: 4.5, col: [0xffffff, 0xa8b8ff], size: 1.3, snd: 1300, walk: .25 })
}
// Le armi uniche: una per classe, partono dalla terza forma e ne spingono il carattere
export const UNIQ = {
  'Reedsong': ['Recurve Bow', 'Five arrows in a fan', { shots: 5, fan: .11, r: 9, m: .4 }],
  'Last Stubble': ['Log Cleaver', 'A full circle that throws back and stuns', { arc: -1, t: .8, m: 1.9 }],
  'Marrowspade': ['Bone Shovel', 'Three hunting spirits that feed you', { shots: 3, m: .52, leech: 2 }],
  'Drowned Bell': ['Bell Clapper', 'Long lash; every third blow tolls all around you', { t: .5, m: 1.25, toll: [3, 3.4, .9] }],
  'Skyroot': ['Lightning-Struck Branch', 'Slowing lightning that jumps between seven', { t: .62, pierce: 7, slow: 2 }]
}
const FORMS = Object.keys(ARMS), BEST = {}
for (const [n, [base, about, o]] of Object.entries(UNIQ)) BEST[base] = { ...ARMS[base], ...o, about, n }
for (const o of [...Object.values(ARMS), ...Object.values(BEST)]) { if (o.sp) o.life = o.r / o.sp; o.mp = o.melee ? 1 : 1.2 * o.t / .4 / o.shots }   // il mana recuperato al secondo resta lo stesso
// Forma di base di un'arma. weapons = le tre armi della classe di chi guarda, serve solo per gli oggetti senza nome noto
export const formOf = (it, weapons) => (it.r === 3 ? UNIQ[it.n]?.[0] ?? weapons?.[2] : FORMS.find(k => it.n.startsWith(k))) ?? weapons?.[0] ?? FORMS[0]
export const uniqueFor = weapons => BEST[weapons[2]]?.n || 'Last Stubble'
export const armOf = (it, weapons) => { const f = it ? formOf(it, weapons) : weapons[0]; return it?.r >= 3 && BEST[f] || ARMS[f] }
// Ogni classe usa solo le sue armi; il resto dell'equipaggiamento va bene a tutti
export const usable = (it, weapons) => it.s !== 'arma' || weapons.includes(formOf(it, weapons))
// Danno al secondo su un solo nemico, in volte il danno base
export const dps = a => a.m * (a.boom ? 1.7 : 1) * a.hits * a.shots / a.t + (a.toll ? a.toll[2] / a.toll[0] / a.t : 0)
const shape = a => a.slam ? 'ground slam' : a.melee ? a.arc < -.9 ? 'full circle' : a.arc < 0 ? 'wide arc' : a.arc < .5 ? 'front arc' : 'narrow lash' : a.shots > 1 ? `${a.shots} at once` : a.boom ? 'bursting shot' : 'single shot'
// Righe per lo zaino: [nome, testo, valore da confrontare]
export function traits(a, vel = 1) {
  const o = [['Blows per second', (vel * a.hits / a.t).toFixed(1), a.hits / a.t], ['Power per blow', Math.round(a.m * (a.boom ? 1.7 : 1) * 100) + '%' + (a.shots > 1 ? ' ×' + a.shots : ''), a.m * (a.boom ? 1.7 : 1) * a.shots], ['Reach', a.r.toFixed(1) + ' m', a.r], ['Shape', shape(a)]]
  const fx = []; if (a.pierce > 1) fx.push(a.chain ? `jumps ${a.pierce - 1} times` : `pierces ${a.pierce}`); if (a.stun) fx.push(`stuns ${a.stun} s`); if (a.slow) fx.push(`slows ${a.slow} s`); if (a.leech) fx.push(`+${a.leech} life per hit`); if (a.home) fx.push('seeks'); if (a.push > 1.2) fx.push('knocks back'); if (a.push < 0) fx.push('pulls in'); if (a.walk > .5) fx.push('strike on the move'); if (a.toll) fx.push('tolls every third blow')
  if (fx.length) o.push(['Effect', fx.join(', ')]); return o
}
