// Branchi: pochi nemici, fermi nel mondo finché qualcuno si avvicina. Niente orde che arrivano da sole. Solo regole, niente grafica.
// Un branco è un numero (e.pk) condiviso dai suoi membri. e.nap: dorme.
export const HARD = { hp: 2, dmg: 2.6, xp: 2.4, pace: 1.12 }            // meno nemici, quindi ognuno conta di più. pace: quanto vanno svelti
export const LORD = { hp: 3, dmg: 1.4 }                                  // i boss
// La durezza segue il livello di chi gioca: oltre quello con cui di solito si arriva in una terra (FROM), nemici più robusti e più cattivi. mates: compagni presenti
const FROM = [1, 5, 9, 13, 17]
export const menace = (lv, land = 0, mates = 0) => { const o = Math.max(0, lv - FROM[land]); return { hp: (1 + .08 * o) * (1 + .45 * mates), dmg: (1 + .06 * o) * (1 + .08 * mates) } }
const WAKE = 7.2, LOSE = 17, GAP = 9, AWAY = 12, PAUSE = 28
let next = 1
// Quanti branchi e quanto grandi, dal numero massimo di nemici scelto nei Settings
export const shape = max => max > 60 ? { packs: 14, min: 5, max: 9 } : max > 20 ? { packs: 9, min: 3, max: 6 } : { packs: 4, min: 2, max: 4 }
// Posto per un branco: lontano da giocatori, altri branchi e luoghi vietati. any() propone un punto a caso; se non c'è di meglio torna il più lontano trovato
export function site(any, folk, homes, bans = []) {
  let best = null, far = -1; for (let i = 0; i < 40; i++) {
    const [x, z] = any(), to = (l, r) => l.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.z - z) / r), 9), v = Math.min(to(folk, AWAY), to(homes, GAP), to(bans, GAP)); if (v >= 1) return [x, z]; if (v > far) { far = v; best = [x, z] }
  } return far > .75 ? best : null
}
export const size = (max, first, R = Math.random) => { const s = shape(max); return first ? 2 : s.min + (R() * (s.max - s.min + 1) | 0) }
export const band = l => { const pk = next++; for (const e of l) { e.pk = pk; e.nap = true } return pk }
export const homes = foes => { const m = new Map(); for (const e of foes) if (e.pk && !e.dead && !m.has(e.pk)) m.set(e.pk, e); return [...m.values()] }
// Chi si accorge di qualcuno sveglia tutto il suo branco; chi resta indietro si riaddormenta. Vero se il nemico è fermo
export function dozing(e, d, sees, foes) {
  if (!e.pk) return false
  if (e.nap && (e.hp < e.mx || (d < WAKE && sees()))) for (const o of foes) if (o.pk === e.pk) o.nap = false
  if (!e.nap && d > LOSE && !(e.at > 0) && !e.ride) e.nap = true
  return e.nap
}
// Un branco nuovo arriva con calma, solo se ne manca uno: restituisce true quando è ora
export function due(clock, dt, have, max) { if (have >= shape(max).packs) { clock.t = PAUSE; return false } clock.t = (clock.t ?? PAUSE) - dt; if (clock.t > 0) return false; clock.t = PAUSE; return true }
