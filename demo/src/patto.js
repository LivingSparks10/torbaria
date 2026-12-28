// Passaggio di oggetti, gemme, oro e carte fra due giocatori, senza mai raddoppiarli né perderli. Solo regole: niente grafica né rete, così prova-regole.mjs
// lo prova da solo con messaggi persi, ripetuti e ricariche. Il perché di ogni passo è in docs/scambi.md.
//   mazzo di beni b = { i: [oggetti], g: { gemma: n }, o: oro, c: [[specie, carta]] }
//   Chi decide (A) tiene in memoria i patti ancora possibili (vivi). L'altro (B) mette da parte i suoi beni nel registro ('pronto') e chiede: 'pro'.
//   A, in un colpo solo, dà i suoi, prende quelli di B e scrive 'fatto': da lì risponde sempre 'si'. Se non può, risponde 'no'. B con 'si' prende, con 'no' riprende i suoi.
//   Il registro sta nello stesso salvataggio dei beni: una ricarica li trova sempre d'accordo.
import { SLOTS, genuine } from './items.js'
import { settle } from './bag.js'
import { GEMS, PILE, count, gain, gem, spend } from './gems.js'
export const MAXI = 4, MAXC = 4, GIORNI = 7, DAY = 864e5
export const nulla = () => ({ i: [], g: {}, o: 0, c: [] }), vuoto = b => !b.i.length && !b.c.length && !b.o && !Object.keys(b.g).length
const mix = (s, h) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) ^ h >>> 13; return (h >>> 0).toString(36) }
export const impronta = s => mix(s, 0x811c9dc5) + 'z' + mix(s, 0x1b873593)
export const nuovo = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('')
const CODICE = /^[a-z0-9]{12}(\.[a-z0-9]{1,24}){0,3}$/, codice = q => typeof q === 'string' && CODICE.test(q)
const ogg = v => !!v && typeof v === 'object' && !Array.isArray(v), num = (v, max) => Number.isSafeInteger(v) && v >= 0 && v <= max

// Beni in arrivo: copia pulita, o null se qualcosa non esiste nel gioco. valida(specie, carta) viene da cards.js
export function pulisci(b, valida) {
  if (!ogg(b) || !Array.isArray(b.i) || b.i.length > MAXI || !Array.isArray(b.c) || b.c.length > MAXC || !ogg(b.g) || !num(b.o, 1e7)) return null
  const i = b.i.map(genuine), g = Object.entries(b.g); if (i.includes(null) || !g.every(([k, n]) => Object.hasOwn(GEMS, k) && num(n, PILE) && n)) return null
  if (!b.c.every(c => Array.isArray(c) && c.length === 2 && typeof c[0] === 'string' && valida(...c))) return null
  return { i, g: Object.fromEntries(g.sort(([a], [b]) => a < b ? -1 : 1)), o: b.o, c: b.c.map(c => [c[0], c[1]]) }
}
const pari = (a, b) => a.s === b.s && a.r === b.r && a.n === b.n && Object.keys(a.st).length === Object.keys(b.st).length && Object.keys(a.st).every(k => a.st[k] === b.st[k]), ordine = o => Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1)
export const chiave = b => JSON.stringify([b.i.map(it => [it.s, it.r, it.n, ordine(it.st)]), ordine(b.g), b.o, b.c])

