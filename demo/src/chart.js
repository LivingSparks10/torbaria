// La carta del mondo: a tutto schermo si trascina con un dito e si allarga col pizzico; in partita ce n'è un riquadro piccolo, toccabile.
// È disegnata a pixel come una vecchia carta, con inchiostro e pergamena di ogni aspetto: quattro grandezze già pronte (pixel per unità), costruite a pezzetti per non fermare niente.
// Sopra, ricalcolati a ogni fotogramma: nebbia, luoghi, botteghe, strade, meta, amici, eroe. I nomi sono testo della pagina.
import { onTap, screenSize } from './screen.js'
import { ui, skin, paint } from './ui.js'
import { on as hear } from './bus.js'
import { LOOKS } from './looks.js'
import { uv, at, WSPAN } from './wild.js'
import { FOG, CELL } from './roam.js'
import { INFO, noise, rng, plan } from './lands.js'

// pergamena, ombra, inchiostro, acqua, bosco, accento, chiaro
const INKS = [['#d8b880', '#a87f4c', '#3a2316', '#6f9a94', '#b98a4a', '#b03a22', '#f6e4b8'], ['#8c6d49', '#50371f', '#170d08', '#3f5254', '#62492c', '#d2571c', '#d9b880'], ['#93a7b6', '#5a7084', '#0f1926', '#3f6284', '#6d8494', '#b02a30', '#e9f2f8'], ['#b98d45', '#6d4818', '#1c0d04', '#5d5a3c', '#8c6426', '#8e1f14', '#ffe9ae'], ['#d2c8ae', '#968c76', '#191512', '#a39c86', '#aea48b', '#a02a1c', '#f7f1de']]
const FRIEND = ['#f0a52c', '#38b8b0', '#b478e8', '#7cc84a'], SIDE = WSPAN, HEART = SIDE / 2
const G = Object.fromEntries(Object.entries({
  village: '...#......./..#+#..#.../.#+++##+#../#+++++++##./.#o#o#ooo#./.#ooo#o#o#./.#ooo#o#o#./.#########.',
  bridge: '.##.....##./#..#####..#/###########/.#..#.#..#./.#.......#.',
  copper: '..####.../.#++++#../#++oo++#./#+oooo+#./.#oooo#../..#oo#.../...##..../...##..../..####...',
  graves: '...#......./.#####...../...#..###../...#.#+++#./..##.#+#+#./.#++##+++#./.#+++#+++#./###########',
  tomb: '.....#...../...##+##.../.##+++++##./###########/.#o#+++#o#./.#o#+#+#o#./.#o#+#+#o#./###########',
  fall: '#####....../#+o+o##..../.#o+o+o#.../.#+o+o+#.../.#o+o+o#.../.#+o+o+#.../#oo+o+oo#../.#######...',
  abbey: '.#.......#./#+#.....#+#/#+##...#++#/#++#####++#/#+#+++++#+#/#+#+###+#+#/#+#+#.#+##./##.##.##...',
  ring: '....#.#..../.#.#+#+#.#./#+##o#o##+#/#+#.....#+#/#o#..#..#o#/.#..#+#..#./....#o#..../....###....',
  camp: '.....#...../....#+#..../...#++o#.../..#++#oo#../.#++###oo#./#+++###ooo#/###########',
  lake: '.....#...../.....##..../.....#+#.../.....#++#../#....####../##########./.#ooooooo#./..#######..',
  hoard: '.########./#++++++++#/#+oo##oo+#/####++####/#ooo##ooo#/#oooooooo#/##########',
  shut: '#.......#/##.....##/.##...##./..##.##../...###.../..##.##../.##...##./##.....##/#.......#',
  way: '#.......#/#########/#+#...#+#/#o#...#o#/#o#...#o#/#o#...#o#/###...###',
  fabbra: '.########./#+++++++##/.###ooo#../...#oo#.../..#oooo#../.########.',
  erborista: '...###.../...#+#.../...#+#.../..#+++#../.#ooooo#./.#ooooo#./..#####..',
  carte: '#######../#+++####./#+o+#++##/#+++#+o+#/#+o+#+++#/#+++#+o+#/#####+++#/....#####',
  guida: '#########/#+++#+++#/#+++#+++#/#+++#+++#/#+++++++#/#+++#+++#/#########/....#..../....#....',
  cura: '.##..##./#oo##oo#/#oooooo#/.#oooo#./..#oo#../...##...',
  goal: '##...../#o##.../#ooo##./#ooooo#/#ooo##./#o##.../#....../#....../#......',
  pin: '..###../.#ooo#./#oo+oo#/#oo+oo#/.#ooo#./..#o#../...#...'
}).map(([k, v]) => [k, v.split('/')]))
const TREES = [['.##.', '#ff#', '#ff#', '.##.', '.#..'], ['..#..', '.#f#.', '.#f#.', '#fff#', '.###.', '..#..'], ['#.#', '.#.', '.#.']], SMALL = [['##', '.#'], ['#', '#'], ['#']]
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return h - Math.floor(h) }

