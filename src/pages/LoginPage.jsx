import { useState } from 'react'
import EntrarConCorreo from '../components/EntrarConCorreo'
import { antesDeInstalar, pasosInstalar, useInstalable } from '../components/InstalarApp'
import { esIOS, esMovil, estaInstalada, lanzarInstalacion } from '../lib/instalar'

const CSS = `
html, body { background: #1A1916; } /* también tiñe la franja de la hora en el iPhone */
.entrada { min-height: 100vh; min-height: 100svh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; background: #1A1916; color: #FDFCFA; font-family: 'Instrument Sans', sans-serif; }
.entrada > * { width: 100%; max-width: 320px; }
.entrada-logo { font-family: 'Syne', sans-serif; font-size: 48px; font-weight: 800; letter-spacing: -2px; line-height: 1.2; display: flex; align-items: center; justify-content: center; gap: 12px; }
.entrada-logo::before { content: ""; width: 14px; height: 14px; border-radius: 50%; background: #D94F3D; }
.entrada-frase { margin: 8px 0 22px; font-size: 16px; line-height: 1.5; text-align: center; color: #B5B1A9; overflow-wrap: break-word; }
.entrada-frase b { display: block; font-weight: 400; color: #D8D4CC; }
.entrada-frase .grupo { font-size: 20px; font-weight: 700; color: #FDFCFA; }
.entrada-caja { margin-bottom: 22px; padding: 6px 15px 10px; border: 1px solid #33312D; border-radius: 16px; background: #22211E; }
.entrada-caja h2 { padding: 9px 0 3px; font-size: 16px; font-weight: 700; line-height: 1.3; }
.entrada-caja h2 + p { padding-bottom: 10px; font-size: 13px; line-height: 1.45; color: #B5B1A9; }
.entrada-caja .etiqueta { padding: 8px 0 4px; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: #9E9A92; }
.entrada-caja ol { list-style: none; }
.entrada-caja li { display: flex; align-items: baseline; gap: 12px; padding: 9px 0; border-top: 1px solid #33312D; font-size: 14px; line-height: 1.45; }
.entrada-caja li > i { flex: none; width: 14px; font-style: normal; font-weight: 700; color: #9E9A92; }
.entrada-caja li > span { flex: 1; min-width: 0; color: #D8D4CC; }
.entrada-caja li b { font-weight: 600; color: #FDFCFA; }
.entrada-caja .nota { flex: none; padding: 2px 9px; border-radius: 10px; background: #D94F3D; color: #FDFCFA; font-size: 13px; font-weight: 700; line-height: 1.25; }
.entrada-caja .antes { margin-bottom: 10px; padding: 9px 11px; border-radius: 10px; background: #33312D; font-size: 14px; line-height: 1.45; }
.google-btn { display: flex; align-items: center; justify-content: center; gap: 12px; width: 100%; max-width: 320px; background: #FDFCFA; color: #1A1916; border: none; border-radius: 12px; padding: 14px 24px; font-family: inherit; font-size: 16px; font-weight: 700; cursor: pointer; transition: transform .12s, opacity .15s; }
.google-btn:active { transform: scale(.98); opacity: .85; }
.google-btn.rojo { margin: 4px 0 6px; background: #D94F3D; color: white; }
.google-icon { width: 20px; height: 20px; }
.entrada-aqui { width: auto; padding: 8px 12px; background: none; border: none; font-family: inherit; font-size: 15px; font-weight: 600; color: #FDFCFA; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.entrada-aviso { margin-top: 4px; text-align: center; font-size: 13px; line-height: 1.45; color: #9E9A92; }
.entrada-pie { margin-top: 28px; text-align: center; font-size: 12px; line-height: 1.6; color: #9E9A92; }
.entrada-pie a { color: #B5B1A9; padding: 8px 4px; }
.entrada :focus-visible { outline: 2px solid #FDFCFA; outline-offset: 3px; }
`

// En el iPhone, la app de la pantalla de inicio no comparte la sesión con Safari: quien entra antes de ponerla tiene que
// entrar dos veces. Por eso en el móvil se propone ponerla primero. La invitación, si la hay, viaja con ella (api/manifest.js)
function Ponla({ onAqui }) {
  const directo = useInstalable()
  const [hecha, setHecha] = useState(false)
  if (hecha) return <div className="entrada-caja"><h2>Ya la tienes</h2><p>Cierra esto y abre Barrio desde su icono, con el resto de tus apps.</p></div>
  return <>
    <section className="entrada-caja">
      <h2>Primero, ponla en tu pantalla de inicio</h2>
      <p>{esIOS ? 'Así entras una sola vez y te llegan los avisos.' : 'Se abre como una app más y te llegan los avisos.'}</p>
      {antesDeInstalar && <p className="antes">{antesDeInstalar}</p>}
      {directo
        ? <button type="button" className="google-btn rojo" onClick={async () => { if (await lanzarInstalacion()) setHecha(true) }}>Instalar Barrio</button>
        : <ol>{pasosInstalar.map((p, i) => <li key={i}><i>{i + 1}</i><span>{p}</span></li>)}</ol>}
    </section>
    <button type="button" className="entrada-aqui" onClick={onAqui}>Entrar desde el navegador</button>
    {esIOS && <p className="entrada-aviso">Si la pones después, tendrás que entrar otra vez.</p>}
  </>
}

const Ejemplo = () => (
  <div className="entrada-caja" aria-hidden="true">
    <p className="etiqueta">Ejemplo de ranking</p>
    <ol>{[['La Esquina', '4,7'], ['Casa Paco', '4,3'], ['El Rincón', '4,1']].map(([bar, nota], i) => <li key={bar}><i>{i + 1}</i><span><b>{bar}</b></span><em className="nota" style={{ fontStyle: 'normal' }}>{nota}</em></li>)}</ol>
  </div>
)

export default function LoginPage({ onLogin, invitacion }) {
  const [aqui, setAqui] = useState(false)
  const ponla = esMovil && !estaInstalada() && !aqui
  return (
    <>
      <style>{CSS}</style>
      <main className="entrada">
        <h1 className="entrada-logo">Barrio</h1>
        {invitacion
          ? <p className="entrada-frase">Te han invitado a<b className="grupo">{invitacion.nombre}</b>{invitacion.miembros === 1 ? '1 persona te espera' : `${invitacion.miembros} personas te esperan`}</p>
          : <p className="entrada-frase">El ranking de bares del barrio.<b>Hecho entre amigos, para amigos.</b></p>}
        {ponla ? <Ponla onAqui={() => setAqui(true)} /> : <>
          {!invitacion && <Ejemplo />}
          <button className="google-btn" onClick={onLogin}>
            <svg className="google-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Entrar con Google
          </button>
          <EntrarConCorreo />
        </>}
        <p className="entrada-pie">Tu grupo, tus bares. <a href="/privacidad.html" target="_blank" rel="noopener noreferrer">Privacidad</a></p>
      </main>
    </>
  )
}
