// I cinque aspetti. Ogni aspetto = tavolozza + luce + colori dei materiali + materia dell'interfaccia.
// Lo stile (3D, sprite, incisione, arazzo) si sceglie a parte: ogni aspetto funziona con tutti e quattro.
const m = s => Object.fromEntries(s.trim().split(/\s+/).map(x => x.split(':')).map(([k, v]) => [k, parseInt(v, 16)]))
export const LOOKS = [
  {
    id: 'original', n: 'Autumn', d: 'warm woods, painted wood and brass', T: 16, short: 200,
    ui: { pal: '#0f0c10 #1f1719 #33231f #4a3227 #6a4630 #8a5f3c #ae7f4c #d3a865 #f0d79a #fff2cc #243a34 #3d5c44 #6d8a4f #7a2f2a #b9502f #e2843c #26404c #3f7384 #55555c #84868c #b8bcc0', frame: 0x9a6a3c, field: 0x3a2a26, mat: 'wood', shape: 'round', trim: 0xe2b45c, text: '#f7e6bf', dim: '#c9b592', hi: '#ffd98a', bg: '#140f12' },
    paper: [.925, .875, .76], ink: [.10, .09, .13], red: [.80, .19, .11], blu: [.12, .34, .50]
  }, {
    id: 'crypt', n: 'Crypt Torch', d: 'torchlight, rusted iron, long shadows', T: 26, short: 250, shape: 'n',
    pal: '#070506 #120c0b #1e1411 #2c1d16 #3d281b #523621 #6b472a #865b34 #a47443 #c39358 #dfb77a #f6dca6 #2a2a30 #44444c #63625f #8a867c #b5ad9c #1a0605 #3a0c09 #64160f #922a16 #d2561c #ff9a3a #ffe08a #18181e #333a48',
    acc: '#2f5f9a #7fb0e0 #4f8a4a #a6d88a #7a4a9a #c49ae0', tone: [1.12, .92, 1.06], dth: .055,
    col: m('skin:a87a5a leather:5a3c29 cloth:463931 robe:4a4646 gown:7a2420 tabard:84301f metal:8a8478 edge:d0c6b2 bone:c4b48e fur:604a34 hair:241a15 wood:664a30 gold:b48c40 root:6c523c bark:54402f stone:6a6258 tile:6e5f4e tile2:55493d mud:2a211b wall:62564a blood:4a0a07 sock:050404 void:050404 string:b8a884 e_eye:ff5a1e e_lamp:b8e08a e_magic:ff9a3a'),
    sun: [-.42, .72, -.56], sunC: [.26, .31, .50], amb: [.21, .19, .21], hero: [1.10, .62, .28, 8.4], fire: [1.35, .66, .26, 8], rim: 0xe08a3c, shade: [0, 0, .50], reach: [7, 17, .8], fog: [.05, .035, .03, 0], mote: [1, .52, .18], water: [[.10, .085, .08], [.065, .055, .055], [.42, .27, .13]],
    ui: { frame: 0x6e5a48, field: 0x2a1d17, mat: 'iron', shape: 'octagon', trim: 0xb48c40, text: '#f0dcb0', dim: '#b59a72', hi: '#ffb45a', bg: '#0b0807' },
    paper: [.76, .62, .42], ink: [.09, .05, .04], red: [.62, .13, .06], blu: [.20, .26, .34]
  }, {
    id: 'moor', n: 'Cold Moor', d: 'moonlight, fog, frozen steel', T: 26, short: 250, shape: 'n',
    pal: '#04060a #080c14 #0e1520 #16202e #20303f #2d4052 #3e5468 #526b82 #6c879f #8ca6bc #b2c8d8 #dcebf4 #240508 #56090c #96110f #e0261a',
    acc: '#2a63a8 #6fc0f0 #3f7f6a #9adcb8 #6a4a9a #b89ae8 #8a6a34 #e0b050 #d06a2a', tone: [1.16, 1.0, 1.08], dth: .065,
    col: m('skin:9099a6 leather:39424f cloth:2f3847 robe:343d4e gown:46536a tabard:5a6a82 metal:98a6b8 edge:e2ecf6 bone:bac4d0 fur:46515f hair:161b24 wood:454d5a gold:97a2b0 root:4a5564 bark:3a4452 stone:5c6878 tile:56647a tile2:465264 mud:18202c wall:4e5c70 blood:4c0504 sock:030408 void:030408 string:a8b2be e_eye:ff1c10 e_lamp:c8d8e8 e_magic:d8ecff'),
    sun: [-.52, .60, -.60], sunC: [.86, .96, 1.10], amb: [.27, .31, .39], hero: [.34, .42, .56, 6.5], fire: [.62, .72, .84, 7], rim: 0xdcebf4, shade: [.62, .72, .42], reach: [9, 20, .55], fog: [.105, .15, .215, .62], mote: [.75, .86, .95], water: [[.10, .15, .21], [.055, .085, .13], [.55, .70, .82]],
    ui: { frame: 0x64768a, field: 0x16202e, mat: 'stone', shape: 'round', trim: 0xb2c8d8, text: '#e4eff7', dim: '#9fb4c6', hi: '#ffffff', bg: '#060a11' },
    paper: [.66, .74, .82], ink: [.035, .055, .10], red: [.66, .06, .05], blu: [.14, .28, .46]
  }, {
    id: 'chiaro', n: 'Chiaroscuro', d: 'one hard beam of light, tarnished gilt', T: 26, short: 250, shape: 'n', beam: 1,
    pal: '#030202 #0b0605 #170d07 #28170b #40260f #5f3a15 #85561f #ae772c #d69e44 #f3cd7c #fff0bf #3a0906 #751a0d',
    acc: '#b03a18 #2a4a6a #6a9ab8 #4a6a34 #9ab86a #6a3a6a #b088b0 #e0702a #6e6250 #a89a80 #d8ccb0', tone: [1.22, .98, 1.0], dth: .06,
    col: m('skin:c89058 leather:6a4320 cloth:4a2d18 robe:3c2a1c gown:8a2a18 tabard:9a6620 metal:a88a54 edge:f0d094 bone:dcbc80 fur:684624 hair:1a100a wood:684620 gold:dca43a root:6c4c28 bark:583c1e stone:7a5e38 tile:6e5230 tile2:573f24 mud:1c120b wall:6a4e2c blood:4a0a05 sock:030202 void:030202 string:d0b078 e_eye:ffb040 e_lamp:ffcf70 e_magic:ffc860'),
    sun: [-.70, .52, -.10], sunC: [1.62, 1.22, .72], amb: [.13, .092, .055], hero: [.30, .20, .09, 4.5], fire: [1.1, .70, .28, 6.5], rim: 0xf3cd7c, shade: [.86, .12, 1.0], reach: [8, 18, .75], fog: [.02, .012, .008, 0], mote: [1, .78, .38], water: [[.09, .055, .03], [.045, .028, .016], [.60, .42, .18]],
    ui: { frame: 0xa87428, field: 0x170d07, mat: 'gilt', shape: 'cartouche', trim: 0xf3cd7c, text: '#ffe9b8', dim: '#c79a56', hi: '#fff0bf', bg: '#060302' },
    paper: [.035, .022, .014], ink: [.90, .68, .32], red: [.72, .15, .06], blu: [.42, .55, .62], inv: 1
  }, {
    id: 'ash', n: 'Bone & Ash', d: 'gaunt bodies, ivory, ash, dried blood', T: 26, short: 250, shape: 'g',
    pal: '#0c0b0a #1c1a18 #312e2a #4b4740 #69645a #8b8577 #aea795 #d0c8b3 #efe8d3 #2c0907 #5e150f #962a1c',
    acc: '#c8402a #3e5a78 #8aa6bc #56684a #a4b48a #6a5470 #ac94b4 #8a6a34 #d0a24c #c06a34', tone: [1.02, 1.06, 1.04], dth: .10,
    col: m('skin:c0b69e leather:4e463e cloth:34302c robe:36322e gown:7c1e16 tabard:8e271b metal:77736b edge:e6dec8 bone:f0e6cc fur:524c44 hair:141210 wood:443e37 gold:8a7c60 root:3a352f bark:2c2926 stone:8a8478 tile:8a8375 tile2:777164 mud:4a463f wall:716c61 blood:6e1810 sock:050404 void:050404 string:ece2c8 e_eye:e03018 e_lamp:e8dcc0 e_magic:d83820'),
    sun: [-.66, .66, -.20], sunC: [.80, .77, .70], amb: [.40, .39, .37], hero: [.24, .22, .18, 5.5], fire: [.75, .30, .16, 6], rim: 0xefe8d3, shade: [.80, .24, .72], reach: [10, 21, .55], fog: [.24, .23, .21, .28], mote: [.94, .91, .83], water: [[.25, .06, .045], [.16, .035, .03], [.52, .20, .15]],
    ui: { frame: 0xc4bba4, field: 0x24211e, mat: 'bone', shape: 'rough', trim: 0x962a1c, text: '#f3ecd8', dim: '#b9b19d', hi: '#ff8a70', bg: '#0f0d0c' },
    paper: [.86, .82, .72], ink: [.07, .06, .055], red: [.55, .10, .06], blu: [.28, .34, .40]
  }]
