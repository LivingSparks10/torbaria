// Misura gli scatti del mondo: attraversa la superficie di corsa e dice quanto costano preparazione, pezzi e fotogrammi. node prova-scatti.mjs [aspetto]
import { kit } from './bot-kit.mjs'
const { E, p, W, done } = await kit(+process.env.PORT || 9014)
await p.tap('#go'); await W(900)
for (const l of process.argv[2] ? [+process.argv[2]] : [0, 1]) console.log('aspetto', l, JSON.stringify(await E(async l => {
  const D = __demo; await D.setLook(l); D.put(0, 0); D.set({ inv: 1e9 }); D.setHorde(0); const w = D.wd, roll = w.roll, a = [], fr = []; let t0 = 0
  w.roll = (...q) => { const t = performance.now(); roll(...q); a.push(performance.now() - t) }
  // 8 unità al secondo, più di chi corre, lungo un giro largo
  const pts = [[0, 0], [70, 0], [70, 60], [-60, 60], [-60, -40]]; let last = performance.now(), worst = []
  for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .2); for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; D.hero.x = x; D.hero.z = z; const f = await new Promise(requestAnimationFrame); fr.push(f - last); if (f - last > 30) worst.push([Math.round(f - last), Math.round(x), Math.round(z)]); last = f } }
  w.roll = roll; a.sort((x, y) => y - x); fr.sort((x, y) => y - x); const r = v => +v.toFixed(1), at = (l, q) => r(l[Math.floor(l.length * q)])
  return { passi: a.length, prepara: { max: a.slice(0, 6).map(r), p99: at(a, .01), oltre4: a.filter(v => v > 4).length }, fotogrammi: { max: fr.slice(0, 6).map(r), p99: at(fr, .01), oltre20: fr.filter(v => v > 20).length }, peggiori: worst.slice(0, 8), costi: w.cost, mem: w.size() }
}, l)))
await done()
