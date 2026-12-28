// Giocare insieme: fino a 4 nella stessa stanza, con un codice di quattro lettere. Un giocatore è l'OSPITE: il suo browser simula nemici, boss e
// bottino; il server (server/stanza.js) inoltra e tiene l'ultimo stato. Ogni luogo (update.zone, un codice 0-65535 qualsiasi) ha il suo ospite. Se l'ospite esce, cade, tace o va in secondo piano, il server ne sceglie un altro.
// Pesa poco e non fa nulla finché non si chiama join: la libreria di rete (/colyseus.js) si scarica solo lì.
//
//   await join(codice, profilo)  '' crea una stanza; restituisce il codice. profilo { name, cls, lv, mxh, mxm, gear, dove, zone }; dove = JSON corto che dice agli altri dove si è.
//                                Con riapri = true una stanza chiusa si riapre con lo stesso codice (link, rientri tardivi)
//                                Errori (err.message): offline · no_room · room_full · server_full · slow
//   await rejoin()               dopo una ricarica della pagina: il codice, o null se il posto (15 s) è scaduto
//   leave()                      esce e libera subito il posto
//   room()                       null fuori da una stanza, altrimenti { code, me, host, down, others }: others = quanti altri ci sono; me e host (del luogo in cui si è, '' finché non si sa) sono id, down = connessione caduta, si sta rientrando
//   isHost()                     true anche da soli: chi simula il mondo è sempre lui
//   update(me)                   ogni fotogramma: { x, z, yaw, hp, mp, at, mv, zone, st } + profilo. Spedisce da sé 15 volte al secondo, il profilo solo se cambia
//   players()                    gli altri, interpolati: { id, name, cls, lv, x, z, yaw, hp, mxh, mp, mxm, zone, at, mv, st, gear, dove, on, slot }. on = collegato. Oggetti riusati: non tenerli
//   sendFoes(zona, lista)        solo ospite, ogni fotogramma (spedisce 10 volte al secondo): forma dei nemici in filo.js
//   foes(zona)                   solo chi non ospita: nemici interpolati. Lista e oggetti riusati
//   sendWorld(dati)              solo ospite, quando cambia qualcosa di lento (boss, sigilli, bottino a terra): oggetto JSON fino a 16 KB, sostituisce il precedente
//   world()                      l'ultimo ricevuto o inviato
//   sendActs(lista)              solo ospite: fatti da mostrare agli altri del luogo (segni a terra, tiri, morti); evento 'net.acts'. lag() = ritardo in ms con cui si vedono i nemici
//   hit([nemico, danno, ...])    colpo di questo giocatore, forma in filo.js; arriva all'ospite (anche a sé stessi, se si ospita)
//   send(tipo, dati, a)          evento qualsiasi (chat, corvo, scambio, cura): a = id, 'host', 'here' (chi è nello stesso luogo) o niente per tutti gli altri. JSON fino a 2 KB, tipo di 1-16 lettere minuscole
//
// Eventi sul bus: 'net.room' {players, host} entrate, uscite, profili · 'net.host' {me, foes, world} tocca a me simulare, dall'ultimo stato (foes: { zona, n, l } o null)
//   'net.guest' non sono più l'ospite · 'net.world' dati · 'net.hit' {from, hits} · 'net.<tipo>' {from, d} · 'net.lost' {to, type} destinatario assente
//   'net.down' / 'net.up' connessione · 'net.left' {why} fuori dalla stanza
// I dati arrivano da altri giocatori: scriverli sempre come testo (mai innerHTML) e controllare i valori prima di usarli.
import { emit } from './bus.js'
import { Traccia, mescola } from './interpola.js'
import { pulisciCodice } from './nomi.js'
import { COLPO, HZ_FOES, HZ_ME, MAX_ATTI, MAX_COLPI, MAX_DOVE, MAX_EVENTO, MAX_GEAR, MAX_MONDO, leggiNemici, scriviNemici } from './filo.js'

