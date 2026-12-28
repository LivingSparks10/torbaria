// npm run online: server del gioco e tunnel insieme, tenuti in vita da una finestra di terminale. Ctrl+C li ferma entrambi.
// Chi si ferma riparte dopo 2 secondi, poi sempre più piano fino a 30. Se la porta è già occupata da un altro server si riprova finché si libera.
// Il tunnel parte solo se demo/locale.json (fuori da git) dice dov'è il suo file: { "tunnel": "percorso/del/tunnel.yml" }. Quel file lo legge solo cloudflared.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const ora = () => new Date().toLocaleTimeString('it-IT'), dice = t => console.log(`[${ora()}] ${t}`)
export function tieni(nome, cmd, args, opz = {}) {
  let p = null, pausa = 2000, chiuso = false, t = null
  const parti = () => {
    const inizio = Date.now(); let finito = false; dice(`${nome}: avviato`); p = spawn(cmd, args, { stdio: 'inherit', windowsHide: true, ...opz })
    const fine = perche => { if (finito) return; finito = true; p = null; if (chiuso) return; pausa = Date.now() - inizio > 60000 ? 2000 : Math.min(30000, pausa * 1.6); dice(`${nome}: fermo (${perche}), riparte fra ${Math.round(pausa / 1000)} s`); t = setTimeout(parti, pausa) }
    p.on('error', e => fine(e.code === 'ENOENT' ? cmd + ' non trovato' : e.message)); p.on('exit', (c, s) => fine(s || 'codice ' + c))
  }
  parti(); return { riavvia: () => p?.kill(), chiudi() { chiuso = true; clearTimeout(t); p?.kill() }, vivo: () => !!p }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const PORTA = +process.env.PORT || 8420, server = tieni('server', process.execPath, ['serve.mjs'], { cwd: import.meta.dirname, env: { ...process.env, PORT: PORTA } }), via = (() => { try { return JSON.parse(readFileSync(join(import.meta.dirname, 'locale.json'), 'utf8')).tunnel } catch (e) { if (e.code !== 'ENOENT') dice('locale.json: ' + e.message) } })(), tunnel = via ? tieni('tunnel', 'cloudflared', ['--config', via, 'tunnel', 'run']) : null; if (!tunnel) dice('nessun tunnel: si gioca solo da questo PC')
  // Un server che c'è ma non risponde per un minuto va riavviato
  let muto = 0; setInterval(async () => { try { await fetch(`http://127.0.0.1:${PORTA}/manifest.json`, { signal: AbortSignal.timeout(8000) }); muto = 0 } catch { if (++muto >= 3) { muto = 0; dice('server: non risponde'); server.riavvia() } } }, 20000)
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { server.chiudi(); tunnel?.chiudi(); dice('fermato'); process.exit(0) })
}
