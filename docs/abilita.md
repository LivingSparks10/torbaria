# Abilità e ruoli

`demo/src/web.js` dati e regole della rete (senza grafica) · `webui.js` la pagina · `arts.js` cosa fa ogni abilità · `roles.js` ruoli, cure, caduti e alleati.

## Rete
- 37 nodi per classe, costo totale 57. Un punto per livello, 29 a livello 30: circa metà rete.
- Tre rami (`a` `b` `c`, uno per abilità di partenza) e tre incroci (`ab` `bc` `ca`) con le tre abilità nuove. Togliendo un nodo qualunque, abilità nuove, varianti e segni si raggiungono ancora: lo controlla `prova-regole.mjs`.
- Nodi: grado e statistica 1 punto, variante 2, abilità nuova e segno 3.
- Salvataggio: `g.web` nodi in ordine d'acquisto, `g.keys` le tre abilità sui tasti, `g.pts` punti liberi (sempre ricalcolati). `mendWeb(g, classe)` raddrizza qualsiasi dato e converte i vecchi `g.rk`; `risana()` la chiama.
- In stanza tutti hanno vita e danno del livello più alto, ma la rete resta quella dei propri punti.
- Variante nuova: una riga in `NET` di `web.js`, poi `own('codice')` in `arts.js` o `roles.js`.

## Ruoli
Ognuno ha un vantaggio senza spendere punti; il testo è in `ROLES`.

Simulazione a livello 20, armi iniziali, rete vuota, 12 secondi contro bersagli fermi (danno al secondo) e 10 secondi con sei nemici addosso (vita persa). Numeri di un giro da tre prove, oscillano di qualche punto e valgono come confronto fra le classi, prima degli ultimi ritocchi a vita e danni:

| | Uno a 8 m | Uno a 1,7 m | Otto a 7 m | Otto a 1,9 m | Vita persa |
|---|---|---|---|---|---|
| Falconer | **360** | 400 | 752 | 1055 | 80% |
| Barbarian | 0 | 427 | 0 | **3632** | 38% |
| Gravedigger | 335 | 608 | 328 | 599 | 83% |
| Bellringer | 0 | 208 | 0 | 1262 | **28%** |
| Sorceress | 269 | 198 | **860** | 1101 | 104% |

- Gravedigger: gli alleati aggiungono circa un quarto del danno (262 senza, 327 con) e assorbono colpi.
- **Guaritore**: il ramo `b` del Bellringer (Holy Aura) con Mending Light. Con dieci punti rende l'11,7% della vita al secondo, a sé e a chi è vicino. Mending Light, Warm Circle e Wellspring curano anche i compagni.
- **Cura a mana che resta accesa**: Holy Aura. Anche senza nodi cura chi sta dentro l'anello verde, metà di quanto cura il Bellringer; con Warm Circle quanto lui.
- **Pozioni agli amici** (`cure.js`, tutte le classi): se un compagno vicino è sotto il 70% e sta peggio di chi gioca, o ha chiesto "Heal me", il tasto della pozione pulsa, scrive "Give Nome" e la dà a lui. Beve il telefono di chi la riceve e risponde: se non serviva, se è andato via o se tace 5 s, la dose torna.
- **Rain flask**: ampolla rara (boss sempre, campioni 12%), al massimo due, metà vita a tutti entro 7 m. Il tasto compare solo quando se ne ha una.
- **Assistenti**: `Q.kin(() => [{ n, x, z, hp, mx, dis }])` li rende curabili da tutto: pozione data, ampolla, aura, Mending Light, cure dei compagni.
- Rialzati: 60% della vita della specie più un quarto di quella del Gravedigger, più piccoli, verdi, con scintille che salgono. Durano 25 secondi (12 quelli che si alzano da soli) e poi si dissolvono.

## Insieme agli altri
Messaggi dentro `fx` di `coop.js`, controllati da `hear()` in `roles.js`:
- `['m', x, z, r, parte]` cura: raggio massimo 7, solo se chi cura è entro 16 m, al massimo il 90% della vita in un colpo e poi il 30% al secondo.
  Curano anche alleati e assistenti di chi la riceve.
- `['a', nemici...]` nemici attirati, solo da un Bellringer e mai i boss.
- `['p', alleati...]` alleati da mostrare, 14 al massimo. Vita e danni li conta solo chi li ha svegliati.
- Pozione data a un amico: evento `sorso`, `{ n }` e in risposta `{ r: n, ok: 0 | 1 }`. Un numero ripetuto non si beve due volte.
