import { useState } from 'react'
import EntrarConCorreo from '../components/EntrarConCorreo'
import { antesDeInstalar, pasosInstalar, useInstalable } from '../components/InstalarApp'
import { esIOS, esMovil, estaInstalada, lanzarInstalacion } from '../lib/instalar'

const CSS = `
html, body { background: #1A1916; } /* también tiñe la franja de la hora en el iPhone */
.entrada { min-height: 100vh; min-height: 100svh; display: flex; flex-direction: column; background: #1A1916; color: #FDFCFA; font-family: 'Instrument Sans', sans-serif; }
.toldo { --o: 46px; --tela: linear-gradient(90deg, #D94F3D 50%, #FDFCFA 0) 50% 0 / calc(var(--o) * 2) 100%; flex: none; }
.toldo::before { content: ""; display: block; height: 78px; background: linear-gradient(rgba(26,25,22,.34), rgba(26,25,22,0) 85%), var(--tela); }
.toldo::after { content: ""; display: block; height: 38px; background: linear-gradient(rgba(26,25,22,.3) 3px, rgba(26,25,22,.12) 3px), var(--tela);
  --m: linear-gradient(#000 0 0) 0 0 / 100% calc(100% - var(--o) / 2 + 1px) no-repeat, radial-gradient(circle at 50% calc(100% - var(--o) / 2), #000 calc(var(--o) / 2 - .5px), #0000 calc(var(--o) / 2)) calc(50% + var(--o) / 2) 0 / var(--o) 100% repeat-x;
  -webkit-mask: var(--m); mask: var(--m); }
.entrada-cuerpo { flex: 1; display: flex; flex-direction: column; width: 100%; max-width: 420px; margin: 0 auto; padding: 34px 24px 20px; }
.entrada-logo { font-family: 'Syne', sans-serif; font-size: 58px; font-weight: 800; letter-spacing: -3px; line-height: 1; display: flex; align-items: center; gap: 14px; }
.entrada-logo::before { content: ""; width: 17px; height: 17px; border-radius: 50%; background: #D94F3D; }
.entrada-frase { margin-top: 16px; font-size: 22px; line-height: 1.32; color: #C9C5BC; overflow-wrap: break-word; }
.entrada-frase b { font-weight: 600; color: #FDFCFA; }
.entrada-frase .junto { display: inline-block; }
.con-pasos .entrada-cuerpo { padding-top: 24px; }
.con-pasos .entrada-logo { font-size: 44px; letter-spacing: -2px; gap: 11px; }
.con-pasos .entrada-logo::before { width: 13px; height: 13px; }
.con-pasos .entrada-frase { margin-top: 10px; font-size: 17px; }
.entrada-carta { margin-top: 22px; padding: 20px 20px 18px; border-radius: 18px; background: #FDFCFA; color: #1A1916; }
.entrada-carta h2 { font-size: 21px; font-weight: 700; line-height: 1.22; letter-spacing: -.2px; }
.entrada-carta > p { margin-top: 6px; font-size: 15px; line-height: 1.4; color: #5C5852; }
.entrada-carta ol { list-style: none; margin-top: 14px; }
.entrada-carta li { display: grid; grid-template-columns: 90px 1fr; gap: 8px; padding: 11px 0; border-top: 1px solid #D8D4CC; font-size: 15px; line-height: 1.4; }
.entrada-carta li:last-child { padding-bottom: 0; }
.entrada-carta li > strong { color: #9C3327; font-weight: 700; }
.entrada-carta .ranking li { grid-template-columns: 22px 1fr auto; align-items: baseline; font-size: 16px; }
.entrada-carta .ranking li > strong { font-variant-numeric: tabular-nums; }
.entrada-carta .ranking b { font-weight: 600; }
.entrada-carta .ranking span { font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
.entrada-carta .antes { margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: #F5E8E6; color: #1A1916; }
.entrada-botones { margin-top: auto; padding-top: 28px; display: flex; flex-direction: column; align-items: center; }
.entrada-botones > * { max-width: none !important; }
.google-btn { display: flex; align-items: center; justify-content: center; gap: 12px; width: 100%; min-height: 54px; background: #FDFCFA; color: #1A1916; border: none; border-radius: 12px; padding: 14px 24px; font-family: inherit; font-size: 16px; font-weight: 700; cursor: pointer; transition: transform .12s, opacity .15s; }
.google-btn:active { transform: scale(.98); opacity: .85; }
.google-btn.rojo { margin-top: 16px; background: #D94F3D; color: white; }
.google-icon { width: 20px; height: 20px; }
.entrada-aqui { align-self: center; margin-top: 14px; padding: 10px 12px; background: none; border: none; font-family: inherit; font-size: 15px; font-weight: 600; color: #FDFCFA; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.entrada-nota { text-align: center; font-size: 13px; line-height: 1.45; color: #B5B1A9; }
.entrada-pie { margin-top: 20px; text-align: center; font-size: 13px; color: #B5B1A9; }
.entrada-pie a { color: inherit; padding: 8px 4px; }
.entrada :focus-visible { outline: 2px solid #FDFCFA; outline-offset: 3px; }
.entrada-carta :focus-visible { outline-color: #1A1916; }
@media (max-height: 700px) { .entrada-ejemplo { display: none; } }
@media (max-height: 620px) { .toldo::before { height: 40px; } .entrada-cuerpo { padding-top: 22px; } }
`

