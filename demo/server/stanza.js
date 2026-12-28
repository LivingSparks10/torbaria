// Una stanza: inoltra i messaggi, tiene l'ultimo stato del mondo e sceglie l'ospite. Non simula nulla.
// Ogni luogo (codice di zona) ha il suo ospite e il suo mondo: chi va altrove gioca lì, e chi lo raggiunge entra nella stessa simulazione.
// Arrivano: 'p' posizione · 'm' profilo · 'f' nemici, 'w' mondo e 'a' atti (solo dall'ospite del luogo) · 'h' colpi · 'e' eventi · 'v' in secondo piano · 'b' battito
// Partono:  'r' elenco e ospite · 'o' "ora ospiti tu", con l'ultimo stato · 'x' destinatario assente · e i messaggi inoltrati
import { randomInt } from 'node:crypto'
import { CloseCode, matchMaker, Room } from '@colyseus/core'
import { COLPO, MAX_ATTI, MAX_COLPI, MAX_DOVE, MAX_EVENTO, MAX_FOES, MAX_GEAR, MAX_MONDO, PASSO, POSTI, RIENTRO, TESTA } from '../src/filo.js'
import { LETTERE, pulisciCodice, pulisciNome } from '../src/nomi.js'
import { LimiteMessaggi, LimiteStanze } from './limiti.js'

export const MAX_STANZE = 60, MUTO = 3000                               // un ospite zitto per 3 s lascia il posto
// Al secondo: il doppio o il triplo di quanto manda il gioco, perché dopo uno stallo la coda arriva tutta insieme
const LIMITI = { p: 45, f: 30, w: 12, a: 50, h: 60, e: 24, m: 8, v: 6, b: 6 }
const num = (v, max = 1e6) => Number.isFinite(v) && Math.abs(v) <= max, intero = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : a
const profilo = p => ({ name: pulisciNome(p?.name) || 'Stranger', cls: typeof p?.cls === 'string' && /^[a-z]{1,20}$/.test(p.cls) ? p.cls : '', lv: intero(p?.lv, 1, 200), mxh: intero(p?.mxh, 1, 1e6), mxm: intero(p?.mxm, 1, 1e6), gear: typeof p?.gear === 'string' && p.gear.length <= MAX_GEAR ? p.gear : 'null', dove: typeof p?.dove === 'string' && p.dove.length <= MAX_DOVE ? p.dove : 'null' })
const luogo = v => Number.isInteger(v) && v >= 0 && v <= 65535 ? v : 0

