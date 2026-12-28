// Salvataggi JSON, uno per nome. Se il nome ha un PIN (pin.js) serve la chiave in 'x-chiave', altrimenti 401; senza PIN chi sa il nome legge e scrive.
// Ogni risposta dice in 'x-pin' se il nome ha un PIN (1) o no (0).
//   GET /salvataggio/<nome>  → { id, ts, dati } oppure null
//   PUT /salvataggio/<nome>  { id, basi, dati }  → 200 { id, ts } · 409 con la versione attuale se non discende da una delle 'basi'
// 'id' lo sceglie la pagina: così riconosce una sua scrittura anche se la risposta è andata persa.
// File: g-<nome>.json, .prec.json (la versione di prima), .copia.json (la più avanzata tra quelle sostituite da una meno avanzata).
import { copyFile, mkdir, open, readFile, readdir, rename, unlink } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { chiave, progresso, pulisciNome } from '../src/nomi.js'
import { PIN, apriPin } from './pin.js'
import { corpo, indirizzo, rispondi, Secchio } from './limiti.js'

export const MAX_BYTE = 192 * 1024, MAX_NOMI = 300
const ID = /^[a-z0-9]{8,24}$/, VIETATE = new Set(['__proto__', 'constructor', 'prototype'])

// Solo dati semplici: profondità, numero di valori e lunghezza dei testi limitati
export function sano(v, giu = 10, conta = { n: 40000 }) {
  if (--conta.n < 0) return false; if (v === null || typeof v === 'boolean') return true; if (typeof v === 'number') return Number.isFinite(v); if (typeof v === 'string') return v.length <= 400; if (typeof v !== 'object' || giu <= 0) return false
  if (Array.isArray(v)) return v.every(x => sano(x, giu - 1, conta)); return Object.keys(v).every(k => k.length <= 64 && !VIETATE.has(k) && sano(v[k], giu - 1, conta))
}
const oggetto = v => !!v && typeof v === 'object' && !Array.isArray(v)
const valida = d => oggetto(d) && Object.keys(d).every(k => ['ci', 'gear', 'ext'].includes(k)) && oggetto(d.gear) && Object.keys(d.gear).length <= 12 && Object.values(d.gear).every(oggetto) && (d.ext === undefined || oggetto(d.ext)) && sano(d)

