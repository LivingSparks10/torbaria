// Ora del giorno: daytime 0-1, 0 mezzogiorno, .5 mezzanotte. Annuncia 'night {on}' al passaggio e dà la tinta della luce.
import { emit, ext } from './bus.js'
export const CYCLE = 240                                               // secondi per un giorno intero
export let daytime = 0
export const isNight = () => daytime > .3 && daytime < .7
let was = null
// want: 0 il tempo scorre, 1 sempre giorno, 2 sempre notte. Le scelte fisse ci arrivano in circa un secondo, passando dal tramonto
export function tickDay(dt, want, runs) {
  const st = ext.ora ||= { t: .06 }; daytime = +st.t || 0
  if (want) { const d = ((want === 2 ? .5 : 0) - daytime + 1.5) % 1 - .5, s = dt * .4; daytime = (daytime + (Math.abs(d) <= s ? d : Math.sign(d) * s) + 1) % 1 } else if (runs) daytime = (daytime + dt / CYCLE) % 1
  st.t = daytime; const n = isNight(); if (n !== was) { was = n; emit('night', { on: n }) }
}
// Colore che moltiplica sole e ambiente: fuochi e torce restano pieni, quindi di notte contano di più
const KEYS = [[0, 1.10, 1.07, 1.02], [.18, 1.08, 1, .90], [.26, 1.04, .72, .56], [.33, .52, .50, .74], [.5, .36, .42, .70], [.67, .46, .48, .74], [.74, .92, .74, .72], [.82, 1.02, 1, .98], [1, 1.10, 1.07, 1.02]]
export function tintDay(v, k = 1) {
  let i = 1; while (KEYS[i][0] < daytime) i++; const a = KEYS[i - 1], b = KEYS[i], t = (daytime - a[0]) / (b[0] - a[0]), c = j => 1 + (a[j] + (b[j] - a[j]) * t - 1) * k
  return v.set(c(1), c(2), c(3))
}