export function chartFor(W) {
  const $ = id => document.getElementById(id), root = $('chart'), cv = $('chartc'), names = $('chartn'), mini = $('minic'), g = cv.getContext('2d'), mg = mini.getContext('2d')
  let pages = new Map(), who = '', open = false, raf = 0, cx = 0, cy = 0, z = 1, fit = 1, goalZ = 0, to = null, sel = null, spots = [], touch = new Map(), moved = 0, pinch = 0, tMini = 0, fogC = null, fogK = null, fogN = -1, last = 0
  const tags = [], inks = () => INKS[LOOKS.indexOf(ui.look)] || INKS[0], K = () => ui.K, M = () => plan(0)

  // ---- Il foglio a una certa grandezza, un gruppo di righe per volta. Prima le aree, poi strade e alberi con l'inchiostro
  function page(p) {
    const k = ui.look.id + ':' + Math.round(p * 1000); if (pages.has(k)) return pages.get(k)
    const n = Math.round(SIDE * p), c = cvs(n, n), S = { p, n, c, row: 0, done: false, x: c.getContext('2d'), cls: new Uint8Array(n * n), nz: noise(rng(5)) }; S.im = S.x.createImageData(n, n); pages.set(k, S); return S
  }
  function work(S, ms) {
    if (S.done) return true; const m = M(); if (!m?.wild) return false; const end = performance.now() + ms, { n, p, cls, nz } = S, d = S.im.data, I = inks().map(rgb)
    while (S.row < n) {
      const j = S.row++, v = HEART - (j + .5) / p; for (let i = 0; i < n; i++) { const u = (i + .5) / p - HEART, r = Math.hypot(u, v), o = j * n + i; if (r > 119.5) { cls[o] = 9; continue } const [x, y] = at(u, v); cls[o] = m.pool(x, y) > 0 ? 1 : r > 108 || m.inside(x, y) < -.4 ? 2 : 0 }
      if ((S.row & 7) === 0 && performance.now() > end) return false
    }
    if (!S.inked) {
      S.inked = true; for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
        const c = cls[o], u = (i + .5) / p - HEART, v = HEART - (j + .5) / p, r = Math.hypot(u, v), w = nz(u * .05 + 40, v * .05 + 40), f = hash(i, j), up = j ? cls[o - n] : 9, lf = i ? cls[o - 1] : 9, dn = j < n - 1 ? cls[o + n] : 9, rt = i < n - 1 ? cls[o + 1] : 9, q = o * 4; if (c === 9) { d[q + 3] = 0; continue }
        let a = I[0], b = I[1], t = Math.max(0, w - .42) * 1.1 + (f - .5) * .1 + Math.max(0, r - 96) / 40; if (Math.abs(((u + 60) % 60 + 60) % 60 - 30) < .5 / p || Math.abs(v - 12) < .5 / p) t += .16   // pieghe del foglio
        if (c === 2) { a = I[4]; t += .1 } if (c === 1) { a = I[3]; b = I[2]; t = (j % Math.max(3, Math.round(p * 2)) === 0 && hash(i >> 2, j) > .55 ? .4 : 0) + (up !== 1 ? .55 : 0) }
        if (c !== 1 && (up === 1 || lf === 1 || dn === 1 || rt === 1)) { a = b = I[2]; t = 0 } if (up === 9 || lf === 9 || dn === 9 || rt === 9) { a = b = I[2]; t = 0 }
        for (let s = 0; s < 3; s++) d[q + s] = a[s] + (b[s] - a[s]) * Math.min(1, Math.max(0, t)); d[q + 3] = 255
      } S.x.putImageData(S.im, 0, 0); S.im = null; const x = S.x, [, , ink, , wood, , lit] = inks(), P = (a, b) => { const [u, v] = uv(a, b); return [(u + HEART) * p, (HEART - v) * p] }
      const trail = (w, wide, dash) => { let run = 0; for (let i = 1; i < w.length; i++) { const [ax, ay] = P(...w[i - 1]), [bx, by] = P(...w[i]), l = Math.hypot(bx - ax, by - ay); for (let s = 0; s < l; s += .5) { const X = Math.round(ax + (bx - ax) * s / l), Y = Math.round(ay + (by - ay) * s / l), q = run += .5; if (X < 0 || Y < 0 || X >= n || Y >= n || (cls[Y * n + X] === 1 && !wide)) continue; if (wide) { x.fillStyle = lit; x.globalAlpha = .55; const o = p > 1.5 ? 1 : 0; x.fillRect(X - o, Y - o, 1 + o * 2, 1 + o * 2); x.globalAlpha = 1 } if (q % dash < dash * .55) { x.fillStyle = ink; x.fillRect(X, Y, p > 3 ? 2 : 1, p > 3 ? 2 : 1) } } } }
      const put = (rows, X, Y, col) => rows.forEach((r, b) => { for (let a = 0; a < r.length; a++) if (r[a] !== '.') { x.fillStyle = r[a] === '#' ? ink : col; x.fillRect(X + a - (r.length >> 1), Y + b - rows.length + 1, 1, 1) } }), step = p > 3 ? 8 : p > 1.5 ? 6 : 4, set = p > 1.5 ? TREES : SMALL
      for (let j = 0; j < n; j += step) for (let i = 0; i < n; i += step) { const X = Math.round(i + hash(i, j) * step), Y = Math.round(j + hash(j, i + 9) * step * .8), o = Math.min(n - 1, Y) * n + Math.min(n - 1, X); if (cls[o] !== 2 || hash(i + 3, j) < .16) continue; const [a, b] = at((X + .5) / p - HEART, HEART - (Y + .5) / p), t = nz(a * .05, b * .05); x.globalAlpha = p > 1.5 ? .82 : .55; put(set[t > .55 ? 1 : t < .3 && hash(i, j + 1) > .5 ? 2 : 0], X, Y, wood) } x.globalAlpha = 1
      for (const w of m.lanes) trail(w, false, p > 1.5 ? 4 : 3); m.ways.forEach(w => trail(w, true, p > 1.5 ? 7 : 4)); S.cls = null
    }
    return S.done = true
  }
  // Nebbia: una tela da un pixel per unità, morbida ai bordi con un retino
  function mist() {
    const f = W.fog(), k = f.reduce((a, v) => a + v, 0); if (fogC && fogK === who + ui.look.id && fogN === k) return fogC; fogK = who + ui.look.id; fogN = k; fogC ||= cvs(SIDE, SIDE)
    const x = fogC.getContext('2d'), im = x.createImageData(SIDE, SIDE), d = im.data, A = rgb(inks()[1]), B = rgb(inks()[2]), nz = noise(rng(9)), s = (i, j) => i < 0 || j < 0 || i >= FOG || j >= FOG ? 0 : f[j * FOG + i]
    for (let j = 0, q = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, q += 4) {
      const u = i + .5 - HEART, v = HEART - j - .5; if (Math.hypot(u, v) > 119) continue; const [a, b] = at(u, v), X = (a + HEART) / CELL - .5, Z = (b + HEART) / CELL - .5, I = Math.floor(X), J = Math.floor(Z), tx = X - I, tz = Z - J, w = (s(I, J) * (1 - tx) + s(I + 1, J) * tx) * (1 - tz) + (s(I, J + 1) * (1 - tx) + s(I + 1, J + 1) * tx) * tz, c = nz(u * .09, v * .13)
      if (w + (c - .5) * .5 > .5 + (((i + j) & 1) - .5) * .16) continue; const t = c > .62 ? .3 : c > .5 && (i + j) % 2 ? .3 : .52 + hash(i, j) * .06; for (let e = 0; e < 3; e++) d[q + e] = A[e] + (B[e] - A[e]) * t; d[q + 3] = 255
    } x.putImageData(im, 0, 0); return fogC
  }

  // ---- Che cosa c'è sulla carta adesso. x, z nel mondo; far: si vede anche sotto la nebbia
  function gather() {
    const m = M(), l = [], f = W.fog(), seen = (x, z) => !!f[Math.floor((z + HEART) / CELL) * FOG + Math.floor((x + HEART) / CELL)], h = W.where()
    for (const p of m.places) { const s = p.id === 'village' || seen(p.x, p.z); if (p.id === 'tomb') l.push({ id: 'tomb', n: p.n, d: 'Way down to The Paved Crypt', x: m.door[0], z: m.door[1], g: 'tomb', dim: !s, far: 1, rank: 1 }); else if (s) l.push({ id: p.id, n: p.n, x: p.x, z: p.z, g: p.id, far: p.id === 'village', rank: p.id === 'village' ? 0 : 2 }) }
    for (const s of m.secrets) if (seen(s.x, s.z)) l.push({ id: s.id, n: s.n, d: W.found(s.id) ? 'Already emptied' : 'Something is hidden here', x: s.x, z: s.z, g: 'hoard', rank: 3 })
    for (const e of m.exits) if (e.bar && seen(e.bar[0], e.bar[1])) { const o = W.roadOpen(e.land); l.push({ id: 'road' + e.land, n: INFO[e.land].n, d: o ? 'The road is open' : W.lock(e.land), x: e.bar[0], z: e.bar[1], g: o ? 'way' : 'shut', red: !o, rank: 2 }) }
    for (const [k, q] of Object.entries(m.folk)) l.push({ id: 'f-' + k, n: W.folk(k).job, d: W.folk(k).n, x: q.x, z: q.z, g: k, z0: 1.6, far: 1, rank: 4 })
    const a = W.aim(); if (a) l.push({ id: 'goal', n: 'Your quest', d: W.goal(), x: a.x, z: a.z, g: 'goal', far: 1, rank: 0, red: 1 })
    for (const p of W.friends()) l.push({ ...p, id: 'p-' + p.id, friend: FRIEND[p.slot % FRIEND.length], far: 1, rank: -1 })
    if (W.pin()) { const p = W.pin(); l.push({ id: 'pin', n: p.n, d: 'Marked', x: p.x, z: p.z, g: 'pin', far: 1, rank: 1, red: 1 }) }
    for (const q of l) { const [u, v] = uv(q.x, q.z); q.u = u; q.v = v } return { l, h }
  }
  const locate = id => gather().l.find(q => q.id === id)
  const stampG = (c, rows, X, Y, o, dim) => { const [paper, shade, ink, , , , lit] = inks(), w = rows[0].length, h = rows.length; X = Math.round(X - w / 2); Y = Math.round(Y - h / 2); c.globalAlpha = dim ? .6 : 1; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const s = rows[b][a]; if (s === '.' || s === undefined) { const e = rows[b][a - 1] === '#' || rows[b][a + 1] === '#' || rows[b - 1]?.[a] === '#' || rows[b + 1]?.[a] === '#'; if (e) { c.fillStyle = paper; c.fillRect(X + a, Y + b, 1, 1) } continue } c.fillStyle = s === '#' ? ink : s === '+' ? lit : o || shade; c.fillRect(X + a, Y + b, 1, 1) } c.globalAlpha = 1 }
  // Freccia di chi cammina: punta dove guarda, con un bordo d'inchiostro
  function dart(c, X, Y, yaw, col, r) { const a = Math.atan2(Math.cos(yaw) + Math.sin(yaw), Math.sin(yaw) - Math.cos(yaw)), q = Math.round(a / Math.PI * 8) * Math.PI / 8, cs = Math.cos(q), sn = Math.sin(q); for (const [e, f] of [[2.6, inks()[6]], [1.3, inks()[2]], [0, col]]) { c.fillStyle = f; const R = r + e; for (let j = -R - 1; j <= R + 1; j++) for (let i = -R - 1; i <= R + 1; i++) { const x = i * cs + j * sn, y = -i * sn + j * cs; if (x < R && x > -R * .75 - Math.min(0, Math.abs(y) - R * .5) * .7 && Math.abs(y) < (R - x) * .52 + .2) c.fillRect(Math.round(X + i), Math.round(Y + j), 1, 1) } } }
  const rose = (c, X, Y) => { const [, shade, ink, , , red, lit] = inks(); for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) { const a = Math.abs(i), b = Math.abs(j), m = Math.min(a, b), k = Math.max(a, b), s = m * 3.4 + k, d = Math.hypot(i, j); let f = null; if (s <= 13) f = m === 0 && k > 11 ? ink : s > 11.2 ? ink : j < 0 && b > a ? (i < 0 ? red : lit) : (i < 0) === (j < 0) ? shade : lit; else if (d > 8.4 && d < 9.5) f = ink; if (f) { c.fillStyle = f; c.fillRect(X + i, Y + j, 1, 1) } } c.fillStyle = z < fit * 1.3 && root.offsetWidth > root.offsetHeight ? lit : ink; ['#..#', '##.#', '#.##', '#..#'].forEach((r, y) => [...r].forEach((s, x) => s === '#' && c.fillRect(X - 2 + x, Y - 19 + y, 1, 1))) }

  function frame(t) {
    if (!open) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; const w = cv.width, h = cv.height, zs = [fit, 2, 4]
    if (!touch.size) { if (goalZ) { const k = Math.min(1, dt * 12); z += (goalZ - z) * k; if (Math.abs(z - goalZ) < .01) { z = goalZ; goalZ = 0 } } if (to) { const k = Math.min(1, dt * 9); cx += (to[0] - cx) * k; cy += (to[1] - cy) * k; if (Math.hypot(to[0] - cx, to[1] - cy) < .1) to = null } }
    { const r = Math.hypot(cx, cy), m = Math.min(98, Math.max(0, (z / fit - 1) * 110)); if (r > m) { cx *= m / r; cy *= m / r } }
    let best = null; const want = zs.reduce((a, b) => Math.abs(Math.log(b / z)) < Math.abs(Math.log(a / z)) ? b : a), W0 = page(want); work(W0, 7); if (!W0.done) for (const p of zs) { const S = page(p); if (S.done) best = S } else { best = W0; for (const p of zs) if (!page(p).done) { work(page(p), 5); break } }
    const [, , ink, , , red] = inks(); g.imageSmoothingEnabled = false; g.fillStyle = ink; g.fillRect(0, 0, w, h); const X0 = w / 2 - (cx + HEART) * z, Y0 = h / 2 - (HEART - cy) * z, sh = (c) => g.drawImage(c, Math.round(X0), Math.round(Y0), Math.round(SIDE * z), Math.round(SIDE * z))
    if (best) sh(best.c); sh(mist()); rose(g, 24, h - 22)
    const { l, h: me } = gather(), sx = u => X0 + (u + HEART) * z, sy = v => Y0 + (HEART - v) * z, hits = [], used = []; spots = hits; let n = 0
    const label = (q, x, y, big, col) => { const s = tags[n] ||= names.appendChild(document.createElement('u')); n++; const a = q.n, b = q.sub || ''; if (s.a !== a || s.b !== b) { s.a = a; s.b = b; s.textContent = a; if (b) { const e = document.createElement('em'); e.textContent = b; s.append(e) } } s.className = big ? 'big' : ''; s.style.color = col || ''; s.style.transform = `translate(${Math.round(x * K())}px,${Math.round(y * K())}px) translate(-50%,0)`; s.style.opacity = 1 }
    for (const q of [...l].sort((a, b) => b.rank - a.rank)) {
      if (q.z0 && z < q.z0) continue; let x = sx(q.u), y = sy(q.v); if (q.id === 'goal' && l.some(o => o.id === 'tomb' && Math.hypot(o.u - q.u, o.v - q.v) * z < 6)) { x += 9; y -= 5 } if (q.id === 'pin') y -= 5; const off = x < 8 || y < 8 || x > w - 8 || y > h - 8; if (off && !(q.friend || q.id === 'goal')) continue
      if (off) { x = Math.max(10, Math.min(w - 10, x)); y = Math.max(26, Math.min(h - 14, y)) } if (sel?.id === q.id) { g.strokeStyle = red; g.lineWidth = 1; g.strokeRect(Math.round(x) - 9.5, Math.round(y) - 8.5, 18, 17) }
      if (q.friend) q.inside ? stampG(g, G.pin, x, y - 3, q.friend) : dart(g, x, y, q.yaw, q.friend, 5); else if (q.g === 'goal') stampG(g, G.goal, x + 3, y - 4 + Math.round(Math.sin(t / 260)), red); else stampG(g, G[q.g] || G.pin, x, y, q.red ? red : undefined, q.dim); hits.push({ q, x, y })
    }
    for (const { q, x, y } of [...hits].reverse()) {
      if (q.id === 'goal' || q.id === 'pin') continue; if ((q.rank === 4 && z < 3.2) || (q.rank === 0 && z > 3)) continue; const lw = q.n.length * 7 / K(), ly = y + 6; if (!q.friend && used.some(o => Math.abs(o[0] - x) < (o[2] + lw) / 2 && Math.abs(o[1] - ly) < 9)) continue; used.push([x, ly, lw]); label(q, Math.max(lw / 2 + 4, Math.min(w - lw / 2 - 4, x)), ly, q.rank < 3 && z > fit * 1.2, q.friend)
    }
    const [hu, hv] = uv(me.x, me.z), px = sx(hu), py = sy(hv), rr = 7 + (t / 90 % 9); g.strokeStyle = red; g.globalAlpha = Math.max(0, 1 - rr / 16); g.beginPath(); g.arc(Math.round(px), Math.round(py), rr, 0, 6.283); g.stroke(); g.globalAlpha = 1; if (me.inside) stampG(g, G.pin, px, py - 4, red); else dart(g, px, py, me.yaw, red, 7)
    for (let i = n; i < tags.length; i++) tags[i].style.opacity = 0; if (sel && t - (sel.t || 0) > 400) { sel.t = t; info() }
  }
  // ---- Ciò che si è toccato: nome, distanza, segno
  function info() {
    const b = $('charti'); if (!sel) { b.hidden = true; return } const q = sel.id ? locate(sel.id) : sel; if (!q) { sel = null; b.hidden = true; return } const h = W.where(), d = Math.round(Math.hypot(q.x - h.x, q.z - h.z)), on = W.pin()?.id === (sel.id || 'spot') || sel.id === 'pin'
    $('charta').textContent = q.n; $('chartb').textContent = [q.sub || q.d, d < 4 ? 'You are here' : `${d} paces`].filter(Boolean).join(' · '); const m = $('chartm'); m.firstElementChild ? m.lastElementChild.textContent = on ? 'Unmark' : 'Mark' : m.textContent = on ? 'Unmark' : 'Mark'; m.disabled = !W.top(); m.style.opacity = W.top() ? 1 : .45; if (b.hidden) { b.hidden = false; paint(b); paint(m) }
  }
  function mark() { if (!sel || !W.top()) return; const id = sel.id || 'spot', q = sel.id ? locate(sel.id) : sel; if (!q) return; if (W.pin()?.id === id || id === 'pin') { W.setPin(null); sel = null } else { const f = q.friend ? () => locate(id) : null; W.setPin({ id, n: q.n, x: q.x, z: q.z, live: f }); W.say(`Marked: ${q.n}`) } info() }
  function pick(x, y) {
    let b = null, m = 15; for (const s of spots) { const d = Math.hypot(s.x - x, s.y - y) - (s.q.rank < 0 ? 2 : 0); if (d < m) { m = d; b = s.q } } if (b) { sel = { id: b.id } } else {
      const u = cx + (x - cv.width / 2) / z, v = cy - (y - cv.height / 2) / z, [a, c] = at(u, v), M0 = M(); if (Math.hypot(u, v) > 112) sel = null; else { let k = M0.places[0], q = 1e9; for (const p of M0.places) { const d = Math.hypot(p.x - a, p.z - c); if (d < q) { q = d; k = p } } const f = W.fog()[Math.floor((c + HEART) / CELL) * FOG + Math.floor((a + HEART) / CELL)]; sel = { n: f ? M0.pool(a, c) > 0 ? 'Open water' : `Near ${k.n}` : 'Unknown ground', x: a, z: c } } }
    if (sel) sel.t = 0; info()
  }
  const px = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / K(), (e.clientY - r.top) / K()] }, zoom = (q, x, y) => { const n = Math.max(fit * .9, Math.min(5, q)), w = cv.width / 2, h = cv.height / 2; cx += (x - w) * (1 / z - 1 / n); cy -= (y - h) * (1 / z - 1 / n); z = n }
  const pair = () => { const [p, q] = [...touch.values()]; return { d: Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 } }
  const settle = () => { const zs = [fit, 2, 4]; goalZ = zs.reduce((a, b) => Math.abs(Math.log(b / z)) < Math.abs(Math.log(a / z)) ? b : a) }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId) } catch { } touch.set(e.pointerId, px(e)); to = null; goalZ = 0; if (touch.size === 1) moved = 0; else moved = 99; pinch = touch.size === 2 ? pair() : 0 })
  cv.addEventListener('pointermove', e => { const a = touch.get(e.pointerId); if (!a) return; const b = px(e); if (touch.size === 1) { moved += Math.hypot(b[0] - a[0], b[1] - a[1]); if (moved * K() > 9) { cx -= (b[0] - a[0]) / z; cy += (b[1] - a[1]) / z } } touch.set(e.pointerId, b); if (touch.size === 2) { const n = pair(); if (pinch) { zoom(z * n.d / pinch.d, n.x, n.y); cx -= (n.x - pinch.x) / z; cy += (n.y - pinch.y) / z } pinch = n } })
  const up = e => { const a = touch.get(e.pointerId); if (!a) return; touch.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && !touch.size && moved * K() <= 9) pick(...a); if (!touch.size) settle() }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(z * Math.exp(-e.deltaY * .0016), ...px(e)); clearTimeout(settle.t); settle.t = setTimeout(settle, 160) }, { passive: false })

  function size() { const { w, h } = screenSize(); cv.width = Math.ceil(w / K()); cv.height = Math.ceil(h / K()); cv.style.width = cv.width * K() + 'px'; cv.style.height = cv.height * K() + 'px'; const f = Math.min(cv.width, cv.height) / 226; if (Math.abs(f - fit) > .001) { for (const k of pages.keys()) if (k.endsWith(':' + Math.round(fit * 1000)) && ![1, 2, 4].includes(fit)) pages.delete(k); fit = f } }
  function show(on) {
    if (on === open) return open; if (on) { if (!W.pageOn(true)) return false; size(); who = W.who(); const h = W.where(), [u, v] = uv(h.x, h.z); cx = u; cy = v; z = Math.max(fit, 2); goalZ = 0; to = null; sel = null; touch.clear(); root.hidden = false; open = true; info(); for (const i of ['chartx', 'charth', 'chartw']) paint($(i)); root.style.setProperty('--ink', inks()[2]); root.style.setProperty('--paper', inks()[6]); last = performance.now(); raf = requestAnimationFrame(frame) }
    else { open = false; cancelAnimationFrame(raf); root.hidden = true; W.pageOn(false) } return open
  }
  skin($('chartx'), {}); skin($('charth'), {}); skin($('chartw'), {}); skin($('charti'), {}); skin($('chartm'), { hot: true, fill: 0x7a2a1c }); skin($('mini'), { kind: 'plate', hole: true })
  onTap($('chartx'), () => show(false)); onTap($('charth'), () => { const h = W.where(); to = uv(h.x, h.z); goalZ = Math.max(2, z) }); onTap($('chartw'), () => { goalZ = z < fit * 1.3 ? 2 : fit; if (goalZ === fit) to = [0, 0]; else { const h = W.where(); to = uv(h.x, h.z) } }); onTap($('chartm'), mark); onTap($('mini'), () => show(true)); onTap($('mapb'), () => show(true)); skin($('mapb'), {})
  addEventListener('keydown', e => { if (!open) return; if (e.code === 'Escape' || e.code === 'KeyM') { e.preventDefault(); if (!e.repeat) show(false) } if (!['Tab', 'Enter', 'Space'].includes(e.code)) e.stopImmediatePropagation(); else e.stopPropagation() }, true)
  const fit_ = () => { if (open) { size(); settle() } }; for (const t of ['resize', 'orientationchange', 'pageshow']) addEventListener(t, () => { fit_(); setTimeout(fit_, 350) }); hear('place', () => { fogN = -1 })
  return {
    show, open: () => open, state: () => ({ z, fit, cx, cy, sel, ready: [...pages.values()].map(s => [s.p, s.done]) }), mark, pick, friends: () => W.friends(), spots: () => spots.map(s => [s.q.id, s.x * K(), s.y * K()]), bytes: () => [...pages.values()].reduce((a, s) => a + s.n * s.n * 4, 0), flush() { pages.clear(); fogK = null },
    // Riquadro in partita: quattro volte al secondo, solo in superficie
    mini(dt) {
      const on = W.top(); if ($('mini').hidden === on) { $('mini').hidden = !on; if (on) paint($('mini')) } if (!on || (tMini -= dt) > 0) return; tMini = .25; const live = W.pin()?.live; if (live) { const q = live(); if (q) Object.assign(W.pin(), { x: q.x, z: q.z }); else W.setPin(null) } who = W.who(); const n = Math.max(20, Math.round($('mini').offsetWidth / K()) - 6); if (mini.width !== n) { mini.width = mini.height = n; mini.style.width = mini.style.height = n * K() + 'px' } const S = page(1); if (!S.done) { tMini = .03; return void work(S, 3) }
      const { l, h } = gather(), [u, v] = uv(h.x, h.z), X0 = Math.round(n / 2 - u - HEART), Y0 = Math.round(n / 2 + v - HEART), [, , ink, , , red, lit] = inks(); mg.fillStyle = ink; mg.fillRect(0, 0, n, n); mg.drawImage(S.c, X0, Y0); mg.drawImage(mist(), X0, Y0)
      for (const q of l) { if (q.rank > 2 && q.id !== 'pin') continue; let x = X0 + q.u + HEART, y = Y0 + HEART - q.v; const off = x < 3 || y < 3 || x > n - 4 || y > n - 4, keep = q.friend || q.id === 'goal' || q.id === 'pin'; if (off && !keep) continue; x = Math.round(Math.max(3, Math.min(n - 4, x))); y = Math.round(Math.max(3, Math.min(n - 4, y))); const c = q.friend || (keep || q.red ? red : lit), r = keep ? 2 : 1; mg.fillStyle = ink; mg.fillRect(x - r, y - r, r * 2 + 1, r * 2 + 1); mg.fillStyle = c; mg.fillRect(x - r + 1, y - r + 1, r * 2 - 1, r * 2 - 1); if (q.id === 'goal') { mg.fillStyle = ink; mg.fillRect(x - 2, y - 2, 1, 1); mg.fillRect(x + 2, y - 2, 1, 1); mg.fillRect(x - 2, y + 2, 1, 1); mg.fillRect(x + 2, y + 2, 1, 1) } }
      dart(mg, n >> 1, n >> 1, h.yaw, red, 4)
    }
  }
}
