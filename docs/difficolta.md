# Difficoltà

Una sola, uguale per tutti. I numeri stanno in `demo/src/packs.js`: `HARD` (branchi), `LORD` (boss), `menace()` (livello di chi gioca e compagni presenti). Le cure: `SIP` in `cure.js` e le probabilità in `slain()` di `main.js`.

- Branchi: vita x2, danno x2,6, passo +12%, meno pausa tra un attacco e l'altro.
- Boss: vita x3, danno x1,4, attaccano più spesso.
- Oltre il livello previsto per la terra (1, 5, 9, 13, 17): +8% vita e +6% danno per ogni livello in più.
- Ogni compagno presente quando il nemico compare: +45% vita, +8% danno.
- La pozione rende il 38% della vita.

`npm run durezza` (da `demo/`, serve playwright-core) fa giocare un giocatore automatico che schiva due segni su tre: 20 branchi e 12 boss per classe e livello, in circa un minuto e mezzo. I risultati oscillano da un giro all'altro.

| Classe | Secondi per un boss | Morti col boss |
|---|---|---|
| Falconer | 17-35 | 0% |
| Barbarian | 29-39 | 0-25% |
| Gravedigger | 22-44 | 0% |
| Bellringer | 34-98 | 0% |
| Sorceress | 28-53 | 0-83% |

Livelli 1, 5, 10 e 20. La Sorceress è la più fragile: chi non schiva cade. Il Bellringer regge tutto ma al livello 20 è lento a finire un boss.