export async function apriSalvataggi(dir) {
  await mkdir(dir, { recursive: true }); const nomi = new Set()
  for (const f of await readdir(dir)) { if (f.endsWith('.tmp')) await unlink(join(dir, f)).catch(() => { }); else { const m = /^[gp]-([^.]+)\.(prec\.)?json$/.exec(f); if (m) nomi.add(m[1]) } }   // i .tmp sono scritture interrotte
  const base = n => encodeURIComponent(chiave(n)), via = (b, che = '') => join(dir, `g-${b}${che}.json`)
  const apri = async f => { try { const s = JSON.parse(await readFile(f, 'utf8')); return ID.test(s?.id) && valida(s.dati) ? s : null } catch { return null } }
  // Se il file principale manca o è rovinato si usa la copia precedente
  const leggi = async b => { const s = await apri(via(b)); return s ? [s, true] : [await apri(via(b, '.prec')), false] }
  // Su Windows un antivirus può tenere aperto il file per un attimo: si riprova
  const scambia = async (da, a) => { for (let i = 0; ; i++) try { return await rename(da, a) } catch (e) { if (i > 6 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; await new Promise(r => setTimeout(r, 15 << i)) } }
  const atomico = async (dest, riempi) => { const t = `${dest}.${randomBytes(6).toString('hex')}.tmp`; try { await riempi(t); await scambia(t, dest) } catch (e) { await unlink(t).catch(() => { }); throw e } }
  const scriviFile = (dest, testo) => atomico(dest, async t => { const f = await open(t, 'wx'); try { await f.writeFile(testo); await f.sync() } finally { await f.close() } }), pin = apriPin(dir, scriviFile)
  const code = new Map()                                                // una scrittura alla volta per nome
  const inCoda = (b, f) => { const p = (code.get(b) || Promise.resolve()).then(f, f), q = p.catch(() => { }); code.set(b, q); q.then(() => { if (code.get(b) === q) code.delete(b) }); return p }

  const scrivi = (nome, { id, basi, dati }, chiave) => { const b = base(nome); return inCoda(b, async () => {
    if (!pin.vale(await pin.leggi(b), chiave)) return [401, { error: 'pin' }, { 'x-pin': '1' }]
    const [ora, intero] = await leggi(b)
    if (ora?.id === id) return [200, { id, ts: ora.ts }]; if (ora && !basi.includes(ora.id)) return [409, { id: ora.id, ts: ora.ts, dati: ora.dati }]
    if (!nomi.has(b)) { if (nomi.size >= MAX_NOMI) return [507, { error: 'full' }]; nomi.add(b) }
    if (intero) {
      await atomico(via(b, '.prec'), t => copyFile(via(b), t))
      const p = progresso(ora.dati); if (p > progresso(dati)) { const c = await apri(via(b, '.copia')); if (!c || progresso(c.dati) <= p) await atomico(via(b, '.copia'), t => copyFile(via(b), t)) }
    }
    const ts = Date.now(); await scriviFile(via(b), JSON.stringify({ v: 1, nome, id, ts, dati }))
    return [200, { id, ts }]
  }) }

  // Primo PIN o PIN nuovo: in coda con le scritture, così due richieste insieme non se lo rubano
  const nuovoPin = (nome, p, chiave) => { const b = base(nome); return inCoda(b, async () => {
    if (!pin.vale(await pin.leggi(b), chiave)) return [401, { error: 'pin' }]
    if (!nomi.has(b)) { if (nomi.size >= MAX_NOMI) return [507, { error: 'full' }]; nomi.add(b) } return [200, { chiave: await pin.metti(b, p) }]
  }) }

  const letture = new Secchio(30, 2), scritture = new Secchio(30, 2), nuovi = new Secchio(10, 360), cambi = new Secchio(10, 60), tutti = new Secchio(300, .1)   // per indirizzo, l'ultimo per tutto il server
  async function gestisci(q, r) {
    const chi = indirizzo(q), chiave = q.headers['x-chiave']; let nome = ''; try { nome = pulisciNome(decodeURIComponent(q.url.split('?')[0].slice('/salvataggio/'.length))) } catch { }
    if (!['GET', 'PUT', 'POST'].includes(q.method)) return rispondi(r, 405, { error: 'method' }); if (!nome) return rispondi(r, 400, { error: 'name' })
    if (!(q.method === 'GET' ? letture : q.method === 'PUT' ? scritture : cambi).prendi(chi) || !tutti.prendi('')) return rispondi(r, 429, { error: 'slow' }, { 'retry-after': '30' })
    if (q.method === 'GET') { const p = await pin.leggi(base(nome)), h = { 'x-pin': p ? '1' : '0' }; if (!pin.vale(p, chiave)) return rispondi(r, 401, { error: 'pin' }, h); const [s] = await leggi(base(nome)); return rispondi(r, 200, s && { id: s.id, ts: s.ts, dati: s.dati }, h) }
    // Il tipo JSON obbliga gli altri siti a chiedere il permesso (preflight), che qui non arriva mai
    if (!/^application\/json\b/.test(q.headers['content-type'] || '')) return rispondi(r, 415, { error: 'type' })
    const b = await corpo(q, q.method === 'POST' ? 200 : MAX_BYTE); if (!b) return rispondi(r, 413, { error: 'big' })
    let m; try { m = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b)) } catch { }
    if (q.method === 'POST') {
      const p = m?.nuovo ?? m?.pin; if (typeof p !== 'string' || !PIN.test(p)) return rispondi(r, 400, { error: 'data' }); if (m.nuovo === undefined) return rispondi(r, ...await pin.entra(base(nome), p, chi))
      if (!nomi.has(base(nome)) && !nuovi.prendi(chi)) return rispondi(r, 429, { error: 'slow' }, { 'retry-after': '360' }); return rispondi(r, ...await nuovoPin(nome, p, chiave))
    }
    if (!oggetto(m) || !ID.test(m.id) || !Array.isArray(m.basi) || m.basi.length > 20 || !valida(m.dati)) return rispondi(r, 400, { error: 'data' })
    if (!nomi.has(base(nome)) && !nuovi.prendi(chi)) return rispondi(r, 429, { error: 'slow' }, { 'retry-after': '360' })
    rispondi(r, ...await scrivi(nome, m, chiave))
  }
  return { gestisci }
}
