// Prova del server: npm run prova:server. Avvia serve.mjs vero su una porta di prova, con i salvataggi in una cartella temporanea.
// La parte col browser usa playwright-core (non è tra le dipendenze): variabile PLAYWRIGHT_CORE = cartella del pacchetto. Se manca, lo dice e la salta.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { progresso, pulisciNome } from '../src/nomi.js'
import { MAX_BYTE } from './salvataggi.js'

const QUI = import.meta.dirname, PORTA = Number(process.env.PORT) || 8920, BASE = `http://127.0.0.1:${PORTA}`, dir = mkdtempSync(join(tmpdir(), 'torbaria-server-')), dorme = ms => new Promise(r => setTimeout(r, ms))
const guai = [], saltate = []; let fatte = 0
const vero = (c, t) => { if (!c) throw new Error(t) }, uguale = (a, b, t) => vero(JSON.stringify(a) === JSON.stringify(b), `${t}: ${JSON.stringify(a)} invece di ${JSON.stringify(b)}`)
const prova = async (nome, f) => { try { await f(); fatte++; console.log('  ok  ' + nome) } catch (e) { guai.push(`${nome}: ${e.message.split('\n')[0]}`); console.log('  NO  ' + nome + ': ' + e.message.split('\n')[0]) } }
const finche = async (f, t, ms = 8000) => { const fine = Date.now() + ms; for (;;) { const v = await f(); if (v) return v; if (Date.now() > fine) throw new Error('tempo scaduto: ' + t); await dorme(60) } }

let server, uscite = ''
async function accendi() {
  server = spawn(process.execPath, ['serve.mjs'], { cwd: join(QUI, '..'), env: { ...process.env, PORT: PORTA, SALVATAGGI: dir }, stdio: ['ignore', 'pipe', 'pipe'] }); for (const s of [server.stdout, server.stderr]) s.on('data', b => uscite += b)
  await finche(() => fetch(BASE + '/manifest.json').then(r => r.ok, () => false), 'avvio del server')
}
const spegni = () => new Promise(r => { server.once('exit', r); server.kill('SIGKILL') })
// Ogni prova finge un indirizzo diverso, come fa Cloudflare, per non consumare i limiti delle altre
let ip = 1; const nuovoIp = () => `203.0.113.${ip++}`
const id = () => Math.random().toString(36).slice(2, 12).padEnd(10, '0'), partita = (lv, altro = {}) => ({ ci: 0, gear: { barbaro: { eq: {}, bag: [], lv, xp: 0, rk: [0, 0, 0], pts: 0 } }, ext: {}, ...altro })
const leggi = (n, da = nuovoIp(), k = '') => fetch(`${BASE}/salvataggio/${encodeURIComponent(n)}`, { headers: { 'cf-connecting-ip': da, ...(k && { 'x-chiave': k }) } })
const pin = (n, corpo, da = nuovoIp(), k = '') => fetch(`${BASE}/salvataggio/${encodeURIComponent(n)}`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': da, ...(k && { 'x-chiave': k }) }, body: JSON.stringify(corpo) })
const scrivi = (n, corpo, da = nuovoIp(), h = {}) => fetch(`${BASE}/salvataggio/${encodeURIComponent(n)}`, { method: 'PUT', headers: { 'content-type': 'application/json', 'cf-connecting-ip': da, ...h }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) })

// Browser: due contesti separati sono due telefoni
let browser = null
{ const p = process.env.PLAYWRIGHT_CORE; for (const f of [p && join(p, 'index.mjs'), join(QUI, '../node_modules/playwright-core/index.mjs')]) if (f && existsSync(f) && !browser) browser = await (await import(pathToFileURL(f))).chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] }) }
const errori = []
async function telefono(url = BASE, misura = { width: 844, height: 390 }) {
  const c = await browser.newContext({ viewport: misura, hasTouch: true }), p = await c.newPage(); p.on('pageerror', e => errori.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource|WebSocket connection/.test(m.text()) && errori.push(m.text()))
  await p.goto(url); await pronta(p); return p
}
const pronta = p => p.waitForFunction(() => window.__demo?.ready(), null, { timeout: 40000 })
const stato = p => p.evaluate(() => window.__demo?.cloud().stato() || null).catch(() => null)
const chiama = async (p, nome, cifre = '2580') => { await p.fill('#pname', nome); await p.press('#pname', 'Enter'); if (cifre && pulisciNome(nome)) { await p.waitForSelector('#pin', { timeout: 6000 }); await digita(p, cifre) } }
const digita = async (p, cifre) => { for (const c of cifre) await p.click(`#pin .pt button:has-text("${c}")`); const s = p.locator('#pin .pt >> text=Save'); if (await s.count()) await s.click() }
const mio = async (p, n) => (await leggi(n, nuovoIp(), (await stato(p))?.chiave)).json()
const scritto = p => finche(async () => { const s = await stato(p); return s?.id && !s.volo && /Saved online|Loaded|stronger|New player|other save/.test(s.testo) && s }, 'salvataggio in rete', 15000)
const livello = p => p.evaluate(() => __demo.gear().lv).catch(() => 0)
// Gioca un attimo e porta il livello a n, poi salva come fa il gioco
const cresci = (p, n) => p.evaluate(n => { const g = __demo.gear(); g.lv = n; __demo.openBag(true); __demo.openBag(false) }, n)

