// Piante dei dungeon: solo numeri. Una caratteristica per terra, variata dal seme; il seme 1 della prima terra è la cripta disegnata a mano.
// Restituisce caselle libere, stanza d'arrivo, sala del boss, scale e arredi. Nessun arredo può chiudere un passaggio: si controlla qui.
import { grid } from './grid.js'
import { rng } from './lands.js'
export const N = 28
const OLD = [[4, 4, 9, 9], [13, 4, 22, 10], [4, 14, 10, 22], [14, 14, 23, 23], [10, 6, 12, 7], [6, 10, 7, 13], [17, 11, 18, 13], [11, 17, 13, 18]]
export function halls(land, seed = 1) {
  const R = rng(9001 + land * 613 + seed * 7907), ri = (a, b) => a + (R() * (b - a + 1) | 0), G = grid(N), fl = G.floor, set = (i, j, v = 1) => { if (i > 0 && j > 1 && i < N - 1 && j < N - 1) fl[j * N + i] = v }
  let rooms = [], home, lair
  const rect = (a, b, c, d) => { for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) set(i, j) }, room = (a, b, c, d) => { rect(a, b, c, d); const r = [a, b, c, d]; rooms.push(r); return r }, disc = (x, y, r) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (Math.hypot(i - x, j - y) <= r + .15) set(i, j); const q = [Math.round(x - r * .7), Math.round(y - r * .7), Math.round(x + r * .7), Math.round(y + r * .7)]; rooms.push(q); return q }
  const mid = r => [(r[0] + r[2]) >> 1, (r[1] + r[3]) >> 1], hall = (a, b, w = 2) => { const [x, y] = mid(a), [u, v] = mid(b), h = R() < .5, k = w - 1; h ? (rect(Math.min(x, u), y, Math.max(x, u) + k, y + k), rect(u, Math.min(y, v), u + k, Math.max(y, v) + k)) : (rect(x, Math.min(y, v), x + k, Math.max(y, v) + k), rect(Math.min(x, u), v, Math.max(x, u) + k, v + k)) }
  if (land === 0 && seed === 1) { OLD.forEach((r, i) => i < 4 ? room(...r) : rect(...r)); home = rooms[0]; lair = rooms[3] }
  else if (land === 0) {                                                // stanze sparse e corridoi
    lair = room(15, 14, 24, 23); home = room(2, 2 + ri(0, 2), 6 + ri(0, 1), 7); const a = room(ri(11, 13), 2 + ri(0, 1), ri(17, 22), 6 + ri(0, 2)), b = room(2 + ri(0, 1), ri(12, 14), 7 + ri(0, 2), ri(18, 22)); hall(home, a); hall(home, b); hall(a, lair); hall(b, lair); if (R() < .6) { const c = room(ri(9, 10), ri(22, 23), 13, 25); hall(b, c, 1); hall(c, lair, 1) }
  } else if (land === 1) {                                              // cappella: navata lunga, cappelle ai lati, abside del boss in fondo
    const w = ri(2, 3); home = room(8, 22, 19, 26); lair = room(9, 2, 18, 10); room(14 - w, 11, 13 + w, 21); for (const j of [12, 17]) for (const q of [0, 1]) { const d = ri(4, 5), r = q ? room(27 - d - ri(0, 2), j, 25, j + 3) : room(2, j, d + ri(0, 2), j + 3); rect(q ? 13 : r[2], j + 1, q ? r[0] : 14, j + 2) } if (R() < .5) rect(3, 12, 4, 20); else rect(23, 12, 24, 20)
  } else if (land === 2) {                                              // forni: un anello di gallerie attorno alla fornace
    lair = disc(13.5, 13.5, 5.2); const c = [[5, 5], [22, 5], [22, 22], [5, 22]], o = c.map(([x, y], i) => !i ? room(3, 3, 7, 7) : disc(x + ri(-1, 1) * .5, y + ri(-1, 1) * .5, 2.6 + R() * .7)); home = o[0]; rect(11, 8, 16, 9); for (let i = 0; i < 4; i++) { const a = mid(o[i]), b = mid(o[(i + 1) % 4]); if (i === 3 && R() < .5) continue; rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1) } const d = ri(0, 1); d ? rect(18, 13, 23, 14) : rect(13, 18, 14, 23)
  } else if (land === 3) {                                              // ossario: una galleria che va e viene, con nicchie, fino alla grotta
    home = room(2, 3, 6, 7); lair = disc(20, 19.5, 5.3); rect(15, 19, 17, 23); const y = [4, 11, 18, 24], x0 = 3, x1 = ri(22, 24); rect(4, 4, x1, 6); rect(x1 - 2, 4, x1, 12); rect(x0, 10, x1, 12); rect(x0, 10, x0 + 2, 19); rect(x0, 17, 15, 19); rooms.push([9, 4, x1, 6], [x0, 10, x1 - 3, 12], [x0, 17, 13, 19]); for (let i = 0; i < 8; i++) { const a = ri(5, 20), j = R() < .5 ? 8 : 3; j === 8 ? rect(a, 7, a + 1, 8) : rect(Math.min(a, 12), 13, Math.min(a, 12) + 1, 14) } if (R() < .5) { room(3, 22, 9, 25); rect(4, 18, 5, 23) }
  } else {                                                              // gallerie di ghiaccio: sale quadrate in scacchiera, legate da un albero di passaggi
    const c = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (!(i > 0 && j > 0)) c.push([i, j]); lair = room(13, 13, 24, 23); const at = new Map(c.map(([i, j]) => { const a = 2 + i * 9, b = 2 + j * 9, r = room(a + ri(0, 1), b + ri(0, 1), a + 5, b + 5); return [i + ',' + j, r] })); home = at.get('0,0'); const ln = (p, q) => hall(at.get(p), at.get(q), 2); ln('0,0', '1,0'); ln('1,0', '2,0'); ln('0,0', '0,1'); ln('0,1', '0,2'); const e = R() < .5 ? [at.get('2,0'), lair] : [at.get('0,2'), lair]; hall(...e, 2); if (R() < .45) hall(at.get('1,0'), lair, 1)
  }
  // Specchiata o girata: la stessa idea non si presenta due volte uguale
  if (!(land === 0 && seed === 1)) { const s = R(), flip = r => { const [a, b, c, d] = r; return s < .34 ? r : s < .67 ? [N - 1 - c, b, N - 1 - a, d] : [b, a, d, c] }; if (s >= .34) { const c = fl.slice(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) fl[j * N + i] = s < .67 ? c[j * N + N - 1 - i] : c[i * N + j]; rooms = rooms.map(flip); home = flip(home); lair = flip(lair) } for (let i = 0; i < N; i++) fl[i] = fl[N + i] = 0 }
  // Scale contro un muro di fondo della stanza
  const stair = (r, want) => { let b = null, m = 1e9; for (let j = Math.max(1, r[1] - 3); j <= r[3]; j++) for (let i = r[0]; i <= r[2]; i++) if ([-1, 0, 1].every(k => G.at(i + k, j) && G.at(i + k, j + 1) && !G.at(i + k, j - 1))) { const d = Math.abs(i - want) + (j - r[1]) * 2; if (d < m) { m = d; b = [i, j] } } return b }
  const e = stair(home, mid(home)[0]), d = stair(lair, mid(lair)[0]), c = mid(lair)
  // Arredi: ogni pezzo deve lasciare raggiungibile tutto il resto
  const used = new Uint8Array(N * N), total = fl.reduce((a, v) => a + v, 0), items = []; let filled = 0
  const link = () => { const s = e[1] * N + e[0], q = [s], v = new Uint8Array(N * N); v[s] = 1; for (let h = 0; h < q.length; h++) for (const k of [1, -1, N, -N]) { const n = q[h] + k; if (fl[n] && !used[n] && !v[n]) { v[n] = 1; q.push(n) } } return q.length }
  const near = (i, j, p, r) => Math.max(Math.abs(i - p[0]), Math.abs(j - p[1])) <= r
  const put = (k, i, j, r, o = {}) => { const n = j * N + i; if (!fl[n] || used[n] || near(i, j, e, 1) || near(i, j + 0, d, 1) || near(i, j, [e[0], e[1] + 1], 1) || near(i, j, [d[0], d[1] + 1], 1) || near(i, j, c, 2)) return false; used[n] = 1; if (link() !== total - filled - 1) { used[n] = 0; return false } filled++; items.push({ k, x: G.X(i), z: G.X(j), r, v: R(), ...o }); return true }
  rooms.forEach(r => { const w = r[2] - r[0], h = r[3] - r[1]; if (w < 4 || h < 4) return; const a = w > 7 ? 2 : 1, b = h > 7 ? 2 : 1; for (const i of [r[0] + a, r[2] - a]) for (const j of [r[1] + b, r[3] - b]) put('pillar', i, j, .6); if (w > 9 && r !== lair) for (const j of [r[1] + b, r[3] - b]) put('pillar', mid(r)[0], j, .6) })
  const free = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (G.at(i, j)) free.push([i, j]); const wall = (i, j) => !G.at(i - 1, j) || !G.at(i, j - 1)
  for (let n = 0, t = 0; n < 9 && t < 200; t++) { const [i, j] = free[R() * free.length | 0]; if (!wall(i, j) && put('big', i, j, .85)) n++ }
  for (let n = 0, t = 0; n < 12 && t < 200; t++) { const [i, j] = free[R() * free.length | 0]; if (wall(i, j) && put('small', i, j, .5)) n++ }
  for (let n = 0; n < 30; n++) { const [i, j] = free[R() * free.length | 0]; items.push({ k: 'scrap', x: G.X(i) + R() * 1.6 - .8, z: G.X(j) + R() * 1.6 - .8, r: 0, v: R() }) }
  const X = G.X; return { land, seed, grid: G, rooms, home, lairRoom: lair, items, start: [X(e[0]), X(e[1]) + 3], exit: [X(e[0]), X(e[1]) + .1], deep: [X(d[0]), X(d[1]) + .1], lair: [X(c[0]), X(c[1])], used, link }
}
