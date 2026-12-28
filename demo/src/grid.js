// Griglia di caselle da 2 unità: serve al dungeon e alle terre per strade dei nemici, vista, freccia e punti dove far nascere le bestie.
export function grid(N) {
  const floor = new Uint8Array(N * N), far = new Int16Array(N * N), q = new Int32Array(N * N); let last = -1, hx = 0, hz = 0
  const at = (i, j) => i >= 0 && j >= 0 && i < N && j < N ? floor[j * N + i] : 0, X = i => (i - N / 2) * 2 + 1, C = x => Math.floor(x / 2 + N / 2), D = [1, -1, N, -N]
  const idx = (x, z) => Math.max(0, Math.min(N - 1, C(z))) * N + Math.max(0, Math.min(N - 1, C(x))), next = (k, d) => { const n = k + d; return n >= 0 && n < N * N && !(d === 1 && n % N === 0) && !(d === -1 && k % N === 0) ? n : -1 }
  const G = {
    N, floor, far, at, X, C, open: (x, z) => at(C(x), C(z)) === 1,
    fresh() { last = -1 },
    // Distanza in caselle da un punto: chi non vede l'eroe segue i numeri che calano
    flow(x, z) { hx = x; hz = z; const s = idx(x, z); if (s === last) return; last = s; far.fill(-1); far[s] = 0; let n = 1; q[0] = s; for (let h = 0; h < n; h++) for (const d of D) { const k = next(q[h], d); if (k >= 0 && floor[k] && far[k] < 0) { far[k] = far[q[h]] + 1; q[n++] = k } } },
    sees(x, z, tx, tz) { const n = Math.ceil(Math.hypot(tx - x, tz - z) / .5); for (let i = 1; i < n; i++) if (!G.open(x + (tx - x) * i / n, z + (tz - z) * i / n)) return false; return true },
    way(x, z) { const k = idx(x, z); let b = k, m = far[k] < 0 ? 999 : far[k]; for (const d of D) { const n = next(k, d); if (n >= 0 && floor[n] && far[n] >= 0 && far[n] < m) { m = far[n]; b = n } } const dx = X(b % N) - x, dz = X(b / N | 0) - z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l] },
    // Prossimo tratto della strada verso un punto: il più lontano che si raggiunge in linea retta. La freccia non indica attraverso i muri e non segue gli angoli della griglia
    trail(x, z, near = 3) {
      if (G.sees(hx, hz, x, z)) return [x, z]; let k = idx(x, z); if (far[k] < 0) return [x, z]
      while (far[k] > 1) { let b = k; for (const d of D) { const n = next(k, d); if (n >= 0 && far[n] >= 0 && far[n] < far[b]) b = n } if (b === k) break; k = b; if (far[k] <= near || (far[k] < 34 && G.sees(hx, hz, X(k % N), X(k / N | 0)))) break } return [X(k % N), X(k / N | 0)]
    },
    place(R, ok, a = 4, b = 11) { for (let n = 0; n < 160; n++) { const k = R() * N * N | 0, d = far[k]; if (d > a && d < b) { const x = X(k % N) + R() - .5, z = X(k / N | 0) + R() - .5; if (ok(x, z)) return [x, z] } } return null }
  }
  return G
}
