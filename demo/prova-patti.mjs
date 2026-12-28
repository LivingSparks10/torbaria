// Prova del passaggio di beni (src/patto.js) senza browser: due giocatori, linea che perde, ripete e mescola i messaggi, ricariche in ogni punto.
// Alla fine, quando si ritrovano, la somma dei beni dei due è quella di partenza: niente doppio, niente perso.  node prova-patti.mjs
import assert from 'node:assert/strict'
import { patti, pulisci, nulla, chiave, impronta, nuovo, raddrizza } from './src/patto.js'
import { roll, genuine } from './src/items.js'
import { gain, count, KINDS } from './src/gems.js'
import { MONSTERS, valid } from './src/cards.js'
import { ARMS } from './src/arms.js'
let S = 7; const R = () => { S = S * 16807 % 2147483647; return S / 2147483647 }, any = l => l[R() * l.length | 0], WEAP = Object.keys(ARMS), NOI = ['x', 'y']

// ---- Dati falsi: niente di ciò che non esiste nel gioco passa
const buono = roll(WEAP, true, 2), B = o => ({ ...nulla(), ...o }), si = b => assert.ok(pulisci(b, valid), JSON.stringify(b)), no = b => assert.equal(pulisci(b, valid), null, JSON.stringify(b))
for (let i = 0; i < 4000; i++) { const it = roll(WEAP, true); assert.deepEqual(genuine({ ...it, x: 1, y: 2, new: 1, html: '<b>' }), { s: it.s, r: it.r, n: it.n, st: it.st }) }
si(B({ i: [buono], g: { ruby: 3 }, o: 50, c: [[MONSTERS[0].id, 5]] })); si(nulla())
for (const b of [null, 5, 'x', [], {}, { i: 1, g: {}, o: 0, c: [] }, B({ o: -1 }), B({ o: 1.5 }), B({ o: NaN }), B({ o: 1e12 }), B({ g: { ruby: 0 } }), B({ g: { ruby: 1e9 } }), B({ g: { __proto__: null, toString: 1 } }), B({ c: [['nessuno', 0]] }), B({ c: [[MONSTERS[0].id, -5]] }), B({ c: [[MONSTERS[0].id, 1e6]] }), B({ i: Array(5).fill(buono) }), B({ i: [null] }), B({ i: [{ ...buono, n: '<img src=x onerror=alert(1)>' }] }), B({ i: [{ ...buono, n: buono.n + ' of Doom' }] }), B({ i: [{ ...buono, r: 9 }] }), B({ i: [{ ...buono, s: 'gemma' }] }), B({ i: [{ ...buono, s: 'constructor' }] }), B({ i: [{ ...buono, st: { dmg: 1e6 } }] }), B({ i: [{ ...buono, st: { dmg: -3 } }] }), B({ i: [{ ...buono, st: { forza: 3 } }] }), B({ i: [{ ...buono, st: { dmg: '9' } }] }), B({ i: [{ ...buono, st: {} }] })]) no(b)

