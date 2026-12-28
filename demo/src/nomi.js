// Regole uguali per la pagina e per il server: nome del giocatore, codice di stanza, quanto è avanti una partita. Nessuna dipendenza.
export const NOME = [2, 16]
// Lettere latine (anche accentate), cifre, spazio, _ e -; inizia e finisce con lettera o cifra. '' se non va bene
export function pulisciNome(s) { const n = String(s ?? '').slice(0, 64).normalize('NFKC').replace(/\s+/g, ' ').trim(); return /^[\p{Script=Latin}0-9][\p{Script=Latin}0-9 _-]{0,14}[\p{Script=Latin}0-9]$/u.test(n) ? n : '' }
export const chiave = n => n.toLowerCase()                              // 'Marta' e 'marta' sono la stessa persona
// Codice di stanza: quattro consonanti che non si confondono a voce né a vista, mai una parola
export const LETTERE = 'BCDFGHJKLMNPQRSTVWXZ'
export const pulisciCodice = s => { const c = String(s ?? '').slice(0, 16).toUpperCase().replace(/[^A-Z]/g, ''); return c.length === 4 && [...c].every(l => LETTERE.includes(l)) ? c : '' }
// Un numero solo per confrontare due partite: conta soprattutto l'esperienza, poi oggetti e oro. Regge dati malformati
const num = (v, max) => Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0
export function progresso(d) {
  let p = num(d?.ext?.borsa?.oro, 1e7) / 1000; const gear = d?.gear && typeof d.gear === 'object' ? Object.values(d.gear) : []
  for (const g of gear) { p += (Math.max(1, num(g?.lv, 200)) ** 2.5 - 1) * 24 + num(g?.xp, 1e6); for (const it of [...(Array.isArray(g?.bag) ? g.bag : []), ...(Array.isArray(g?.over) ? g.over : []), ...Object.values(g?.eq || {})]) p += 1 + num(it?.r, 9) * 2 }
  return Math.round(p * 1000) / 1000
}
