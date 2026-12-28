// Avvio delle stanze dentro il server della pagina. Le rotte di Colyseus non si montano: si passa solo da qui, con limiti propri.
//   GET /stanze: stanze aperte, per scegliere dove entrare
//   POST /matchmake/create/torbaria · /matchmake/joinById/<codice> · /matchmake/reconnect/<codice>, poi il websocket /<processo>/<codice>?sessionId=
import { matchMaker, Server } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import { corpo, indirizzo, rispondi, Secchio } from './limiti.js'
import { MAX_GEAR, MAX_MONDO } from '../src/filo.js'
import { pulisciCodice } from '../src/nomi.js'
import { Stanza } from './stanza.js'

const NOMI = ['torbaria', 'torbiera']                                   // il secondo è il nome di prima: serve alle pagine rimaste aperte
const PER_INDIRIZZO = 12                                                // websocket aperti insieme da una stessa rete
export async function apriStanze(web) {
  const zitto = { debug() { }, info() { }, trace() { }, log() { }, warn: (...a) => console.warn('stanze:', ...a), error: (...a) => /server_full|not found|locked|expired|early_leave/.test(a[0]?.message ?? a[0]) || console.error('stanze:', ...a) }
  const trasporto = new WebSocketTransport({ noServer: true, maxPayload: MAX_MONDO * 3 + 1024 }), colyseus = new Server({ transport: trasporto, greet: false, gracefullyShutdown: false, logger: zitto })
  for (const n of NOMI) colyseus.define(n, Stanza); await matchMaker.accept(); trasporto.attachToServer(web, { filter: () => false })   // solo per il controllo dei collegamenti morti: la porta la apriamo noi qui sotto
  const aperti = new Map(), entrate = new Secchio(40, 3), create = new Secchio(20, 5), sguardi = new Secchio(40, .5), porte = new Secchio(60, 1)
  web.on('upgrade', (q, s, testa) => {
    const chi = indirizzo(q), n = aperti.get(chi) || 0; s.on('error', () => { }); if (!/^\/[\w-]{1,32}\/[A-Z]{4}\?(?=.*\bsessionId=)[\w=&-]{1,300}$/.test(q.url) || n >= PER_INDIRIZZO || !porte.prendi(chi)) return s.destroy()
    aperti.set(chi, n + 1); s.once('close', () => { const k = aperti.get(chi) - 1; k > 0 ? aperti.set(chi, k) : aperti.delete(chi) }); trasporto.wss.handleUpgrade(q, s, testa, w => trasporto.wss.emit('connection', w, q))
  })
  function elenco(q, r) {
    if (q.method !== 'GET') return rispondi(r, 405, { error: 'method' }); if (!sguardi.prendi(indirizzo(q))) return rispondi(r, 429, { error: 'slow' })
    rispondi(r, 200, [...Stanza.vive].map(s => s.scheda()).filter(Boolean).sort((a, b) => a.c < b.c ? -1 : 1))
  }
  return { elenco, async gestisci(q, r) {
    const [, , come, dove] = q.url.split('?')[0].split('/'), chi = indirizzo(q); if (q.method !== 'POST') return rispondi(r, 405, { error: 'method' })
    if (!(come === 'create' && NOMI.includes(dove)) && !(['joinById', 'reconnect'].includes(come) && pulisciCodice(dove) === dove)) return rispondi(r, 404, { error: 'no_room' })
    if (!entrate.prendi(chi) || come === 'create' && !create.prendi(chi)) return rispondi(r, 429, { error: 'slow' }); if (!/^application\/json\b/.test(q.headers['content-type'] || '')) return rispondi(r, 415, { error: 'type' })
    const b = await corpo(q, MAX_GEAR * 3 + 2000); if (!b) return rispondi(r, 413, { error: 'big' }); let o; try { o = JSON.parse(b) } catch { } if (!o || typeof o !== 'object' || Array.isArray(o)) return rispondi(r, 400, { error: 'data' })
    // Solo i campi attesi arrivano a Colyseus
    const opz = come === 'reconnect' ? { reconnectionToken: String(o.reconnectionToken || '').slice(0, 64) } : { name: o.name, cls: o.cls, lv: o.lv, mxh: o.mxh, mxm: o.mxm, gear: o.gear, dove: o.dove, zone: o.zone, ...(come === 'create' && { code: o.code }) }
    try { rispondi(r, 200, await matchMaker.controller.invokeMethod(come, dove, opz, { headers: new Headers(), ip: chi })) }
    catch (e) { const t = String(e.message); rispondi(r, 409, { error: /server_full/.test(t) ? 'server_full' : /locked|seat|full/.test(t) ? 'room_full' : 'no_room' }) }
  } }
}
