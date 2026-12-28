// Musica originale, tutta sintetizzata: nessun file da scaricare. Ogni tema è un insieme di dati (TEMI) letto da un solo motore.
// Gli strumenti si calcolano una volta sola in piccoli campioni: una nota costa una sorgente e un volume, poco anche su iPhone.
import { on } from './bus.js'
const R = Math.random, SR = 22050, N = 65536, TAU = Math.PI * 2
const hz = m => 440 * 2 ** ((m - 69) / 12)

// ================= Strumenti
// Suoni tenuti: spettro con le armoniche allargate e fasi a caso, riportato nel tempo. Il ciclo di 3 s si chiude da solo, senza scatti
let COS, SIN
function wave(re, im) {
  if (!COS) { COS = new Float32Array(N / 2); SIN = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) { COS[i] = Math.cos(TAU * i / N); SIN[i] = Math.sin(TAU * i / N) } }
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t } }
  for (let l = 2; l <= N; l <<= 1) { const h = l >> 1, s = N / l; for (let i = 0; i < N; i += l) for (let k = 0, w = 0; k < h; k++, w += s) { const a = i + k, b = a + h, x = re[b] * COS[w] - im[b] * SIN[w], y = re[b] * SIN[w] + im[b] * COS[w]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y } }
  return re
}
const peak = (c, f, w) => Math.exp(-(((c - f) / w) ** 2))
// amp(n, f): forza dell'armonica n alla frequenza f; cents: quanto è larga, cioè quante voci sembrano
function held(f, { amp, cents }) {
  const re = new Float32Array(N), im = new Float32Array(N)
  for (let n = 1; n * f < 9000; n++) {
    const a = amp(n, n * f); if (a < .0004) continue
    const c = n * f / SR * N, w = Math.max(.6, (2 ** (cents / 1200) - 1) * c)
    for (let k = Math.max(1, Math.floor(c - 3 * w)); k <= c + 3 * w; k++) { const v = a * Math.exp(-(((k - c) / w) ** 2)) / Math.sqrt(w), p = R() * TAU; re[k] += v * Math.cos(p); im[k] += v * Math.sin(p) }
  }
  return level(wave(re, im), .16)
}
const level = (d, to) => { let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; const k = to / Math.sqrt(s / d.length || 1); for (let i = 0; i < d.length; i++) d[i] *= k; return d }
const top = (d, to) => { let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < d.length; i++) d[i] *= to / m; return d }
// Corda pizzicata: rumore che gira in un anello e si smorza. bright 0-1 è il colpo del plettro
function string(f, { bright, secs, damp }) {
  const p = Math.round(SR / f - .5), d = new Float32Array(SR * secs | 0); let y = 0
  for (let i = 0; i < p; i++) { y += (R() * 2 - 1 - y) * bright; d[i] = y } let m = 0; for (let i = 0; i < p; i++) m += d[i] / p; for (let i = 0; i < p; i++) d[i] -= m
  for (let i = p; i < d.length; i++) d[i] = damp * .5 * (d[i - p] + (i > p ? d[i - p - 1] : 0))
  return [top(d, .5), SR / (p + .5)]
}
// Corpi che suonano: parziali [rapporto, forza, durata]
function struck(f, { parts, secs, knock = 0 }) {
  const d = new Float32Array(SR * secs | 0)
  for (const [r, a, l] of parts) { const w = TAU * f * r / SR; if (f * r > 9500) continue; const c = 2 * Math.cos(w); let y1 = 0, y0 = Math.sin(w), g = a; const k = Math.exp(-1 / (l * SR / 3)); for (let i = 0; i < d.length; i++) { d[i] += y1 * g; const y = c * y0 - y1; y1 = y0; y0 = y; g *= k } }
  for (let i = 0; i < 500; i++) d[i] += (R() * 2 - 1) * knock * (1 - i / 500) ** 3
  for (let i = 0; i < 30; i++) d[i] *= i / 30
  return top(d, .5)
}
// Tamburi: un tono che scende più rumore filtrato
function drum({ f, to, secs, noise, cut, tone = 1 }) {
  const d = new Float32Array(SR * secs | 0); let p = 0, y = 0, z = 0
  for (let i = 0; i < d.length; i++) { const t = i / SR, k = Math.exp(-t / secs * 6); p += TAU * (to + (f - to) * Math.exp(-t * 26)) / SR; const r = R() * 2 - 1; y += (r - y) * cut; z += (y - z) * .12; d[i] = Math.min(1, i / 20) * (Math.sin(p) * k * tone + (cut < .5 ? y : r - z) * noise * Math.exp(-t / secs * 16)) }
  return top(d, .6)
}
const vowel = (...F) => (n, f) => F.reduce((s, [c, w, a]) => s + a * peak(f, c, w), .02) / n ** .35
// at: note campionate (le altre si ottengono accelerando la più vicina); a, r: attacco e rilascio
const VOCI = {
  choir: { at: [50, 57, 64, 71], a: .5, r: 1.1, held: { cents: 26, amp: vowel([620, 260, 1], [1080, 240, .55], [2600, 500, .13]) } },
  hum: { at: [45, 53, 61, 69], a: .8, r: 1.5, held: { cents: 24, amp: vowel([320, 220, 1], [760, 200, .28], [2300, 400, .03]) } },
  viol: { at: [38, 48, 58, 68], a: .16, r: .45, held: { cents: 12, amp: (n, f) => (1 / n) * (.5 + peak(f, 480, 260) + .7 * peak(f, 1500, 600)) * Math.exp(-f / 3200) } },
  horn: { at: [45, 54, 63], a: .09, r: .4, held: { cents: 7, amp: (n, f) => n ** .4 * Math.exp(-f / 520) + .12 * peak(f, 1200, 500) } },
  organ: { at: [38, 50, 62, 74], a: .05, r: .3, held: { cents: 3, amp: n => ({ 1: 1, 2: .75, 3: .4, 4: .45, 6: .2, 8: .22, 12: .06, 16: .05 }[n] || 0) } },
  reed: { at: [52, 60, 68, 76], a: .07, r: .3, held: { cents: 9, amp: (n, f) => (n % 2 ? 1 : .35) / n ** .7 * (.25 + peak(f, 900, 450) + .3 * peak(f, 2300, 600)) } },
  flute: { at: [60, 68, 76, 84], a: .1, r: .45, held: { cents: 14, amp: n => [0, 1, .32, .12, .03, .015][n] || .002 } },
  lute: { at: [40, 47, 54, 61, 68, 75], r: .25, string: { bright: .75, secs: 2.2, damp: .997 } },
  harp: { at: [45, 52, 59, 66, 73, 80], r: .5, string: { bright: .3, secs: 3, damp: .9988 } },
  bell: { at: [58, 70, 82], r: 1, struck: { secs: 4, parts: [[.5, .5, 4], [1, 1, 3.4], [1.19, .55, 2.4], [1.5, .3, 2], [2, .6, 1.6], [2.52, .3, 1], [3.01, .2, .8], [4.17, .15, .4]] } },
  glass: { at: [66, 76, 86], r: .8, struck: { secs: 2.6, parts: [[1, 1, 2.5], [2.76, .3, .9], [5.4, .14, .3], [1.004, .6, 2.6]] } },
  bone: { at: [54, 64, 74], r: .2, struck: { secs: .7, knock: .5, parts: [[1, 1, .6], [3.93, .4, .16], [9.2, .2, .06]] } },
  anvil: { at: [62, 74], r: .4, struck: { secs: 1.5, knock: .4, parts: [[1, .7, 1.3], [1.483, .6, 1.1], [2.09, .5, .9], [2.56, .4, .7], [3.71, .4, .4], [5.13, .3, .25]] } },
  boom: { drum: { f: 125, to: 52, secs: 1.1, noise: .5, cut: .16 } },
  tom: { drum: { f: 230, to: 105, secs: .45, noise: .5, cut: .3 } },
  frame: { drum: { f: 340, to: 190, secs: .22, noise: .8, cut: .45 } },
  shake: { drum: { f: 900, to: 700, secs: .13, noise: 1, cut: 1, tone: 0 } },
  tick: { drum: { f: 1250, to: 880, secs: .06, noise: .3, cut: .4 } }
}
const samples = new Map()
const near = (v, m) => { const a = VOCI[v].at; if (!a) return 0; let b = a[0]; for (const x of a) if (Math.abs(x - m) < Math.abs(b - m)) b = x; return b }
function sample(ac, v, base) {
  const key = v + base; let s = samples.get(key); if (s) return s
  const d = VOCI[v]; let f = base ? hz(base) : 1, a
  if (d.held) a = held(f, d.held); else if (d.string) [a, f] = string(f, d.string); else if (d.struck) a = struck(f, d.struck); else a = drum(d.drum)
  const buf = ac.createBuffer(1, a.length, SR); buf.copyToChannel(a, 0); samples.set(key, s = { buf, f }); return s
}