console.log('Salvataggi'); await accendi()
await prova('scrive, rilegge, non distingue le maiuscole', async () => {
  const a = id(); uguale((await scrivi('Marta', { id: a, basi: [], dati: partita(3) })).status, 200, 'stato'); const s = await (await leggi('mARTA')).json(); uguale([s.id, s.dati.gear.barbaro.lv], [a, 3], 'contenuto'); uguale(await (await leggi('Nessuno')).json(), null, 'nome mai visto')
})
await prova('una versione che non discende dalla precedente è rifiutata', async () => {
  const s = await (await leggi('marta')).json(), b = id(); const no = await scrivi('marta', { id: id(), basi: ['zzzzzzzzzz'], dati: partita(9) }); uguale([no.status, (await no.json()).id], [409, s.id], 'conflitto')
  uguale((await scrivi('marta', { id: b, basi: [s.id], dati: partita(4) })).status, 200, 'discendente'); uguale((await scrivi('marta', { id: b, basi: [], dati: partita(4) })).status, 200, 'la stessa due volte')
  vero(JSON.parse(readFileSync(join(dir, 'g-marta.prec.json'))).id === s.id, 'manca la copia precedente')
})
await prova('una partita più avanzata sostituita resta in copia', async () => {
  const a = id(), b = id(), c = id(); await scrivi('Alta', { id: a, basi: [], dati: partita(20) }); await scrivi('Alta', { id: b, basi: [a], dati: partita(1) }); await scrivi('Alta', { id: c, basi: [b], dati: partita(2) })
  uguale(JSON.parse(readFileSync(join(dir, 'g-alta.copia.json'))).id, a, 'copia')
})
await prova('nomi cattivi', async () => {
  const prima = readdirSync(dir).length; for (const n of ['a', '', '..', '../../x', '..\\x', 'a/b', 'a%2fb', 'con.json', 'x'.repeat(17), 'a\0b', '<b>', 'ааа', ' ', '-a', 'a.', '__proto__']) { uguale(pulisciNome(n), '', 'pulisciNome ' + n); const r = await scrivi(n, { id: id(), basi: [], dati: partita(1) }); vero([400, 404].includes(r.status), `"${n}" risponde ${r.status}`) }
  const grezzo = await new Promise(ok => { const s = connect(PORTA, '127.0.0.1', () => s.write('GET /salvataggio/../serve.mjs HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n')); let t = ''; s.on('data', b => t += b); s.on('close', () => ok(t)) }); vero(/^HTTP\/1.1 400/.test(grezzo), 'percorso grezzo')
  uguale((await fetch(BASE + '/salvataggio/%E0%A4%A', { headers: { 'cf-connecting-ip': nuovoIp() } })).status, 400, 'codifica rotta'); uguale(readdirSync(dir).length, prima, 'file creati'); vero(pulisciNome('  Nicolò   Blu ') === 'Nicolò Blu', 'nome buono'); uguale((await scrivi('CON', { id: id(), basi: [], dati: partita(1) })).status, 200, 'nome riservato di Windows')
})
await prova('fuori dall\'elenco non si serve nulla', async () => { for (const u of ['/serve.mjs', '/package.json', '/salvataggi/g-marta.json', '/salvataggio/', '/salvataggi', '/server/salvataggi.js', '/toString', '/__proto__']) { const r = await fetch(BASE + u, { headers: { 'cf-connecting-ip': nuovoIp() } }); vero(r.status >= 400, u + ' risponde ' + r.status); const t = await r.text(); vero(!/marta/i.test(t), u + ' rivela nomi') } })
await prova('dati malformati o troppo grandi', async () => {
  const manda = async (c, h) => (await scrivi('Rotto', c, nuovoIp(), h)).status, p = partita(1); let giu = 1; for (let i = 0; i < 40; i++) giu = [giu]
  for (const c of ['{', '[]', 'null', { id: 'x', basi: [], dati: p }, { id: id(), dati: p }, { id: id(), basi: [], dati: { gear: [] } }, { id: id(), basi: [], dati: { ...p, altro: 1 } }, { id: id(), basi: [], dati: partita(1, { ext: { a: giu } }) }, `{"id":"${id()}","basi":[],"dati":{"gear":{},"ext":{"__proto__":{"x":1}}}}`, { id: id(), basi: [], dati: partita(1, { ext: { a: 'x'.repeat(500) } }) }]) uguale(await manda(c), 400, 'corpo ' + JSON.stringify(c).slice(0, 40))
  uguale(await manda({ id: id(), basi: [], dati: p }, { 'content-type': 'text/plain' }), 415, 'tipo sbagliato'); uguale(await manda('x'.repeat(MAX_BYTE + 1)), 413, 'troppo grande'); uguale(await (await leggi('Rotto')).json(), null, 'niente salvato')
  // Senza lunghezza dichiarata, a pezzi
  const r = await fetch(BASE + '/salvataggio/Rotto', { method: 'PUT', duplex: 'half', headers: { 'content-type': 'application/json', 'cf-connecting-ip': nuovoIp() }, body: new ReadableStream({ start(c) { for (let i = 0; i < 8; i++) c.enqueue(new Uint8Array(40000).fill(32)); c.close() } }) }).then(r => r.status, () => 413); uguale(r, 413, 'a pezzi')
})
await prova('raffiche fermate, gli altri indirizzi passano', async () => {
  const da = nuovoIp(), v = await Promise.all(Array.from({ length: 80 }, () => leggi('marta', da).then(r => r.status))); const ok = v.filter(s => s === 200).length; vero(ok >= 25 && ok <= 35, ok + ' passate'); vero(v.every(s => s === 200 || s === 429), 'altri stati'); uguale((await leggi('marta')).status, 200, 'altro indirizzo')
  const chi = nuovoIp(), n = []; for (let i = 0; i < 14; i++) n.push((await scrivi('Tanti ' + i, { id: id(), basi: [], dati: partita(1) }, chi)).status); uguale(n.filter(s => s === 200).length, 10, 'nomi nuovi per indirizzo')
})
await prova('scritture insieme: una sola vince, il file resta intero', async () => {
  const a = id(); await scrivi('Gara', { id: a, basi: [], dati: partita(1) }); const v = await Promise.all(Array.from({ length: 12 }, (_, i) => scrivi('Gara', { id: id(), basi: [a], dati: partita(i + 2) }).then(r => r.status))); uguale([v.filter(s => s === 200).length, v.filter(s => s === 409).length], [1, 11], 'esiti'); vero((await (await leggi('Gara')).json()).dati.gear, 'illeggibile')
})
await prova('invio interrotto a metà: resta la versione di prima', async () => {
  const prima = await (await leggi('marta')).json(); await new Promise(ok => { const s = connect(PORTA, '127.0.0.1', () => { s.write(`PUT /salvataggio/marta HTTP/1.1\r\nHost: x\r\ncf-connecting-ip: ${nuovoIp()}\r\nContent-Type: application/json\r\nContent-Length: 5000\r\n\r\n{"id":"abcdefghij","basi":["${prima.id}"],"dati":{`); setTimeout(() => { s.destroy(); ok() }, 150) }) }); await dorme(100); uguale((await (await leggi('marta')).json()).id, prima.id, 'versione')
})
await prova('server ucciso durante le scritture: file sempre leggibile', async () => {
  let base = id(); await scrivi('Crollo', { id: base, basi: [], dati: partita(1) }); const pieno = partita(5); pieno.ext.peso = Array.from({ length: 3000 }, (_, i) => 'riga ' + i)
  for (let giro = 0; giro < 4; giro++) { const catena = [base]; let via = true; const lavoro = (async () => { while (via) { const n = id(); try { const r = await scrivi('Crollo', { id: n, basi: catena.slice(-15), dati: pieno }); if (r.ok) catena.push(n); else catena.push((await r.json()).id) } catch { return } } })(); await dorme(90 + giro * 37); await spegni(); via = false; await lavoro; await accendi(); const s = await (await leggi('Crollo')).json(); vero(s?.id && s.dati.gear.barbaro, 'perso al giro ' + giro); base = s.id }
  vero(!readdirSync(dir).some(f => f.endsWith('.tmp')), 'restano file temporanei')
})
await prova('file principale rovinato: si usa la copia precedente', async () => {
  const a = id(), b = id(); await scrivi('Guasto', { id: a, basi: [], dati: partita(7) }); await scrivi('Guasto', { id: b, basi: [a], dati: partita(8) }); writeFileSync(join(dir, 'g-guasto.json'), '{"v":1,"id":"' + b + '","dati":{"ge'); uguale((await (await leggi('Guasto')).json()).id, a, 'copia')
  uguale((await scrivi('Guasto', { id: id(), basi: [a], dati: partita(9) })).status, 200, 'si riparte'); uguale(JSON.parse(readFileSync(join(dir, 'g-guasto.prec.json'))).id, a, 'la copia buona non si sovrascrive col file rovinato')
})
await prova('PIN: senza chiave non si legge né si scrive', async () => {
  const x = id(); await scrivi('Pina', { id: x, basi: [], dati: partita(4) }); let r = await leggi('Pina'); uguale([r.status, r.headers.get('x-pin')], [200, '0'], 'senza PIN'); uguale((await pin('Pina', { pin: '1111' })).status, 409, 'non ha PIN')
  for (const c of [{ nuovo: '123' }, { nuovo: '12a4' }, { nuovo: 1234 }, {}, { nuovo: '12345' }]) uguale((await pin('Pina', c)).status, 400, 'PIN malfatto ' + JSON.stringify(c))
  const { chiave: k } = await (await pin('Pina', { nuovo: '0412' })).json(); vero(/^[0-9a-f]{48}$/.test(k), 'chiave'); r = await leggi('pina'); uguale([r.status, r.headers.get('x-pin'), await r.json()], [401, '1', { error: 'pin' }], 'lettura chiusa'); uguale((await leggi('PINA', nuovoIp(), 'f'.repeat(48))).status, 401, 'chiave finta')
  uguale((await scrivi('Pina', { id: id(), basi: [x], dati: partita(5) })).status, 401, 'scrittura chiusa'); uguale((await pin('Pina', { nuovo: '9999' })).status, 401, 'non si cambia da fuori'); uguale((await (await leggi('Pina', nuovoIp(), k)).json()).id, x, 'con la chiave si legge'); uguale((await scrivi('Pina', { id: id(), basi: [x], dati: partita(5) }, nuovoIp(), { 'x-chiave': k })).status, 200, 'con la chiave si scrive')
  uguale((await pin('Pina', { pin: '0413' })).status, 403, 'sbagliato'); uguale((await (await pin('Pina', { pin: '0412' })).json()).chiave, k, 'giusto'); const k2 = (await (await pin('Pina', { nuovo: '7777' }, nuovoIp(), k)).json()).chiave; vero(k2 && k2 !== k, 'chiave nuova'); uguale([(await leggi('Pina', nuovoIp(), k)).status, (await leggi('Pina', nuovoIp(), k2)).status], [401, 200], 'vale solo la nuova')
  const scritto = readFileSync(join(dir, 'p-pina.json'), 'utf8'); vero(!scritto.includes('7777'), 'il PIN non sta in chiaro'); vero(!uscite.includes('7777') && !uscite.includes(k2), 'niente nei messaggi del server')
})
await prova('PIN: chi prova a caso viene fermato, chi ha la chiave no', async () => {
  const { chiave: k } = await (await pin('Mirto', { nuovo: '5555' })).json(); const s = []; for (let i = 0; i < 12; i++) s.push((await pin('Mirto', { pin: '000' + i % 10 })).status); uguale([s.filter(x => x === 403).length, s.at(-1)], [8, 429], 'da indirizzi diversi'); uguale((await pin('Mirto', { pin: '5555' })).status, 429, 'anche quello giusto aspetta'); uguale((await leggi('Mirto', nuovoIp(), k)).status, 200, 'chi è dentro resta dentro')
  const da = nuovoIp(), t = []; for (let i = 0; i < 12; i++) t.push((await pin('Vuoto' + i, { nuovo: '1234' }, da)).status); vero(t.includes(429), 'troppi nomi dallo stesso indirizzo'); const due = await Promise.all([pin('Insieme', { nuovo: '1111' }), pin('Insieme', { nuovo: '2222' })]); uguale(due.map(r => r.status).sort(), [200, 401], 'due primi PIN insieme: ne vale uno')
  writeFileSync(join(dir, 'p-rotta.json'), '{"v":1'); uguale([(await leggi('Rotta')).status, (await pin('Rotta', { pin: '1111' })).status], [401, 403], 'file rovinato: il nome resta chiuso')
})
if (!browser) saltate.push('salvataggi col browser')
else {
  let a, b
  await prova('stesso nome su due browser: stessa partita', async () => {
    a = await telefono(); await chiama(a, 'Mira'); await scritto(a); await gioca(a); await cresci(a, 6); await a.evaluate(() => __demo.cloud().invia()); await scritto(a)
    b = await telefono(); await chiama(b, 'mira'); await finche(async () => await livello(b) === 6, 'livello 6 sul secondo browser', 20000); await pronta(b); vero(/Loaded mira, level 6/.test((await finche(async () => { const s = await stato(b); return /Loaded/.test(s?.testo) && s }, 'messaggio')).testo), 'messaggio')
  })
  await prova('il secondo avanza, il primo lo ritrova', async () => {
    await gioca(b); await cresci(b, 8); await b.evaluate(() => __demo.cloud().invia()); await scritto(b); await a.reload(); await pronta(a).catch(() => { }); await finche(async () => await livello(a) === 8, 'livello 8 sul primo', 20000); await pronta(a)
  })
  await prova('app in secondo piano: parte subito ciò che manca', async () => {
    await cresci(b, 9); await b.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); await finche(async () => Object.values((await mio(b, 'mira'))?.dati?.gear || {}).some(g => g.lv === 9), 'livello 9 sul server'); await b.close()
  })
  await prova('partite diverse, nessuna discende: vince la più avanzata, l\'altra resta', async () => {
    const c = await telefono(); await gioca(c); await cresci(c, 4); await c.evaluate(() => __demo.cloud()); await c.evaluate(() => { __demo.pause(true); document.getElementById('pchg').click(); document.getElementById('pchg').click() }); await c.waitForFunction(() => __demo.state().mode === 'menu')
    await chiama(c, 'Mira'); await finche(async () => await livello(c) === 9, 'arriva la più avanzata', 20000); await pronta(c); vero(/level 4/.test(await c.textContent('#pother')), 'manca il pulsante per l\'altra'); await c.click('#pother'); await finche(async () => await livello(c) === 4, 'scambio', 20000); await pronta(c); await scritto(c)
    await finche(async () => Object.values((await mio(c, 'mira'))?.dati?.gear || {}).some(g => g.lv === 4), 'sul server la partita scelta'); vero(/level 9/.test(await c.textContent('#pother')), 'la più avanzata è tra le copie'); uguale(Object.values(JSON.parse(readFileSync(join(dir, 'g-mira.copia.json'))).dati.gear)[0].lv, 9, 'copia sul server'); await c.close()
  })
  await prova('nome cattivo e nome nuovo dal menu', async () => {
    await chiama(a, 'x'); vero(/2 to 16/.test((await stato(a)).testo), 'avviso'); uguale(await a.inputValue('#pname'), 'Mira', 'torna il nome'); await chiama(a, 'Ospite'); await finche(async () => (await stato(a))?.nome === 'Ospite' && await livello(a) === 1, 'partita nuova', 20000); await pronta(a); await scritto(a)
  })
  await prova('PIN sbagliato, annullato e giusto; poi si cambia nei Settings', async () => {
    const c = await telefono(); await chiama(c, 'Mira', ''); await c.waitForSelector('#pin'); await digita(c, '1111'); await finche(async () => /Wrong PIN/.test(await c.textContent('#pin .pn')), 'avviso'); await c.click('#pin >> text=Back'); uguale([(await stato(c)).nome, await c.inputValue('#pname')], ['', ''], 'il nome non passa')
    await chiama(c, 'Mira'); await finche(async () => { const s = await stato(c); return s?.nome === 'Mira' && s.id }, 'entra', 20000); await pronta(c); const era = (await stato(c)).chiave; await c.click('#lookm'); vero(/protected/.test(await c.textContent('#pinn')), 'riga nei Settings'); await c.click('#pinset'); await digita(c, '3690'); await finche(async () => (await stato(c)).chiave !== era, 'chiave nuova'); uguale((await leggi('mira', nuovoIp(), era)).status, 401, 'la vecchia non vale'); await c.close()
  })
  await prova('nome di prima, senza PIN: si chiede alla sessione dopo', async () => {
    const x = id(); await scrivi('Vecchio', { id: x, basi: [], dati: partita(6) }); const c = await telefono(); await c.evaluate(x => localStorage.setItem('torbaria-nome', JSON.stringify({ nome: 'Vecchio', id: x, h: '', ts: 1, inviati: [] })), x); await c.reload(); await pronta(c); await c.waitForSelector('#pin'); vero(/A PIN for Vecchio/.test(await c.textContent('#pin h2')), 'richiesta'); await c.click('#pin >> text=Not now')
    await c.reload(); await pronta(c); await finche(async () => (await stato(c)).conPin === false, 'server'); await dorme(400); uguale(await c.locator('#pin').count(), 0, 'nella stessa sessione non insiste'); vero(await c.isVisible('#ppin'), 'pulsante nel menu')
    await c.evaluate(() => sessionStorage.clear()); await c.reload(); await pronta(c); await c.waitForSelector('#pin'); await digita(c, '1470'); await finche(async () => (await stato(c)).chiave, 'salvato'); uguale((await leggi('Vecchio')).status, 401, 'ora è chiuso'); await c.reload(); await pronta(c); await scritto(c); uguale(await c.locator('#pin').count(), 0, 'non lo chiede più'); await c.close()
  })
  await prova('salvataggio altrui rovinato: il gioco parte lo stesso', async () => {
    const d = { ci: 3.7, gear: { barbaro: { eq: { arma: { s: 'arma', r: 77, n: 'Boh', st: {} } }, bag: [{ s: 'testa', r: 1, n: 5, st: { zzz: 1 } }, 7, null], lv: -4, xp: 'x', rk: [99, 1, 'a'], pts: 1e300 }, x: {} }, ext: { a: 3 } }; vero(Number.isFinite(progresso(d)), 'progresso'); uguale((await scrivi('Brutto', { id: id(), basi: [], dati: d })).status, 200, 'accettato'); const p = await telefono(); await chiama(p, 'Brutto'); await finche(async () => { const s = await stato(p); return s?.nome === 'Brutto' && s.id }, 'caricato', 20000); await pronta(p); await gioca(p); await p.evaluate(() => { __demo.openBag(true); __demo.openBag(false); __demo.step(30) }); await p.close()
  })
  await prova('senza server si gioca e si salva, poi recupera', async () => {
    await spegni(); await gioca(a); await cresci(a, 3); await a.evaluate(() => __demo.cloud().invia()); vero(/Offline/.test((await stato(a)).testo), 'avviso offline'); vero(await a.evaluate(() => Object.values(JSON.parse(localStorage.getItem('torbaria-1')).gear).some(g => g.lv === 3)), 'salvataggio locale'); await accendi(); await a.evaluate(() => __demo.cloud().invia()); await scritto(a); vero(Object.values((await mio(a, 'ospite')).dati.gear).some(g => g.lv === 3), 'recuperato'); await a.close()
  })
}