export const STYLES = [['3D', 'live low-resolution models'], ['Sprite', 'frames baked from the models'], ['Engraving', 'ink and hatching'], ['Tapestry', 'every pixel is a stitch']]

// ---- Dal colore pieno alla tavolozza: tabella 32x32x32, calcolata una volta per aspetto
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
const lab = (r, g, b) => { r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(.4122 * r + .5363 * g + .0514 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b); return [.2105 * l + .7936 * m - .0041 * s, (1.978 * l - 2.4286 * m + .4506 * s) * 1.8, (.0259 * l + .7828 * m - .8087 * s) * 1.8] }
export const N3 = 32
const luts = {}
export function lut(L, forUI) {
  const k = L.id + (forUI ? 'u' : ''); if (luts[k]) return luts[k]
  const pal = (L.pal ? L.pal + ' ' + L.acc : L.ui.pal).trim().split(/\s+/).map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), nb = L.pal ? L.pal.trim().split(/\s+/).length : 99, P = pal.map(c => lab(c[0] / 255, c[1] / 255, c[2] / 255)), out = new Uint8Array(N3 ** 3 * 4), [g, ga, sa] = forUI || !L.tone ? [1, 1, 1] : L.tone
  for (let b = 0, o = 0; b < N3; b++) for (let q = 0; q < N3; q++) for (let r = 0; r < N3; r++, o += 4) {
    const c = [r, q, b].map(v => Math.min(1, v / (N3 - 1) * g) ** ga), y = c[0] * .3 + c[1] * .55 + c[2] * .15, a = lab(...c.map(v => Math.min(1, Math.max(0, y + (v - y) * sa)))); let bi = 0, bd = 9
    for (let i = 0; i < P.length; i++) { const p = P[i], d = (a[0] - p[0]) ** 2 + (a[1] - p[1]) ** 2 + (a[2] - p[2]) ** 2 + (i >= nb && !forUI ? .024 : 0); if (d < bd) { bd = d; bi = i } }
    out.set(pal[bi], o); out[o + 3] = 255
  }
  return luts[k] = out
}