// ================= Temi
// key: nota del primo grado; sc: scala; st: secondi per passo; n: passi per battuta; ch: accordi, uno per battuta (o vuoto, s sospeso)
// Parti: c accordi tenuti (at: altezza attorno a cui stanno) · r figura sull'accordo (cifre: gradi da quello dell'accordo) · m melodia
// ("grado:passi", r pausa, # e b alterano; più versioni a rotazione) · d colpi (x forte, o piano). i: strumento, o più d'uno a rotazione
// form: parti che suonano a ogni giro di accordi. cut: quanto è chiaro il suono. v: volume del tema, tarato sulle misure
const SC = { aeo: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], dom: [0, 1, 4, 5, 7, 8, 10], har: [0, 2, 3, 5, 7, 8, 11], hun: [0, 2, 3, 6, 7, 8, 11], lyd: [0, 2, 4, 6, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10] }
export const TEMI = {
  menu: { key: 50, sc: 'aeo', st: .4, n: 8, ch: '1 6 4 5o 1 3 7 1o', cut: 4200, v: 1.31, form: ['cb', 'cab', 'cam', 'cbam', 'am'], parts: {
    c: { t: 'c', i: 'choir', at: 57, v: .5 }, b: { t: 'r', i: 'viol', o: -1, v: .5, s: ['1.......'] }, a: { t: 'r', i: 'harp', o: 0, v: .55, s: ['1.5.8.5.', '1.5.3.8.', '1..5..8.'] },
    m: { t: 'm', i: ['horn', 'viol'], o: 0, v: .75, s: ['5:3 4 3:4 1:3 3 6:4 4:3 5 6:2 4:2 5:6 r:2 8:3 7 5:4 3:2 5:2 7:4 9:3 8 7:4 8:6 r:2', 'r:2 3:2 5:4 6:6 5 6 8:4 6:2 4:2 5:7 r 3:3 4 5:4 5:3 6 7:4 4:3 3 2:4 1:7 r'] } } },

  village: { key: 55, sc: 'dor', st: .29, n: 6, ch: '1 4 1 7 3 4 5 1', cut: 6000, v: 1.23, form: ['ca', 'cabm', 'cabm', 'ab', 'cabme', 'ame'], parts: {
    c: { t: 'c', i: 'viol', at: 60, v: .22 }, a: { t: 'r', i: 'lute', o: 0, v: .6, s: ['1.5.8.', '1.583.', '1.358.', '1.5.35'] }, b: { t: 'r', i: 'harp', o: -1, v: .8, s: ['1.....', '1...5.'] }, e: { t: 'd', v: .3, s: { frame: 'x..o.o', shake: '..o.o.' } },
    m: { t: 'm', i: ['reed', 'flute', 'lute'], o: 0, v: .5, s: ['1:2 2 3:3 4:2 3 4:3 5:3 3:2 1 2:5 r 5:2 6 7:3 8:2 7 6:3 5:2 4 2:3 1:5 r', '5:3 4 3:2 4:2 6 8:3 7 6 5:4 4:2 2:3 r 3:2 5 7:3 6:4 5 4 2:2 4 5:3 1:5 r', '8:4 7:2 6:3 4:3 5:2 7 5:3 4:5 r 5:3 3:3 4:2 5 6:3 7:2 5 4:3 1:5 r'] } } },
  'village-night': { key: 53, sc: 'aeo', st: .4, n: 6, ch: '1 6 4 1 3 7 4 1', cut: 2600, v: 1.13, form: ['ca', 'cam', 'cm', 'cabm'], parts: {
    c: { t: 'c', i: 'hum', at: 56, v: .5 }, a: { t: 'r', i: 'harp', o: 0, v: .5, s: ['1..5..', '1.5...', '1...8.'] }, b: { t: 'r', i: 'viol', o: -1, v: .3, s: ['1.....'] },
    m: { t: 'm', i: ['bell', 'flute'], o: 1, v: .42, s: ['5:6 6:4 5:2 4:6 3:4 2:2 5:6 4:4 2:2 4:3 6:3 5:6', '3:4 1:2 3:6 6:4 4:2 5:6 7:4 5:2 4:6 1:3 4:3 1:5 r'] } } },

  autumn: { key: 57, sc: 'aeo', st: .2, n: 12, ch: '1 3 7 4 6 3 4s 5o', cut: 5200, v: 1.34, form: ['ca', 'cam', 'cabm', 'cb', 'abm'], parts: {
    c: { t: 'c', i: 'viol', at: 57, v: .32 }, a: { t: 'r', i: 'harp', o: 0, v: .55, s: ['1..5..8..5..', '1..5.38..3..', '1.5.8...5.3.'] }, b: { t: 'r', i: 'viol', o: -1, v: .4, s: ['1.....5.....', '1...........'] },
    m: { t: 'm', i: ['flute', 'horn', 'flute', 'reed'], o: 0, v: .55, s: ['3:5 2 3:3 5:3 7:6 5:6 4:5 5 4:3 2:3 1:9 r:3 3:5 4 6:6 5:5 4 3:6 4:3 3:3 1:3 4:3 2:9 r:3', '8:6 7:3 5:3 5:9 3:3 2:5 4 7:6 6:6 4:6 8:9 6:3 7:6 5:6 4:5 5 8:6 5:9 r:3'] } } },
  'autumn-night': { key: 52, sc: 'phr', st: .28, n: 12, ch: '1 6 4 1o 2 7 6 1o', cut: 2200, v: 1.02, form: ['cb', 'cbm', 'cam', 'cb', 'cabm'], parts: {
    c: { t: 'c', i: 'hum', at: 54, v: .5 }, b: { t: 'r', i: 'viol', o: -1, v: .45, s: ['1...........', '1.......5...'] }, a: { t: 'r', i: 'harp', o: 1, v: .32, s: ['1.....5.....', '..5.....8...', '....3.......'] },
    m: { t: 'm', i: ['viol', 'reed'], o: 0, v: .45, s: ['5:6 4:3 3:3 3:9 r:3 4:6 6:6 5:9 r:3 4:6 2:6 7:6 4:6 3:6 1:6 1:9 r:3', 'r:3 1:3 3:6 6:9 5:3 4:9 3:3 1:9 r:3 2:3 4:3 6:6 4:9 2:3 3:9 r:3 5:9 r:3'] } } },

  moor: { key: 49, sc: 'aeo', st: .3, n: 10, ch: '1s 7s 6 4 1 3 7s 5o', cut: 3200, v: 1.7, form: ['ca', 'cam', 'cbm', 'cab', 'cbam'], parts: {
    c: { t: 'c', i: 'organ', at: 58, v: .28 }, a: { t: 'r', i: 'glass', o: 1, v: .3, s: ['1...5.....', '..8...5...', '1.....8.4.', '....5....1'] }, b: { t: 'r', i: 'hum', o: -1, v: .7, s: ['1.........'] },
    m: { t: 'm', i: ['reed', 'viol'], o: 0, v: .5, s: ['1:4 3:2 5:4 4:6 3:4 3:4 1:2 6:4 6:4 4:6 5:6 3:2 2 1 3:4 5:6 4:6 3:2 0:2 2:8 r:2', '8:6 7:2 5:2 7:6 4:4 6:4 8:6 4:4 6:2 4:4 3:6 5:4 7:6 5:4 3:4 4:2 7:4 5:8 r:2'] } } },
  'moor-night': { key: 46, sc: 'phr', st: .37, n: 10, ch: '1 2 1 7 6 4 2 1o', cut: 1900, v: 1.22, form: ['cb', 'cbm', 'cbd', 'cm'], parts: {
    c: { t: 'c', i: 'hum', at: 55, v: .55 }, b: { t: 'r', i: 'organ', o: 0, v: .24, s: ['1.........'] }, d: { t: 'd', v: .5, s: { boom: 'x.........', tom: '......o...' } },
    m: { t: 'm', i: ['bell', 'glass'], o: 1, v: .4, s: ['5:10 6:4 4:6 3:10 4:10 r:4 6:6 4:10 2:6 4:4 1:8 r:2', '1:4 5:6 4:10 r:2 3:8 2:10 3:6 1:4 6:10 4:10 5:8 r:2'] } } },

  quarry: { key: 50, sc: 'dom', st: .16, n: 14, ch: '1 1 2 1 4 7 2 1o', cut: 5600, v: 1.26, form: ['ad', 'adm', 'cadm', 'cd', 'cadm'], parts: {
    a: { t: 'r', i: 'lute', o: 0, v: .55, s: ['1.5.8.5.1.5.3.', '1.158.8.5.1.5.', '1.5.8.3.8.5.1.'] }, c: { t: 'c', i: 'horn', at: 54, v: .26 }, d: { t: 'd', v: .5, s: { boom: 'x.......x.....', frame: '....x.o.....x.', anvil: '....o.........' } },
    m: { t: 'm', i: ['horn', 'reed'], o: 0, v: .5, s: ['1:4 2:4 3:6 5:8 4:2 3:4 4:4 6:4 4:6 3:4 2:4 1:6 4:4 5:4 6:6 7:8 6:2 4:4 4:4 2:4 6:6 5:4 1:8 r:2', '8:8 7:2 5:4 5:4 3:4 5:6 6:8 4:6 5:4 4:4 3:6 8:4 6:4 4:6 4:8 2:6 6:4 4:4 2:6 1:12 r:2'] } } },
  'quarry-night': { key: 47, sc: 'phr', st: .22, n: 14, ch: '1o 2 7 1o 6 4 2 1o', cut: 2400, v: 1.7, form: ['cd', 'cam', 'cad', 'cadm'], parts: {
    c: { t: 'c', i: 'organ', at: 53, v: .3 }, a: { t: 'r', i: 'lute', o: 0, v: .42, s: ['1.......5.....', '1...5...8.....', '........1.5.8.'] }, d: { t: 'd', v: .4, s: { tom: 'x.......o.....', anvil: '............o.' } },
    m: { t: 'm', i: ['choir', 'horn'], o: 0, v: .42, s: ['1:8 5:6 4:8 2:6 4:8 7:6 5:12 r:2 3:8 6:6 6:4 4:10 4:4 2:10 1:12 r:2', '8:14 6:8 4:6 2:8 4:6 1:12 r:2 6:4 8:10 4:14 2:4 6:4 4:6 5:12 r:2'] } } },

  flats: { key: 52, sc: 'dor', st: .15, n: 16, ch: '1o 1o 7o 4o 1o 3o 7o 1o', cut: 6500, v: 1.56, form: ['ab', 'abm', 'am', 'abd', 'abdm'], parts: {
    a: { t: 'r', i: 'bone', o: 1, v: .5, s: ['1..5..8...5.1...', '1.....5.8..5....', '..1.5...8.1..5..', '8..5..1.....5...'] }, b: { t: 'r', i: 'viol', o: -1, v: .42, s: ['1...............', '1.......5.......'] }, d: { t: 'd', v: .4, s: { tom: 'x.........o.....', shake: '....o.......o.o.' } },
    m: { t: 'm', i: ['flute', 'reed', 'flute'], o: 1, v: .42, s: ['5:6 7:2 5:8 r:4 4:2 3:2 1:8 4:6 7:2 4:8 4:4 1:4 4:8 5:4 8:4 7:2 5:6 3:10 7:6 4:6 3:2 4:8 1:12 r:4', 'r:8 1:2 3:2 4:4 5:12 r:4 7:6 4:2 2:8 4:6 5:2 8:8 r:4 8:4 5:8 7:8 3:8 4:4 7:4 4:8 5:12 r:4'] } } },
  'flats-night': { key: 48, sc: 'aeo', st: .2, n: 16, ch: '1o 6 7o 1o 4o 6 5o 1o', cut: 2300, v: 1.96, form: ['ca', 'cm', 'cam', 'cab'], parts: {
    c: { t: 'c', i: 'choir', at: 55, v: .34 }, a: { t: 'r', i: 'bone', o: 1, v: .34, s: ['1.........5.....', '......8.....5...', '1..1............'] }, b: { t: 'r', i: 'hum', o: -1, v: .6, s: ['1...............'] },
    m: { t: 'm', i: ['flute', 'bell'], o: 1, v: .36, s: ['5:16 3:8 1:8 2:12 4:4 1:12 r:4 4:8 8:8 6:12 5:4 5:8 2:8 1:12 r:4', '1:8 5:8 6:16 7:8 4:8 5:12 r:4 8:16 8:4 6:12 2:16 5:12 r:4'] } } },

  hollow: { key: 54, sc: 'lyd', st: .23, n: 12, ch: '1 2 6 3 1 7 2 5o', cut: 5600, v: 1.88, form: ['ca', 'cam', 'cm', 'cab', 'cabm'], parts: {
    c: { t: 'c', i: 'choir', at: 61, v: .34 }, a: { t: 'r', i: 'glass', o: 1, v: .3, s: ['1..3..5..3..', '1.....5..8..', '..3..5..8...'] }, b: { t: 'r', i: 'harp', o: -1, v: .7, s: ['1...........', '1.....5.....'] },
    m: { t: 'm', i: ['glass', 'choir', 'flute'], o: 1, v: .42, s: ['5:6 4:3 3:3 4:9 r:3 3:6 8:6 7:9 r:3 5:6 7:3 8:3 9:6 7:6 6:6 4:6 5:9 r:3', '8:9 7:3 6:6 9:6 8:6 6:3 3:3 5:9 r:3 3:6 5:6 4:6 2:6 4:3 6:3 9:6 9:9 r:3'] } } },
  'hollow-night': { key: 53, sc: 'hun', st: .3, n: 12, ch: '1 6 5 1o 6 1 5 1o', cut: 2100, v: 1.45, form: ['cb', 'cbm', 'cam', 'cabm'], parts: {
    c: { t: 'c', i: 'choir', at: 54, v: .42 }, b: { t: 'r', i: 'organ', o: -1, v: .2, s: ['1...........'] }, a: { t: 'r', i: 'bell', o: 1, v: .22, s: ['........1...', '1...........', '....5.......'] },
    m: { t: 'm', i: ['viol', 'glass'], o: 1, v: .34, s: ['5:9 4:3 3:6 1:6 2:9 0:3 1:9 r:3 6:6 8:6 7:3 8:3 5:6 5:6 2:6 1:9 r:3', '8:12 6:9 5:3 7:6 5:6 5:9 r:3 3:6 1:6 3:9 4:3 5:12 1:9 r:3'] } } },

  dungeon: { key: 48, sc: 'phr', st: .24, n: 16, ch: '1o 1o 2 1o 6 4 2 1o', cut: 2000, v: 1.41, form: ['cb', 'cbm', 'cbd', 'cadm', 'cba'], parts: {
    c: { t: 'c', i: 'hum', at: 51, v: .55 }, b: { t: 'r', i: 'organ', o: -1, v: .24, s: ['1...............'] }, d: { t: 'd', v: .6, s: { boom: 'x...............', tom: '..........o.o...' } }, a: { t: 'r', i: 'harp', o: 0, v: .4, s: ['1.....5.........', '........1..5....', '...1.........8..'] },
    m: { t: 'm', i: ['viol', 'bell', 'horn'], o: 0, v: .45, s: ['1:6 2:2 1:8 r:16 4:6 2:10 1:12 r:4 3:6 1:10 4:8 6:8 6:4 4:4 2:8 1:12 r:4', 'r:4 8:12 r:4 5:12 r:4 6:8 4:4 5:12 r:4 8:16 6:8 4:8 9:12 6:4 5:12 r:4'] } } },

  // I custodi: ognuno ha il suo passo ostinato (o). La seconda fase (rage) corre, sale e aggiunge parti
  boss0: { key: 50, sc: 'aeo', st: .305, n: 8, ch: '1 1 6 1 4 1 6 5o', cut: 5000, v: 1.05, form: ['ocd', 'ocdm', 'odm', 'ocdm'], parts: {
    o: { t: 'm', i: 'viol', o: -1, v: .8, s: ['1:2 1 3 1:2 0 0#'] }, c: { t: 'c', i: 'choir', at: 57, v: .34 }, d: { t: 'd', v: .75, s: { boom: 'x...x...', tom: '......oo' } }, e: { t: 'm', i: 'bell', o: 1, v: .4, s: ['r:8 8:2 9b:2 7#:2 5:2'] },
    m: { t: 'm', i: ['horn', 'viol'], o: 0, v: .7, s: ['1:3 2 3:4 5:6 4:2 6:4 3:4 5:8 8:3 7 6:4 5:4 3:4 6:3 5 3:4 2:6 r:2', '5:4 8:4 7:3 5 3:4 8:6 6:2 5:7 r 4:3 5 6:4 8:6 5:2 3:3 4 6:4 5:7 r'] } },
    rage: { st: .235, form: ['ocdem', 'odem', 'ocdem'], d: { boom: 'x.x.x..x', frame: '.x.x.xxo' } } },
  boss1: { key: 46, sc: 'hun', st: .17, n: 12, ch: '1 6 5 1 6 1 5 1o', cut: 3600, v: 1.3, form: ['od', 'ocdm', 'cdm', 'ocdm'], parts: {
    o: { t: 'r', i: 'viol', o: -1, v: .7, s: ['1..1.13..5.3', '1..1.15..3.1'] }, c: { t: 'c', i: 'organ', at: 56, v: .3 }, d: { t: 'd', v: .7, s: { boom: 'x..x........', tom: '........x.o.' } },
    m: { t: 'm', i: ['choir', 'organ'], o: 0, v: .55, s: ['5:6 6:3 5:3 3:9 1:3 2:6 0:6 1:9 r:3 8:6 6:6 5:9 3:3 7:6 9:6 8:9 r:3', '1:3 3:3 5:6 6:6 8:6 7:9 5:3 5:9 r:3 10:6 8:6 8:3 7:3 5:6 5:6 2:6 5:9 r:3'] } },
    rage: { st: .138, form: ['ocdm', 'cdm', 'ocdm'], up: 1, d: { boom: 'x..x..x..x..', tom: '..x..x..x.ox', bell: 'x...........' } } },
  boss2: { key: 52, sc: 'dom', st: .125, n: 14, ch: '1 2 1 7 4 2 7 1o', cut: 6500, v: 1.1, form: ['od', 'odm', 'ocdm', 'odm'], parts: {
    o: { t: 'r', i: 'lute', o: -1, v: .9, s: ['11.13.11.15.3.', '1.113.1.118.5.'] }, c: { t: 'c', i: 'viol', at: 57, v: .3 }, d: { t: 'd', v: .7, s: { boom: 'x.......x.....', anvil: '....x.......o.', frame: '..o...x...x.xo' } },
    m: { t: 'm', i: ['horn', 'reed'], o: 0, v: .65, s: ['5:8 4:2 3:4 6:8 4:6 5:4 6:4 5:6 4:8 2:6 8:8 6:6 9:4 8:4 6:6 7:8 4:6 8:12 r:2', '1:4 3:4 5:6 4:4 6:4 9:6 8:12 r:2 7:4 4:4 2:6 6:8 4:6 6:4 4:4 2:6 4:4 2:4 0:6 1:12 r:2'] } },
    rage: { st: .102, up: 2, form: ['ocdm', 'odm'], d: { boom: 'x...x...x..x..', anvil: 'x...x...x...x.', frame: '..xo..xo.xx.xx' } } },
  boss3: { key: 48, sc: 'phr', st: .17, n: 10, ch: '1o 2 1o 7 6 2 7 1o', cut: 6000, v: 1.15, form: ['od', 'obdm', 'odm', 'obcdm'], parts: {
    o: { t: 'r', i: 'bone', o: 1, v: .6, s: ['1815515845', '1518515481'] }, b: { t: 'r', i: 'viol', o: -1, v: .6, s: ['1..1..1.1.'] }, c: { t: 'c', i: 'hum', at: 57, v: .4 }, d: { t: 'd', v: .75, s: { boom: 'x.....x...', tick: '..x.x..x.x', tom: '...x....x.' } },
    m: { t: 'm', i: ['flute', 'viol'], o: 1, v: .5, s: ['5:6 8:4 6:6 4:4 5:4 3:2 1:4 2:6 4:4 8:4 3:6 4:6 6:4 2:4 4:2 7:4 5:8 r:2', '1:4 5:6 4:4 2:6 1:2 3:2 5:6 7:6 4:4 8:6 6:4 6:4 4:2 2:4 4:4 2:2 0:4 1:8 r:2'] } },
    rage: { st: .138, up: 1, form: ['obcdm', 'odm', 'obcdm'], d: { boom: 'x..x..x.x.', tick: 'x.xx.xx.xx', tom: '.x..x..x.x' } } },
  boss4: { key: 53, sc: 'har', st: .135, n: 16, ch: '1 6 4 5 6 4 5 1o', cut: 5200, v: 1.26, form: ['od', 'ocdm', 'ocdma', 'cdm'], parts: {
    o: { t: 'r', i: 'viol', o: -1, v: .65, s: ['1.113.112.115.11', '1.115.113.112.11'] }, c: { t: 'c', i: 'organ', at: 60, v: .24 }, a: { t: 'r', i: 'glass', o: 1, v: .28, s: ['1.5.8.5.3.5.8.5.', '8.5.3.1.8.5.3.1.'] }, d: { t: 'd', v: .7, s: { boom: 'x.........x.....', tom: '......o.......oo', frame: '....x.......x...' } },
    m: { t: 'm', i: ['choir', 'horn'], o: 0, v: .6, s: ['5:12 6:2 5:2 3:12 1:4 4:8 6:8 5:8 7:8 8:12 6:4 8:8 4:8 9:6 8:2 7:8 8:14 r:2', '8:8 10:8 8:6 6:2 8:8 6:8 4:8 5:12 r:4 3:8 6:8 6:4 4:4 1:8 2:8 5:4 7:4 5:14 r:2'] } },
    rage: { st: .112, up: 1, form: ['ocdma', 'ocdm'], d: { boom: 'x.....x.x.....x.', tom: '..o..o....o..oxx', frame: '....x..x....x..x', bell: 'x...............' } } },

  victory: { once: 1, key: 50, sc: 'mix', st: .16, n: 12, ch: '1 4 7 1 1o', cut: 6500, v: 1.14, form: ['cdmb'], parts: {
    c: { t: 'c', i: 'choir', at: 60, v: .36 }, b: { t: 'r', i: 'viol', o: -1, v: .5, s: ['1...........'] }, d: { t: 'd', v: .6, s: { boom: 'x.....x.....', bell: 'x...........' } }, m: { t: 'm', i: 'horn', o: 0, v: .8, s: ['1:3 3:3 5:6 6:3 8:3 6:6 7:6 9:6 8:10 r:2 8:12'] } } },
  death: { key: 45, sc: 'aeo', st: .46, n: 8, ch: '1 6 4 5o 1 4 6 1o', cut: 1900, v: 1.18, form: ['cdm', 'c', 'cm', 'cd'], parts: {
    c: { t: 'c', i: 'choir', at: 54, v: .42 }, d: { t: 'd', v: .4, s: { bell: 'o.......', boom: 'x.......' } }, m: { t: 'm', i: ['viol', 'horn'], o: 0, v: .55, s: ['8:4 7:2 5:2 6:6 3:2 4:4 1:4 2:7 r 3:4 5:4 4:6 3 2 1:4 3:4 1:7 r'] } } },
  cards: { key: 50, sc: 'dor', st: .165, n: 12, ch: '1 4 1 5 3 4 5 1', cut: 6500, v: 1.66, form: ['ad', 'adm', 'adm', 'ab', 'abdm'], parts: {
    a: { t: 'r', i: 'lute', o: 0, v: .5, s: ['1..5.38..5..', '1..3.58..3..', '1.51..5.38..'] }, b: { t: 'r', i: 'harp', o: -1, v: .8, s: ['1.....5.....', '1..1..5..5..'] }, d: { t: 'd', v: .34, s: { tick: 'x..o.ox..o..', shake: '...x.....x.o' } },
    m: { t: 'm', i: ['reed', 'bone', 'flute'], o: 1, v: .4, s: ['1:2 2 3:2 4 5:3 r:3 6:2 5 4:2 5 6:3 r:3 5:2 4 3:2 2 1:3 3:3 2:5 r 4 3 2:3 r 3:2 4 5:2 6 7:3 5:3 8:2 7 6:2 5 4:3 r:3 5:2 7 5:2 4 2:3 4:3 1:6 r:6', '5:3 3:2 5 1:3 r:3 4:3 6:2 8 6:3 r:3 8:2 7 5:3 3:2 4 5:3 7:3 5:3 2:3 r:3 5 6 7 5:3 3:3 r:3 6:2 4 6:2 8 4:3 r:3 2 4 5 7:3 5:2 4 2:3 1:3 5:3 1:3 r:3'] } } }
}
// Il combattimento è uno strato sopra la zona, nello stesso tempo e sugli stessi accordi: tamburi, poi un basso che spinge, poi il corno
const LOTTA = { 10: ['x..x..x.x.', '..xo.x.xox', '1.11.11.5.'], 12: ['x.....x..x..', '..xo.x.ox.xo', '1.11.113.115'], 14: ['x...x...x..x..', '..xo..xo.xx.ox', '1.115.111.3.1.'], 16: ['x..x..x.x...x...', '..o.x..o..o.x.xo', '1.111.113.111.51'] }
const WILD = /^(autumn|moor|quarry|flats|hollow|dungeon)/
const LANDS = ['autumn', 'moor', 'quarry', 'flats', 'hollow']

