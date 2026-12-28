// Cosa passa sul filo tra i giocatori: misure e formato dei nemici. Usato da net.js e dal server, nessuna dipendenza.
export const POSTI = 4, RIENTRO = 15                                    // giocatori per stanza, secondi di posto tenuto a chi cade
export const HZ_ME = 15, HZ_FOES = 10
export const MAX_FOES = 200, TESTA = 8, PASSO = 21, MAX_MONDO = 16000, MAX_EVENTO = 2000, MAX_GEAR = 3000, MAX_COLPI = 64, MAX_ATTI = 6000, MAX_DOVE = 200
// Colpo: [nemico, danno, critico 0/1, secondi fermo, secondi lento, spinta x, spinta z, altro]. altro: secondi di maledizione, oppure un codice negativo (coop.js)
export const COLPO = 8

// Nemici in binario: testa t u32 (ms dell'ospite), zona u16 (un codice qualsiasi), quanti u16; poi 21 byte ciascuno.
// { id 0-65535, k specie 0-255, st bit di stato 0-255, x, z entro ±127, y ±8, yaw, hp, mx, at 0-1 colpo in corso, tr esemplare raro 0-255, s grandezza 0-5, dm danno 0-6500 }
const q = (v, a, b) => Math.min(b, Math.max(a, Math.round(v) || 0))
export function scriviNemici(t, zona, l) {
  const n = Math.min(l.length, MAX_FOES), b = new Uint8Array(TESTA + n * PASSO), d = new DataView(b.buffer); d.setUint32(0, t >>> 0); d.setUint16(4, zona); d.setUint16(6, n)
  for (let i = 0, o = TESTA; i < n; i++, o += PASSO) { const e = l[i], mx = Math.max(1, e.mx || 1); d.setUint16(o, e.id); d.setUint8(o + 2, e.k); d.setUint8(o + 3, e.st || 0); d.setInt16(o + 4, q(e.x * 256, -32768, 32767)); d.setInt16(o + 6, q(e.z * 256, -32768, 32767)); d.setUint8(o + 8, Math.round((e.yaw || 0) / 6.283185307 * 256) & 255); d.setUint8(o + 9, q((e.at || 0) * 255, 0, 255)); d.setUint16(o + 10, e.hp > 0 ? q(e.hp / mx * 65535, 1, 65535) : 0); d.setFloat32(o + 12, mx); d.setUint8(o + 16, q(e.tr || 0, 0, 255)); d.setInt8(o + 17, q((e.y || 0) * 16, -127, 127)); d.setUint8(o + 18, q((e.s || 1) * 50, 1, 255)); d.setUint16(o + 19, q((e.dm || 0) * 10, 0, 65535)) }
  return b
}
export function leggiNemici(b, s = { n: 0, l: [] }) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength); s.t = d.getUint32(0); s.zona = d.getUint16(4); s.n = Math.min(d.getUint16(6), (b.byteLength - TESTA) / PASSO | 0, MAX_FOES)
  for (let i = 0, o = TESTA; i < s.n; i++, o += PASSO) { const e = s.l[i] ||= {}; e.id = d.getUint16(o); e.k = d.getUint8(o + 2); e.st = d.getUint8(o + 3); e.x = d.getInt16(o + 4) / 256; e.z = d.getInt16(o + 6) / 256; e.yaw = d.getUint8(o + 8) / 256 * 6.283185307; e.at = d.getUint8(o + 9) / 255; e.mx = d.getFloat32(o + 12); e.hp = d.getUint16(o + 10) / 65535 * e.mx; e.tr = d.getUint8(o + 16); e.y = d.getInt8(o + 17) / 16; e.s = d.getUint8(o + 18) / 50; e.dm = d.getUint16(o + 19) / 10; if (!Number.isFinite(e.mx) || !(e.mx > 0)) e.hp = e.mx = 1 }
  return s
}
