// Salvataggio sul server, uno per nome di giocatore (server/salvataggi.js). La partita resta sempre anche sul telefono: senza server si gioca uguale.
// main.js annuncia 'save' dopo ogni salvataggio locale e chiama startCloud una volta sola, alla fine. Viaggiano classi, oggetti e dati dei moduli
// ({ ci, gear, ext }); aspetto, stile e opzioni restano di ogni dispositivo.
// Chi vince: ogni versione ha un id e conosce le sue antenate. Se una discende dall'altra vince la più nuova; altrimenti vince quella con più
// progresso e l'altra finisce tra le copie ('torbaria-copie'), da cui il pulsante "Other save" la rimette in gioco.
import { on } from './bus.js'
import { tidyWorld } from './roam.js'
import { chiediPin, pinAperto } from './pin.js'
import { onTap } from './screen.js'
import { skin, paint } from './ui.js'
import { SLOTS, RAR, STAT } from './items.js'
import { mendGem } from './gems.js'
import { mendForge } from './shop.js'
import { WEBS, mendWeb } from './web.js'
import { NOME, chiave, progresso, pulisciNome } from './nomi.js'

const CHI = 'torbaria-nome', COPIE = 'torbaria-copie', NOTA = 'torbaria-nota', OGNI = 10000, MAXK = 60000   // keepalive accetta al massimo 64 KB
const get = (k, s = localStorage) => { try { return JSON.parse(s.getItem(k)) } catch { return null } }, put = (k, v, s = localStorage) => { try { s.setItem(k, JSON.stringify(v)); return true } catch { return false } }
const hash = s => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b, 33) + c | 0 } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36) }
const nuovoId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('')
const intero = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : d

// Un nome senza PIN lo può scrivere chiunque, e un telefono può mandare qualsiasi cosa: ciò che arriva si ripulisce, così un dato rovinato non blocca il gioco. max: { lv } di main.js. La rete delle abilità si raddrizza in web.js
export function risana(d, max) {
  const ogg = v => !!v && typeof v === 'object' && !Array.isArray(v), item = it => ogg(it) && SLOTS.includes(it.s) && !!RAR[it.r] && typeof it.n === 'string' && ogg(it.st) && Object.entries(it.st).every(([k, v]) => k in STAT && Number.isFinite(v)), gear = {}
  const pulito = l => (Array.isArray(l) ? l : []).map(it => ogg(it) && it.s === 'gemma' ? mendGem(it) : item(it) ? mendForge(it) : null).filter(Boolean)
  for (const [k, g] of Object.entries(ogg(d?.gear) ? d.gear : {})) {
    if (!/^[a-z]{2,20}$/.test(k) || !ogg(g)) continue; const o = { ...g, bag: pulito(g.bag), over: pulito(g.over), eq: Object.fromEntries(Object.entries(ogg(g.eq) ? g.eq : {}).filter(([s, it]) => SLOTS.includes(s) && item(it)).map(([s, it]) => [s, mendForge(it)])), lv: intero(g.lv, 1, max.lv, 1), xp: intero(g.xp, 0, 1e7, 0), pts: intero(g.pts, 0, 400, 0) }
    for (const q of ['balm', 'seals']) if (g[q] !== undefined) o[q] = intero(g[q], 0, 3, 0)
    if (WEBS[k]) mendWeb(o, k); if (g.run && !(ogg(g.run) && Object.values(g.run).every(v => typeof v !== 'string'))) delete o.run; gear[k] = o
  }
  const ext = ogg(d?.ext) ? Object.fromEntries(Object.entries(d.ext).filter(([, v]) => ogg(v))) : {}; if (ogg(ext.mondo?.c)) ext.mondo = { ...ext.mondo, c: Object.fromEntries(Object.entries(ext.mondo.c).filter(([, v]) => ogg(v)).map(([k, v]) => [k, tidyWorld({ ...v })])) }; if (ext.borsa) ext.borsa = { ...ext.borsa, oro: intero(ext.borsa.oro, 0, 1e9, 0) }
  return { ci: intero(d?.ci, 0, 4, 0), gear, ext }
}

