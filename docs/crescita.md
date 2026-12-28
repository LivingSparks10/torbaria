# Crescita

Tutti i numeri stanno in `demo/src/growth.js`. `npm run crescita` (da `demo/`) stampa i minuti; `npm run crescita -- 55` prova un ritmo diverso.

- Esperienza per il livello successivo: `55 × livello^1,65`.
- Ogni discesa vale il 40% di esperienza in più. Campione x5, custode 320.
- A ogni livello: vita +9%, mana +5%, danno +10% del valore di partenza della classe. Un punto abilità a ogni livello (`POINTS`), da spendere nella rete: `docs/abilita.md`. Massimo 30.

| Ritmo | Livello 5 | 10 | 20 | 30 |
|---|---|---|---|---|
| 20 nemici al minuto, chi va piano | 4,0 min | 19,5 | 67 | 126 |
| 40 nemici al minuto, gioco normale (stima) | 2,0 | 9,7 | 34 | 63 |
| 80 nemici al minuto, senza pause | 1,0 | 4,9 | 17 | 32 |

Salvataggi vecchi: livello e punti restano. Se l'esperienza accumulata supera la soglia nuova si sale subito, con i punti dovuti.

Per cambiare la velocità: il primo numero (55) sposta tutto, l'esponente (1,65) solo i livelli alti. `npm run prova` si ferma se a 30 nemici al minuto il 5 non arriva entro 5 minuti e il 10 entro 22.
