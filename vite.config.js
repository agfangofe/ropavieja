import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Lista de los archivos de la app, para que el service worker los guarde todos de una vez
// y se pueda abrir sin conexión desde la primera visita.
const listaParaCopia = () => ({
  name: 'lista-para-copia',
  generateBundle(_, bundle) {
    const archivos = Object.keys(bundle).filter(f => /\.(js|css)$/.test(f)).map(f => '/' + f)
    this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(archivos) })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), listaParaCopia()],
})
