// Aiuto per le prove: apre il gioco compilato in Chrome
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ? pathToFileURL(join(process.env.PLAYWRIGHT_CORE, 'index.mjs')).href : 'playwright-core')
const D = import.meta.dirname + '/'
export async function kit(port, { w = 844, h = 390, save, dpr = 2 } = {}) {
  const s = createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(readFileSync(D + 'torbaria.html')) } if (u === '/modelli.bin') { r.writeHead(200); return r.end(readFileSync(D + 'public/modelli.bin')) } r.writeHead(404); r.end() }).listen(port, '127.0.0.1')
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true }); c.setDefaultTimeout(40000)
  await c.addInitScript(sv => { localStorage['torbaria-install'] ||= String(Date.now()); if (sv && !localStorage['torbaria-1']) localStorage['torbaria-1'] = sv }, save && JSON.stringify(save))
  const p = await c.newPage(), er = []; p.on('pageerror', e => er.push('PAGE ' + e.stack.slice(0, 500))); p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/404|ERR_/.test(t)) er.push(t.slice(0, 1200)) })
  await p.goto(`http://127.0.0.1:${port}/`); const ready = () => p.waitForFunction(() => window.__demo?.ready(), null, { timeout: 20000 }).catch(() => console.log('NON PRONTO', er.join('\n'))); await ready()
  return { p, c, E: (f, a) => p.evaluate(f, a), W: t => p.waitForTimeout(t), ready, er, async done() { if (er.length) console.log('ERRORI', [...new Set(er)].slice(0, 4).join('\n')); await b.close(); s.close() } }
}