const GETTONE = 'torbaria-stanza', MORTA = 6000, ora = () => performance.now()
let R = null, S = null, entrando = null                                 // stanza del SDK, nostro stato
const nuovo = code => ({ code, me: '', host: '', zona: 0, down: false, altri: new Map(), lista: [], tf: new Traccia(HZ_FOES), liberi: [], fuori: [], pezzi: [], ultimiF: null, mondo: null, colpi: [], tP: 0, tF: 0, tProf: 0, prof: '', sentito: ora(), battito: 0 })
const json = s => { try { return JSON.parse(s) } catch { return null } }
const manda = (tipo, d) => { if (R && !S.down && R.connection.isOpen) R.send(tipo, d) }   // da scollegati non si accoda nulla: arriverebbe vecchio
const profilo = p => { let g = JSON.stringify(p.gear ?? null); if (g.length > MAX_GEAR) g = 'null'; return { name: p.name, cls: p.cls, lv: p.lv, mxh: Math.round(p.mxh) || 1, mxm: Math.round(p.mxm) || 1, gear: g, dove: (d => d.length > MAX_DOVE ? 'null' : d)(JSON.stringify(p.dove ?? null)) } }

async function entra(come, codice, opz, riapri, prova = 0) {
  if (riapri) { try { return await entra(come, codice, opz) } catch (e) { if (e.message !== 'no_room') throw e } try { return await entra('entra', '', { ...opz, code: codice }) } catch (e) { if (e.message !== 'no_room') throw e } return entra(come, codice, opz) }   // due insieme: chi arriva secondo entra
  let C; try { ({ Client: C } = await import('/colyseus.js')) } catch { throw new Error('offline') }
  let r; try { const c = new C(location.origin); r = come === 'rientra' ? await c.reconnect(codice) : codice ? await c.joinById(codice, opz) : await c.create('torbaria', opz) } catch (e) { const noto = ['no_room', 'room_full', 'server_full', 'slow'].includes(e?.message); if (!noto && !prova && come !== 'rientra') { await new Promise(r => setTimeout(r, 700)); return entra(come, codice, opz, false, 1) }   // una connessione caduta proprio ora: si riprova una volta
    throw new Error(['no_room', 'room_full', 'server_full', 'slow'].includes(e?.message) ? e.message : 'offline') }
  R = r; const s = S = nuovo(r.roomId); s.me = r.sessionId; s.zona = come === 'rientra' ? null : opz?.zone || 0; Object.assign(r.reconnection, { minUptime: 0, maxDelay: 2000, maxRetries: 10, maxEnqueuedMessages: 0 }); ascolta(r, s); s.battito = setInterval(() => batti(r, s), 1000); gettone(); return s.code
}
const gettone = () => { try { R ? sessionStorage.setItem(GETTONE, R.reconnectionToken) : sessionStorage.removeItem(GETTONE) } catch { } }
function ascolta(r, s) {
  const su = (t, f) => r.onMessage(t, d => { if (S === s) { s.sentito = ora(); f(d) } })
  const qui = z => { if (s.zona === null) s.zona = z; return z === s.zona }   // dopo una ricarica il luogo lo ricorda il server
  su('b', () => { })
  su('r', d => {                                                        // elenco dei giocatori e ospite
    const era = s.host, io = d.players.find(g => g.id === s.me); s.dove = json(io?.dove ?? null); s.host = io && qui(io.zona) ? d.players.find(g => g.zona === s.zona && g.ospita)?.id || '' : ''; const vivi = new Set()   // finché il server non sa che ho cambiato luogo, l'ospite non si conosce
    for (const g of d.players) { if (g.id === s.me) continue; vivi.add(g.id); let p = s.altri.get(g.id); if (!p) s.altri.set(g.id, p = { v: { x: 0, z: 0, yaw: 0, hp: 0, mp: 0, at: 0, mv: 0, zone: -1, st: 0 }, tr: new Traccia(HZ_ME), g: '', w: '' }); const { gear, dove, zona, ospita, ...resto } = g; Object.assign(p.v, resto); p.v.posto = zona; if (gear !== p.g) { p.g = gear; p.v.gear = json(gear) } if (dove !== p.w) { p.w = dove; p.v.dove = json(dove) } }
    for (const id of s.altri.keys()) if (!vivi.has(id)) s.altri.delete(id)
    if (s.altri.size && !s.eran) s.tP = s.tF = 0; s.eran = s.altri.size   // arriva qualcuno: si torna subito al ritmo pieno
    if (era !== s.host) { s.tf.azzera(); if (era === s.me) emit('net.guest', {}) } emit('net.room', { players: d.players.length, host: s.host })
  })
  su('p', ([slot, t, x, z, yaw, hp, mp, at, mv, zone, st]) => { for (const p of s.altri.values()) if (p.v.slot === slot) { const o = p.tr.metti(t, ora(), Object.assign(p.libero || {}, { x, z, yaw, hp, mp, at, mv, zone, st })); p.libero = o; return } })
  su('f', b => { if (s.host === s.me || b[4] * 256 + b[5] !== s.zona) return; const q = leggiNemici(b, s.liberi.pop()); s.ultimiF = b; const v = s.tf.metti(q.t, ora(), q); if (v) s.liberi.push(v) })
  su('w', d => { if (!qui(d.z)) return; s.mondo = json(d.t); emit('net.world', s.mondo) }); su('a', d => { if (!qui(d.z) || s.host === s.me) return; const l = json(d.t); if (Array.isArray(l)) emit('net.acts', l) })
  su('o', d => { if (!qui(d.z)) return; s.host = s.me; s.tf.azzera(); if (d.w) s.mondo = json(d.w); const b = d.f || s.ultimiF; emit('net.host', { me: s.me, foes: b ? leggiNemici(b) : null, world: s.mondo }) })
  su('h', d => emit('net.hit', { from: d.from, hits: d.h }))
  su('e', d => { const v = json(d.d); if (v !== null || d.d === 'null') emit('net.' + d.t, { from: d.from, d: v }) }); su('x', d => emit('net.lost', { to: d.to, type: d.t }))
  r.onDrop(() => { if (S !== s) return; s.down = true; emit('net.down', {}) }); r.onReconnect(() => setTimeout(() => { if (S !== s) return; s.down = false; s.sentito = ora(); s.prof = ''; s.tf.azzera(); for (const p of s.altri.values()) p.tr.azzera(); gettone(); presenza(); emit('net.up', {}) }))   // un attimo dopo: il SDK aggiorna il gettone solo a evento finito
  r.onLeave(c => { if (S === s) chiudi(c === 4000 ? 'left' : c === 4001 ? 'server' : 'lost') }); r.onError(() => { })
}
function chiudi(why) { clearInterval(S.battito); clearTimeout(S.tc); R = S = null; gettone(); emit('net.left', { why }) }
function batti(r, s) { if (S !== s || s.down) return; if (ora() - s.sentito > MORTA && !document.hidden) { s.sentito = ora(); return r.connection.close(4010) } manda('b') }   // silenzio lungo: la linea è morta, il SDK rientra (4010)
const presenza = () => { if (R) { S.sentito = ora(); manda('v', document.hidden) } }
if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', presenza); addEventListener('pagehide', () => manda('v', true)) }

