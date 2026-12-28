// PIN di 4 cifre per nome: il nome si legge nelle stanze, il PIN no.
//   POST /salvataggio/<nome> { pin }    → 200 { chiave } · 403 sbagliato · 409 il nome non ha PIN
//   POST /salvataggio/<nome> { nuovo }  → 200 { chiave }: mette il primo PIN, oppure lo cambia (allora serve la chiave attuale)
// La chiave resta sul dispositivo e viaggia in 'x-chiave': così il PIN si scrive una volta sola, e chi lo prova a caso non blocca chi è già dentro.
// Cambiare PIN cambia la chiave: gli altri dispositivi devono scrivere quello nuovo.
// File: p-<nome>.json. PIN dimenticato: si sposta quel file altrove e il gioco ne chiede uno nuovo.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Secchio } from './limiti.js'

export const PIN = /^\d{4}$/
const HEX = /^[0-9a-f]{48}$/, impronta = (pin, sale) => new Promise((ok, no) => scrypt(pin, sale, 32, (e, k) => e ? no(e) : ok(k)))
const uguali = (a, b) => a.length === b.length && timingSafeEqual(a, b)

export function apriPin(dir, scriviFile) {
  const via = b => join(dir, `p-${b}.json`)
  // Diecimila PIN possibili: pochi tentativi per nome e per indirizzo, poi uno ogni tanto
  const perNome = new Secchio(8, 600), perIndirizzo = new Secchio(10, 120)
  // null: nessun PIN. Un file illeggibile chiude il nome invece di aprirlo
  const leggi = async b => {
    let t; try { t = await readFile(via(b), 'utf8') } catch (e) { if (e.code === 'ENOENT') return null; throw e }
    try { const p = JSON.parse(t); if (HEX.test(p.chiave) && typeof p.sale === 'string' && /^[0-9a-f]{64}$/.test(p.pin)) return p } catch { } return { rotto: true }
  }
  const vale = (p, chiave) => !p || !p.rotto && HEX.test(chiave || '') && uguali(Buffer.from(p.chiave), Buffer.from(chiave))
  return {
    leggi, vale,
    async metti(b, pin) { const sale = randomBytes(16).toString('hex'), chiave = randomBytes(24).toString('hex'); await scriviFile(via(b), JSON.stringify({ v: 1, sale, pin: (await impronta(pin, sale)).toString('hex'), chiave })); return chiave },
    async entra(b, pin, chi) {
      const p = await leggi(b); if (!p) return [409, { error: 'nopin' }]
      if (!perIndirizzo.prendi(chi) || !perNome.prendi(b)) return [429, { error: 'slow' }, { 'retry-after': '600' }]
      return !p.rotto && uguali(await impronta(pin, p.sale), Buffer.from(p.pin, 'hex')) ? [200, { chiave: p.chiave }] : [403, { error: 'wrong' }]
    }
  }
}