const PLATOS = ['De primero', 'De segundo', 'De postre']

// En el iPhone, la app de la pantalla de inicio no comparte la sesión con Safari: quien entra antes de ponerla tiene que
// entrar dos veces. Por eso en el móvil se propone ponerla primero. La invitación, si la hay, viaja con ella (api/manifest.js)
function Ponla({ onAqui }) {
  const directo = useInstalable()
  const [hecha, setHecha] = useState(false)
  if (hecha) return <div className="entrada-carta"><h2>Ya la tienes</h2><p>Cierra esto y abre Barrio desde su icono, con el resto de tus apps.</p></div>
  return <>
    <section className="entrada-carta">
      <h2>Primero, ponla en tu pantalla de inicio</h2>
      <p>{esIOS ? 'Así entras una sola vez y te llegan los avisos.' : 'Se abre como una app más y te llegan los avisos.'}</p>
      {antesDeInstalar && <p className="antes">{antesDeInstalar}</p>}
      {directo
        ? <button type="button" className="google-btn rojo" onClick={async () => { if (await lanzarInstalacion()) setHecha(true) }}>Instalar Barrio</button>
        : <ol>{pasosInstalar.map((p, i) => <li key={i}><strong>{PLATOS[i]}</strong><span>{p}</span></li>)}</ol>}
    </section>
    <button type="button" className="entrada-aqui" onClick={onAqui}>Entrar desde el navegador</button>
    {esIOS && <p className="entrada-nota">Si la pones después, tendrás que entrar otra vez.</p>}
  </>
}

const Ejemplo = () => (
  <section className="entrada-carta entrada-ejemplo">
    <h2>El ranking del grupo</h2>
    <p>Por ejemplo</p>
    <ol className="ranking">{[['La Esquina', '4,7'], ['Casa Paco', '4,3'], ['El Rincón', '4,1']].map(([bar, nota], i) => <li key={bar}><strong>{i + 1}</strong><b>{bar}</b><span>{nota}</span></li>)}</ol>
  </section>
)

export default function LoginPage({ onLogin, invitacion }) {
  const [aqui, setAqui] = useState(false)
  const ponla = esMovil && !estaInstalada() && !aqui
  return (
    <>
      <style>{CSS}</style>
      <div className={`entrada${ponla ? ' con-pasos' : ''}`}>
        <div className="toldo" aria-hidden="true" />
        <main className="entrada-cuerpo">
          <h1 className="entrada-logo">Barrio</h1>
          {invitacion
            ? <p className="entrada-frase">Te han invitado a <b>{invitacion.nombre}</b>. <span className="junto">{invitacion.miembros === 1 ? '1 persona te espera.' : `${invitacion.miembros} personas te esperan.`}</span></p>
            : <p className="entrada-frase">Vuestras fotos y vuestros bares. <b className="junto">Solo entre amigos.</b></p>}
          {ponla ? <Ponla onAqui={() => setAqui(true)} /> : <>
            <Ejemplo />
            <div className="entrada-botones">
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
            </div>
          </>}
          <p className="entrada-pie">Sin anuncios ni desconocidos. <a href="/privacidad.html" target="_blank" rel="noopener noreferrer">Privacidad</a></p>
        </main>
      </div>
    </>
  )
}
