import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Lista de los archivos de la app, para que el service worker los guarde todos de una vez
// y se pueda abrir sin conexión desde la primera visita. La huella de esa lista va dentro de sw.js:
// si cambia algún archivo, cambia sw.js y los móviles guardan la versión nueva.
const LETRAS = ['/letras/instrument-sans-1.woff2', '/letras/instrument-sans-ext-1.woff2', '/letras/syne-800-1.woff2']

const listaParaCopia = () => {
  let salida, version
  return {
    name: 'lista-para-copia',
    apply: 'build',
    configResolved(config) { salida = path.resolve(config.root, config.build.outDir) },
    generateBundle(_, bundle) {
      const archivos = Object.keys(bundle).filter(f => /\.(js|css)$/.test(f)).map(f => '/' + f).concat(LETRAS).sort()
      version = createHash('sha256').update(archivos.join()).digest('hex').slice(0, 12)
      this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(archivos) })
    },
    async closeBundle() {
      if (!version) return // la compilación ha fallado antes
      const sw = path.join(salida, 'sw.js')
      const codigo = await readFile(sw, 'utf8')
      if (!codigo.includes("'__VERSION__'")) throw new Error('sw.js no tiene el hueco de la versión')
      await writeFile(sw, codigo.replace("'__VERSION__'", `'${version}'`))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), listaParaCopia()],
})