// Play: se ci sono stanze aperte si sceglie sempre una propria
async function gioca(p) { await p.click('#go'); await p.waitForFunction(() => __demo.state().mode === 'play' || !document.getElementById('room').hidden); if (await p.evaluate(() => __demo.state().mode === 'menu')) await p.click('#room >> text=New room'); await p.waitForFunction(() => __demo.state().mode === 'play') }
// ================= Stanze
console.log('Stanze')
const posta = (via, corpo = {}, da = nuovoIp(), h = {}) => fetch(BASE + via, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': da, ...h }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) })
const { Client } = await import('@colyseus/sdk'), zitti = console.info; console.info = () => { }; console.warn = () => { }
const grezzo = async codice => { const c = new Client(BASE), r = codice ? await c.joinById(codice, { name: 'Grezzo' }) : await c.create('torbaria', { name: 'Grezzo' }); r.reconnection.enabled = false; r.avuti = []; r.onMessage('*', (t, d) => r.avuti.push([t, d])); r.onLeave(k => r.uscito = k); r.onError(() => { }); return r }
await prova('porte chiuse: solo le rotte previste', async () => {
  for (const [via, s] of [['/matchmake/joinOrCreate/torbaria', 404], ['/matchmake/join/torbaria', 404], ['/matchmake/create/altro', 404], ['/matchmake/joinById/ZZZZ', 409], ['/matchmake/joinById/aeio', 404], ['/matchmake/', 404]]) uguale((await posta(via)).status, s, via)
  uguale((await posta('/matchmake/create/torbaria', 'x'.repeat(20000))).status, 413, 'grande'); uguale((await posta('/matchmake/create/torbaria', '{}', nuovoIp(), { 'content-type': 'text/plain' })).status, 415, 'tipo'); uguale((await fetch(BASE + '/__healthcheck')).status, 404, 'rotte di Colyseus')
  const chiuso = await new Promise(ok => { const w = new WebSocket(BASE.replace('http', 'ws') + '/x'); w.onopen = () => ok(false); w.onerror = () => ok(true) }); vero(chiuso, 'websocket senza posto'); const da = nuovoIp(), v = []; for (let i = 0; i < 25; i++) v.push((await posta('/matchmake/create/torbaria', {}, da)).status); uguale(v.filter(s => s === 200).length, 20, 'stanze create di fila da uno solo')
})
await prova('una pagina col nome di prima apre stanze come le altre', async () => {
  const c = new Client(BASE), a = await c.create('torbiera', { name: 'Prima' }); a.reconnection.enabled = false; a.onMessage('*', () => { }); a.onError(() => { }); const b = await grezzo(a.roomId); uguale(b.roomId, a.roomId, 'stessa stanza'); await b.leave(); await a.leave()
})
await prova('elenco delle stanze: chi c’è davvero, livello più alto, niente nomi', async () => {
  const vedi = async (da = nuovoIp()) => (await fetch(BASE + '/stanze', { headers: { 'cf-connecting-ip': da } })).json(), entra = async (via, o) => { const c = new Client(BASE), r = via ? await c.joinById(via, o) : await c.create('torbaria', o); r.reconnection.enabled = false; r.onMessage('*', () => { }); r.onError(() => { }); return r }
  const a = await entra('', { name: 'Segreto', cls: 'boscaiolo', lv: 4 }), b = await entra(a.roomId, { name: 'Nascosto', cls: 'becchino', lv: 17 }), l = await vedi(), s = l.find(s => s.c === a.roomId)
  uguale([s.n, s.lv, s.cls], [2, 17, ['boscaiolo', 'becchino']], 'scheda'); vero(!/Segreto|Nascosto/.test(JSON.stringify(l)), 'nomi in chiaro'); await b.leave(); await finche(async () => (await vedi()).find(s => s.c === a.roomId)?.lv === 4, 'livello dopo l’uscita'); await a.leave(); await finche(async () => !(await vedi()).some(s => s.c === a.roomId), 'stanza vuota sparita')
  uguale((await posta('/stanze')).status, 405, 'solo lettura'); const da = nuovoIp(); let n = 0; for (let i = 0; i < 60; i++) if ((await fetch(BASE + '/stanze', { headers: { 'cf-connecting-ip': da } })).status === 429) n++; vero(n > 0, 'raffica fermata')
})
await prova('messaggi malformati ignorati, raffiche espulse, server in piedi', async () => {
  const a = await grezzo(), b = await grezzo(a.roomId); await dorme(200); vero(a.avuti.some(([t]) => t === 'o') && !b.avuti.some(([t]) => t === 'o'), 'ospite sbagliato'); b.avuti.length = a.avuti.length = 0
  for (const [t, d] of [['p', 'x'], ['p', [1, 2]], ['p', [NaN, 1, 1, 1, 1, 1, 1, 1, 1]], ['p', { length: 9 }], ['w', 'non sono ospite'], ['h', [[1, -5, 0, 0, 0, 0, 0, 0]]], ['h', [['a']]], ['h', null], ['e', null], ['e', { t: 'host', to: '', d: '{}' }], ['e', { t: 'chat', to: '', d: 'x'.repeat(2001) }], ['e', { t: 'chat', to: 5, d: '1' }], ['boh', 1]]) b.send(t, d); b.sendBytes('f', new Uint8Array(8)); a.sendBytes('f', new Uint8Array(9)); await dorme(250)
  uguale(a.avuti.filter(([t]) => t !== 'r'), [], 'arrivato qualcosa'); uguale(b.avuti.filter(([t]) => t !== 'r'), [], 'arrivato qualcosa a chi non ospita'); vero(!b.uscito, 'espulso per errori innocui')
  b.send('m', { name: '<img src=x>', lv: 1e9, cls: {}, gear: 7 }); await dorme(150); const io = a.avuti.filter(([t]) => t === 'r').at(-1)[1].players.find(g => g.id === b.sessionId); uguale([io.name, io.lv, io.cls, io.gear], ['Stranger', 200, '', 'null'], 'profilo ripulito')
  for (let i = 0; i < 300; i++) b.send('e', { t: 'chat', to: '', d: '1' }); await finche(() => b.uscito, 'espulsione'); await dorme(100); vero(a.avuti.filter(([t]) => t === 'e').length <= 24, 'inoltrati troppi'); await a.leave(); uguale((await fetch(BASE + '/manifest.json')).status, 200, 'server')
})
await prova('ospite muto: dopo tre secondi un altro prende il posto', async () => { const a = await grezzo(), b = await grezzo(a.roomId), t = setInterval(() => b.send('b'), 500); a.send('w', { z: 0, t: '{"sigilli":3}' }); await finche(() => b.avuti.some(([t, d]) => t === 'o' && d.w === '{"sigilli":3}'), 'cambio', 6000); clearInterval(t); await a.leave(); await b.leave() })
if (!browser) saltate.push('stanze col browser')
else {
  // Un ponte tra browser e server che si può tagliare, come una rete che cade
  const PONTE = PORTA + 1, fili = new Set(); let giu = false; const ponte = createServer(c => { if (giu) return c.destroy(); const s = connect(PORTA, '127.0.0.1'); for (const [x, y] of [[c, s], [s, c]]) { fili.add(x); x.on('error', () => { }); x.on('close', () => { fili.delete(x); y.destroy() }); x.pipe(y) } }); await new Promise(r => ponte.listen(PONTE, '127.0.0.1', r))
  const taglia = () => { giu = true; for (const f of fili) f.destroy() }, ripara = () => { giu = false }
  const { build } = await import('esbuild'), codice = (await build({ stdin: { contents: `import * as NET from './src/net.js'; import { on } from './src/bus.js'; const E = window.E = []; window.NET = NET; for (const t of ['room','host','guest','world','hit','lost','down','up','left','chat','corvo']) on('net.' + t, d => E.push([t, structuredClone(d)]))`, resolveDir: join(QUI, '..') }, bundle: true, format: 'esm', write: false, external: ['/colyseus.js'] })).outputFiles[0].text
  const inietta = p => p.addScriptTag({ type: 'module', content: codice }).then(() => p.waitForFunction(() => window.NET))
  const gioca = async (url = BASE) => { const c = await browser.newContext(), p = await c.newPage(); p.on('pageerror', e => errori.push(e.message)); await p.goto(url + '/manifest.json'); await inietta(p); return p }
  const entra = (p, cod, nome) => p.evaluate(([c, n]) => NET.join(c, { name: n, cls: 'barbaro', lv: 3, mxh: 100, mxm: 50, gear: { arma: { n: 'Spada', r: 1 } } }).then(k => k, e => 'errore ' + e.message), [cod, nome])
  // Ciclo di gioco finto: tutti si muovono, chi ospita manda i nemici
  const vivi = (p, x0) => p.evaluate(x0 => { const giro = () => { const t = performance.now() / 1000; NET.update({ x: x0 + Math.sin(t) * 2, z: 1, yaw: .5, hp: 77, mp: 20, at: 0, mv: 1, zone: 0, name: 'P' + x0, cls: 'barbaro', lv: 4, mxh: 100, mxm: 50, gear: null }); if (NET.isHost() && window.nemici) { for (const n of window.nemici) n.x = n.id + Math.sin(t) * 3; NET.sendFoes(0, window.nemici) } requestAnimationFrame(giro) }; giro() }, x0)
  const eventi = (p, t) => p.evaluate(t => E.filter(e => e[0] === t).map(e => e[1]), t), io = p => p.evaluate(() => NET.room())
  let A = await gioca(), B = await gioca(BASE.replace(PORTA, PONTE)), C, cod
  await prova('crea una stanza, l\'altro entra col codice e si vedono muovere', async () => {
    cod = await entra(A, '', 'Anna'); vero(/^[A-Z]{4}$/.test(cod), 'codice ' + cod); uguale(await entra(B, ' ' + cod.toLowerCase() + ' ', 'Bruno'), cod, 'ingresso'); await vivi(A, 10); await vivi(B, -10); vero(await A.evaluate(() => NET.isHost()) && !await B.evaluate(() => NET.isHost()), 'ospite')
    const v = await finche(() => B.evaluate(() => { const p = NET.players()[0]; return p?.name === 'P10' && { ...p } }), 'profilo'); uguale([v.hp, v.mxh, v.lv, v.cls, v.zone, v.on], [77, 100, 4, 'barbaro', 0, true], 'stato'); vero(Math.abs(v.x - 10) <= 2.1, 'posizione')
  })
  await prova('nemici dell\'ospite: arrivano tutti e scorrono lisci', async () => {
    await A.evaluate(() => { window.nemici = Array.from({ length: 100 }, (_, i) => ({ id: i, k: i % 5, st: 3, x: 0, z: -i / 2, yaw: 1, hp: 30, mx: 40, at: 0, lv: 2 })) }); await dorme(900)
    const m = await B.evaluate(() => new Promise(ok => { const x = [], t = [], giro = () => { const f = NET.foes(0); x.push(f[7]?.x); t.push(performance.now()); t.at(-1) - t[0] < 2600 ? requestAnimationFrame(giro) : ok({ n: f.length, e: { ...f[7] }, passo: Math.max(...x.slice(1).map((v, i) => Math.abs(v - x[i]) / Math.max(8, t[i + 1] - t[i]) * 16.7)), via: Math.max(...x) - Math.min(...x), altra: NET.foes(1).length, ms: t.at(-1) - t[0] }) }; giro() }))
    uguale([m.n, m.e.id, m.e.k, m.e.st, Math.round(m.e.hp), m.e.mx, m.altra], [100, 7, 2, 3, 30, 40, 0], 'dati'); vero(m.via > 1, `fermi: ${m.via.toFixed(2)} m in ${m.ms | 0} ms`); vero(m.passo < .15, 'scatto di ' + m.passo.toFixed(2) + ' m per fotogramma (atteso 0,05)')
  })
  await prova('colpo inoltrato all\'ospite', async () => { await B.evaluate(() => { NET.hit([7, 12.5, 1]); NET.hit([8, 3]) }); const h = await finche(async () => (await eventi(A, 'hit'))[0], 'colpo'); uguale([h.from, h.hits], [(await io(B)).me, [[7, 12.5, 1, 0, 0, 0, 0, 0], [8, 3, 0, 0, 0, 0, 0, 0]]], 'colpo'); uguale(await eventi(B, 'hit'), [], 'tornato indietro'); await A.evaluate(() => NET.hit([1, 5])); vero((await eventi(A, 'hit')).at(-1).from === (await io(A)).me, 'colpo dell\'ospite') })
  await prova('chi entra dopo riceve lo stato; eventi al destinatario giusto', async () => {
    await A.evaluate(() => NET.sendWorld({ boss: 500, bottino: [1, 2] })); vero(!await B.evaluate(() => NET.sendWorld({ falso: 1 })), 'chi non ospita non scrive il mondo'); C = await gioca(); uguale(await entra(C, cod, 'Carla'), cod, 'ingresso'); await vivi(C, 0); await finche(() => C.evaluate(() => NET.world()?.boss === 500 && NET.foes(0).length === 100 && NET.players().length === 2), 'stato')
    await C.evaluate(() => NET.send('chat', { t: 'Follow me <b>' })); await finche(async () => (await eventi(A, 'chat')).length && (await eventi(B, 'chat')).length, 'chat'); const b = (await io(B)).me; await A.evaluate(id => { NET.send('corvo', 'on my way', id); NET.send('corvo', 'nessuno', 'fantasma') }, b); await finche(async () => (await eventi(B, 'corvo')).length && (await eventi(A, 'lost')).length, 'corvo'); uguale([await eventi(C, 'corvo'), (await eventi(A, 'lost'))[0]], [[], { to: 'fantasma', type: 'corvo' }], 'corvo')
    const D = await gioca(), E5 = await gioca(); uguale(await entra(D, cod, 'Dino'), cod, 'quarto'); uguale([await entra(E5, cod, 'Elio'), await entra(E5, 'BBBB', 'Elio'), await entra(E5, 'ciao!', 'Elio')], ['errore room_full', 'errore no_room', 'errore no_room'], 'rifiuti'); await D.evaluate(() => NET.leave()); await D.close(); await E5.close()
  })
  await prova('rete caduta 4 secondi: stesso posto, stesso id', async () => {
    const prima = (await io(B)).me; await finche(() => A.evaluate(() => NET.players().length === 2), 'due compagni'); taglia(); await finche(() => A.evaluate(id => NET.players().find(p => p.id === id)?.on === false, prima), 'segnato assente'); vero((await io(B)).down, 'non si accorge'); await dorme(4000); ripara(); await finche(async () => (await eventi(B, 'up')).length, 'rientro', 6000); const r = await io(B); uguale([r.me, r.down], [prima, false], 'posto'); await finche(() => A.evaluate(id => NET.players().find(p => p.id === id)?.on, prima), 'di nuovo presente'); await finche(() => B.evaluate(() => NET.foes(0).length === 100 && NET.players().length === 2), 'stato dopo il rientro')
  })
  await prova('pagina ricaricata: rientra nello stesso posto', async () => { const prima = (await io(B)).me; await B.reload(); await inietta(B); uguale(await B.evaluate(() => NET.rejoin()), cod, 'rientro'); uguale((await io(B)).me, prima, 'id'); await vivi(B, -10) })
  await prova('ospite in secondo piano: un altro continua dall\'ultimo stato', async () => {
    await A.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => window.nascosta, configurable: true }); window.nascosta = true; document.dispatchEvent(new Event('visibilitychange')) }); const nuovo = await finche(async () => (await eventi(B, 'host'))[0] ? B : (await eventi(C, 'host'))[0] ? C : null, 'cambio'); const h = (await eventi(nuovo, 'host'))[0]
    uguale([h.world?.boss, h.foes.n, h.foes.zona, h.foes.l[7].id, Math.round(h.foes.l[7].hp)], [500, 100, 0, 7, 30], 'stato consegnato'); vero((await eventi(A, 'guest')).length === 1, 'il vecchio non lo sa'); await A.evaluate(() => { window.nascosta = false; document.dispatchEvent(new Event('visibilitychange')) }); await dorme(300); vero(!await A.evaluate(() => NET.isHost()), 'si è ripreso il posto')
  })
  await prova('ospite che esce: il prossimo prende il posto', async () => { const c = [A, B, C], chi = []; for (const p of c) chi.push(await p.evaluate(() => NET.isHost())); uguale(chi.filter(Boolean).length, 1, 'ospiti'); const via = c[chi.indexOf(true)], resto = c.filter(p => p !== via); await via.evaluate(() => { NET.sendWorld({ boss: 120 }); NET.leave() }); await finche(async () => (await Promise.all(resto.map(p => p.evaluate(() => NET.isHost() && NET.world()?.boss === 120)))).filter(Boolean).length === 1, 'nuovo ospite'); vero(await via.evaluate(() => NET.room() === null && NET.isHost()), 'chi esce resta da solo'); if (via === B) { uguale(await entra(B, cod, 'Bruno'), cod, 'rientra'); } })
  await prova('oltre 15 secondi il posto si libera', async () => { if (!await io(B)) await entra(B, cod, 'Bruno'); const b = (await io(B)).me, altro = await io(A) ? A : C; await finche(() => altro.evaluate(id => NET.players().some(p => p.id === id), b), 'si vedono'); const t = Date.now(); taglia(); await finche(() => altro.evaluate(id => !NET.players().some(p => p.id === id) && NET.room() !== null, b), 'posto libero', 20000); const s = (Date.now() - t) / 1000; vero(s > 13.5 && s < 18, 'dopo ' + s.toFixed(1) + ' s'); ripara(); await finche(async () => (await eventi(B, 'left')).some(e => e.why === 'lost'), 'avviso di uscita', 10000); vero(!await io(B), 'crede ancora di essere dentro') })
  for (const p of [A, B, C]) await p.close(); ponte.close()
}
await prova('tetto alle stanze, poi il posto si libera', async () => { await finche(async () => { const v = await posta('/matchmake/create/torbaria'); return v.status === 409 && (await v.json()).error === 'server_full' }, 'server_full'); await finche(async () => { await dorme(1000); return (await posta('/matchmake/create/torbaria')).ok }, 'stanze scadute', 25000) })
console.info = zitti

if (errori.length) guai.push('errori nel browser: ' + [...new Set(errori)].slice(0, 4).join(' | ')); await browser?.close(); await spegni()
if (/Error|richiesta:/.test(uscite)) console.log('\nDal server:\n' + uscite.split('\n').filter(l => /Error|richiesta/.test(l)).slice(0, 8).join('\n'))
console.log(guai.length ? `\n${guai.length} problemi:\n- ${guai.join('\n- ')}` : `\n${saltate.length ? `${fatte} prove ok, SALTATE: ${saltate.join(', ')} (manca PLAYWRIGHT_CORE)` : `tutto ok (${fatte} prove)`}`); process.exit(guai.length ? 1 : 0)
