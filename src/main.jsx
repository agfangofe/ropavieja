import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { instalarRegistroErrores } from './lib/errores'
import { instalarArrastreDeFichas } from './lib/arrastrar'
import { registerSW } from './lib/push'
import { aplicarTema } from './lib/tema'

instalarRegistroErrores()
aplicarTema() // antes de pintar, para que no parpadee
instalarArrastreDeFichas()
registerSW() // la copia para abrir sin conexión se prepara desde la primera visita

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