// ---- Due giocatori finti. Il salvataggio è una stringa: ricaricare vuol dire tornare all'ultima scritta e perdere la memoria
let orologio = 1e6; const posta = []
function persona(id) {
  const p = { id, d: { z: { bag: [], over: [], eq: {} }, oro: 0, c: [], l: { io: '', a: {}, r: [] } }, gioco: new Set() }; p.disco = JSON.stringify(p.d)
  const cose = () => ({
    libro: () => p.d.l, zaino: () => p.d.z, ora: () => orologio, salva: () => { p.disco = JSON.stringify(p.d) }, esito() { }, gioca: q => p.gioco.has(q), torna() { }, manda: (d, a) => posta.push({ da: id, d: JSON.stringify(d) }),
    oro: { gold: () => p.d.oro, earn: n => { p.d.oro += n }, pay: n => { assert.ok(p.d.oro >= n); p.d.oro -= n } },
    carte: { has: (i, c, n = 1) => p.d.c.filter(q => q[0] === i && q[1] === c).length >= n, lose: (i, c) => { const j = p.d.c.findIndex(q => q[0] === i && q[1] === c); assert.ok(j >= 0); p.d.c.splice(j, 1) }, gain: (i, c) => p.d.c.length < 6 && !!p.d.c.push([i, c]) }
  })
  p.ricarica = () => { p.d = JSON.parse(p.disco); raddrizza(p.d.l, valid, ['z']); p.gioco.clear(); p.P = patti(cose()) }; p.P = patti(cose()); return p
}
const somma = l => { const o = {}, piu = (k, n) => { o[k] = (o[k] || 0) + n }; for (const p of l) { const b = [{ i: [...p.d.z.bag, ...p.d.z.over].filter(i => i.s !== 'gemma'), g: Object.fromEntries(KINDS.map(k => [k, count(p.d.z, k)])), o: p.d.oro, c: [...p.d.c, ...p.d.l.r] }, ...Object.values(p.d.l.a).filter(e => e.s !== 'fatto').map(e => e.m)]; for (const x of b) { x.i.forEach(i => piu(chiave({ ...nulla(), i: [i] }), 1)); Object.entries(x.g).forEach(([k, n]) => n && piu(k, n)); piu('oro', x.o); x.c.forEach(c => piu('c' + c, 1)) } } return JSON.stringify(Object.entries(o).sort()) }
const parte = p => { const b = nulla(); for (const o of p.d.z.bag) if (o.s !== 'gemma' && b.i.length < 4 && R() < .3) b.i.push(genuine(o)); for (const k of KINDS) { const n = count(p.d.z, k); if (n && R() < .3) b.g[k] = 1 + (R() * n | 0) } if (R() < .4) b.o = R() * (p.d.oro + 1) | 0; for (const c of p.d.c) if (b.c.length < 3 && R() < .3) b.c.push(c); return pulisci(b, valid) }
const conto = { fatti: 0, annullati: 0, ricariche: 0, poste: 0 }
for (let giro = 0; giro < 1500; giro++) {
  posta.length = 0; const [A, Z] = NOI.map(persona), due = [A, Z]; for (const p of due) { for (let i = 0; i < 1 + R() * 6; i++) p.d.z.bag.push(roll(WEAP, true)); for (const k of KINDS) if (R() < .5) gain(p.d.z, k, 1 + (R() * 9 | 0)); p.d.oro = R() * 300 | 0; for (let i = 0; i < R() * 6; i++) p.d.c.push([any(MONSTERS).id, any([0, 5, 10])]); for (const it of p.d.z.bag) delete it.x; p.disco = JSON.stringify(p.d); p.ricarica() }
  const { settle } = await import('./src/bag.js'); due.forEach(p => { settle(p.d.z); p.disco = JSON.stringify(p.d) }); const prima = somma(due)
  const perde = R() * .5, ripete = R() * .4, muore = R() * .12
  const consegna = (n, brutta) => { while (n-- > 0 && posta.length) { const i = R() < .3 ? R() * posta.length | 0 : 0, m = R() < (brutta ? ripete : 0) ? posta[i] : posta.splice(i, 1)[0]; if (brutta && R() < perde) continue; const p = m.da === 'x' ? Z : A; p.P.ricevi(JSON.parse(m.d), m.da); if (brutta && R() < muore) { any(due).ricarica(); conto.ricariche++ } } }
  for (let n = 0; n < 5; n++) {
    const t = nuovo(), m = parte(A), k = parte(Z)
    if (R() < .7) {                                                     // scambio: A decide, Z mette da parte e chiede
      const q = `${t}.${n}.1.abc`; if (R() < .9) A.P.apri(q, { m, n: k, k: 'z' }); Z.P.impegna(q, A.P.pegno(q), { m: k, n: m, k: 'z', nome: 'A' }, 'x'); if (R() < .15) A.P.ritira(q); if (R() < .2 && A.d.oro) { A.d.oro--; A.d.z.bag.length && 0; A.d.oro++ }
    } else {                                                            // partita con posta
      const o = Math.min(A.d.oro, Z.d.oro, 20); if (!o) continue; const pa = Z.P.pegno(t), pz = A.P.pegno(t); if (!A.P.punta(t, pa, o, 'z', 'Z')) continue; A.gioco.add(t); if (R() < .9 && Z.P.punta(t, pz, o, 'z', 'A')) Z.gioco.add(t); conto.poste++
      const f = R(), [v, l] = R() < .5 ? [A, Z] : [Z, A]; if (f < .5) { l.gioco.delete(t); l.P.perso(t, v.id); v.gioco.delete(t); v.P.vinto(t, l.id) } else if (f < .7) { l.ricarica(); v.gioco.delete(t); v.P.vinto(t, l.id) } else if (f < .8) { A.ricarica(); Z.ricarica() } else { v.gioco.delete(t); v.P.patta(t); l.gioco.delete(t) }
    }
    consegna(R() * 9, true); if (R() < muore) { any(due).ricarica(); conto.ricariche++ } if (R() < .4) any(due).P.domanda()
  }
  // Si ritrovano con la linea buona: tutto si chiude
  due.forEach(p => p.gioco.clear()); for (let i = 0; i < 12 && (posta.length || due.some(p => p.P.sospesi().length)); i++) { consegna(200); due.forEach(p => p.P.domanda()); consegna(200) }
  if (process.env.VEDI) due.forEach(p => p.P.sospesi().length && console.log(giro, JSON.stringify(due.map(p => p.d.l)), posta.length))
  assert.equal(due.map(p => p.P.sospesi().length).join(), '0,0', `giro ${giro}: resta qualcosa in sospeso`); assert.equal(somma(due), prima, `giro ${giro}: beni cambiati`)
  // Ricaricare alla fine non cambia nulla: il disco e la memoria dicono lo stesso
  due.forEach(p => p.ricarica()); assert.equal(somma(due), prima, `giro ${giro}: dopo la ricarica`)
}

// ---- Un estraneo nella stanza non può chiudere il patto di altri: non conosce il pegno
{ posta.length = 0; const A = persona('x'), Z = persona('y'); Z.d.oro = 50; const q = nuovo() + '.1.1.a'; Z.P.impegna(q, A.P.pegno(q), { m: { ...nulla(), o: 50 }, n: nulla(), k: 'z', nome: 'A' }, 'x'); Z.P.domanda(); const c = posta.map(m => JSON.parse(m.d)).find(d => d.k === 'chi'); for (const k of ['si', 'no']) Z.P.ricevi({ k, q, w: c.l[0][1] }, 'c'); for (const d of [{ k: 'si' }, { k: 'si', q: '__proto__', w: 'x' }, { k: 'chi', l: 3 }, { k: 'chi', l: [null, [], [q]] }, { k: 'gra', q, w: 1 }, {}]) Z.P.ricevi(d, 'c'); assert.equal(Z.P.sospesi().length, 1); assert.equal(Z.d.oro, 0)
  // Mai più visti: dopo sette giorni i beni tornano
  orologio += 6 * 864e5; Z.P.scadenze(); assert.equal(Z.d.oro, 0); orologio += 2 * 864e5; Z.P.scadenze(); assert.equal(Z.d.oro, 50); assert.notEqual(impronta('a'), impronta('b')) }
console.log(`patti ok: 1500 storie, ${conto.ricariche} ricariche a metà, ${conto.poste} partite con posta`)
