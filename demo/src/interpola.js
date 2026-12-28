// Disegna gli altri un attimo nel passato, tra due posizioni ricevute. Ogni mittente ha il suo orologio:
// si stima lo scarto col nostro, il ritardo copre un intervallo di invio più i tremolii della rete, e l'orologio di disegno si corregge al massimo del 10%.
const FINESTRA = 60, MAX_RITARDO = 400, SALTO = 250, AVANTI = 100, TENUTI = 24
export class Traccia {
  constructor(hz) { this.passo = 1000 / hz; this.azzera() }
  azzera() { this.l = []; this.tr = []; this.off = null; this.rit = this.passo * 2; this.ora = null; this.vista = 0; this.A = this.B = null; this.f = 0; this.oltre = 0 }
  // t: orologio del mittente in ms; ora: il nostro. Restituisce lo scatto uscito dalla coda, da riusare
  metti(t, ora, s) {
    const u = this.l.at(-1); if (u && t < u.t - 5000) this.azzera(); else if (u && t <= u.t) return s   // il mittente è ripartito / doppione
    const tr = ora - t; this.tr.push(tr); if (this.tr.length > FINESTRA) this.tr.shift(); this.off = this.off === null || tr < this.off ? tr : this.off + (tr - this.off) * .02
    let m = -Infinity; for (const x of this.tr) if (x > m) m = x; this.rit = Math.min(MAX_RITARDO, this.passo + (m - this.off) + 8); this.l.push({ t, s }); return this.l.length > TENUTI ? this.l.shift().s : null
  }
  // Prepara A, B, f (0-1) e 'oltre' (ms dopo l'ultima posizione, massimo 100) per il momento 'ora'; false se non c'è ancora nulla
  a(ora) {
    const l = this.l, n = l.length; if (!n) return false
    if (ora !== this.vista || this.ora === null) { const meta = ora - this.off - this.rit; if (this.ora === null) this.ora = meta; else { const dt = Math.max(0, ora - this.vista), e = meta - this.ora - dt; this.ora = Math.abs(e) > SALTO ? meta : this.ora + dt * (1 + Math.max(-.1, Math.min(.1, e / 500))) } this.vista = ora }
    const t = this.ora; this.oltre = 0; if (t >= l[n - 1].t) { this.A = l[Math.max(0, n - 2)]; this.B = l[n - 1]; this.f = 1; this.oltre = Math.min(AVANTI, t - l[n - 1].t); return true }
    let i = n - 1; while (i > 0 && l[i - 1].t > t) i--; this.B = l[i]; this.A = l[Math.max(0, i - 1)]; const d = this.B.t - this.A.t; this.f = d > 0 ? Math.max(0, Math.min(1, (t - this.A.t) / d)) : 1; return true
  }
}
const giro = d => d - Math.round(d / 6.283185307) * 6.283185307
// Mescola posizione e verso di a e b in o. Oltre 4 m in un passo è un salto: si resta in a fino all'arrivo di b
export function mescola(o, a, b, tr) {
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 16) { const s = tr.f < 1 ? a : b; o.x = s.x; o.z = s.z; o.yaw = s.yaw; return o }
  const f = tr.f + (tr.f === 1 && tr.B.t > tr.A.t ? tr.oltre / (tr.B.t - tr.A.t) : 0); o.x = a.x + dx * f; o.z = a.z + dz * f; o.yaw = a.yaw + giro(b.yaw - a.yaw) * Math.min(1, f); return o
}
