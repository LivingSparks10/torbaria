// Simulazione della crescita: npm run crescita [nemici al minuto]. Usa la curva vera di growth.js e la mescolanza di nemici della foresta e del dungeon
import { need, reward, climb, LVMAX } from './src/growth.js'
const MIX = [['Brushling', .54, 10, 1], ['Stump', .18, 30, 1], ['Spitter', .18, 16, 1], ['Rats', .10, 6, 4]], CHAMP = 21, DESCENT = 160, BOSS = 320   // quota, esperienza, quanti insieme; un campione (x5) ogni CHAMP arrivi, un custode a ogni discesa
export function minutes(rate, goals = [5, 10, 20, 30], runs = 200) {
  const sum = goals.map(() => 0)
  for (let r = 0; r < runs; r++) {
    const g = { lv: 1, xp: 0, pts: 0 }; let kills = 0, spawns = 0, df = 0, i = 0
    while (i < goals.length) {
      let q = Math.random(), k = MIX.find(m => (q -= m[1]) < 0) || MIX[0]; if (g.lv < 2 && k[0] !== 'Stump') k = MIX[0]
      const champ = ++spawns % CHAMP === 0; for (let j = 0; j < k[3]; j++) { kills++; climb(g, reward(k[2] * (champ && !j ? 5 : 1), df)); if (kills % DESCENT === 0) { climb(g, reward(BOSS, df)); df++ } }
      while (i < goals.length && g.lv >= goals[i]) sum[i++] += kills / rate
    }
  } return sum.map(s => s / runs)
}
if (process.argv[1]?.endsWith('crescita.mjs')) {
  const rates = process.argv[2] ? [+process.argv[2]] : [20, 40, 80]; console.log('Minuti per arrivare al livello' + [5, 10, 20, 30].map(l => String(l).padStart(8)).join(''))
  for (const r of rates) console.log(`${String(r).padStart(3)} nemici al minuto        ` + minutes(r).map(m => m.toFixed(1).padStart(8)).join('')); console.log('Esperienza richiesta: ' + [1, 2, 3, 4, 5, 9, 14, 19, 24, 29].map(l => `${l}→${l + 1} ${need(l)}`).join(' · ') + ` · massimo ${LVMAX}`)
}