export class Stanza extends Room {
  static limite = new LimiteStanze(MAX_STANZE)
  static vive = new Set()
  // Per l'elenco pubblico: posti, livello più alto e classi. Mai i nomi, perché chi sa un nome apre il suo salvataggio. Null se non c'è nessuno davvero
  scheda() { const l = [...this.gente.values()].filter(g => g.on && Date.now() - g.visto < 8000); return l.length ? { c: this.roomId, n: Math.min(POSTI, this.gente.size), lv: Math.max(...l.map(g => g.prof.lv)), cls: l.map(g => g.prof.cls) } : null }
  onCreate(opz) {
    const c = pulisciCodice(opz?.code); if (c && matchMaker.getLocalRoomById(c)) throw new Error('no_room')
    if (!Stanza.limite.prendi()) throw new Error('server_full'); this.presa = true   // subito e senza attese: due creazioni insieme non passano
    if (c) this.roomId = c   // un link vecchio riapre la sua stanza
    else do this.roomId = Array.from({ length: 4 }, () => LETTERE[randomInt(LETTERE.length)]).join(''); while (matchMaker.getLocalRoomById(this.roomId))
    Stanza.vive.add(this); this.maxClients = POSTI; this.patchRate = null; this.gente = new Map(); this.luoghi = new Map(); this.conta = new LimiteMessaggi(LIMITI)
    const su = (tipo, f) => this[tipo === 'f' ? 'onMessageBytes' : 'onMessage'](tipo, (c, d) => { const g = this.gente.get(c.sessionId); if (g && this.passa(c, tipo)) { g.visto = Date.now(); f(c, g, d, this.luoghi.get(g.zona)) } }), altri = (tipo, d, c) => this.broadcast(tipo, d, { except: c })
    const qui = (tipo, d, g) => { for (const o of this.gente.values()) if (o !== g && o.zona === g.zona) this.a(o.id)?.send(tipo, d) }
    su('p', (c, g, d) => { if (!Array.isArray(d) || d.length !== 10 || !d.every(v => num(v, 1e10))) return; g.p = [g.slot, ...d]; altri('p', g.p, c); if (d[8] !== g.zona) this.cambia(g, luogo(d[8])) })
    su('m', (c, g, d) => { g.prof = profilo(d); this.elenco() })
    su('f', (c, g, b, l) => { if (c.sessionId !== l.ospite || b.length < TESTA || b.length > TESTA + MAX_FOES * PASSO || (b.length - TESTA) % PASSO || b[4] * 256 + b[5] !== g.zona) return; l.nemici = Uint8Array.from(b); for (const o of this.gente.values()) if (o !== g && o.zona === g.zona) this.a(o.id)?.sendBytes('f', l.nemici) })   // copia: il buffer di arrivo si riusa
    su('w', (c, g, d, l) => { if (c.sessionId !== l.ospite || d?.z !== g.zona || typeof d.t !== 'string' || d.t.length > MAX_MONDO) return; l.mondo = d.t; qui('w', { z: g.zona, t: d.t }, g) })
    su('a', (c, g, d, l) => { if (c.sessionId !== l.ospite || d?.z !== g.zona || typeof d.t !== 'string' || d.t.length > MAX_ATTI) return; qui('a', { z: g.zona, t: d.t }, g) })
    su('h', (c, g, l, q) => { if (c.sessionId === q.ospite || !Array.isArray(l) || !l.length || l.length > MAX_COLPI || !l.every(h => Array.isArray(h) && h.length === COLPO && h.every(v => num(v)) && h[1] >= 0)) return; this.a(q.ospite)?.send('h', { from: c.sessionId, h: l }) })
    su('e', (c, g, d, l) => {
      if (typeof d?.t !== 'string' || !/^[a-z]{1,16}$/.test(d.t) || RISERVATI.has(d.t) || typeof d.d !== 'string' || d.d.length > MAX_EVENTO || typeof d.to !== 'string') return
      const m = { from: c.sessionId, t: d.t, d: d.d }; if (!d.to) return altri('e', m, c); if (d.to === 'here') return qui('e', m, g); const chi = this.a(d.to === 'host' ? l.ospite : d.to); chi ? chi.send('e', m) : c.send('x', { to: d.to.slice(0, 32), t: d.t })
    })
    su('v', (c, g, via) => { g.via = via === true; this.scegli(g.zona) }); su('b', c => c.send('b'))
    this.onMessage('*', c => this.passa(c, 'e'))                        // tipi sconosciuti: ignorati, ma contano
    this.guardia = setInterval(() => { for (const [z, l] of this.luoghi) { const h = this.gente.get(l.ospite); if (h && this.gente.size > 1 && Date.now() - h.visto > MUTO) this.scegli(z) } }, 1000)
  }
  a(id) { const g = this.gente.get(id); return g?.on ? this.clients.getById(id) : undefined }
  passa(c, tipo) {
    const v = this.conta.prendi(c.sessionId, tipo); if (v === 'ok') return true
    if (v === 'fuori') { const g = this.gente.get(c.sessionId); if (g && !g.cacciato) { g.cacciato = true; console.warn(`stanza ${this.roomId}: raffica di '${tipo}', sessione chiusa`); c.leave(CloseCode.CONSENTED) } } return false
  }
  elenco() { this.broadcast('r', { players: [...this.gente.values()].map(g => ({ id: g.id, slot: g.slot, on: g.on, zona: g.zona, ospita: this.luoghi.get(g.zona)?.ospite === g.id, ...g.prof })) }) }
  // In ogni luogo resta l'ospite attuale finché è presente e sveglio; altrimenti il primo posto che lo è. Se nessuno lo è, chi è almeno collegato
  scegli(z) {
    const q = this.luoghi.get(z); if (!q) return; const di = [...this.gente.values()].filter(g => g.zona === z); if (!di.length) return this.luoghi.delete(z)
    const ok = g => g && g.on && !g.via && Date.now() - g.visto <= MUTO, h = di.find(g => g.id === q.ospite); if (ok(h)) return
    const l = di.sort((a, b) => a.slot - b.slot), n = l.find(ok) || (h?.on ? h : l.find(g => g.on)); if (!n || n === h) return
    q.ospite = n.id; this.a(n.id)?.send('o', { z, f: q.nemici, w: q.mondo }); this.elenco()
  }
  entra(g, z) { g.zona = z; if (!this.luoghi.has(z)) this.luoghi.set(z, { ospite: '', nemici: null, mondo: '' }); this.scegli(z) }
  cambia(g, z) { const era = g.zona; this.entra(g, z); this.scegli(era); this.elenco(); this.stato(g) }
  // Il mondo del luogo per chi arriva e non lo simula
  stato(g) { const l = this.luoghi.get(g.zona), c = this.a(g.id); if (!c || l.ospite === g.id) return; if (l.mondo) c.send('w', { z: g.zona, t: l.mondo }); if (l.nemici) c.sendBytes('f', l.nemici) }
  accogli(c) { this.elenco(); this.stato(this.gente.get(c.sessionId)); for (const g of this.gente.values()) if (g.p && g.id !== c.sessionId) c.send('p', g.p) }
  onJoin(c, opz) {
    const presi = new Set([...this.gente.values()].map(g => g.slot)); let slot = 0; while (presi.has(slot)) slot++
    const g = { id: c.sessionId, slot, on: true, via: false, visto: Date.now(), p: null, prof: profilo(opz) }; this.gente.set(c.sessionId, g); this.entra(g, luogo(opz?.zone)); this.accogli(c)
  }
  // Connessione caduta: il posto resta 15 secondi. Se non torna, Colyseus chiama onLeave
  async onDrop(c) { const g = this.gente.get(c.sessionId); if (g) { g.on = false; this.scegli(g.zona); this.elenco() } try { await this.allowReconnection(c, RIENTRO) } catch { } }
  onReconnect(c) { const g = this.gente.get(c.sessionId); if (!g) return; g.on = true; g.via = false; g.visto = Date.now(); const l = this.luoghi.get(g.zona); if (l.ospite === g.id) c.send('o', { z: g.zona, f: l.nemici, w: l.mondo }); else this.scegli(g.zona); this.accogli(c) }
  onLeave(c) { this.conta.scorda(c.sessionId); const g = this.gente.get(c.sessionId); if (!g) return; this.gente.delete(c.sessionId); this.scegli(g.zona); this.elenco() }
  onDispose() { Stanza.vive.delete(this); clearInterval(this.guardia); if (this.presa) { this.presa = false; Stanza.limite.lascia() } }
  onUncaughtException(e, dove) { if (!/server_full|no_room/.test(e.message + e.cause?.message)) console.error(`stanza ${this.roomId}, ${dove}:`, e.message) }   // un errore qui non ferma pagina e salvataggi
}
const RISERVATI = new Set(['room', 'host', 'guest', 'world', 'hit', 'lost', 'down', 'up', 'left', 'acts', 'back'])   // nomi degli eventi di net.js: un giocatore non può fingerli