const conZona = p => ({ ...profilo(p), zone: p.zone | 0 })
export function join(code, p, riapri) {
  if (R) leave(); const c = pulisciCodice(code); if (code && !c) return Promise.reject(new Error('no_room')); return entrando ||= entra('entra', c, conZona(p), riapri && c).finally(() => entrando = null)
}
export async function rejoin() { let g = null; try { g = sessionStorage.getItem(GETTONE) } catch { } if (R || entrando || !g) return S?.code ?? null; try { return await (entrando = entra('rientra', g)) } catch { gettone(); return null } finally { entrando = null } }
export function leave() { if (!R) return; const r = R; chiudi('left'); r.reconnection.enabled = false; r.leave() }
export const room = () => S && { code: S.code, me: S.me, host: S.host, down: S.down, others: S.altri.size }
const passo = hz => S.altri.size ? 1000 / hz : 1000                       // da soli nella stanza basta un aggiornamento al secondo
export const where = () => S?.dove ?? null                               // il mio luogo secondo il server: serve dopo una ricarica
export const isHost = () => !S || S.host === S.me
export const world = () => S?.mondo ?? null

export function update(m) {
  if (!R || S.down) return; const t = ora(), z = m.zone | 0; if (z !== S.zona) { S.zona = z; S.host = ''; S.tP = S.tProf = 0; S.mondo = null; S.ultimiF = null; S.tf.azzera(); S.colpi.length = 0 } if (t < S.tP) return; S.tP = Math.max(S.tP + passo(HZ_ME), t)
  const c = v => Math.round(v * 100) / 100 || 0; manda('p', [Math.round(t), c(m.x), c(m.z), c(m.yaw), Math.round(m.hp) || 0, Math.round(m.mp) || 0, c(m.at), c(+m.mv), z, m.st | 0])
  if (t > S.tProf) { S.tProf = t + 500; const p = profilo(m), k = JSON.stringify(p); if (k !== S.prof) { S.prof = k; manda('m', p) } }
}
export function players() {
  if (!S) return VUOTA; const l = S.lista, t = ora(); let n = 0
  for (const p of S.altri.values()) { if (!p.tr.a(t)) continue; const a = p.tr.A.s, b = p.tr.B.s, v = p.v, s = p.tr.f < 1 ? a : b; if (a.zone !== b.zone) { v.x = s.x; v.z = s.z; v.yaw = s.yaw } else mescola(v, a, b, p.tr); v.hp = b.hp; v.mp = b.mp; v.at = b.at < a.at ? s.at : a.at + (b.at - a.at) * p.tr.f; v.mv = s.mv; v.zone = s.zone; v.st = b.st; l[n++] = v }
  l.length = n; return l
}
const VUOTA = []
export function sendFoes(zona, l) { if (!R || S.down || S.host !== S.me) return; const t = ora(); if (t < S.tF) return; S.tF = Math.max(S.tF + passo(HZ_FOES), t); if (R.connection.isOpen) R.sendBytes('f', scriviNemici(t, zona, l)) }
export const foesDue = () => !!R && !S.down && S.host === S.me && ora() >= S.tF   // è ora di spedire i nemici?
export const lag = () => S ? S.tf.rit : 0
export function foes(zona) {
  if (!S || S.host === S.me || !S.tf.a(ora())) return VUOTA; const { A, B } = S.tf, a = A.s, b = B.s, l = S.fuori; let n = 0; if (b.zona !== zona) return VUOTA
  for (let i = 0; i < b.n; i++) { const e = b.l[i], o = S.pezzi[n] ||= {}; let d = a.zona === zona && i < a.n && a.l[i].id === e.id ? a.l[i] : null; if (!d && a.zona === zona) for (let j = 0; j < a.n; j++) if (a.l[j].id === e.id) { d = a.l[j]; break } o.id = e.id; o.k = e.k; o.st = e.st; o.hp = e.hp; o.mx = e.mx; o.tr = e.tr; o.s = e.s; o.dm = e.dm; d ||= e; mescola(o, d, e, S.tf); o.y = d.y + (e.y - d.y) * S.tf.f; o.at = e.at < d.at ? e.at : d.at + (e.at - d.at) * S.tf.f; l[n++] = o }
  l.length = n; return l
}
export function sendWorld(d) { if (!R || S.host !== S.me) return false; const t = JSON.stringify(d); if (t.length > MAX_MONDO) return false; S.mondo = d; manda('w', { z: S.zona, t }); return true }
export function sendActs(l) { if (!R || S.host !== S.me) return false; const t = JSON.stringify(l); if (t.length > MAX_ATTI) return l.length > 1 && sendActs(l.slice(0, l.length >> 1)) && sendActs(l.slice(l.length >> 1)); manda('a', { z: S.zona, t }); return true }
export function hit(h) {
  if (!S) return emit('net.hit', { from: '', hits: [h] }); if (S.host === S.me) return emit('net.hit', { from: S.me, hits: [h] })
  S.colpi.push(Array.from({ length: COLPO }, (_, i) => +h[i] || 0)); if (S.colpi.length >= MAX_COLPI) return scarica(); S.tc ||= setTimeout(scarica, 40)   // i colpi vicini viaggiano insieme
}
function scarica() { if (!S) return; clearTimeout(S.tc); S.tc = 0; if (S.colpi.length) manda('h', S.colpi.splice(0)) }
export function send(type, d, to) { if (!R || S.down || !/^[a-z]{1,16}$/.test(type)) return false; const t = JSON.stringify(d ?? null); if (t.length > MAX_EVENTO) return false; manda('e', { t: type, to: to || '', d: t }); return true }
