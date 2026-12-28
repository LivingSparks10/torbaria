// Il gioco si chiamava Torbiera: alla prima apertura ciò che era salvato col nome di prima passa a quello nuovo. main.js lo importa per primo,
// così gli altri moduli trovano già i dati al loro posto. Sul telefono la copia vecchia resta; i dati della sessione si spostano, perché chi li usa poi li cancella.
const VIA = 'torbiera-', QUI = 'torbaria-'
export function passa(s, sposta) {
  for (const k of Array.from({ length: s.length }, (_, i) => s.key(i)).filter(k => k?.startsWith(VIA))) {
    const n = QUI + k.slice(VIA.length), v = s.getItem(k)
    if (s.getItem(n) === null) try { s.setItem(n, v) } catch { s.removeItem(k); try { s.setItem(n, v) } catch { s.setItem(k, v); continue } }   // spazio finito: due copie non ci stanno, si sposta
    if (sposta) s.removeItem(k)
  }
}
try { passa(localStorage, false) } catch { }
try { passa(sessionStorage, true) } catch { }
