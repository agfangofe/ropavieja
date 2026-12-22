import InstalarApp from '../components/InstalarApp'
import EntrarConCorreo from '../components/EntrarConCorreo'
import EscenaVermut from '../components/EscenaVermut'

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=Instrument+Sans:wght@400;500;600;700&display=swap');`

export default function LoginPage({ onLogin, invitacion }) {
  return (
    <>
      <style>{FONTS}{`
        .login-wrap {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #1A1916;
          font-family: 'Instrument Sans', sans-serif;
          padding: 24px;
        }
        .login-logo {
          font-family: 'Syne', sans-serif;
          font-size: 48px;
          font-weight: 800;
          color: #FDFCFA;
          letter-spacing: -2px;
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }
        .login-logo-dot { width: 14px; height: 14px; border-radius: 50%; background: #D94F3D; display: inline-block; }
        .login-sub {
          font-size: 16px;
          color: #B5B1A9;
          margin-bottom: 24px;
          text-align: center;
          line-height: 1.5;
          max-width: 280px;
        }
        .login-sub em { color: #D8D4CC; font-style: normal; }
        .google-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #FDFCFA;
          color: #1A1916;
          border: none;
          border-radius: 12px;
          padding: 14px 24px;
          font-family: 'Instrument Sans', sans-serif;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: opacity 0.15s, transform 0.12s;
          width: 100%;
          max-width: 320px;
          justify-content: center;
        }
        .google-btn:hover { opacity: 0.92; transform: translateY(-1px); }
        .google-btn:active { transform: scale(0.98); opacity: 0.85; }
        .google-icon { width: 20px; height: 20px; }
        .login-footer {
          margin-top: 28px;
          font-size: 12px;
          color: #9E9A92;
          text-align: center;
          line-height: 1.6;
        }
        .login-footer a { color: #B5B1A9; padding: 8px 4px; }
        .google-btn:focus-visible, .login-footer a:focus-visible { outline: 2px solid #FDFCFA; outline-offset: 3px; }
        .login-fotos { position: relative; width: 100%; max-width: 290px; margin: 6px 0 34px; }
        .login-fotos::before { content: ""; position: absolute; inset: 6px 4px; border-radius: 18px; background: #3A3833; transform: rotate(4deg); }
        .login-foto { position: relative; border-radius: 18px; overflow: hidden; background: #FDFCFA; color: #1A1916; transform: rotate(-2deg); box-shadow: 0 14px 36px rgba(0,0,0,.45); }
        .login-foto svg.escena { display: block; width: calc(100% - 16px); height: 172px; margin: 0 8px; border-radius: 10px; }
        .login-foto-cab { display: flex; align-items: center; gap: 9px; padding: 10px 12px; font-size: 13px; line-height: 1.25; }
        .login-foto-cara { width: 30px; height: 30px; border-radius: 50%; background: #D4873A; color: white; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
        .login-foto-cab small { display: block; font-size: 12px; color: #5C5852; }
        /* En pantallas bajas, si salen las instrucciones para instalarla, los botones importan más que el dibujo */
        @media (max-height: 780px) { .login-wrap:has(.instalar-login) .login-fotos { display: none; } }
        .login-foto-pie { display: flex; gap: 6px; padding: 10px 10px 12px; }
        .login-foto-pie span { display: flex; align-items: center; gap: 5px; padding: 5px 11px; border: 1px solid #D8D4CC; border-radius: 18px; background: #F7F6F4; font-size: 16px; }
        .login-foto-pie b { font-size: 13px; }
      `}</style>
      <div className="login-wrap">
        <h1 className="login-logo">
          <span className="login-logo-dot" />
          Barrio
        </h1>
        <p className="login-sub">
          Vuestras fotos, vuestros bares.<br />
          <em>Solo entre amigos.</em>
        </p>
        {/* Con una invitación, primero se entra: la app instalada no heredaría el enlace */}
        {invitacion
          ? <div style={{ width: '100%', maxWidth: 320, boxSizing: 'border-box', margin: '0 0 20px', padding: '16px', background: '#2A2926', border: '1px solid #D94F3D', borderRadius: 16, color: '#FDFCFA', textAlign: 'center', fontSize: 14, lineHeight: 1.5, overflowWrap: 'break-word' }}>
              Te han invitado a<br /><b style={{ fontFamily: "'Instrument Sans', sans-serif", fontSize: 20 }}>{invitacion.nombre}</b><br />
              <span style={{ color: '#9E9A92', fontSize: 13 }}>{invitacion.miembros === 1 ? '1 persona te espera' : `${invitacion.miembros} personas te esperan`}. Entra para unirte.</span>
            </div>
          : <InstalarApp variante="login" />}
        {!invitacion && (
          <div className="login-fotos" aria-hidden="true">
            <div className="login-foto">
              <div className="login-foto-cab"><span className="login-foto-cara">A</span><span><b>Ana, con Luis y Pepa</b><small>En Casa Paco, anoche</small></span></div>
              <EscenaVermut className="escena" />
              <div className="login-foto-pie">
                <span>🍺<b>3</b></span><span>🤌<b>1</b></span><span>😂<b>2</b></span>
              </div>
            </div>
          </div>
        )}
        <button className="google-btn" onClick={onLogin}>
          <svg className="google-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Entrar con Google
        </button>
        <EntrarConCorreo />
        <p className="login-footer">Sin anuncios ni desconocidos. · <a href="/privacidad.html" target="_blank" rel="noopener noreferrer">Privacidad</a></p>
      </div>
    </>
  )
}
