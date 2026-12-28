// Suono d'ambiente, tutto sintetizzato: niente file da scaricare. Passa dal volume delle impostazioni e si ferma con l'app in secondo piano. La musica sta in music.js.
const R = Math.random, pick = a => a[R() * a.length | 0]
export function soundscape(ac, out) {
  const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = R() * 2 - 1
  const bed = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, R() * 2); return { f: b.frequency, g: g.gain } }
  const wind = bed('bandpass', 340, .7), rumble = bed('lowpass', 85, .4), echo = ac.createDelay(1), back = ac.createGain(), wet = ac.createGain(); echo.delayTime.value = .27; back.gain.value = .42; wet.gain.value = .5; echo.connect(back).connect(echo); echo.connect(wet).connect(out)
  const tone = (t, f, to, l, type, v, deep, cut) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + l); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(.03, l * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + l); let n = o; if (cut) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = cut; n = o.connect(b) } n.connect(g).connect(out); if (deep) g.connect(echo); o.start(t); o.stop(t + l + .02) }
  const puff = (t, f, l, v, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; b.type = type; b.frequency.value = f; b.Q.value = 1.1; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + l); s.connect(b).connect(g).connect(out); s.start(t, R() * 1.8, l + .02) }
  let zone = -1, dark = -1, gust = 0, call = 3, drip = 1, hush = 0
  return {
    // s: zona, aspetto cupo
    tick(dt, s) {
      const t = ac.currentTime; if (ac.state !== 'running') return
      if (s.zone !== zone || s.dark !== dark) { zone = s.zone; dark = s.dark; wind.g.setTargetAtTime(zone ? .012 : dark ? .10 : .055, t, .7); rumble.g.setTargetAtTime(zone ? .34 : 0, t, .7) }
      if ((gust -= dt) < 0) { gust = 2 + R() * 3; wind.f.setTargetAtTime(230 + R() * 360, t, 1.1) }
      if (zone) { if ((drip -= dt) < 0) { drip = .9 + R() * 3.6; const f = 850 + R() * 900; tone(t, f, f * 1.5, .09, 'sine', .035, true) } }
      else if ((call -= dt) < 0) {
        if (dark) { call = 9 + R() * 11; if (R() < .6) { tone(t, 340, 310, .34, 'sine', .035, true); tone(t + .5, 330, 280, .7, 'sine', .04, true) } else for (let i = 0; i < 3; i++) tone(t + i * .33, 620, 430, .2, 'sawtooth', .013, true, 1300) }
        else { call = 2.5 + R() * 5; const f = 2300 + R() * 1200, n = 2 + R() * 4 | 0; for (let i = 0; i < n; i++) tone(t + i * .13, f * (1 + R() * .2), f * (.8 + R() * .5), .09, 'sine', .016, true) }
      }
    },
    step(z, water) { const t = ac.currentTime; water ? puff(t, 900 + R() * 500, .16, .05) : puff(t, z ? 1500 + R() * 500 : 420 + R() * 200, z ? .05 : .08, z ? .04 : .07) },
    // Versi: uno alla volta, più deboli da lontano
    cry(kind, dist) {
      const t = ac.currentTime, v = Math.max(0, 1 - dist / 12); if (t < hush || v < .1) return; hush = t + .16; const k = .92 + R() * .16
      if (kind === 'ratto') { tone(t, 760 * k, 1150, .07, 'square', .018 * v, zone > 0, 2600); tone(t + .08, 980 * k, 520, .09, 'square', .018 * v, zone > 0, 2600) }
      else if (kind === 'bolla') tone(t, 140 * k, 420, .26, 'sine', .07 * v, zone > 0)
      else if (kind === 'ceppo') { tone(t, 82 * k, 46, .5, 'sawtooth', .09 * v, zone > 0, 520); puff(t, 260, .3, .06 * v) }
      else if (kind === 'custode') { tone(t, 62 * k, 41, .9, 'sawtooth', .12 * v, true, 460); tone(t, 93 * k, 58, .8, 'square', .04 * v, true, 380) }
      else { tone(t, 210 * k, 120, .22, 'sawtooth', .045 * v, zone > 0, 900); puff(t, 700, .12, .03 * v) }
    }
  }
}
