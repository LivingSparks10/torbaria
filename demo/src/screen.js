// App installata e comportamento su iPhone. Ogni correzione è stata misurata sul telefono.

// ---- Tocco. iOS non manda 'click' se c'è un altro dito giù (il pollice sul joystick) o se la pagina cambia sotto il dito:
// il dito agisce quando si alza, mouse e tastiera restano su 'click'. L'eco del click viene ignorata su tutta la pagina,
// così non preme un pulsante comparso nel frattempo sotto il dito.
const SLOP = 12, ECHO = 800; let echo = -Infinity
export function onTap(b, act) {
  let id = null, x = 0, y = 0
  b.addEventListener('pointerdown', e => { id = e.pointerType === 'mouse' ? null : e.pointerId; x = e.clientX; y = e.clientY })
  b.addEventListener('pointercancel', e => { if (e.pointerId === id) id = null })
  b.addEventListener('pointerup', e => { if (e.pointerId !== id) return; id = null; if (Math.hypot(e.clientX - x, e.clientY - y) > SLOP) return; echo = performance.now() + ECHO; b.disabled || act() })
  b.addEventListener('click', () => { if (performance.now() >= echo && !b.disabled) act() })
}

// ---- Misura. visualViewport e non innerHeight: all'avvio dalla Home iOS può dare l'altezza sbagliata.
// Girando il telefono può restare indietro: se non concorda con l'orientamento e innerWidth sì, vale innerWidth.
export const screenSize = () => {
  const v = window.visualViewport, i = { w: innerWidth, h: innerHeight }; if (!v) return i
  const s = { w: Math.round(v.width * v.scale), h: Math.round(v.height * v.scale) }, up = matchMedia('(orientation:portrait)').matches; return s.h >= s.w !== up && i.h >= i.w === up ? i : s
}
// iOS può lasciare la pagina spostata dopo una rotazione o la tastiera: si rimette a posto, ma non mentre si scrive
export const unscroll = () => { if ((scrollX || scrollY || document.body.scrollTop || document.body.scrollLeft) && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) { scrollTo(0, 0); document.body.scrollTop = document.body.scrollLeft = 0 } }
// Richiama fn a ogni possibile cambio; la pagina resta nascosta finché la misura non è uguale per due fotogrammi di fila.
export function watchSize(fn) {
  for (const t of ['resize', 'pageshow']) addEventListener(t, fn)
  addEventListener('orientationchange', () => { fn(); for (const t of [100, 300, 600, 1000]) setTimeout(fn, t) }); setInterval(fn, 1000)   // iOS a volte finisce di girare senza avvisare: a misura uguale fn non fa nulla
  window.visualViewport?.addEventListener('resize', fn)
  for (const t of [100, 400, 1000]) setTimeout(fn, t)
  const c = document.documentElement.classList, show = () => c.remove('measuring'); let prev = ''; c.add('measuring')
  const tick = () => { const s = screenSize(), k = s.w + 'x' + s.h; if (k === prev) { fn(); show() } else { prev = k; requestAnimationFrame(tick) } }
  requestAnimationFrame(tick); setTimeout(show, 800)
}

// ---- "Aggiungi alla schermata Home": dopo Play, solo su telefono e fuori dall'app; dopo la risposta tace per 7 giorni.
const KEY = 'torbaria-install', WEEK = 7 * 24 * 3600 * 1000
const platform = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : ''
export const installed = () => navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode:${m})`).matches) || !!document.fullscreenElement
export const canInstall = () => !!platform() && !installed()
let offer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e })
const ICO = { // Lucide (licenza ISC)
  share: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13', menu: 'M12 5h.01M12 12h.01M12 19h.01', plus: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 12h8M12 8v8', app: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM12 18h.01'
}
const STEPS = {
  ios: [['share', 'In Safari, tap the Share button.'], ['plus', 'Scroll down and tap Add to Home Screen, then Add.'], ['app', 'Open Torbaria from the new icon.']],
  android: [['menu', 'In Chrome, tap the three dots at the top right.'], ['plus', 'Tap Install app (or Add to Home screen).'], ['app', 'Open Torbaria from the new icon.']]
}
export function installPopup(asked, el, svg) {
  let until = 0; try { until = +localStorage.getItem(KEY) || 0 } catch { }
  if (!canInstall() || (!asked && Date.now() < until)) return Promise.resolve()
  return new Promise(done => {
    const p = platform(), box = el('div', 'install veil'), panel = el('div'), list = el('ol'), row = el('div', 'row')
    for (const [i, t] of STEPS[p]) { const l = el('li'), s = el('span'); s.append(svg(ICO[i])); l.append(s, t); list.append(l) }
    const close = () => { try { localStorage.setItem(KEY, Date.now() + WEEK) } catch { } box.remove(); done() }
    const bt = (t, f, c) => { const b = el('button', c, t); onTap(b, f); row.append(b) }
    bt('Not now', close); if (offer) bt('Install now', () => offer.prompt().then(() => offer.userChoice).then(close, close), 'main'); else bt('OK', close, 'main')
    panel.append(el('h2', '', 'Play full screen'), el('p', '', 'Add Torbaria to your home screen to play without the browser bars.'), list, row); box.append(panel); document.body.append(box)
  })
}
