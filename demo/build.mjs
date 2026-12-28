// npm install && npm run build  →  torbaria.html (file unico, senza rete) e colyseus.js (libreria delle stanze, scaricata solo da net.js quando si gioca insieme)
import { build } from 'esbuild'
// Con --demo <cartella>: solo la versione senza server (niente nome, PIN e stanze), pronta per un sito di soli file
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
const demo = process.argv[2] === '--demo' && (process.argv[3] || 'solo')
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: ['safari17'], write: false, define: { SOLO: String(!!demo) }, legalComments: 'inline', external: ['/colyseus.js'] })
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')
const html = readFileSync('src/page.html', 'utf8').replace('/*JS*/', () => js)
if (demo) {
  mkdirSync(demo, { recursive: true }); writeFileSync(join(demo, 'index.html'), html)
  for (const f of ['modelli.bin', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) copyFileSync('public/' + f, join(demo, f))
  console.log('demo in ' + demo); process.exit(0)
}
writeFileSync('torbaria.html', html)
console.log(`torbaria.html ${(html.length / 1024).toFixed(0)} KB, ${(gzipSync(html).length / 1024).toFixed(0)} KB compresso`)
const c = await build({ stdin: { contents: "export { Client } from '@colyseus/sdk'", resolveDir: '.' }, bundle: true, minify: true, format: 'esm', target: ['safari17'], outfile: 'colyseus.js', write: true, metafile: true })
console.log(`colyseus.js ${(Object.values(c.metafile.outputs)[0].bytes / 1024).toFixed(0)} KB, solo per chi gioca insieme`)