// Dove si trova l'eroe: chi fa le terre e il villaggio chiama land(0-4) o land('village')
const here = { land: 0, night: false, cards: false }
export const land = id => { here.land = id }
on('night', e => { here.night = !!e.on }); on('cards', e => { here.cards = !!e.on })
// Il tema giusto adesso. boss: 0 no, 1 sveglio, 2 seconda fase
export function themeFor({ mode, dungeon, boss, land = here.land, night = here.night, cards = here.cards }) {
  if (mode === 'menu') return 'menu'; if (mode === 'dead') return 'death'; if (cards) return 'cards'
  if (boss) return `boss${LANDS[land] ? land : 0}${boss > 1 ? '-rage' : ''}`
  return dungeon ? 'dungeon' : (LANDS[land] || 'village') + (night ? '-night' : '')
}

// ================= Motore
for (const b of [0, 1, 2, 3, 4]) { const t = TEMI['boss' + b], { d, up = 0, ...r } = t.rage; TEMI[`boss${b}-rage`] = { ...t, ...r, key: t.key + up, parts: { ...t.parts, d: { ...t.parts.d, s: d } } } }
const parsed = new Map()
export function parse(id) {
  let p = parsed.get(id); if (p) return p
  const T = TEMI[id], ch = T.ch.split(' ').map(c => ({ r: parseInt(c), k: c.endsWith('o') ? [0, 4, 7] : c.endsWith('s') ? [0, 3, 4] : [0, 2, 4] })), tunes = {}
  for (const k in T.parts) if (T.parts[k].t === 'm') tunes[k] = T.parts[k].s.map(s => { const at = new Map(); let n = 0; for (const w of s.split(' ')) { const [g, l = 1] = w.split(':'); if (g !== 'r') at.set(n, { g: parseInt(g), x: g.endsWith('#') ? 1 : g.endsWith('b') ? -1 : 0, l: +l }); n += +l } return { at, n } })
  parsed.set(id, p = { ch, tunes }); return p
}
const AHEAD = .45, MAX = 22, WAR = ['boom', 'frame', 'tom', 'viol', 'horn']

