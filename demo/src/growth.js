// Crescita: l'unico posto con i numeri dell'esperienza. Simulazione: npm run crescita. Spiegazione: docs/crescita.md
export const LVMAX = 30
// Esperienza per passare dal livello l al successivo: il primo dopo pochi nemici, poi sale sempre di più
export const need = l => Math.round(55 * l ** 1.65)
// Esperienza di un nemico: base della specie, più il 40% per ogni discesa
export const reward = (xp, df = 0) => Math.round(xp * (1 + .4 * df))
// Quanto cresce l'eroe a ogni livello, in parti del valore di partenza della classe
export const PER = { hp: .09, mp: .05, dmg: .1 }
export const grown = (v, k, lv) => v * (1 + PER[k] * (lv - 1))
export const POINTS = 1   // punti abilità a ogni livello: al 30 bastano per metà della rete (web.js)
// Somma n di esperienza a g {lv, xp, pts}: restituisce livelli e punti guadagnati. Con n = 0 mette in regola un salvataggio della curva vecchia
export function climb(g, n = 0) {
  if (g.lv >= LVMAX) { g.lv = LVMAX; g.xp = 0; return { up: 0, pt: 0 } }
  g.xp += Math.round(n); let up = 0, pt = 0
  while (g.lv < LVMAX && g.xp >= need(g.lv)) { g.xp -= need(g.lv); g.lv++; up++; g.pts += POINTS; pt += POINTS }
  if (g.lv >= LVMAX) g.xp = 0; return { up, pt }
}