export function startCloud({ key, el, mode, max }) {
  let st = { nome: '', chiave: '', id: null, h: '', ts: 0, inviati: [], ...get(CHI) }, timer = 0, volo = false, rinvio = OGNI, attesa = false, ultimo = 0, occupato = false, blocco = false, conPin   // blocco: il nome ha un PIN e qui manca · conPin: undefined finché il server non risponde
  const segna = () => put(CHI, st)
  const mio = () => { const s = get(key) || {}, dati = { ci: s.ci | 0, gear: s.gear || {}, ext: s.ext || {} }; return { dati, h: hash(JSON.stringify(dati)) } }
  const vuota = d => progresso(d) < 1 && !Object.values(d.gear).some(g => g.run)
  const lv = d => Math.max(1, ...Object.values(d.gear || {}).map(g => g.lv | 0))

  // ---- Riga nel menu: nome, stato, eventuale altra partita
  const box = el('div'), lab = el('label'), inp = el('input'), dice = el('em'), altra = el('button', '', 'Other save'), serr = el('button', '', 'Set a PIN'); serr.id = 'ppin'; box.id = 'player'; inp.id = 'pname'; dice.id = 'pstat'; dice.setAttribute('role', 'status'); altra.id = 'pother'
  Object.assign(inp, { type: 'text', maxLength: NOME[1], placeholder: 'Your name', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', value: st.nome }); inp.setAttribute('autocapitalize', 'words'); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('aria-label', 'Player name'); inp.setAttribute('aria-describedby', 'pstat')
  lab.append(el('span', '', 'Name'), inp); box.append(lab, altra, serr, dice); document.querySelector('#menu .row').before(box); skin(lab, { hole: true }); skin(altra, {}); skin(serr, {})
  const di = t => { dice.textContent = t }, copie = () => (get(COPIE) || []).filter(c => c?.dati && chiave(String(c.nome)) === chiave(st.nome))
  const riga = () => { serr.hidden = !st.nome || !(blocco || conPin === false); serr.lastChild.textContent = blocco ? 'Enter PIN' : 'Set a PIN'; paint(serr); const c = copie()[0]; altra.hidden = !st.nome || !c; if (c) { altra.lastChild.textContent = `Other save · level ${lv(c.dati)}`; paint(altra) } }
  const conserva = (nome, dati) => { const l = get(COPIE) || [], h = hash(JSON.stringify(dati)); let q = [{ nome, ts: Date.now(), dati }, ...l.filter(c => hash(JSON.stringify(c.dati)) !== h)].slice(0, 4); while (!put(COPIE, q) && q.length > 1) q = q.slice(0, -1); return q.length > 0 }

  // ---- Dialogo col server
  const url = n => '/salvataggio/' + encodeURIComponent(n)
  const leggi = async (n, k) => { const r = await fetch(url(n), { cache: 'no-store', headers: k ? { 'x-chiave': k } : {}, signal: AbortSignal.timeout(6000) }); if (r.status === 401) throw Object.assign(new Error('pin'), { pin: true }); if (!r.ok || !/json/.test(r.headers.get('content-type'))) throw new Error('server ' + r.status); return { s: await r.json(), pin: r.headers.get('x-pin') === '1' } }

  // ---- PIN: dal server torna una chiave, che resta su questo dispositivo al posto del PIN
  const DOPO = 'torbaria-pin-dopo', NO = { 401: 'This name already has a PIN', 403: 'Wrong PIN', 429: 'Too many tries: wait ten minutes', 507: 'The server is full' }
  const finestra = async (n, campo, vecchia, o) => {
    let k = null; const ok = await chiediPin({ ...o, prova: async pin => {
      try {
        const r = await fetch(url(n), { method: 'POST', headers: { 'content-type': 'application/json', ...(vecchia && { 'x-chiave': vecchia }) }, body: JSON.stringify({ [campo]: pin }), signal: AbortSignal.timeout(10000) })
        if (r.status === 409) { k = ''; return '' } if (!r.ok) return NO[r.status] || 'The server did not answer, try again'; k = (await r.json()).chiave; return ''
      } catch { return 'No connection, try again' }
    } }); return ok ? k : null                                          // null: annullato · '': il nome non ha più un PIN
  }
  const entra = (n, annulla) => finestra(n, 'pin', '', { titolo: `PIN for ${n}`, testo: 'This name has a save. Type its four digits to open it.', annulla })
  const scegli = (n, annulla, vecchia = '') => finestra(n, 'nuovo', vecchia, { titolo: vecchia ? 'New PIN' : `A PIN for ${n}`, testo: vecchia ? 'Your other devices will ask for the new one.' : 'Four digits only you know. Others can read your name in a room: without the PIN they cannot open your save.', annulla, nuovo: true })
  const tieni = k => { st.chiave = k; conPin = !!k; blocco = false; segna(); riga() }
  // Chi ha già un nome ma non il PIN: si chiede nel menu, una volta per sessione. forza: l'ha chiesto il giocatore
  async function offri(forza) {
    if (!st.nome || occupato || pinAperto() || !(blocco || conPin === false)) return; const n = st.nome, era = blocco, segno = chiave(n) + era; if (!forza && (mode() !== 'menu' || get(DOPO, sessionStorage) === segno)) return
    const k = era ? await entra(n, 'Not now') : await scegli(n, 'Not now'); if (st.nome !== n) return; if (k === null) { put(DOPO, segno, sessionStorage); return di(era ? 'Saved on this device only until you enter the PIN' : 'No PIN yet: anyone with this name can open the save') }
    tieni(k); di('PIN saved'); if (era) await allinea()
  }
  const conferma = (id, h) => { const i = st.inviati.findIndex(x => x.id === id); st.h = h ?? st.inviati[i]?.h ?? st.h; st.inviati = st.inviati.slice(i + 1); st.id = id; segna() }
  // Mette la partita 'dati' sul telefono e riapre la pagina: così ogni modulo rilegge i suoi dati da capo
  const metti = (dati, nota) => { const s = get(key) || {}, d = risana(dati, max), t = { ...s, ...d }; if (!put(key, t)) return di('Not enough space on this device'); const m = mio(); st.h = m.h; segna(); put(NOTA, nota, sessionStorage); clearTimeout(timer); attesa = true; location.replace(location.pathname + '?r=' + Date.now()) }
  const prendi = (s, nota) => { st.id = s.id; st.inviati = []; metti(s.dati, nota) }

  async function invia(fine) {                                          // fine: l'app sta andando in secondo piano, la richiesta deve sopravvivere
    if (!st.nome || attesa || blocco || (volo && !fine)) return true; const m = mio(); if (m.h === st.h && st.id || fine && st.inviati.at(-1)?.h === m.h && Date.now() - ultimo < 5000) return true
    const id = nuovoId(), body = JSON.stringify({ id, basi: [st.id, ...st.inviati.map(x => x.id)].filter(Boolean).slice(-16), dati: m.dati }); st.inviati = [...st.inviati, { id, h: m.h }].slice(-15); segna(); volo = true; ultimo = Date.now()
    try {
      const r = await fetch(url(st.nome), { method: 'PUT', headers: { 'content-type': 'application/json', ...(st.chiave && { 'x-chiave': st.chiave }) }, body, keepalive: !!fine && body.length < MAXK, signal: AbortSignal.timeout(12000) })
      if (r.ok) { if (st.inviati.some(x => x.id === id)) conferma(id); rinvio = OGNI; di('Saved online'); return true }
      if (r.status === 409) { volo = false; const s = await r.json(); if (st.inviati.some(x => x.id === s.id)) { conferma(s.id); prenota() } else await confronta(s); return !attesa }
      if (r.status === 401) { blocco = conPin = true; di('PIN changed: saved on this device only'); riga(); offri(); return false }
      rinvio = Math.min(120000, rinvio * 2); di(r.status === 413 ? 'Save too big for the server, kept on this device' : r.status === 507 ? 'The server is full, saved on this device' : 'Saved on this device, retrying'); prenota()
    } catch { rinvio = Math.min(120000, rinvio * 2); di('Offline, saved on this device'); prenota() } finally { volo = false }
    return false
  }
  const prenota = () => { if (st.nome && !attesa && !blocco && !timer) timer = setTimeout(() => { timer = 0; invia() }, Math.max(1500, rinvio - (Date.now() - ultimo))) }

  // Decide tra la partita del telefono e quella del server. Mentre si gioca non si cambia nulla: si riprova al ritorno nel menu
  async function confronta(s) {
    const m = mio()
    if (!s) { st.id = null; st.inviati = []; st.h = ''; segna(); return invia() }
    if (s.id === st.id || st.inviati.some(x => x.id === s.id)) { conferma(s.id); if (m.h !== st.h) return invia(); return di('Saved online') }
    const pulito = !!st.h && m.h === st.h, qui = progresso(m.dati), la = progresso(s.dati), vinco = !pulito && !vuota(m.dati) && (qui > la || qui === la && st.ts > s.ts)
    if (vinco) { conserva(st.nome, risana(s.dati, max)); st.id = s.id; st.inviati = []; st.h = ''; segna(); riga(); const ok = await invia(); di('Two saves found: kept the stronger one'); return ok }
    if (mode() !== 'menu') { attesa = true; return di('A newer save is waiting in the menu') }
    if (!pulito && !vuota(m.dati)) conserva(st.nome, m.dati); prendi(s, pulito || vuota(m.dati) ? `Loaded ${st.nome}, level ${lv(s.dati)}` : 'Two saves found: kept the stronger one')
  }
  async function allinea() { if (!st.nome || occupato) return; occupato = true; di('Checking the server'); try { const n = st.nome, r = await leggi(n, st.chiave); if (st.nome !== n) return; attesa = blocco = false; conPin = r.pin; riga(); await confronta(r.s) } catch (e) { attesa = false; if (e.pin) { blocco = conPin = true; riga(); di('This name needs its PIN') } else { di('Offline, saved on this device'); prenota() } } finally { occupato = false } if (!attesa) offri() }

  async function cambia() {
    const n = pulisciNome(inp.value); if (!n) { if (!inp.value.trim() && !st.nome) return di(''); inp.value = st.nome; return di('Use 2 to 16 letters or numbers') }
    inp.value = n; if (n === st.nome) return; if (st.nome && chiave(n) === chiave(st.nome)) { st.nome = n; segna(); return }
    if (occupato) { inp.value = st.nome; return di('One moment, then try again') } occupato = true; di('Checking the server')
    // Il primo nome adotta la partita già sul telefono; lo stesso chi cambia nome perché il suo l'ha preso un altro. Senza rete il PIN si chiede più avanti
    const adotta = k => { Object.assign(st, { nome: n, chiave: k, id: null, h: '', inviati: [], ts: st.ts || 0 }); conPin = k ? true : undefined; blocco = false; segna(); riga(); occupato = false; return allinea() }
    try {
      let r, k = ''; try { r = await leggi(n) } catch (e) { if (!e.pin) { if (!st.nome) return await adotta(''); throw e } }
      if (mode() !== 'menu') { if (!st.nome) return await adotta(''); inp.value = st.nome; return }   // ha già premuto Play
      k = r?.pin === false ? await scegli(n, 'Back') : await entra(n, 'Back'); if (k === null) { inp.value = st.nome; return di(st.nome ? 'Name not changed' : 'Choose another name, or play without one') }
      if (!st.nome) return await adotta(k); const s = (await leggi(n, k)).s; if (blocco && !s) return await adotta(k); const m = mio(); if (blocco || !await invia() || mio().h !== st.h) conserva(st.nome, m.dati)   // la partita di prima è al sicuro sotto il suo nome, o tra le copie
      if (attesa || mode() !== 'menu') { inp.value = st.nome; return }
      st = { nome: n, chiave: k, id: null, h: '', ts: Date.now(), inviati: [] }; if (s) prendi(s, `Loaded ${n}, level ${lv(s.dati)}`); else metti({}, `New player: ${n}`)
    } catch { inp.value = st.nome; di('No connection: name not changed') } finally { occupato = false }
  }
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur() }); inp.addEventListener('keyup', e => e.stopPropagation())
  inp.addEventListener('blur', () => { scrollTo(0, 0); cambia() }); inp.addEventListener('focus', () => di('Your name and a 4-digit PIN open your save on any device'))
  onTap(serr, () => offri(true))
  onTap(altra, () => { const c = copie()[0]; if (!c || attesa || occupato || mode() !== 'menu') return; const m = mio(), h = hash(JSON.stringify(c.dati)); put(COPIE, (get(COPIE) || []).filter(x => hash(JSON.stringify(x.dati)) !== h)); conserva(st.nome, m.dati); st.ts = Date.now(); const era = st.h; metti(c.dati, `Now playing the other save, level ${lv(c.dati)}`); st.h = era + '*'; segna() })   // l'asterisco: diversa da quella del server, quindi da inviare

  on('save', () => { st.ts = Date.now(); if (st.nome) prenota() })
  on('mode', e => { if (e.mode === 'menu') { riga(); if (st.nome && attesa) allinea(); else { clearTimeout(timer); timer = 0; invia().then(() => offri()) } } })
  const via = () => { if (!st.nome) return; segna(); clearTimeout(timer); timer = 0; invia(true) }   // main.js ha già salvato: il suo ascoltatore viene prima
  document.addEventListener('visibilitychange', () => { if (document.hidden) via(); else if (st.nome && !attesa) { if (mode() === 'menu') allinea(); else prenota() } }); addEventListener('pagehide', via); addEventListener('online', () => { rinvio = OGNI; if (st.nome) mode() === 'menu' ? allinea() : prenota() })

  riga(); const nota = get(NOTA, sessionStorage); try { sessionStorage.removeItem(NOTA) } catch { }
  if (st.nome) allinea().then(() => { if (nota && !attesa) di(nota) })
  // Voce di Settings: che cosa dire e che cosa fa il pulsante
  const pin = {
    testo: () => !st.nome ? ['Write your name in the menu first: the PIN protects it.', ''] : blocco ? [`${st.nome} needs its PIN on this device.`, 'Enter PIN'] : conPin === false ? [`${st.nome} has no PIN yet.`, 'Set a PIN'] : st.chiave ? [`${st.nome} is protected by a PIN.`, 'Change PIN'] : ['The server did not answer yet.', 'Try again'],
    async premi() { if (!st.nome) return; if (blocco || conPin === false) return offri(true); if (!st.chiave) return allinea(); const n = st.nome, k = await scegli(n, 'Back', st.chiave); if (k && st.nome === n) { tieni(k); di('PIN changed') } }
  }
  return { pin, stato: () => ({ ...st, blocco, conPin, volo, attesa, testo: dice.textContent }), invia, allinea }
}