// W: libro() registro salvato { io, a, r } · zaino(classe) · oro { gold, earn, pay } · carte { has(id, c, quante), lose, gain } · salva() · manda(dati, a) · esito(q, come, voce)
//    ora() · gioca(q) vero se quella partita è aperta qui · torna(q, a) l'altro è tornato e la partita è ancora aperta qui
export function patti(W) {
  const vivi = new Map(), L = () => { const l = W.libro(); if (!l.io) { l.io = nuovo(); W.salva() } return l }, pegno = q => impronta(L().io + q.split('.')[0]), { oro, carte } = W
  // Ha tutto? Oggetti solo dallo zaino o in attesa di posto, mai quelli indossati
  function trova(k, b) {
    const z = W.zaino(k); if (!z) return null; const l = [...z.bag, ...z.over || []], i = []; for (const it of b.i) { const o = l.find(o => SLOTS.includes(o.s) && !i.includes(o) && pari(o, it)); if (!o) return null; i.push(o) }
    if (oro.gold() < b.o || !Object.entries(b.g).every(([g, n]) => count(z, g) >= n)) return null
    const c = {}; for (const q of b.c) c[q] = (c[q] || 0) + 1; return b.c.every(q => carte.has(...q, c[q])) ? i : null
  }
  function togli(k, b) {
    const i = trova(k, b); if (!i) return false; const z = W.zaino(k); z.bag = z.bag.filter(o => !i.includes(o)); z.over = (z.over || []).filter(o => !i.includes(o)); if (Object.keys(b.g).length) spend(z, b.g); if (b.o) oro.pay(b.o); for (const c of b.c) carte.lose(...c); settle(z); return true
  }
  // Ciò che non ci sta aspetta: gli oggetti nella coda dello zaino, le carte in l.r
  function metti(k, b) {
    const z = W.zaino(k); z.over ||= []; for (const it of b.i) z.over.push({ ...structuredClone(it), new: 1 }); settle(z)
    for (const [g, n] of Object.entries(b.g)) { const r = gain(z, g, n); if (r) z.over.push(gem(g, r)) } if (b.o) oro.earn(b.o); for (const c of b.c) if (!carte.gain(...c)) L().r.push(c)
  }
  function attesa() { const l = L(); if (!l.r.length) return 0; const n = l.r.length; l.r = l.r.filter(c => !carte.gain(...c)); return n - l.r.length }

  const aperta = (q, e) => !e.p && W.gioca(q)

  // ---- Chi decide
  const apri = (q, v) => { vivi.set(q, v) }, ritira = q => vivi.delete(q)
  function giudica(q) {
    const l = L(), e = l.a[q]; if (e?.s === 'fatto') return 'si'
    if (e?.s === 'gioco') { if (aperta(q, e)) return ''; l.a[q] = { s: 'fatto', ts: W.ora() }; W.salva(); W.esito(q, 'perso', e); return 'si' }   // sono stato via: la partita l'ha vinta chi è rimasto
    if (e) return 'no'; const v = vivi.get(q); if (!v) return 'no'; vivi.delete(q); if (!togli(v.k, v.m)) { W.esito(q, 'manca', v); return 'no' }
    metti(v.k, v.n); l.a[q] = { s: 'fatto', ts: W.ora() }; W.salva(); W.esito(q, 'si', v); return 'si'
  }
  const rispondi = (q, a) => { const r = giudica(q); if (r) W.manda({ k: r, q, w: pegno(q) }, a) }

  // ---- Chi chiede: mette da parte e aspetta il verdetto
  function impegna(q, w, { m, n, k, nome }, a) { const l = L(); if (l.a[q] || !togli(k, m)) return false; l.a[q] = { s: 'pronto', w, m, n, k, nome, ts: W.ora() }; W.salva(); W.manda({ k: 'pro', q, w }, a); return true }
  function verdetto(q, w, si) {
    const l = L(), e = l.a[q]; if (!e || e.s === 'fatto' || e.w !== w) return; delete l.a[q]; const g = e.s === 'gioco'; if (!si || g) metti(e.k, e.m); if (si) metti(e.k, e.n); W.salva(); W.esito(q, si ? g || e.v ? 'vinto' : 'si' : g ? 'pari' : 'no', e)
  }

  // ---- Posta di una partita: ognuno mette da parte la sua. Chi perde fa da giudice: solo il suo 'si', quando chi ha vinto lo chiede, sposta l'oro
  function punta(q, w, o, k, nome) { const l = L(), m = { ...nulla(), o }; if (l.a[q] || !togli(k, m)) return false; l.a[q] = { s: 'gioco', w, m, n: { ...m }, k, nome, ts: W.ora() }; W.salva(); return true }
  // Persa: lo si segna e lo si dice, ma l'oro resta da parte finché chi ha vinto lo chiede. Se lui aveva già annullato, torna indietro
  function perso(q, a) { const e = L().a[q]; if (e?.s !== 'gioco') return; e.p = 1; W.salva(); if (a) W.manda({ k: 'chi', l: [[q, impronta(e.w), 2]] }, a) }
  function vinto(q, a) { const l = L(), e = l.a[q]; if (e?.s === 'gioco') { metti(e.k, e.m); l.a[q] = { ...e, s: 'pronto', v: 1, m: nulla() }; W.salva() } if (a && l.a[q]?.s === 'pronto') W.manda({ k: 'pro', q, w: e.w }, a) }
  function patta(q) { const l = L(), e = l.a[q]; if (e?.s !== 'gioco') return; delete l.a[q]; metti(e.k, e.m); W.salva() }

  // ---- Messaggi. Ognuno si può ripetere o perdere: rifarlo non cambia niente
  function ricevi(d, da) {
    if (d.k === 'chi') {
      if (Array.isArray(d.l)) for (const v of d.l.slice(0, 12)) {
        if (!Array.isArray(v) || !codice(v[0]) || v[1] !== impronta(pegno(v[0]))) continue; const [q] = v, e = L().a[q]
        if (!v[2] || e?.s === 'fatto') rispondi(q, da); else if (e?.s === 'pronto') W.manda({ k: 'pro', q, w: e.w }, da); else if (e && v[2] === 2) { vinto(q, da); W.esito(q, 'hai', e) } else if (e && aperta(q, e)) W.torna(q, da); else { patta(q); W.manda({ k: 'no', q, w: pegno(q) }, da); if (e) W.esito(q, 'pari', e) }
      } return true
    }
    if (!['pro', 'si', 'no', 'gra'].includes(d.k)) return false; if (!codice(d.q) || typeof d.w !== 'string') return true; const mio = d.w === pegno(d.q)
    if (d.k === 'pro') { if (mio) rispondi(d.q, da) } else if (d.k === 'gra') { const l = L(); if (mio && l.a[d.q]?.s === 'fatto') { delete l.a[d.q]; W.salva() } } else { verdetto(d.q, d.w, d.k === 'si'); if (d.k === 'si' && !L().a[d.q]) W.manda({ k: 'gra', q: d.q, w: d.w }, da) }
    return true
  }
  // Ogni tanto, con qualcuno in stanza: chi ha beni da parte chiede com'è finita. L'impronta del pegno dice chi deve rispondere, il pegno lo sa solo lui
  const sospesi = () => Object.entries(L().a).filter(([q, e]) => e.s === 'pronto' || e.s === 'gioco' && !aperta(q, e))
  function domanda() { const l = sospesi().slice(0, 12); if (l.length) W.manda({ k: 'chi', l: l.map(([q, e]) => [q, impronta(e.w), e.s === 'gioco' ? e.p ? 2 : 1 : 0]) }, ''); return l.length }
  // Dopo sette giorni senza rivedersi ognuno riprende ciò che aveva messo da parte. I 'fatto' restano di più, così chi torna trova risposta
  function scadenze() { const l = L(), t = W.ora(); let n = 0; for (const [q, e] of Object.entries(l.a)) if (e.s === 'fatto' ? t - e.ts > 60 * DAY : t - e.ts > GIORNI * DAY && !W.gioca(q)) { delete l.a[q]; n++; if (e.s !== 'fatto') { metti(e.k, e.m); W.esito(q, 'scaduto', e) } } if (attesa() + n) W.salva(); return n }
  return { apri, ritira, impegna, punta, perso, vinto, patta, ricevi, domanda, scadenze, sospesi, trova, pegno, attesa, vivi }
}
// Registro riletto da un salvataggio, magari rovinato
export function raddrizza(l, valida, classi) {
  if (!ogg(l.a)) l.a = {}; if (!Array.isArray(l.r)) l.r = []; l.r = l.r.filter(c => Array.isArray(c) && valida(...c)); if (typeof l.io !== 'string') l.io = ''
  for (const [q, e] of Object.entries(l.a)) { if (codice(q) && ogg(e) && Number.isFinite(e.ts) && (e.s === 'fatto' || ['pronto', 'gioco'].includes(e.s) && typeof e.w === 'string' && classi.includes(e.k) && (e.m = pulisci(e.m, valida)) && (e.n = pulisci(e.n, valida)))) continue; delete l.a[q] } return l
}
