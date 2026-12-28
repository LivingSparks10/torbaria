// Oro: una borsa sola per tutte le classi, nel salvataggio. Ogni cambio manda l'evento gold {n, tot}
import { emit, store } from './bus.js'
const bag = () => { const b = store('borsa', { oro: 0 }); if (!(Number.isSafeInteger(b.oro) && b.oro >= 0)) b.oro = Math.max(0, Math.floor(b.oro)) || 0; return b }   // sempre riletta: il salvataggio si carica dopo i moduli, e dal server può arrivare rovinato
export const gold = () => bag().oro
// zitto: senza evento, per gli scambi, che salvano oro e oggetti in un colpo solo
export function earn(n, zitto) { n = Math.max(0, Math.round(n) || 0); const b = bag(); b.oro += n; if (n && !zitto) emit('gold', { n, tot: b.oro }); return b.oro }
// Paga solo se ce n'è abbastanza: vero o falso, mai in debito
export function pay(n, zitto) { n = Math.round(n); const b = bag(); if (!(n >= 0) || b.oro < n) return false; b.oro -= n; if (n && !zitto) emit('gold', { n: -n, tot: b.oro }); return true }
// Monete lasciate da un nemico, come elenco di mucchi. Metà dei nemici comuni ne ha, campioni e boss sempre e in più mucchi
export function purse({ xp, champ, boss, df = 0 }, R = Math.random) {
  if (!champ && !boss && R() > .5) return []
  const n = (boss ? 70 + xp * .25 : champ ? 12 + xp * .16 : 1 + xp * .2) * (1 + .35 * df) * (.7 + R() * .6), k = boss ? 7 : champ ? 3 : 1
  return Array.from({ length: k }, () => Math.max(1, Math.round(n / k)))
}
