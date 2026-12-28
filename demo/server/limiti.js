// Limiti contro raffiche e abusi: la pagina è raggiungibile da internet attraverso il tunnel.

// Secchio che si riempie: 'max' gettoni in tutto, 'ogni' secondi per averne uno nuovo
export class Secchio {
  #m = new Map()
  constructor(max, ogni) { this.max = max; this.ogni = ogni * 1000 }
  prendi(chi, ora = Date.now()) {
    let s = this.#m.get(chi); if (!s) { if (this.#m.size > 5000) this.#pulisci(ora); this.#m.set(chi, s = { n: this.max, t: ora }) }
    s.n = Math.min(this.max, s.n + (ora - s.t) / this.ogni); s.t = ora; if (s.n < 1) return false; s.n--; return true
  }
  // Chi ha di nuovo il secchio pieno si dimentica; se restano in troppi si riparte da zero
  #pulisci(ora) { for (const [k, s] of this.#m) if (s.n + (ora - s.t) / this.ogni >= this.max) this.#m.delete(k); if (this.#m.size > 5000) this.#m.clear() }
}

// Quanti messaggi al secondo per tipo in una stanza: oltre si ignorano, molto oltre si chiude
export const ESPULSIONE = 4
export class LimiteMessaggi {
  #m = new Map()
  constructor(limiti) { this.limiti = limiti }
  prendi(chi, tipo, ora = Date.now()) {
    let w = this.#m.get(chi); if (!w || ora - w.t >= 1000 || ora < w.t) this.#m.set(chi, w = { t: ora, c: {} })
    const n = w.c[tipo] = (w.c[tipo] || 0) + 1, max = this.limiti[tipo]; return n <= max ? 'ok' : n > max * ESPULSIONE ? 'fuori' : 'ignora'
  }
  scorda(chi) { this.#m.delete(chi) }
}

// Tetto alle stanze vive nel processo
export class LimiteStanze { n = 0; constructor(max) { this.max = max } prendi() { if (this.n >= this.max) return false; this.n++; return true } lascia() { if (this.n > 0) this.n-- } }

// Chi chiama: il tunnel arriva sempre da 127.0.0.1 e Cloudflare mette l'indirizzo vero in cf-connecting-ip. IPv6: conta la rete /64
export function indirizzo(q) {
  const io = q.socket.remoteAddress || '', a = /^(::1|127\.|::ffff:127\.)/.test(io) && q.headers['cf-connecting-ip'] || io, s = String(a).slice(0, 64); return s.includes(':') && !s.includes('.') ? s.split(':').slice(0, 4).join(':') : s
}

// Legge il corpo di una richiesta fermandosi appena supera 'max' byte: null se troppo grande
export function corpo(q, max) {
  return new Promise((ok, no) => {
    if (+q.headers['content-length'] > max) { q.resume(); return ok(null) }
    const p = []; let n = 0; q.on('data', b => { n += b.length; if (n > max) { p.length = 0; ok(null) } else p.push(b) }); q.on('end', () => ok(Buffer.concat(p))); q.on('error', no); q.on('aborted', () => no(new Error('interrotta')))
  })
}
export function rispondi(r, stato, dati, altro = {}) {
  if (r.headersSent || r.destroyed) return; const b = Buffer.from(JSON.stringify(dati))
  r.writeHead(stato, { 'content-type': 'application/json; charset=utf-8', 'content-length': b.length, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', ...(stato === 413 && { connection: 'close' }), ...altro }); r.end(b)
}