export function music(ac, out) {
  const bus = ac.createGain(), send = ac.createGain(), hall = ac.createConvolver(); let mus = 4; send.gain.value = .5
  { const len = ac.sampleRate * 1.7 | 0, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { const t = i / len; y += (R() * 2 - 1 - y) * (.5 - .4 * t); d[i] = y * (1 - t) ** 3 * Math.min(1, i / 300) } } hall.buffer = ir }
  send.connect(hall).connect(bus); bus.connect(out)
  let now = null, next = null, gone = [], want = 0, heat = 0; const live = [], todo = []
  const deg = (T, g, o = 0) => { const i = g - 1, q = Math.floor(i / 7); return T.key + 12 * (q + o) + SC[T.sc][i - q * 7] }

  function deck(id) {
    const T = TEMI[id], main = ac.createGain(), tone = ac.createBiquadFilter(), war = ac.createGain(), pans = [-.4, 0, .4].map(p => { const n = ac.createStereoPanner(); n.pan.value = p; n.connect(tone); return n })
    tone.type = 'lowpass'; tone.frequency.value = T.cut; tone.Q.value = .3; main.gain.value = 0; war.gain.value = 0; tone.connect(main); war.connect(main); main.connect(bus); main.connect(send)
    return { id, T, P: parse(id), main, tone, war, pans, n: 0, at: 0, on: false, src: new Map(), end: 0, turn: R() * 6 | 0, last: {} }
  }
  // Tutti i campioni che un tema può chiedere, così si preparano uno per fotogramma prima che parta
  function needs(id) {
    const T = TEMI[id], P = parse(id), s = new Set(), add = (v, m) => s.add(v + ':' + near(v, m))
    for (const k in T.parts) { const p = T.parts[k]
      if (p.t === 'd') for (const v in p.s) add(v, hit(T, v)); else if (p.t === 'c') for (let m = p.at - 6; m < p.at + 7; m++) add(p.i, m)
      else if (p.t === 'r') { for (const c of P.ch) for (const l of p.s) for (const x of l) if (x > 0) add(p.i, deg(T, c.r + +x - 1, p.o)) }
      else for (const t of P.tunes[k]) for (const e of t.at.values()) for (const i of [].concat(p.i)) for (const x of [0, 2]) add(i, deg(T, e.g, p.o) + e.x + x) }
    if (WILD.test(id)) { for (const v of WAR.slice(0, 3)) add(v, 0); for (const c of P.ch) { for (const g of [0, 2, 4]) add('viol', deg(T, c.r + g, -1)); add('horn', deg(T, c.r)) } }
    return [...s]
  }
  const hit = (T, v) => VOCI[v].at ? T.key + 24 - (T.key > 52 ? 12 : 0) + (v === 'anvil' ? 7 : 0) : 0

  function note(D, to, v, m, t, len, vol) {
    const d = VOCI[v], b = near(v, m), s = samples.get(v + b); if (!s) return
    for (let i = live.length; i--;) if (live[i] <= t) { live[i] = live[live.length - 1]; live.pop() }
    if (live.length >= MAX) return
    const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = s.buf; const k = b ? hz(m) / s.f : .97 + R() * .06; n.playbackRate.value = k
    let end
    if (d.held) { const a = Math.min(d.a, len * .4); n.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + len); g.gain.setTargetAtTime(0, t + len, d.r / 4); end = t + len + d.r * 1.3; n.start(t, R() * 2.9) }
    else { end = t + s.buf.duration / k; g.gain.value = vol; if (d.r && t + len + d.r < end) { g.gain.setValueAtTime(vol, t + len); g.gain.setTargetAtTime(0, t + len, d.r / 4); end = t + len + d.r * 1.3 } n.start(t) }
    n.stop(end); n.connect(g).connect(to); live.push(end); D.src.set(n, end); n.onended = () => { n.disconnect(); g.disconnect(); D.src.delete(n) }
  }
  // Un passo: cosa suona ogni parte. Le piccole differenze di tempo, forza e figura evitano la ripetizione esatta
  function step(D) {
    const { T, P } = D, s = D.n % T.n, bar = D.n / T.n | 0, b = bar % P.ch.length, c = P.ch[b], lap = bar / P.ch.length | 0, t = D.at, long = P.ch.length * T.n, pos = D.n % long
    if (T.once && lap >= T.form.length) { D.done = true; return }
    for (const k of T.form[lap % T.form.length]) {
      const p = T.parts[k], i = Array.isArray(p.i) ? p.i[(lap + D.turn) % p.i.length] : p.i, late = R() * .012
      if (p.t === 'c') { if (!s) c.k.forEach((g, j) => { let m = deg(T, c.r + g); while (m > p.at + 6) m -= 12; while (m < p.at - 5) m += 12; note(D, D.pans[j], i, m, t + late, T.n * T.st, p.v * .5) }) }
      else if (p.t === 'r') { if (!s) { let q; do q = R() * p.s.length | 0; while (p.s.length > 1 && q === D.last[k]); D.last[k] = q } const x = +p.s[D.last[k] || 0][s]; if (x && (s === 0 || k === 'o' || R() > .08)) { let l = 1; while (s + l < T.n && p.s[D.last[k] || 0][s + l] === '.') l++; note(D, D.pans[k === 'a' ? 2 : 1], i, deg(T, c.r + x - 1, p.o), t + late, l * T.st * .96, p.v * (s ? .75 : .95) * (.88 + R() * .24)) } }
      else if (p.t === 'm') { const L = P.tunes[k], q = L[(lap + D.turn) % L.length], e = q.at.get(pos % q.n); if (e) { let { g, l } = e, u = t + late, m = deg(T, g, p.o) + e.x; const w = p.v * (.9 + R() * .2)
        if (k === 'm' && l > 3 && R() < .16) { note(D, D.pans[0], i, deg(T, g + 1, p.o), u, T.st * .9, w * .6); u += T.st; l-- } note(D, D.pans[k === 'o' ? 1 : 0], i, m, u, l * T.st * .97, w) } }
      else for (const v in p.s) { const x = p.s[v][s]; if (x !== '.' || (b === P.ch.length - 1 && v !== 'boom' && v !== 'bell' && s > T.n * .7 && R() < .35)) note(D, D.pans[v === 'shake' || v === 'frame' ? 2 : 1], v, hit(T, v), t + late * .5, 2, p.v * (x === 'x' ? 1 : .45) * (.85 + R() * .3)) }
    }
    const F = LOTTA[T.n]; if (heat < .04 || !D.fights) return
    const m = T.st > .26 ? 2 : 1; for (let j = 0; j < m; j++) {
      const q = (s * m + j) % T.n, u = t + j * T.st / m, l = T.st / m, a = F[0][q], f = F[1][q], x = +F[2][q]
      if (a === 'x') note(D, D.war, 'boom', 0, u, 2, .8); if (f !== '.') note(D, D.war, b % 4 === 3 && q > T.n * .6 ? 'tom' : 'frame', 0, u, 2, (f === 'x' ? .5 : .24) * (.85 + R() * .3))
      if (heat > .4 && x) note(D, D.war, 'viol', deg(T, c.r + x - 1, -1), u, l * .7, .5)
    }
    if (heat > .75 && !s && b % 2 === 0) { note(D, D.war, 'horn', deg(T, c.r), t, T.st * T.n * .45, .45); note(D, D.war, 'horn', deg(T, c.r + 4), t, T.st * T.n * .45, .32) }
  }
  function fade(D, secs) { const t = ac.currentTime; D.main.gain.cancelScheduledValues(t); D.main.gain.setTargetAtTime(0, t, secs / 4); D.end = t + secs * 1.4; for (const [n, end] of D.src) if (end > D.end) try { n.stop(D.end) } catch { } gone.push(D) }
  function drop(D) { for (const n of [D.main, D.tone, D.war, ...D.pans]) n.disconnect() }
  function swap(id, secs) {
    if (now) if (now.on) fade(now, secs); else drop(now)
    next = null; todo.length = 0; now = id ? deck(id) : null; if (!now) return
    now.fights = WILD.test(id); now.wait = ac.currentTime + (gone.length ? secs * .45 : .05); todo.push(...needs(id))
  }
  return {
    ids: Object.keys(TEMI),
    // Passaggio morbido al tema. La vittoria finisce prima di lasciare il posto; menu, morte e custodi entrano subito. opts.fade in secondi
    play(id, opts = {}) {
      if (!TEMI[id] || id === (next || now?.id)) return
      const sharp = /boss|death|vict/.test(id); if (now && now.T.once && !now.done && !sharp && id !== 'menu') { next = id; return }
      if (id === now?.id) { next = null; return } swap(id, opts.fade ?? (sharp ? 1 : 2.6))
    },
    // Quanto infuria il combattimento: sale in fretta, scende piano
    fight(k) { want = Math.max(0, Math.min(1, k)) },
    // Volume della musica 0-5, a parte da quello generale
    level(v) { if (v !== mus) { mus = v; bus.gain.setTargetAtTime((v / 4) ** 1.6, ac.currentTime, .08) } },
    tick(dt) {
      if (ac.state !== 'running' && !ac.startRendering) return; const t = ac.currentTime
      heat += (want - heat) * Math.min(1, dt * (want > heat ? 1.6 : .3))
      for (let i = gone.length; i--;) if (t > gone[i].end) { drop(gone[i]); gone.splice(i, 1) }
      if (!now || !mus) return
      if (todo.length) { const [v, b] = todo.pop().split(':'); sample(ac, v, +b); return }
      if (!now.on) { if (t < now.wait) return; now.on = true; now.at = t + .06; now.main.gain.setTargetAtTime(.3 * now.T.v, t, now.T.once || /boss/.test(now.id) ? .04 : .6) }
      now.war.gain.setTargetAtTime(heat < .04 ? 0 : (.5 + .6 * heat) / now.T.v, t, .3)
      if (now.at < t && !now.done) now.at = t + .03                                   // un fotogramma lungo: si riprende da qui, senza rincorrere
      while (now.at < t + AHEAD && !now.done) { step(now); now.at += now.T.st; now.n++ }
      if (now.done && next && t > now.at + .8) { const id = next; now.T.once && swap(id, 1.6) }
    },
    stop(secs = 1) { swap(null, secs); want = heat = 0 },
    now: () => ({ id: now?.id, voices: live.filter(e => e > ac.currentTime).length, heat })
  }
}
