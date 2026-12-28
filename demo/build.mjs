// npm install && npm run build  →  torbaria.html (file unico, senza rete) e colyseus.js (libreria delle stanze, scaricata solo da net.js quando si gioca insieme)
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: ['safari17'], write: false, legalComments: 'inline', external: ['/colyseus.js'] })
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')
const html = readFileSync('src/page.html', 'utf8').replace('/*JS*/', () => js)
writeFileSync('torbaria.html', html)
console.log(`torbaria.html ${(html.length / 1024).toFixed(0)} KB, ${(gzipSync(html).length / 1024).toFixed(0)} KB compresso`)
const c = await build({ stdin: { contents: "export { Client } from '@colyseus/sdk'", resolveDir: '.' }, bundle: true, minify: true, format: 'esm', target: ['safari17'], outfile: 'colyseus.js', write: true, metafile: true })
console.log(`colyseus.js ${(Object.values(c.metafile.outputs)[0].bytes / 1024).toFixed(0)} KB, solo per chi gioca insieme`)
