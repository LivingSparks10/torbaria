// Un solo processo e una sola porta: pagina, salvataggi (server/salvataggi.js) e stanze (server/stanze.js).
// Ascolta solo su questo PC (il tunnel lo rende raggiungibile da fuori) e serve SOLO i file dell'elenco. Porta: PORT, altrimenti 8420.
// L'app installata si aggiorna da sola a ogni apertura.
import { createServer } from 'node:http'
import { readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { rispondi } from './server/limiti.js'
import { apriSalvataggi } from './server/salvataggi.js'
import { apriStanze } from './server/stanze.js'
const PNG = 'image/png', FILES = {
  '/': ['torbaria.html', 'text/html; charset=utf-8'], '/index.html': ['torbaria.html', 'text/html; charset=utf-8'], '/manifest.json': ['public/manifest.json', 'application/manifest+json'],
  '/apple-touch-icon.png': ['public/apple-touch-icon.png', PNG], '/icon-192.png': ['public/icon-192.png', PNG], '/icon-512.png': ['public/icon-512.png', PNG], '/icon-maskable-512.png': ['public/icon-maskable-512.png', PNG], '/modelli.bin': ['public/modelli.bin', 'application/octet-stream'], '/favicon.ico': ['public/favicon-32.png', PNG],
  '/colyseus.js': ['colyseus.js', 'text/javascript; charset=utf-8']   // libreria delle stanze, chiesta solo da chi gioca in compagnia
}
const PORTA = Number(process.env.PORT) || 8420
const salvataggi = await apriSalvataggi(process.env.SALVATAGGI || fileURLToPath(new URL('salvataggi', import.meta.url)))
const cache = new Map()
function file(q, r) {
  const f = Object.hasOwn(FILES, q.url.split('?')[0]) && FILES[q.url.split('?')[0]]; if (!f || !['GET', 'HEAD'].includes(q.method)) { r.writeHead(404); return r.end() }
  const u = new URL(f[0], import.meta.url), m = statSync(u).mtimeMs; let c = cache.get(f[0]); if (c?.m !== m) { const raw = readFileSync(u), zip = f[1] !== PNG; cache.set(f[0], c = { m, zip, b: zip ? gzipSync(raw) : raw, tag: `"${createHash('sha1').update(raw).digest('hex').slice(0, 16)}"` }) }
  // no-cache: il telefono chiede sempre se è cambiato, ma riscarica solo i file nuovi
  const h = { etag: c.tag, 'cache-control': 'no-cache', 'x-robots-tag': 'noindex' }; if ((q.headers['if-none-match'] || '').includes(c.tag.slice(1, -1))) { r.writeHead(304, h); return r.end() }
  r.writeHead(200, { ...h, 'content-type': f[1], ...(c.zip && { 'content-encoding': 'gzip' }), 'content-length': c.b.length }); r.end(q.method === 'HEAD' ? undefined : c.b)
}
const web = createServer(async (q, r) => {
  try { if (q.url.startsWith('/salvataggio/')) await salvataggi.gestisci(q, r); else if (q.url.split('?')[0] === '/stanze') stanze.elenco(q, r); else if (q.url.startsWith('/matchmake/')) await stanze.gestisci(q, r); else file(q, r) }
  catch (e) { if (e.message !== 'interrotta') console.error('richiesta:', e.message); rispondi(r, 500, { error: 'server' }) }   // un errore non ferma mai il server
})
const stanze = await apriStanze(web)
web.requestTimeout = 20000; web.headersTimeout = 10000; web.maxConnections = 400
web.listen(PORTA, '127.0.0.1', () => console.log(`demo su http://127.0.0.1:${PORTA}`))
