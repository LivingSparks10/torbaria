// Eventi di gioco: main.js li annuncia, i moduli (musica, carte, missioni, rete) ascoltano senza che main.js li conosca.
//   kill {kind, champ, boss, x, z} · level {lv, id} · zone {zone, how} · mode {mode, was} · hurt {d} · boss {on, rage} · save (dopo ogni salvataggio sul telefono)
const ears = new Map()
export const on = (ev, f) => { (ears.get(ev) || ears.set(ev, []).get(ev)).push(f); return f }
export const emit = (ev, d) => { for (const f of ears.get(ev) || []) f(d) }
// Dati dei moduli nel salvataggio: const st = store('carte', { ... }) restituisce un oggetto che si salva con la partita
export const ext = {}
export const store = (key, init) => { const o = ext[key] ||= {}; for (const k in init) o[k] ??= structuredClone(init[k]); return o }
