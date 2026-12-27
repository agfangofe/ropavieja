import { useCallback, useEffect, useRef, useState, lazy, Suspense } from "react";
import Foto from "./components/Foto";
import Icono from './components/Icono'
import SinConexion from './components/SinConexion'
import { useAuth } from "./hooks/useAuth";
import { useBares } from "./hooks/useBares";
import { useFeed } from "./hooks/useFeed";
import { useNotificaciones } from "./hooks/useNotificaciones";
import { useHistorias } from "./hooks/useHistorias";
import { usePosts } from "./hooks/usePosts";
import { computeBadges } from "./lib/badges";
import { porMiNota, porValoracion, votosMandan } from "./lib/ranking";
import { compararPrecio, formatPrecio, precioComparable, preciosDe } from "./lib/precio";
import LoginPage from "./pages/LoginPage";
import { useAtras } from "./hooks/useAtras";
import { pestanaInicial, recordarPestana } from "./lib/pestana";
import { useAvisoTocado } from "./hooks/useAvisoTocado";
import { borrarMiCuenta } from "./lib/cuenta";
import { tocaPreguntar } from "./lib/avisos";
import { tecla } from "./lib/tecla";
import { hace } from "./lib/fecha";
const AddBarModal = lazy(() => cargar(() => import("./components/AddBarModal")));
const DebateModal = lazy(() => cargar(() => import("./components/DebateModal")));
const ProblemasPanel = lazy(() => cargar(() => import("./components/ProblemasPanel")));
const MapaReal = lazy(() => cargar(() => import("./components/MapaReal")));
const BarDetalleModal = lazy(() => cargar(() => import("./components/BarDetalleModal")));
const EditPerfilModal = lazy(() => cargar(() => import("./components/EditPerfilModal")));
const PerfilAmigo = lazy(() => cargar(() => import("./components/PerfilAmigo")));
const Ajustes = lazy(() => cargar(() => import("./components/Ajustes")));
const TirarDoble = lazy(() => cargar(() => import("./components/TirarDoble")));
import HistoriasCarrusel from "./components/HistoriasCarrusel";
import RespuestasHistoria from "./components/RespuestasHistoria";
const EstadisticasPanel = lazy(() => cargar(() => import("./components/EstadisticasPanel")));
import NotifPanel from "./components/NotifPanel"; // sin esperar a descargarlo: la campana tiene que responder siempre
import PedirAvisos from "./components/PedirAvisos";
import Consejo from "./components/Consejo";
import FotoAmpliada from "./components/FotoAmpliada";
import TarjetaFoto from "./components/TarjetaFoto";
import UltimaFoto from "./components/UltimaFoto";
import MenuMas from "./components/MenuMas";
import SubirFoto from "./components/SubirFoto";
import Visor from "./components/Visor";
import VerMas from "./components/VerMas";
import NoCarga from "./components/NoCarga";
import AlbumPersona from "./components/AlbumPersona";
import BaresFavoritos from "./components/BaresFavoritos";
import PerfilExtras from "./components/PerfilExtras";
import { UIHost, confirmar, toast } from "./lib/ui";
import IconoFavorito from "./components/IconoFavorito";
import { cargar } from "./lib/carga";
import { hayBorrador, salirDe } from "./lib/borrador";
import { olvidarInvitacion } from "./lib/invitacion";
import { GrupoContext, useGrupos, useInvitacion } from "./hooks/useGrupos";
import GruposModal, { SinGrupo, InvitacionModal } from "./components/Grupos";
import DondeVamos from "./components/DondeVamos";
import Novedades from "./components/Novedades";
import ProblemaModal from "./components/ProblemaModal";
import { anotarPantalla } from "./lib/problemas";
import { conocioLoAnterior, hayNovedades, marcarVistas } from "./lib/novedades";
import { supabase } from "./lib/supabase";
import { useCentroCiudad } from "./lib/ciudad";
import { grupoPrincipal, medio, enCiudad } from "./lib/geo";
import { repasarFotos } from "./lib/fotos";


const CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{font-family:var(--font-body);background:var(--gray-50);color:var(--ink);-webkit-font-smoothing:antialiased}
/* En el móvil, la franja de la hora del iPhone toma el color de detrás: el de las barras */
@media (max-width:480px){html:has(.app-shell),body:has(.app-shell){background:var(--chrome)}}
html:has(.loading-screen),body:has(.loading-screen){background:var(--chrome)}
.app-shell{min-height:100vh;display:flex;flex-direction:column;max-width:480px;margin:0 auto;background:var(--paper);position:relative;box-shadow:0 2px 8px rgba(26,25,22,0.1),0 8px 24px rgba(26,25,22,0.07)}
.app-shell.en-mapa{min-height:0;height:100vh;height:100dvh;overflow:hidden}
.topbar{background:var(--chrome);padding:14px 18px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:50}
.logo{font-family:var(--font-brand);font-size:24px;font-weight:800;color:var(--on-chrome);letter-spacing:-0.5px;display:flex;align-items:center;gap:8px;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.logo-dot{width:9px;height:9px;border-radius:50%;background:var(--red);display:inline-block;transition:transform .12s}
.viernes-chip{font-size:12px;font-weight:500;background:var(--amber);color:white;padding:2px 8px;border-radius:20px}
.grupo-chip{display:flex;align-items:center;gap:4px;min-width:0;max-width:44vw;margin:0 auto 0 12px;padding:6px 12px;border-radius:20px;border:none;background:var(--chrome-soft);color:var(--on-chrome);font-family:var(--font-body);font-size:12px;font-weight:600;cursor:pointer}
.grupo-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.campana{width:44px;height:44px;margin:-6px -6px -6px -12px;padding:0;background:none;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:1}
.campana::after{inset:0}
.user-chip{width:32px;height:32px;border-radius:50%;background:var(--red);display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:12px;font-weight:700;color:white;cursor:pointer;overflow:hidden}
.user-chip img{width:100%;height:100%;object-fit:cover}
.bottom-nav{background:var(--chrome);display:flex;position:sticky;bottom:0;z-index:51}
.nav-item{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 4px 12px;background:none;border:none;cursor:pointer;color:#A9A59D;font-family:var(--font-body);font-size:12px;font-weight:500;transition:color 0.15s}
.nav-item.active{color:var(--on-chrome)}
.nav-item svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nav-fab{flex:1;display:flex;flex-direction:column;align-items:center;padding:4px 4px 12px;background:none;border:none;cursor:pointer}
.fab-circle{width:44px;height:44px;border-radius:50%;background:var(--red);display:flex;align-items:center;justify-content:center;margin-top:-20px;border:3px solid var(--chrome)}
.fab-circle svg{transition:transform .18s ease}
.nav-fab[aria-expanded=true] .fab-circle svg{transform:rotate(45deg)}
.mas-fondo{position:fixed;inset:0;z-index:50;background:rgba(26,25,22,.6);animation:fadeIn .15s ease}
.mas-opciones{position:absolute;left:0;right:0;bottom:104px;display:flex;gap:10px;max-width:480px;margin:0 auto;padding:0 12px;animation:popIn .18s ease}
.mas-opciones button{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:16px;border:1px solid var(--border-strong);border-radius:var(--radius-lg);background:var(--gray-50);color:var(--ink);font-family:var(--font-body);text-align:left;cursor:pointer}
.mas-opciones button::after{content:none}
.mas-opciones .ico{margin-bottom:8px;color:var(--red)}
.mas-opciones b{font-family:var(--font-display);font-size:16px}
.mas-opciones small{font-size:13px;color:var(--gray-600)}
.section{flex:1;overflow-y:auto;padding-bottom:8px}
.rank-header{padding:14px 12px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.rank-header .toggle-opt{min-height:32px}
.orden{position:relative;display:flex;align-items:center;gap:6px;min-width:0;min-height:36px;padding:0 12px;border:1px solid var(--border-strong);border-radius:20px;background:var(--gray-50);color:var(--ink);font-family:var(--font-display);font-size:13px;font-weight:600;cursor:pointer}
.orden span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.orden b{font-size:11px;color:var(--gray-600)}
.orden select{position:absolute;inset:-4px 0;width:100%;opacity:0;cursor:pointer}
.orden:focus-within{outline:2px solid var(--red);outline-offset:2px}
.rank-title{font-family:var(--font-display);font-size:13px;font-weight:600;color:var(--gray-600);text-transform:uppercase;letter-spacing:1px}
.toggle-wrap{display:flex;background:var(--gray-100);border-radius:8px;padding:2px;gap:2px}
.toggle-opt{font-size:12px;font-weight:500;padding:4px 10px;border-radius:6px;border:none;background:none;color:var(--gray-600);cursor:pointer;font-family:var(--font-body)}
.toggle-opt.on{background:var(--paper);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,0.12)}
.bar-card{background:var(--paper);margin:0 12px 8px;border-radius:var(--radius-lg);border:1px solid var(--border);overflow:hidden;cursor:pointer}
.bar-card.crown{border-color:var(--amber);border-width:1.5px}
.bar-card.hot-card{border-color:var(--red);border-width:1.5px}
.card-main{display:flex;align-items:center;gap:10px;padding:12px 14px}
.rank-num{font-family:var(--font-display);font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;min-width:26px;text-align:center;color:var(--gray-400)}
.rank-num.gold{color:var(--amber)}.rank-num.silver{color:var(--gray-400)}.rank-num.bronze{color:#A0563A}
.bar-thumb{width:50px;height:50px;border-radius:10px;background:var(--gray-100);display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;border:1px solid var(--border);overflow:hidden}
.bar-thumb img{width:100%;height:100%;object-fit:cover}
.bar-info{flex:1;min-width:0}
.bar-name{font-family:var(--font-display);font-size:16px;font-weight:700;color:var(--ink);overflow-wrap:anywhere;hyphens:auto;line-height:1.25}
@media(max-width:350px){.card-main{gap:8px;padding-left:10px;padding-right:8px}}
.bar-meta{font-size:12px;color:var(--gray-400);margin-top:2px}
.bar-right{display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.score-num{font-family:var(--font-display);font-size:24px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--ink);line-height:1}
.score-sub{font-size:12px;color:var(--gray-400)}
.fav-btn{background:none;border:none;cursor:pointer;padding:6px 2px;min-width:48px;display:flex;flex-direction:column;align-items:center;gap:3px;font-family:var(--font-body);font-size:12px;font-weight:600;line-height:1;color:var(--gray-600)}
.fav-btn.on{color:var(--red)}
.pills-row{display:flex;gap:5px;padding:0 14px 12px;flex-wrap:wrap}
.pill{font-size:12px;font-weight:500;padding:3px 8px;border-radius:20px}
.pill-beer{background:var(--amber-light);color:var(--amber);font-size:12px;font-weight:700}
.pill-est{background:var(--gray-100);color:var(--gray-600);font-size:12px}
.pill-crown{background:var(--amber-light);color:var(--amber)}
.pill-visit{background:var(--purple-light);color:var(--purple)}
.pill-hot{background:var(--red-light);color:var(--red-dark)}
.donde-wrap{margin:4px 12px 12px}
.donde-btn{width:100%;padding:12px;border:1.5px dashed var(--gray-200);border-radius:var(--radius);background:none;cursor:pointer;font-family:var(--font-display);font-size:13px;font-weight:600;color:var(--gray-600);display:flex;align-items:center;justify-content:center;gap:8px}
.donde-btn:hover{border-color:var(--red);color:var(--red)}
.donde-result{margin-top:8px;background:var(--red-light);border-radius:var(--radius);padding:14px;text-align:center;animation:popIn 0.25s ease}
.donde-bar{font-family:var(--font-display);font-size:16px;font-weight:700;color:var(--red-dark)}
.donde-sub{font-size:12px;color:var(--red);margin-top:3px}
@keyframes popIn{from{transform:scale(0.95);opacity:0}to{transform:scale(1);opacity:1}}
.map-container{padding:12px}
.map-search-bar{display:flex;align-items:center;gap:8px;background:var(--paper);border:1px solid var(--border-strong);border-radius:var(--radius);padding:9px 12px;margin-bottom:10px}
.map-search-bar input{flex:1;border:none;background:none;font-size:13px;color:var(--ink);outline:none;font-family:var(--font-body)}
.map-search-bar input::placeholder{color:var(--gray-400)}
.map-visual{height:220px;border-radius:var(--radius-lg);overflow:hidden;border:1px solid var(--border);position:relative;background:#DDE8F0}
.map-grid-h{position:absolute;background:white;opacity:0.7;height:2px;width:100%}
.map-grid-v{position:absolute;background:white;opacity:0.7;width:2px;height:100%}
.map-block{position:absolute;background:#B8CFDF;border-radius:4px}
.map-pin{position:absolute;display:flex;flex-direction:column;align-items:center;cursor:pointer;transform:translateX(-50%)}
.pin-dot{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;border:2.5px solid white}
.pin-dot.red-pin{background:var(--red)}.pin-dot.amber-pin{background:var(--amber)}.pin-dot.gray-pin{background:var(--gray-400)}
.pin-label{font-family:var(--font-display);font-size:12px;font-weight:700;background:var(--paper);border:1px solid var(--border);border-radius:6px;padding:2px 5px;margin-top:3px;white-space:nowrap;color:var(--ink)}
.map-add-fab{position:absolute;bottom:12px;right:12px;width:38px;height:38px;border-radius:50%;background:var(--red);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center}
.map-legend{display:flex;gap:12px;margin-top:8px}
.legend-item{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--gray-600)}
.legend-dot{width:8px;height:8px;border-radius:50%}
.nearby-section{margin-top:14px}
.nearby-title{font-family:var(--font-display);font-size:12px;font-weight:700;color:var(--gray-400);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px}
.nearby-item{display:flex;align-items:center;gap:10px;padding:9px 12px;background:var(--paper);border:1px solid var(--border);border-radius:var(--radius);margin-bottom:6px}
.nearby-color{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.nearby-name{font-family:var(--font-display);font-size:13px;font-weight:700;color:var(--ink);flex:1}
.nearby-dist{font-size:12px;color:var(--gray-400)}
.checkin-btn{font-size:12px;font-weight:600;background:var(--purple-light);color:var(--purple);border:none;border-radius:8px;padding:4px 9px;cursor:pointer}
.checkin-btn.done{background:var(--green-light);color:var(--green)}
.feed-wrap{padding:12px 12px 0}
.feed-card{background:var(--paper);border:1px solid var(--border);border-radius:var(--radius-lg);overflow:hidden;margin-bottom:10px}
.feed-card.hot{border-color:var(--red);border-width:1.5px}
.hot-banner{background:var(--red-light);padding:7px 14px;font-size:12px;font-weight:600;color:var(--red-dark);display:flex;align-items:center;gap:6px}
.feed-header{display:flex;align-items:center;gap:9px;padding:11px 14px 7px}
.feed-avatar{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:12px;font-weight:800;flex-shrink:0;overflow:hidden}
.feed-avatar img{width:100%;height:100%;object-fit:cover}
.feed-user-name{font-family:var(--font-display);font-size:13px;font-weight:700;color:var(--ink)}
.feed-bar-ref{font-size:12px;color:var(--gray-400);margin-top:1px}
.feed-time{font-size:12px;color:var(--gray-400);margin-left:auto}
.feed-img{width:100%;height:130px;object-fit:cover;display:block;background:var(--gray-100)}
.feed-body{padding:10px 14px}
.feed-text{font-size:13px;color:var(--ink);line-height:1.55}
.nota-chip{display:inline-block;background:var(--amber-light);color:var(--amber);font-size:12px;font-weight:600;padding:2px 8px;border-radius:10px;margin-top:6px;font-family:var(--font-display)}
.comments-wrap{border-top:1px solid var(--border)}
.comment-row{display:flex;gap:8px;padding:8px 14px;border-bottom:1px solid var(--border)}
.comment-row:last-of-type{border-bottom:none}
.c-avatar{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:12px;font-weight:800;flex-shrink:0;margin-top:1px;overflow:hidden}
.c-body{flex:1}
.c-user{font-family:var(--font-display);font-size:12px;font-weight:700;color:var(--ink)}
.c-text{font-size:12px;color:var(--ink);line-height:1.45;margin-top:2px}
.c-reactions{display:flex;gap:4px;margin-top:5px;flex-wrap:wrap}
.react-btn{font-size:12px;background:var(--gray-50);border:1px solid var(--border);border-radius:10px;padding:2px 7px;cursor:pointer;color:var(--gray-600)}
.react-btn.active{background:var(--amber-light);border-color:var(--amber);color:var(--amber)}
.emoji-quick{display:flex;gap:5px;padding:6px 14px 8px}
.emoji-q{font-size:14px;background:var(--gray-50);border:1px solid var(--border);border-radius:12px;padding:3px 9px;cursor:pointer}
.add-comment-row{display:flex;align-items:center;gap:8px;padding:7px 14px 10px}
.add-comment-row input{flex:1;font-size:12px;padding:6px 11px;border:1px solid var(--border-strong);border-radius:20px;background:var(--gray-50);color:var(--ink);outline:none;font-family:var(--font-body)}
.send-btn{background:var(--red);border:none;border-radius:50%;width:26px;height:26px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
.feed-actions-row{display:flex;align-items:center;gap:10px;padding:7px 14px 9px;border-top:1px solid var(--border)}
.action-btn{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--gray-600);background:none;border:none;cursor:pointer;padding:0}
.action-btn.liked{color:var(--red)}
.action-btn svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.action-btn.liked svg{fill:currentColor}
.action-btn.editar{margin:-8px -8px -8px auto;padding:8px;font-weight:600}
.action-btn.editar+.debate-open-btn{margin-left:0}
.debate-open-btn{margin-left:auto;font-size:12px;font-weight:600;background:var(--red-light);color:var(--red-dark);border:none;border-radius:8px;padding:4px 10px;cursor:pointer;font-family:var(--font-display)}
.profile-hero{--gray-400:#A9A59D;background:var(--chrome);padding:20px 16px 16px;text-align:center}
.profile-big-avatar{width:76px;height:76px;border-radius:50%;background:var(--red);display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:24px;font-weight:800;color:white;margin:0 auto 10px;overflow:hidden}
.profile-big-avatar img{width:100%;height:100%;object-fit:cover}
.profile-name-big{font-family:var(--font-display);font-size:20px;font-weight:800;color:var(--on-chrome)}
.profile-city{font-size:12px;color:var(--gray-400);margin-top:3px}
.badge-strip{display:flex;gap:6px;justify-content:center;margin-top:10px;flex-wrap:wrap}
.badge{font-size:12px;font-weight:600;padding:3px 10px;border-radius:20px;font-family:var(--font-display)}
.badge-gold{background:var(--amber);color:white}
.stats-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1px;background:var(--border);border-top:1px solid var(--border)}
.stat-cell{background:var(--paper);padding:14px 8px;text-align:center}
.stat-num{font-family:var(--font-display);font-size:24px;font-weight:800;color:var(--ink)}
.stat-label{font-size:12px;color:var(--gray-400);margin-top:2px;text-transform:uppercase;letter-spacing:0.5px}
.profile-section{padding:14px 14px 6px}
.section-label{font-family:var(--font-display);font-size:12px;font-weight:700;color:var(--gray-400);text-transform:uppercase;letter-spacing:1px;margin-bottom:10px}
.visit-item{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)}
.visit-item:last-child{border-bottom:none}
.visit-icon{width:34px;height:34px;border-radius:9px;background:var(--red-light);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0}
.visit-name{font-family:var(--font-display);font-size:13px;font-weight:700;color:var(--ink)}
.visit-meta{font-size:12px;color:var(--gray-400);margin-top:1px}
.with-chip{font-size:12px;font-weight:600;background:var(--purple-light);color:var(--purple);padding:3px 8px;border-radius:8px;margin-left:auto;flex-shrink:0;font-family:var(--font-display)}
.signout-btn{display:block;margin:16px auto;font-size:12px;color:var(--gray-400);background:none;border:none;cursor:pointer;font-family:var(--font-body)}
.overlay{position:fixed;inset:0;background:rgba(26,25,22,0.5);z-index:200;display:flex;align-items:flex-end;animation:fadeIn 0.15s ease}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
.sheet{background:var(--paper);border-radius:20px 20px 0 0;padding:18px;width:100%;max-width:480px;margin:0 auto;animation:slideUp 0.22s ease;max-height:88vh;overflow-y:auto}
@keyframes slideUp{from{transform:translateY(40px);opacity:0}to{transform:translateY(0);opacity:1}}
.ico{display:inline-block;vertical-align:-0.2em;margin-right:.35em;flex-shrink:0}
.ico.solo{margin-right:0;vertical-align:middle}
.sheet-handle{width:36px;height:4px;background:var(--gray-200);border-radius:2px;margin:0 auto 16px;position:relative;touch-action:none;cursor:grab}
.sheet-handle::after{content:"";position:absolute;inset:-16px -60px -12px}
.sheet-title{font-family:var(--font-display);font-size:20px;font-weight:800;color:var(--ink);margin-bottom:16px}
.form-group{margin-bottom:12px}
.form-label{font-size:12px;font-weight:600;color:var(--gray-600);margin-bottom:5px;text-transform:uppercase;letter-spacing:0.5px;display:block;font-family:var(--font-display)}
.form-input{width:100%;padding:10px 12px;border:1px solid var(--border-strong);border-radius:var(--radius);font-size:14px;background:var(--gray-50);color:var(--ink);outline:none;font-family:var(--font-body);transition:border-color 0.15s}
.form-input:focus{border-color:var(--red);background:var(--paper)}
.form-2col{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.star-row{display:flex;gap:5px}
.star-b{font-size:24px;background:none;border:none;cursor:pointer;color:var(--gray-200);padding:0}
.star-b.on{color:var(--amber)}
.puntuar{position:relative;margin:12px 12px 0;padding:14px 14px 4px;background:var(--amber-light);border-radius:var(--radius-lg)}
.puntuar-x{position:absolute;top:4px;right:4px;width:40px;height:40px;background:none;border:none;color:var(--gray-600);cursor:pointer}
.puntuar-titulo{font-size:15px;font-weight:700;color:var(--ink);padding-right:32px}
.puntuar-texto{font-size:14px;color:var(--gray-600);margin:4px 0 12px}
.puntuar-bar{margin-top:10px;background:var(--paper);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden}
.puntuar-ficha{width:100%;display:flex;align-items:center;gap:12px;padding:12px 12px 4px;background:none;border:none;text-align:left;cursor:pointer;color:var(--ink)}
.puntuar-datos{min-width:0;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere;font-size:13px;color:var(--gray-600)}
.puntuar-datos b{font-size:16px;line-height:1.25;color:var(--ink)}
.puntuar-estrellas{display:flex;justify-content:center;padding:0 8px 6px}
.puntuar-estrellas button{flex:0 1 58px;height:52px;background:none;border:none;font-size:36px;line-height:1;color:var(--gray-200);color:color-mix(in srgb,var(--gray-400) 55%,transparent);cursor:pointer;transition:transform .12s}
.puntuar-estrellas button.on{color:var(--amber)}
.puntuar-estrellas button:active{transform:scale(1.15)}
.puntuar-pasar{display:block;margin:0 auto;min-height:44px;padding:0 16px;background:none;border:none;font-size:14px;font-weight:600;color:var(--gray-600);cursor:pointer}
.upload-zone{border:1.5px dashed var(--gray-200);border-radius:var(--radius);padding:16px;text-align:center;cursor:pointer;color:var(--gray-400);font-size:13px;display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:12px;overflow:hidden}
.upload-zone:hover{border-color:var(--red);color:var(--red)}
.primary-btn{width:100%;background:var(--red);color:white;border:none;border-radius:var(--radius);padding:13px;font-family:var(--font-display);font-size:16px;font-weight:700;cursor:pointer}
.primary-btn:disabled{opacity:0.5;cursor:not-allowed}
.cancel-lnk{width:100%;background:none;border:none;color:var(--gray-400);font-size:13px;padding:10px;cursor:pointer;font-family:var(--font-body)}
.debate-scores{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.d-score-card{flex:1;background:var(--red-light);border-radius:var(--radius);padding:12px;text-align:center}
.d-score-who{font-family:var(--font-display);font-size:12px;font-weight:700;color:var(--red-dark)}
.d-score-num{font-family:var(--font-display);font-size:28px;font-weight:800;color:var(--red-dark);line-height:1;margin:4px 0}
.d-vs{font-family:var(--font-display);font-size:16px;font-weight:800;color:var(--gray-400);flex-shrink:0}
.loading-screen{min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--chrome);font-family:var(--font-brand);font-size:24px;font-weight:800;color:var(--on-chrome);letter-spacing:-0.5px}
.skel{background:linear-gradient(90deg,var(--gray-100) 25%,var(--gray-50) 50%,var(--gray-100) 75%);background-size:200% 100%;animation:skel 1.2s infinite linear;border-radius:8px}
@keyframes skel{from{background-position:200% 0}to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.skel{animation:none}}
.section.en-tarjetas{background:var(--fondo);padding-bottom:16px}
.barrio-cuenta{display:flex;align-items:center;margin:12px 12px 0;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--paper)}
.barrio-cuenta button{display:flex;align-items:center;min-height:56px;background:none;border:none;color:var(--gray-600);font-family:var(--font-body);font-size:15px;text-align:left;cursor:pointer}
.barrio-cuenta button::after{content:none}
.barrio-cuenta button:first-child{flex:1;min-width:0;gap:12px;padding:0 0 0 14px}
.barrio-cuenta button:last-child{padding:0 16px;color:var(--red)}
.caras{display:flex;gap:6px;padding:12px 10px 0;overflow-x:auto;scrollbar-width:none}
.caras::-webkit-scrollbar,.tira-fotos::-webkit-scrollbar,.foto-fotos::-webkit-scrollbar,.album::-webkit-scrollbar{display:none}
.feed-pestanas{display:flex;gap:3px;margin:12px 12px 0;padding:3px;border-radius:12px;background:var(--gray-200)}
.feed-pestanas button{flex:1;min-height:34px;background:none;border:none;border-radius:9px;font-family:var(--font-display);font-size:13px;font-weight:600;color:var(--gray-600);cursor:pointer}
.feed-pestanas button[aria-selected=true]{background:var(--paper);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.1)}
.tira-fotos{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;background:var(--gray-100)}
.tira-fotos>*{flex:0 0 100%;scroll-snap-align:center;scroll-snap-stop:always;padding:0;border:none;background:none;min-width:0;cursor:pointer}
.foto-card{margin:12px 12px 0;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--paper);color:var(--ink);overflow:hidden}
.foto-card p{overflow-wrap:break-word;min-width:0}
.foto-cabecera{display:flex;align-items:center;gap:10px;padding:12px 6px 12px 14px}
.foto-nombre{background:none;border:none;padding:0;font-family:var(--font-display);font-size:inherit;font-weight:700;line-height:inherit;color:var(--ink);cursor:pointer;text-align:left}
.foto-quien{font-family:var(--font-display);font-size:15px;font-weight:700;line-height:1.3}
.foto-sitio{margin-top:1px;font-size:13px;color:var(--gray-600)}
.foto-sitio button{background:none;border:none;padding:0;font:inherit;font-weight:600;color:inherit;cursor:pointer;text-align:left}
.foto-mas{flex-shrink:0;width:44px;height:36px;background:none;border:none;color:var(--gray-400);cursor:pointer}
.foto-menu{display:flex;flex-wrap:wrap;gap:8px;padding:0 14px 12px}
.foto-menu button{min-height:38px;padding:0 14px;border:1px solid var(--border-strong);border-radius:20px;background:var(--gray-50);color:var(--ink);font-family:var(--font-body);font-size:13px;font-weight:600;cursor:pointer}
.foto-menu button.fuerte{border-color:var(--red);background:var(--red);color:white}
.foto-fotos{display:flex;padding:0 10px}
.foto-fotos.varias{gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 10px;scrollbar-width:none}
.foto-fotos button{flex:0 0 100%;min-width:0;padding:0;border:none;border-radius:12px;background:var(--gray-100);overflow:hidden;cursor:pointer}
.foto-fotos.varias button{flex-basis:88%;scroll-snap-align:start}
.foto-fotos button::after{content:none}
.foto-fotos img{display:block;width:100%;height:100%;object-fit:cover}
.foto-texto{padding:12px 14px 0;font-size:16px;line-height:1.4}
.foto-texto.solo{padding-top:0;font-size:18px}
.foto-reacciones{display:flex;flex-wrap:wrap;gap:7px;padding:12px 14px 13px}
.foto-reacciones button{display:flex;align-items:center;justify-content:center;gap:5px;min-width:46px;min-height:42px;padding:0 10px;border:1.5px solid var(--gray-200);border-radius:21px;background:var(--gray-50);color:var(--ink);font-family:var(--font-body);font-size:19px;line-height:1;cursor:pointer}
.foto-reacciones button::after{content:none}
.foto-reacciones button[aria-pressed=true]{border-color:var(--amber);background:var(--amber-light)}
.foto-reacciones button:active{transform:scale(.94)}
.foto-reacciones b{font-size:14px;font-variant-numeric:tabular-nums}
.foto-quienes{padding:0 14px 12px;margin-top:-3px;font-size:13px;line-height:1.5;color:var(--gray-600)}
.foto-quienes .foto-nombre{font-weight:600;color:var(--gray-600)}
.foto-comentarios{display:flex;flex-direction:column;gap:10px;padding:11px 14px 12px;border-top:1px solid var(--border)}
.foto-ver{align-self:flex-start;background:none;border:none;padding:0;font-family:var(--font-body);font-size:13px;font-weight:600;color:var(--gray-600);cursor:pointer}
.foto-comentario{display:flex;gap:9px;font-size:14px;line-height:1.35}
.foto-comentario .foto-nombre{display:block}
.foto-fuera{align-self:flex-start;background:none;border:none;color:var(--gray-400);cursor:pointer;padding:3px}
.foto-escribir{display:flex;align-items:center;min-height:44px;padding:0 5px 0 16px;border:1px solid var(--border-strong);border-radius:22px;background:var(--gray-50)}
.foto-escribir:focus-within{border-color:var(--red)}
.foto-escribir input{flex:1;min-width:0;height:42px;border:none;background:none;color:var(--ink);font-family:var(--font-body);font-size:16px;outline:none}
.foto-escribir input::placeholder{color:var(--gray-600);opacity:1}
.foto-escribir .send-btn{width:34px;height:34px;color:white}
.bares-fav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 10px;padding:4px 0 8px}
.bares-fav button{min-width:0;padding:0;background:none;border:none;font-family:var(--font-body);cursor:pointer}
.bares-fav button::after{content:none}
.bares-fav-foto{display:flex;align-items:center;justify-content:center;aspect-ratio:1;margin-bottom:6px;border-radius:12px;overflow:hidden;background:var(--gray-100);font-size:30px}
.bares-fav-foto img{display:block;width:100%;height:100%;object-fit:cover}
.bares-fav b{display:block;font-size:12px;line-height:1.3;color:var(--ink);text-align:center;overflow-wrap:anywhere}
.album{display:flex;gap:10px;margin:0 -14px;padding:0 14px 8px;overflow-x:auto;scrollbar-width:none}
.album button{flex:0 0 132px;min-width:0;padding:0;background:none;border:none;font-family:var(--font-body);font-size:12px;line-height:1.35;color:var(--gray-600);text-align:left;cursor:pointer}
.album button::after{content:none}
.album img{display:block;width:132px;height:160px;margin-bottom:7px;border-radius:12px;object-fit:cover;background:var(--gray-100)}
.album b,.album span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.album b{font-size:13px;color:var(--ink)}
.ultima{display:flex;align-items:stretch;width:calc(100% - 24px);margin:12px 12px 0;padding:0;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--paper);color:var(--ink);font-family:var(--font-body);text-align:left;overflow:hidden;cursor:pointer}
.ultima::after{content:none}
.ultima img{flex:0 0 104px;width:104px;height:92px;object-fit:cover;background:var(--gray-100)}
.ultima>span{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:10px 14px}
.ultima b{font-family:var(--font-display);font-size:15px;font-weight:700}
.ultima small{font-size:13px;color:var(--gray-600)}
.ultima b,.ultima small,.ultima em{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ultima em{font-size:13px;font-style:normal}
.subir-tira{display:flex;gap:8px;overflow-x:auto;margin:0 -18px 14px;padding:0 18px;scrollbar-width:none}
.subir-tira>div{position:relative;flex:0 0 auto}
.subir-tira img{display:block;height:190px;width:152px;object-fit:cover;border-radius:12px;background:var(--gray-100)}
.subir-tira .sola img{height:250px;width:200px}
.subir-tira>div>button{position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:50%;background:rgba(0,0,0,.6);border:none;color:white;cursor:pointer;padding:0}
.subir-otra{flex:0 0 96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1.5px dashed var(--border-strong);border-radius:12px;background:none;color:var(--gray-600);font-family:var(--font-body);font-size:12px;font-weight:600;cursor:pointer}
.subir-bar{display:flex;align-items:center;gap:8px;margin-bottom:14px;padding:0 12px;border:1px solid var(--border-strong);border-radius:var(--radius);color:var(--gray-600);background:var(--gray-50)}
.subir-bar input{flex:1;min-width:0;height:44px;border:none;background:none;color:var(--ink);font-family:var(--font-body);outline:none}
.subir-bar input::placeholder{color:var(--gray-600)}
.subir-bar:focus-within{border-color:var(--red)}
.subir-otra.primera{flex:1;flex-direction:row;min-height:56px;font-size:14px}
.bar-lista{max-height:216px;overflow-y:auto;margin-top:6px;border:1px solid var(--border-strong);border-radius:var(--radius);background:var(--paper)}
.bar-lista button{display:flex;align-items:baseline;justify-content:space-between;gap:10px;width:100%;min-height:44px;padding:11px 14px;background:none;border:none;border-bottom:1px solid var(--border);font-family:var(--font-body);font-size:14px;color:var(--ink);text-align:left;cursor:pointer}
.bar-lista button::after{content:none}
.bar-lista button b{overflow-wrap:anywhere}
.bar-lista small{flex-shrink:0;font-size:12px;color:var(--gray-600)}
.bar-lista p{padding:11px 14px;font-size:13px;color:var(--gray-600)}
.bar-elegido{display:flex;align-items:center;gap:10px;margin-bottom:14px;padding:10px 12px;border:1px solid var(--border-strong);border-radius:var(--radius);background:var(--gray-50);color:var(--gray-600);font-size:14px}
.bar-elegido b{color:var(--ink);overflow-wrap:anywhere}
.bar-elegido small{display:block;font-size:12px;margin-top:2px}
.bar-nuevo{margin-left:8px;padding:2px 8px;border-radius:10px;background:var(--red-light);color:var(--red-dark);font-size:11px;font-weight:700;white-space:nowrap}
.bar-aqui{display:block;margin-top:4px;padding:0;background:none;border:none;font-family:var(--font-body);font-size:13px;font-weight:600;color:var(--red-dark);text-decoration:underline;cursor:pointer}
.bar-quitar{background:none;border:none;padding:6px;color:var(--gray-400);cursor:pointer}
.subir-privado{margin-top:10px;text-align:center;font-size:12px;color:var(--gray-600);line-height:1.4;overflow-wrap:break-word}
.ver-fuera{display:block;width:calc(100% - 24px);min-height:44px;margin:4px 12px 12px;padding:10px 14px;border:1px solid var(--border-strong);border-radius:var(--radius);background:none;color:var(--ink);font-family:var(--font-body);font-size:13px;font-weight:600;overflow-wrap:break-word;cursor:pointer}
.empty-state{padding:40px 20px;text-align:center;color:var(--gray-400);font-size:14px}
.empty-state .emoji{font-size:36px;margin-bottom:10px}
.empty-state .title{font-family:var(--font-display);font-weight:700;margin-bottom:6px;color:var(--ink)}
`;

const COLORS = ["var(--red)","var(--amber)","var(--green)","var(--purple)","var(--gray-600)"];

function initials(name) {
  if (!name) return "?";
  return name.split(" ").slice(0,2).map(w=>w[0]).join("").toUpperCase();
}

function Avatar({profile,size=30,bgIdx=0,onClick}) {
  const bg = COLORS[bgIdx%COLORS.length];
  const s = {width:size,height:size,borderRadius:"50%",background:bg,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"var(--font-display)",fontSize:size*0.33,fontWeight:800,color:"white",flexShrink:0,overflow:"hidden",cursor:onClick?"pointer":undefined};
  const extra = onClick ? {onClick, role:"button", tabIndex:0, "aria-label":`Ver perfil de ${profile?.display_name||"alguien"}`, onKeyDown:e=>{if(e.key==="Enter")onClick()}} : {};
  if(profile?.avatar_url) return <div style={s} {...extra}><Foto mini src={profile.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/></div>;
  return <div style={s} {...extra}>{initials(profile?.display_name)}</div>;
}

function SkelBares({n=4}) {
  return Array.from({length:n}).map((_,i)=>(
    <div key={i} className="bar-card" style={{cursor:"default"}} aria-hidden="true">
      <div className="card-main">
        <div className="skel" style={{width:22,height:22}}/>
        <div className="skel" style={{width:50,height:50,borderRadius:10}}/>
        <div style={{flex:1,display:"flex",flexDirection:"column",gap:6}}>
          <div className="skel" style={{width:"60%",height:13}}/>
          <div className="skel" style={{width:"35%",height:10}}/>
        </div>
        <div className="skel" style={{width:34,height:24}}/>
      </div>
    </div>
  ));
}

function SkelFeed({n=2}) {
  return Array.from({length:n}).map((_,i)=>(
    <div key={i} className="feed-card" aria-hidden="true" style={{padding:14,display:"flex",flexDirection:"column",gap:10}}>
      <div style={{display:"flex",gap:9,alignItems:"center"}}>
        <div className="skel" style={{width:30,height:30,borderRadius:"50%"}}/>
        <div className="skel" style={{width:"40%",height:12}}/>
      </div>
      <div className="skel" style={{width:"100%",height:12}}/>
      <div className="skel" style={{width:"75%",height:12}}/>
    </div>
  ));
}

// La nota que le ha puesto esta persona, no la media del grupo
function MiNota({bar,userId}) {
  const r = (bar.resenas||[]).filter(x=>x.user_id===userId&&x.score!=null).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];
  return <div className="with-chip">{r?`Tu nota: ${Number(r.score).toFixed(1).replace(".",",")}`:"Sin puntuar"}</div>;
}

const ORDENES = [
  {id:"score",filtro:"score",icono:"estrella",nombre:"Mejor valorados"},
  {id:"cerveza",filtro:"precio",bebida:"cerveza",icono:"cerveza",nombre:"Cerveza barata"},
  {id:"vermut",filtro:"precio",bebida:"vermut",icono:"vermut",nombre:"Vermut barato"},
  {id:"visitas",filtro:"visitas",icono:"pin",nombre:"Más visitados"},
];

const nota1 = n => n?Number(n).toFixed(1).replace(".",","):"—";

const SkelFotos = () => (
  <div className="foto-card" aria-hidden="true">
    <div className="foto-cabecera"><div className="skel" style={{width:36,height:36,borderRadius:"50%"}}/><div className="skel" style={{width:"38%",height:13}}/></div>
    <div className="skel" style={{aspectRatio:1,margin:"0 10px 10px",borderRadius:12}}/>
  </div>
);

const Cargando = () => <div style={{padding:24,textAlign:"center",color:"var(--gray-400)",fontSize:13}}>Cargando…</div>;

export default function App() {
  const {session,profile,loading:authLoading,signInWithGoogle,signOut,recargarPerfil} = useAuth();
  const userId = session?.user?.id;
  const {grupos,grupo,cargando:gruposCargando,error:gruposError,cambiar:cambiarGrupo,crear:crearGrupo,unirse,renombrar,cambiarCiudad,renovarEnlace,expulsar,salir,recargar:recargarGrupos} = useGrupos(userId);
  const invitacion = useInvitacion();
  const centroCiudad = useCentroCiudad(profile?.ciudad||grupo?.ciudad);
  const centroGrupo = useCentroCiudad(grupo?.ciudad); // el ranking es de la ciudad del grupo, no de la de cada uno
  const [fueraDe,setFueraDe] = useState(null); // grupo en el que se han desplegado los bares de fuera de su ciudad
  const [showGrupos,setShowGrupos] = useState(false);
  const [doble,setDoble] = useState(false); // el minijuego escondido
  const toquesLogo = useRef([]);
  const [showAjustes,setShowAjustes] = useState(false);
  const [pedirAvisos,setPedirAvisos] = useState(null); // null | cómo están los avisos en este móvil
  const [novedades,setNovedades] = useState(null); // null = según el perfil, true = abiertas a mano, false = cerradas
  const {bares,loading:baresLoading,fallo:falloBares,addBar,toggleFav,addCheckin,quitarCheckin,uploadImage,refetch} = useBares(userId,grupo);
  const {feed,loading:feedLoading,fallo:falloFeed,hayMas:hayMasFeed,cargarMas:masFeed,toggleLike,postComment,deleteComment,toggleReaccion,addEmojiComment,refetch:refetchFeed} = useFeed(userId,grupo);
  const {notifs,unread,markAllRead,marcarLeida,abrirUna} = useNotificaciones(userId);
  const {historias,addHistorias,refetch:refetchHistorias} = useHistorias(userId,grupo);
  const {posts,loading:postsLoading,fallo:falloPosts,hayMas:hayMasPosts,cargarMas:masPosts,alcanzar,publicarFotos,deletePost,quitarEtiqueta,cambiarEtiquetas,reaccionar,addComment:addPostComment,deleteComment:deletePostComment,refetch:refetchPosts} = usePosts(userId,grupo);

  const [tab,setTab] = useState(()=>pestanaInicial().tab); // ranking | mapa | feed | perfil
  const [rankMode,setRankMode] = useState("global");
  const [filtroElegido,setRankFilter] = useState(null); // score | precio | visitas; null = el de ese día
  const [bebidaPrecio,setBebidaPrecio] = useState("cerveza"); // cerveza | vermut
  const [showAdd,setShowAdd] = useState(false);
  const [pendingCoords,setPendingCoords] = useState(null);
  const [debatePost,setDebatePost] = useState(null);
  const [commentInputs,setCommentInputs] = useState({});
  const [localCheckins,setLocalCheckins] = useState({});
  const [selectedBar,setSelectedBar] = useState(null);
  const [showEditPerfil,setShowEditPerfil] = useState(false);
  const [perfilVer,setPerfilVer] = useState(null);
  const [fotoGrande,setFotoGrande] = useState(null);
  const abrirPerfil = uid => { if(!uid) return; if(uid===userId) salirDe("ficha",()=>{ setPerfilVer(null); setSelectedBar(null); setTab("perfil"); }); else setPerfilVer(uid); };
  const [showNotifs,setShowNotifs] = useState(false);
  const [feedTab,setFeedTab] = useState(()=>pestanaInicial().feedTab); // fotos | resenas

  const [mas,setMas] = useState(false); // el + de abajo, con sus dos opciones a la vista
  const cerrarMas = useCallback(()=>setMas(false),[]);

  // Subir fotos: se abre la galería (o la cámara) del móvil y, al elegir, sale el formulario ya con ellas
  const [subir,setSubir] = useState(null); // null | { archivos, barId, dia }
  const elegirFotos = useRef(null), paraFotos = useRef({});
  const pedirFotos = (opciones={}) => { paraFotos.current = opciones; elegirFotos.current?.click(); };
  const [visor,setVisor] = useState(null); // null | { fotos, i } : fotos a pantalla completa
  const [historiaVista,setHistoriaVista] = useState(null); // null | { uid, i, cola }

  const [contarProblema,setContarProblema] = useState(false);
  const [verProblemas,setVerProblemas] = useState(false);
  const [respuestasDe,setRespuestasDe] = useState(null); // id de la historia cuyas respuestas se leen
  const [llevaLaApp,setLlevaLaApp] = useState(false);
  useEffect(()=>{
    if(!userId) return;
    let vivo=true;
    supabase.from("app_admins").select("user_id").maybeSingle().then(({data})=>{ if(vivo) setLlevaLaApp(!!data); });
    return ()=>{vivo=false};
  },[userId]);
  // Una vez al día, con la app ya abierta y tranquila, se borran los archivos de mis fotos que ya no estén en ningún sitio
  useEffect(()=>{ if(userId){ const t=setTimeout(repasarFotos,20000); return ()=>clearTimeout(t); } },[userId]);
  useEffect(()=>{ anotarPantalla(tab==="feed"?`feed/${feedTab}`:tab); recordarPestana(tab,feedTab); },[tab,feedTab]);

  // Un aviso de un bar: antes de abrir la ficha se recarga, que lo guardado puede no tener aún lo que anuncia
  const [barDeAviso,setBarDeAviso] = useState(null); // null | { id, tab }
  useEffect(()=>{
    if(!barDeAviso||!grupo) return;
    let vivo=true;
    Promise.race([refetch(),new Promise(r=>setTimeout(r,4000))]).catch(()=>null).then(lista=>{
      if(!vivo) return;
      setBarDeAviso(null);
      const bar=(lista||bares).find(b=>b.id===barDeAviso.id);
      if(bar) setSelectedBar({...bar,tabInicial:barDeAviso.tab}); else toast("No se pudo abrir ese bar","error");
    });
    return ()=>{vivo=false};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[barDeAviso,grupo?.id]);

  // Al tocar un aviso del móvil (la función se rellena más abajo, cuando ya hay grupo)
  const alTocarAviso = useRef(null);
  useAvisoTocado(!authLoading&&!!session&&!!grupo&&!gruposCargando,alTocarAviso);

  // Con algo a medio escribir se pregunta antes. «Atrás» ya ha gastado su paso del historial: al repintar, useAtras lo repone
  const [,repintar] = useState(0);
  const cerrarAdd = () => salirDe("bar",()=>{setShowAdd(false);setPendingCoords(null)});
  const cerrarFicha = () => salirDe("ficha",()=>setSelectedBar(null));
  const cerrarSubir = () => salirDe("publicacion",()=>setSubir(null));
  const cerrarEditPerfil = () => salirDe("perfil",()=>setShowEditPerfil(false));
  const atras = cerrar => () => { cerrar(); repintar(n=>n+1); };

  // La invitación que se ha abierto ya no vale: se dice y se olvida (sin grupo aún, lo dice su pantalla)
  const caducada = !!invitacion.codigo&&invitacion.info===false;
  const {quitar:quitarInvitacion} = invitacion;
  const conGrupo = !!session&&!!grupo;
  useEffect(()=>{
    if(!caducada||!conGrupo) return;
    toast("Esa invitación ya no vale. Pide un enlace nuevo","error");
    olvidarInvitacion(); quitarInvitacion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[caducada,conGrupo]);

  // Botón «atrás» del móvil: de la pantalla de abajo a la de arriba
  const novedadesAbiertas = !!grupo && (novedades ?? hayNovedades(profile)) && !(invitacion.codigo&&invitacion.info&&!grupos.some(g=>g.id===invitacion.info.grupo_id));
  useAtras([
    {abierta:!!session&&tab!=="ranking",cerrar:()=>setTab("ranking")},
    {abierta:mas,cerrar:cerrarMas},
    {abierta:doble,cerrar:()=>setDoble(false)},
    {abierta:!!historiaVista,cerrar:()=>setHistoriaVista(null)},
    {abierta:showGrupos,cerrar:()=>setShowGrupos(false)},
    {abierta:showAjustes,cerrar:()=>setShowAjustes(false)},
    {abierta:!!pedirAvisos,cerrar:()=>setPedirAvisos(null)},
    {abierta:showNotifs,cerrar:()=>setShowNotifs(false)},
    {abierta:showAdd,cerrar:atras(cerrarAdd)},
    {abierta:!!selectedBar,cerrar:atras(cerrarFicha)},
    {abierta:!!perfilVer,cerrar:()=>setPerfilVer(null)},
    {abierta:showEditPerfil,cerrar:atras(cerrarEditPerfil)},
    {abierta:!!debatePost,cerrar:()=>setDebatePost(null)},
    {abierta:!!respuestasDe,cerrar:()=>setRespuestasDe(null)},
    {abierta:contarProblema,cerrar:()=>setContarProblema(false)},
    {abierta:verProblemas,cerrar:()=>setVerProblemas(false)},
    {abierta:novedadesAbiertas,cerrar:()=>{ if(hayNovedades(profile)&&userId) marcarVistas(userId); setNovedades(false); }},
    {abierta:!!subir,cerrar:atras(cerrarSubir)},
    {abierta:!!fotoGrande,cerrar:()=>setFotoGrande(null)},
    {abierta:!!visor,cerrar:()=>setVisor(null)},
  ],!authLoading);

  const isViernes = new Date().getDay()===5 && new Date().getHours()>=18;

  // Tres toques seguidos al logo abren el minijuego. El punto crece un poco con cada uno, sin más pistas
  const tocarLogo = e => {
    const t = performance.now(), punto = e.currentTarget.firstElementChild;
    toquesLogo.current = [...toquesLogo.current.filter(x=>t-x<2500),t];
    const n = toquesLogo.current.length;
    punto.style.transform = n===2 ? "scale(1.5)" : "";
    if(n>=3) { toquesLogo.current = []; setMas(false); setDoble(true); }
    else setTimeout(()=>{ if(toquesLogo.current.at(-1)===t) punto.style.transform = ""; },900);
  };

  if(authLoading) return <><style>{CSS}</style><div className="loading-screen">Barrio<span style={{color:"var(--red)"}}>.</span></div></>;
  if(!session) return <LoginPage onLogin={signInWithGoogle} invitacion={invitacion.codigo&&invitacion.info} caducada={caducada}/>;
  if(gruposCargando) return <><style>{CSS}</style><div className="loading-screen" style={{flexDirection:"column",gap:16}}>
    <div>Barrio<span style={{color:"var(--red)"}}>.</span></div>
    {gruposError&&<button onClick={recargarGrupos} style={{background:"var(--red)",color:"white",border:"none",borderRadius:12,padding:"12px 20px",fontSize:14,fontWeight:700,cursor:"pointer"}}>Sin conexión. Reintentar</button>}
  </div></>;

  const borrarCuenta = async () => {
    const ok = await confirmar("¿Borrar tu cuenta?",{boton:"Borrar mi cuenta",detalle:"Se borran tu perfil, tus opiniones y tus fotos. Los bares que añadiste se quedan para el resto, sin tu nombre. No se puede deshacer."});
    if(!ok) return;
    try { await borrarMiCuenta(); toast("Cuenta borrada. Gracias por haber estado en Barrio"); setTimeout(()=>window.location.replace("/"),1200); }
    catch(e) { console.error(e); toast("No se pudo borrar la cuenta. Prueba otra vez o cuéntanoslo","error"); }
  };

  const cerrarInvitacion = () => { olvidarInvitacion(); invitacion.quitar(); };
  const yaDentro = invitacion.info && grupos.some(g=>g.id===invitacion.info.grupo_id);
  // La ciudad que se dice al entrar o al crear el primer grupo es también la del perfil, si aún no tenía
  const guardarCiudad = async ciudad => {
    if(!ciudad||profile?.ciudad) return;
    const {error} = await supabase.from("profiles").update({ciudad}).eq("id",userId);
    if(error) console.error(error); else await recargarPerfil(); // que no impida entrar en el grupo
  };
  const modalInvitacion = invitacion.codigo && invitacion.info && !yaDentro &&
    <InvitacionModal info={invitacion.info} pedirCiudad={!profile?.ciudad} onAceptar={async ciudad=>{await guardarCiudad(ciudad);await unirse(invitacion.codigo);cerrarInvitacion()}} onRechazar={cerrarInvitacion}/>;
  if(!grupo) return <><style>{CSS}</style><div className="app-shell" style={{overflowY:"auto"}}>
    <SinGrupo nombre={profile?.display_name} caducada={caducada} onCrear={async(nombre,ciudad)=>{await guardarCiudad(ciudad);if(caducada) cerrarInvitacion();await crearGrupo(nombre,ciudad)}} onUnirse={invitacion.abrir} onSalir={signOut}/>{modalInvitacion}<UIHost/>
  </div></>;

  const verNovedades = !modalInvitacion && (novedades ?? hayNovedades(profile));
  const cerrarNovedades = () => { if(hayNovedades(profile)) marcarVistas(userId); setNovedades(false); };

  // Los viernes por la noche se empieza por los más baratos, pero se puede cambiar
  const rankFilter = filtroElegido ?? (isViernes && rankMode === "global" ? "precio" : "score");
  const porPrecio = rankFilter === "precio";
  const porNota = rankFilter === "score";
  const enMio = rankMode === "personal"; // ahí solo cuenta mi nota
  const ordenActual = ORDENES.find(o=>o.filtro===rankFilter&&(!o.bebida||o.bebida===bebidaPrecio));

  const sorted = (() => {
    let list = [...bares]
    // «El mío»: los bares que he puntuado y, detrás, los que añadí, visité o tengo en favoritos
    if (enMio) {
      list = list.filter(b => b.miScore != null || b.added_by === userId || b.isFav || b.userVisited || localCheckins[b.id])
    }
    // Sort by filter
    switch(rankFilter) {
      case 'precio': return list.sort(compararPrecio(bebidaPrecio))
      case 'visitas': return list.sort((a,b) => (b.checkinCount||0)-(a.checkinCount||0))
      default: return list.sort(enMio?porMiNota:porValoracion)
    }
  })();

  // Primero los de la ciudad del grupo; los de fuera, a un toque. Sin ciudad (o si no se encuentra) salen todos juntos.
  // Un bar sin ubicación no se esconde: no se sabe si es de fuera
  const esDeFuera = b => !!centroGrupo && b.lat != null && b.lng != null && !enCiudad(centroGrupo,b);
  const deAqui = sorted.filter(b=>!esDeFuera(b)), deFuera = sorted.filter(esDeFuera);
  const verFuera = fueraDe === grupo.id;

  const handleCheckin = async(barId) => {
    if(await addCheckin(barId)) setLocalCheckins(p=>({...p,[barId]:true}));
  };

  const quitarVisita = async bar => {
    if(!(await confirmar(`¿Quitar «Estuve aquí» de ${bar.name.trim()}?`,{boton:"Quitar"}))) return;
    if(await quitarCheckin(bar.id)) setLocalCheckins(p=>({...p,[bar.id]:false}));
  };

  // El campo se vacía al momento; si no se pudo enviar, vuelve lo escrito
  const enviarComentario = async(clave,enviar) => {
    const t = commentInputs[clave]||"";
    if(!t.trim()) return;
    setCommentInputs(p=>({...p,[clave]:""}));
    if(!(await enviar(t))) setCommentInputs(p=>({...p,[clave]:p[clave]||t}));
  };
  const sendComment = resenaId => enviarComentario(resenaId,t=>postComment(resenaId,t));

  // Tras opinar, comentar o editar, la ficha sigue abierta con lo nuevo
  const refrescarFicha = async() => { refetchFeed(); const lista = await refetch(); setSelectedBar(s=>{ const b = s&&lista?.find(x=>x.id===s.id); return b?{...b,tabInicial:s.tabInicial,soloOpinion:s.soloOpinion}:s; }); };
  const abrirBar = (bar,tabInicial="info") => setSelectedBar({...bar,tabInicial});
  // Desde el feed se va directo a «Mi opinión», y al terminar se vuelve al feed
  const editarOpinion = barId => { const bar=bares.find(b=>b.id===barId); if(bar) setSelectedBar({...bar,tabInicial:"opinion",soloOpinion:true}); else toast("No se pudo abrir ese bar","error"); };
  // Un aviso puede ser de otro de tus grupos: se cambia a él antes de abrirlo
  const irAlGrupoDe = async(tabla,id) => {
    if(!id) return;
    const {data} = await supabase.from(tabla).select("grupo_id").eq("id",id).maybeSingle();
    if(data&&data.grupo_id!==grupo.id) cambiarGrupo(data.grupo_id);
  };
  // Baja hasta una tarjeta en cuanto aparece (puede estar cargándose)
  const bajarA = idTarjeta => { let n=0; const ver=()=>{ const el=document.getElementById(idTarjeta); if(el) el.scrollIntoView({behavior:"smooth",block:"center"}); else if(n++<30) setTimeout(ver,200); }; setTimeout(ver,300); };
  const abrirPost = async postId => { if(!posts.some(p=>p.id===postId)) { await alcanzar(postId); await irAlGrupoDe("posts",postId); } refetchPosts(); setTab("feed"); setFeedTab("fotos"); bajarA(`post-${postId}`); };
  // Tras publicar se va al feed del grupo donde ha salido, arriba del todo
  const fotoPublicada = async ({dia,grupoId}) => {
    setSubir(null); setPerfilVer(null);
    if(!hayBorrador("ficha")) setSelectedBar(null); // si dejó una opinión a medias, ahí sigue
    if(!dia&&grupoId!==grupo.id) cambiarGrupo(grupoId);
    setTab("feed"); setFeedTab("fotos"); window.scrollTo({top:0});
    const inicial = await tocaPreguntar(); // si no tiene los avisos activados, ahora es cuando sirven de algo
    if(inicial) setPedirAvisos(inicial); else toast(dia?"Historia publicada ✓":"Publicado ✓");
  };

  // Abre lo que anuncia un aviso, se toque en la campanita o en el móvil
  const abrirAviso = n => {
    setShowNotifs(false);
    if(n.type==="problema") return setVerProblemas(true);
    if(n.historia_respuestas) return setRespuestasDe(n.historia_respuestas.historia_id);
    if(n.type==="new_user"&&n.from_user_id) return abrirPerfil(n.from_user_id);
    if(n.post_id) return abrirPost(n.post_id);
    if(n.bar_id) {
      const otro = !grupo.ids.includes(n.from_user_id)&&grupos.find(g=>g.ids.includes(n.from_user_id));
      if(otro) cambiarGrupo(otro.id);
      setBarDeAviso({id:n.bar_id,tab:{new_photo:"galeria",mention:"debate"}[n.type]||"info"});
    }
  };
  alTocarAviso.current = async id => {
    if(!(await salirDe("ficha",()=>{}))) return;
    // Se quita lo que haya delante, menos los formularios a medias
    [setMas,setShowNotifs,setShowGrupos,setShowAjustes,setVerProblemas].forEach(f=>f(false));
    [setSelectedBar,setPerfilVer,setDebatePost,setRespuestasDe,setFotoGrande,setVisor,setHistoriaVista].forEach(f=>f(null));
    setNovedades(false); // sin darlas por vistas: saldrán la próxima vez
    try {
      const n = await abrirUna(id);
      if(!n) toast("Eso ya no está: puede que se haya cancelado o borrado","error");
      else if(n.type==="new_user") setShowNotifs(true);
      else abrirAviso(n);
    } catch(e) { console.error(e); setShowNotifs(true); }
  };
  const abrirFotosBar = barId => { const bar=bares.find(b=>b.id===barId); if(bar) abrirBar(bar,"galeria"); };

  // De los bares, que traen todas las opiniones: el feed solo tiene las 30 últimas
  const opiniones = bares.flatMap(b=>b.resenas||[]);
  const myPosts = opiniones.filter(f=>f.user_id===userId), conNota = myPosts.filter(f=>f.score!=null);
  const myAvg = conNota.length ? (conNota.reduce((s,f)=>s+f.score,0)/conNota.length).toFixed(1).replace(".",",") : "—";

  const avatar = (perfil,uid,size) => <Avatar profile={perfil} size={size} bgIdx={Math.max(0,grupo.ids.indexOf(uid))} onClick={()=>abrirPerfil(uid)}/>;
  const consejo = <Consejo grupo={grupo} bares={bares} cargando={baresLoading} userId={userId} onAbrirBar={bar=>abrirBar(bar)} onAnadirBar={()=>setShowAdd(true)} onPuntuado={refetch}/>;
  const tarjetaResena = (post,pi) => (
    <div key={`r-${post.id}`} className={`feed-card${post.isHot?" hot":""}`}>
      {post.isHot&&<div className="hot-banner"><Icono n="fuego"/>Opinión caliente en {post.bares?.name}</div>}
      <div className="feed-header">
        <Avatar profile={post.profiles} size={30} bgIdx={pi} onClick={()=>abrirPerfil(post.user_id)}/>
        <div>
          <div className="feed-user-name" style={{cursor:"pointer"}} role="button" tabIndex={0} onClick={()=>abrirPerfil(post.user_id)} onKeyDown={tecla(()=>abrirPerfil(post.user_id))}>{post.profiles?.display_name||"Alguien"}</div>
          <div className="feed-bar-ref"><Icono n="pin"/>{post.bares?.name}</div>
        </div>
        <span className="feed-time">{hace(post.created_at)}</span>
      </div>
      {post.image_url&&<Foto className="feed-img" src={post.image_url} alt="Bar"/>}
      <div className="feed-body">
        {post.review_text&&<div className="feed-text">{post.review_text}</div>}
        {post.score!=null&&<span className="nota-chip">★ {String(post.score).replace(".",",")}/5</span>}
      </div>
      <div className="comments-wrap">
        {(post.comentarios||[]).map((c,ci)=>{
          const rc={};
          (c.reacciones||[]).forEach(r=>{
            if(!rc[r.emoji])rc[r.emoji]={count:0,mine:false};
            rc[r.emoji].count++;
            if(r.user_id===userId)rc[r.emoji].mine=true;
          });
          return (
            <div key={c.id} className="comment-row">
              <Avatar profile={c.profiles} size={24} bgIdx={ci+2} onClick={()=>abrirPerfil(c.user_id)}/>
              <div className="c-body">
                <div className="c-user" style={{cursor:"pointer"}} role="button" tabIndex={0} onClick={()=>abrirPerfil(c.user_id)} onKeyDown={tecla(()=>abrirPerfil(c.user_id))}>{c.profiles?.display_name||"Alguien"}</div>
                <div className="c-text">{c.text}</div>
                {Object.keys(rc).length>0&&(
                  <div className="c-reactions">
                    {Object.entries(rc).map(([emoji,{count,mine}])=>(
                      <button key={emoji} className={`react-btn${mine?" active":""}`} onClick={()=>toggleReaccion(c.id,emoji)}>
                        {emoji} {count}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {c.user_id===userId&&<button aria-label="Eliminar comentario" onClick={async()=>{ if(await confirmar("¿Eliminar este comentario?")) deleteComment(c.id) }} style={{background:"none",border:"none",color:"var(--gray-400)",cursor:"pointer",fontSize:12,padding:0,flexShrink:0,alignSelf:"flex-start"}}><Icono n="cerrar" size={16} solo/></button>}
            </div>
          );
        })}
        <div className="emoji-quick">
          {["🍺","🤌","😂","🤣","💀"].map(e=>(
            <button key={e} className="emoji-q" onClick={()=>addEmojiComment(post.id,e)}>{e}</button>
          ))}
        </div>
        <div className="add-comment-row">
          <Avatar profile={profile} size={24}/>
          <input value={commentInputs[post.id]||""} onChange={e=>setCommentInputs(p=>({...p,[post.id]:e.target.value}))}
            onKeyDown={e=>e.key==="Enter"&&sendComment(post.id)} placeholder="Añade un comentario..."/>
          <button className="send-btn" aria-label="Enviar comentario" onClick={()=>sendComment(post.id)}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
          </button>
        </div>
      </div>
      <div className="feed-actions-row">
        <button className={`action-btn${post.userLiked?" liked":""}`} onClick={()=>toggleLike(post.id,post.userLiked)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill={post.userLiked?"var(--red)":"none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
          {post.likeCount}
        </button>
        <button className="action-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z"/></svg>
          {(post.comentarios||[]).length}
        </button>
        {post.user_id===userId&&<button className="action-btn editar" aria-label={`Editar mi opinión de ${post.bares?.name||"este bar"}`} onClick={()=>editarOpinion(post.bar_id)}><Icono n="lapiz"/>Editar</button>}
        {post.isHot&&<button className="debate-open-btn" onClick={()=>setDebatePost(post)}><Icono n="debate"/>Debate</button>}
      </div>
    </div>
  );

  const tarjetaBar = (bar,i,fuera=false) => (
    <div key={bar.id} className={`bar-card${bar.isCrown?" crown":""}${bar.isHot?" hot-card":""}`} role="button" tabIndex={0} aria-label={`Abrir ${bar.name}`} onClick={()=>setSelectedBar(bar)} onKeyDown={tecla(()=>setSelectedBar(bar))}>
      <div className="card-main">
        {enMio&&porNota&&bar.miScore==null
          ? <span className="rank-num" aria-hidden="true">–</span>
          : <span className={`rank-num${fuera?"":i===0?" gold":i===1?" silver":i===2?" bronze":""}`}>{i+1}</span>}
        <div className="bar-thumb">{bar.image_url?<Foto mini src={bar.image_url} alt={bar.name}/>:<span>🍺</span>}</div>
        <div className="bar-info">
          <div className="bar-name">{bar.name}{bar.isCrown&&" 👑"}</div>
          {bar.barrio?.trim()&&<div className="bar-meta">{bar.barrio}</div>}
        </div>
        <div className="bar-right">
          <span className="score-num">{nota1(enMio?bar.miScore:bar.avgScore)}</span>
          <span className="score-sub">{enMio?(bar.miScore==null?"sin puntuar":"tu nota"):`${bar.reviewCount} ${bar.reviewCount===1?"voto":"votos"}`}</span>
        </div>
        <button className={`fav-btn${bar.isFav?" on":""}`} aria-pressed={bar.isFav} aria-label={`${bar.isFav?"Quitar de":"Añadir a"} favoritos: ${bar.name}`} onClick={e=>{e.stopPropagation();toggleFav(bar.id,bar.isFav)}}>
          <IconoFavorito activo={bar.isFav}/>
          Favorito
        </button>
      </div>
      <div className="pills-row">
        {bar.isCrown&&<span className="pill pill-crown">👑 predilecto</span>}
        {preciosDe(bar).map(p=><span key={p.campo} className="pill pill-beer"><Icono n={p.icono}/>{p.nombre} {p.texto}</span>)}
        {porPrecio&&bebidaPrecio==="cerveza"&&precioComparable(bar)?.estimado&&<span className="pill pill-est">≈ caña a {formatPrecio(precioComparable(bar).valor)}</span>}
        {porPrecio&&!precioComparable(bar,bebidaPrecio)&&<span className="pill pill-est">Sin precio de {bebidaPrecio}</span>}
        {bar.isHot&&<span className="pill pill-hot">🔥 opinión caliente</span>}
        {(bar.userVisited||localCheckins[bar.id])&&<span className="pill pill-visit">✓ estuve aquí</span>}
      </div>
    </div>
  );

  return (
    <GrupoContext.Provider value={grupo}>
      <style>{CSS}</style>
      <div className={`app-shell${tab==="mapa"?" en-mapa":""}`}>

        <div className="topbar">
          <div className="logo" onClick={tocarLogo}>
            <span className="logo-dot"/>
            Barrio
          </div>
          <button className="grupo-chip" aria-label={`Grupo: ${grupo.nombre}. Cambiar o invitar`} onClick={()=>setShowGrupos(true)}><span>{grupo.nombre}</span> ▾</button>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <button type="button" aria-expanded={showNotifs} aria-label={unread>0?`Avisos, ${unread} sin leer`:"Avisos"} className="campana" onClick={()=>setShowNotifs(p=>!p)}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
              {unread>0 && <span style={{pointerEvents:'none',position:'absolute',top:1,right:3,minWidth:18,height:18,padding:'0 4px',borderRadius:9,background:'var(--red)',color:'white',fontSize:12,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center'}}>{unread}</span>}
            </button>
            <div className="user-chip" role="button" tabIndex={0} aria-label="Mi perfil" onClick={()=>setTab("perfil")} onKeyDown={tecla(()=>setTab("perfil"))}>
              {profile?.avatar_url ? <Foto mini src={profile.avatar_url} alt=""/> : initials(profile?.display_name)}
            </div>
          </div>
        </div>

        <SinConexion/>

        {tab==="ranking" && (
          <div className="section">
            <UltimaFoto posts={posts} userId={userId} onAbrir={abrirPost}/>
            {consejo}
            <DondeVamos bares={bares} delGrupo={bares.filter(b=>!esDeFuera(b))} onVerBar={bar=>abrirBar(bar)}/>

            <div className="rank-header">
              <div className="toggle-wrap" style={{flexShrink:0}}>
                <button className={`toggle-opt${rankMode==="global"?" on":""}`} aria-pressed={rankMode==="global"} onClick={()=>setRankMode("global")}>Global</button>
                <button className={`toggle-opt${rankMode==="personal"?" on":""}`} aria-pressed={rankMode==="personal"} onClick={()=>setRankMode("personal")}>El mío</button>
                <button className={`toggle-opt${rankMode==="stats"?" on":""}`} aria-pressed={rankMode==="stats"} onClick={()=>setRankMode("stats")} aria-label="Estadísticas"><Icono n="estadisticas" solo/></button>
              </div>
              {rankMode!=="stats"&&(
                <label className="orden">
                  <Icono n={ordenActual.icono} solo/><span>{ordenActual.nombre}</span><b aria-hidden="true">▾</b>
                  <select aria-label="Ordenar el ranking" value={ordenActual.id} onChange={e=>{const o=ORDENES.find(x=>x.id===e.target.value);setRankFilter(o.filtro);if(o.bebida)setBebidaPrecio(o.bebida)}}>
                    {ORDENES.map(o=><option key={o.id} value={o.id}>{o.nombre}</option>)}
                  </select>
                </label>
              )}
            </div>

            {isViernes && rankMode==="global" && porPrecio && <div style={{padding:"0 12px 10px"}}><span className="viernes-chip" style={{marginLeft:0}}>Modo Viernes 🍺 los más baratos primero</span></div>}

            {rankMode==="global" && porNota && votosMandan(deAqui) && <div style={{padding:"0 14px 10px",fontSize:12,color:"var(--gray-600)"}}>Cuentan la nota y cuánta gente ha votado</div>}

            {/* Stats panel inside ranking */}
            {rankMode === "stats" && <Suspense fallback={<Cargando/>}><EstadisticasPanel bares={bares}/></Suspense>}

            {baresLoading && rankMode!=="stats" && <SkelBares/>}

            {rankMode !== "stats" && deAqui.map((bar,i)=>tarjetaBar(bar,i))}

            {falloBares&&bares.length===0&&rankMode!=="stats"&&<NoCarga que="los bares" onReintentar={refetch}/>}
            {!baresLoading&&!(falloBares&&bares.length===0)&&deAqui.length===0&&rankMode!=="stats"&&(
              <div className="empty-state">
                <div className="emoji">🍺</div>
                <div className="title">{deFuera.length?`Aún no hay bares ${enMio?"tuyos ":""}en ${grupo.ciudad}`:enMio?"Tu ranking está vacío":"Aún no hay bares"}</div>
                <div>{enMio?"Puntúa un bar y saldrá aquí, con tu nota":"Añade el primero con el + de abajo"}</div>
              </div>
            )}

            {rankMode!=="stats"&&deFuera.length>0&&<>
              <button type="button" className="ver-fuera" aria-expanded={verFuera} onClick={()=>setFueraDe(verFuera?null:grupo.id)}>
                {verFuera?"Ocultar":"Ver"} {deFuera.length===1?"1 bar":`${deFuera.length} bares`} fuera de {grupo.ciudad} <span aria-hidden="true">{verFuera?"▴":"▾"}</span>
              </button>
              {verFuera&&deFuera.map((bar,i)=>tarjetaBar(bar,i,true))}
            </>}
          </div>
        )}

        {tab==="mapa" && (
          <div className="section" style={{display:"flex",flexDirection:"column",overflow:"hidden",minHeight:0,paddingBottom:0}}>
            <Suspense fallback={<Cargando/>}><MapaReal
              bares={bares}
              centro={centroCiudad}
              localCheckins={localCheckins}
              onCheckin={handleCheckin}
              onQuitarCheckin={quitarVisita}
              onToggleFav={toggleFav}
              onBarClick={(bar) => setSelectedBar(bar)}
              onAddBar={(coords) => {
                setPendingCoords(coords);
                setShowAdd(true);
              }}
            /></Suspense>
          </div>
        )}

        {tab==="feed" && (
          <div className="section en-tarjetas">
            <div className="barrio-cuenta">
              <button type="button" onClick={()=>setSubir({archivos:[]})}><Avatar profile={profile} size={32} bgIdx={Math.max(0,grupo.ids.indexOf(userId))}/>¿Qué está pasando en el barrio?</button>
              <button type="button" aria-label="Elegir fotos" onClick={()=>pedirFotos()}><Icono n="camara" size={22} solo/></button>
            </div>

            <HistoriasCarrusel key={grupo.id} grupo={grupo} grupos={grupos} perfil={profile} historias={historias} userId={userId} vista={historiaVista} onVista={setHistoriaVista} onNueva={()=>pedirFotos({dia:true})} onVerRespuestas={setRespuestasDe} onDelete={refetchHistorias}/>

            <div className="feed-pestanas" role="tablist" aria-label="Qué ver">
              {[["fotos","Fotos"],["resenas","Opiniones"]].map(([id,label])=>(
                <button key={id} role="tab" aria-selected={feedTab===id} onClick={()=>setFeedTab(id)}>{label}</button>
              ))}
            </div>

            {/* Las fotos del grupo, la más reciente primero */}
            {feedTab==="fotos" && <>
              {posts.map(post=>(
                <TarjetaFoto key={post.id} post={post} userId={userId} avatar={avatar}
                  puedeBorrar={post.user_id===userId||(grupo.soyAdmin&&!grupo.ids.includes(post.user_id))}
                  onPerfil={abrirPerfil} onBar={abrirFotosBar} onVerFotos={(fotos,n)=>setVisor({fotos,i:n})}
                  onReaccionar={reaccionar} onComentar={addPostComment} onBorrarComentario={deletePostComment} onBorrar={deletePost}
                  onEtiquetas={cambiarEtiquetas} onQuitarme={quitarEtiqueta}/>
              ))}
              {hayMasPosts && <VerMas key={grupo.id} cuantos={posts.length} onMas={masPosts}/>}
              {posts.length===0 && (postsLoading ? <SkelFotos/> : falloPosts ? <NoCarga que="las fotos" onReintentar={refetchPosts}/> : (
                <div className="empty-state">
                  <div className="emoji" style={{color:"var(--gray-400)"}}><Icono n="camara" size={44} solo/></div>
                  <div className="title">Aquí irán vuestras fotos</div>
                  <div style={{marginBottom:18}}>Solo las ve la gente de «{grupo.nombre}»</div>
                  <button className="primary-btn" style={{width:"auto",padding:"12px 22px"}} onClick={()=>pedirFotos()}>Subir la primera</button>
                </div>
              ))}
            </>}

            {feedTab==="resenas" && (
              <div className="feed-wrap">
                {feed.map(tarjetaResena)}
                {hayMasFeed && <VerMas key={grupo.id} cuantos={feed.length} onMas={masFeed}/>}
                {feed.length===0&&(feedLoading ? <SkelFeed/> : falloFeed ? <NoCarga que="las opiniones" onReintentar={refetchFeed}/> : (
                  <div className="empty-state">
                    <div className="emoji" style={{color:"var(--gray-400)"}}><Icono n="vacio" size={40} solo/></div>
                    <div className="title">Aún no hay opiniones</div>
                    <div>Abre un bar del ranking y da tu opinión</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab==="perfil" && (
          <div className="section">
            <div className="profile-hero" style={profile?.color?{background:profile.color}:undefined}>
              <div className="profile-big-avatar" style={profile?.avatar_url?{cursor:"zoom-in"}:undefined} onClick={()=>profile?.avatar_url&&setFotoGrande(profile.avatar_url)}>
                {profile?.avatar_url?<Foto mini src={profile.avatar_url} alt="Tu foto de perfil"/>:initials(profile?.display_name)}
              </div>
              <div className="profile-name-big">{profile?.display_name||session.user.email}</div>
              <div className="profile-city">{profile?.ciudad?`${profile.ciudad} · `:''}desde {new Date(session.user.created_at).getFullYear()}</div>
              {profile?.bio && <div style={{fontSize:13,color:'rgba(253,252,250,0.75)',marginTop:8,padding:'0 16px',lineHeight:1.45}}>{profile.bio}</div>}
              <PerfilExtras perfil={profile}/>
              <div style={{display:'flex',justifyContent:'center',flexWrap:'wrap',gap:8,marginTop:12}}>
                <button onClick={()=>setShowEditPerfil(true)} style={{display:'inline-flex',alignItems:'center',minHeight:36,background:'rgba(255,255,255,0.08)',border:'1px solid rgba(255,255,255,0.28)',color:'var(--on-chrome)',borderRadius:20,padding:'6px 16px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'var(--font-body)'}}><Icono n="lapiz"/>Editar perfil</button>
                <button onClick={()=>setShowAjustes(true)} style={{display:'inline-flex',alignItems:'center',minHeight:36,background:'rgba(255,255,255,0.08)',border:'1px solid rgba(255,255,255,0.28)',color:'var(--on-chrome)',borderRadius:20,padding:'6px 16px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'var(--font-body)'}}><Icono n="ajustes"/>Ajustes</button>
              </div>
              <div className="badge-strip">
                {computeBadges(userId, bares, opiniones, posts).map(b => (
                  <span key={b.id} className="badge" style={{background:'var(--gray-600)',color:'var(--paper)'}}>{b.emoji} {b.label}</span>
                ))}
              </div>
            </div>
            <div className="stats-grid">
              <div className="stat-cell"><div className="stat-num">{myPosts.length}</div><div className="stat-label">Opiniones</div></div>
              <div className="stat-cell"><div className="stat-num">{bares.filter(b=>b.added_by===userId).length}</div><div className="stat-label">Bares añadidos</div></div>
              <div className="stat-cell"><div className="stat-num">{myAvg}</div><div className="stat-label">Nota media</div></div>
            </div>

            <BaresFavoritos titulo="Tus bares favoritos" bares={bares} personaId={userId} onAbrir={setSelectedBar} vacio="Marca tus favoritos en el ranking y saldrán aquí. Tus amigos también los verán en tu perfil."/>

            <AlbumPersona titulo="Tus fotos" posts={posts} personaId={userId} onAbrir={abrirPost}/>

            {/* Mis bares añadidos */}
            {bares.filter(b=>b.added_by===userId).length>0 && (
              <div className="profile-section">
                <div className="section-label">Bares que añadí</div>
                {bares.filter(b=>b.added_by===userId).map(bar=>(
                  <div key={bar.id} className="visit-item" style={{cursor:'pointer'}} role="button" tabIndex={0} onClick={()=>setSelectedBar(bar)} onKeyDown={tecla(()=>setSelectedBar(bar))}>
                    <div className="visit-icon">{bar.isCrown?'👑':'🍺'}</div>
                    <div style={{flex:1}}>
                      <div className="visit-name">{bar.name}</div>
                      {bar.barrio&&<div className="visit-meta">{bar.barrio}</div>}
                    </div>
                    <MiNota bar={bar} userId={userId}/>
                  </div>
                ))}
              </div>
            )}

            <div className="profile-section">
              <div className="section-label">Historial de visitas</div>
              {bares.filter(b=>b.userVisited||localCheckins[b.id]).map(bar=>(
                <div key={bar.id} className="visit-item">
                  <div className="visit-icon">🍺</div>
                  <div>
                    <div className="visit-name">{bar.name}</div>
                    <div className="visit-meta">{bar.barrio}</div>
                  </div>
                  <MiNota bar={bar} userId={userId}/>
                  <button type="button" aria-label={`Quitar la visita a ${bar.name}`} onClick={()=>quitarVisita(bar)} style={{flexShrink:0,background:"none",border:"none",color:"var(--gray-400)",padding:4,cursor:"pointer"}}><Icono n="cerrar" size={16} solo/></button>
                </div>
              ))}
              {bares.filter(b=>b.userVisited||localCheckins[b.id]).length===0&&(
                <div style={{fontSize:13,color:"var(--gray-400)",padding:"12px 0"}}>Aún no has marcado ninguna visita</div>
              )}
            </div>
          </div>
        )}

        <nav className="bottom-nav" aria-label="Secciones">
          {[
            {id:"ranking",label:"Ranking",d:"M3 21v-6h6v6M9 21V6h6v15M15 21v-4h6v4M2 21h20M11 10.5l1.5-1.5v6"},
            {id:"mapa",label:"Mapa",d:"M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13V7m0 13l6-3m-6-10l6-3m0 16l4.553-2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 9m0 8V9"},
            null,
            {id:"feed",label:"Feed",d:"M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1M19 20a2 2 0 002-2V8a2 2 0 00-2-2h-5M8 12h3m-3 4h8M8 8h1"},
            {id:"perfil",label:"Perfil",d:"M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"},
          ].map(n=>n ? (
            <button key={n.id} className={`nav-item${tab===n.id?" active":""}`} aria-current={tab===n.id?"page":undefined} onClick={()=>{ setMas(false); if(tab===n.id) window.scrollTo({top:0,behavior:"smooth"}); else { setTab(n.id); window.scrollTo({top:0}); } }}>
              <svg viewBox="0 0 24 24"><path d={n.d}/></svg>{n.label}
            </button>
          ) : (
            <button key="mas" className="nav-fab" aria-label={mas?"Cerrar":"Subir foto o añadir un bar"} aria-expanded={mas} onClick={()=>setMas(m=>!m)}>
              <div className="fab-circle"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></div>
            </button>
          ))}
        </nav>
        <input ref={elegirFotos} type="file" accept="image/*" multiple hidden onChange={e=>{ const archivos=[...e.target.files]; e.target.value=""; if(archivos.length) { setMas(false); setSubir({archivos,...paraFotos.current}); } }}/>
        {/* Con «Subir foto» el menú sigue detrás hasta que se eligen: si se cancela, no se pierde nada */}
        {mas&&<MenuMas onFoto={()=>pedirFotos()} onBar={()=>{setMas(false);setShowAdd(true)}} onClose={cerrarMas}/>}

        {showGrupos&&<GruposModal ciudad={profile?.ciudad} grupos={grupos} grupo={grupo} userId={userId} onCambiar={cambiarGrupo} onCrear={async(nombre,ciudad)=>{await guardarCiudad(ciudad);await crearGrupo(nombre,ciudad)}} onUnirse={unirse} onRenombrar={renombrar} onCambiarCiudad={cambiarCiudad} onRenovarEnlace={renovarEnlace} onExpulsar={expulsar} onSalir={salir} onRecargar={recargarGrupos} onOpenProfile={abrirPerfil} onClose={()=>setShowGrupos(false)}/>}
        {modalInvitacion}
        {pedirAvisos&&<PedirAvisos userId={userId} inicial={pedirAvisos} onClose={()=>setPedirAvisos(null)}/>}
        {showAjustes&&<Suspense fallback={null}><Ajustes userId={userId} correo={session.user.email} onProblema={()=>setContarProblema(true)} onVerProblemas={llevaLaApp?()=>{setShowAjustes(false);setVerProblemas(true)}:null} onNovedades={conocioLoAnterior(profile)?()=>{setShowAjustes(false);setNovedades(true)}:null} onSalir={()=>{setShowAjustes(false);signOut()}} onBorrarCuenta={borrarCuenta} onClose={()=>setShowAjustes(false)}/></Suspense>}
        {contarProblema&&<ProblemaModal onClose={()=>setContarProblema(false)}/>}
        {respuestasDe&&<RespuestasHistoria historiaId={respuestasDe} onOpenProfile={uid=>{setRespuestasDe(null);abrirPerfil(uid)}} onClose={()=>setRespuestasDe(null)}/>}
        {verNovedades&&<Novedades grupo={grupos[0]} vistas={novedades===true?1:profile?.novedades_vistas??0} onClose={cerrarNovedades}/>}
        <Suspense fallback={null}>
        {showAdd&&<AddBarModal bares={bares} onAbrir={bar=>salirDe("bar",()=>{setShowAdd(false);setPendingCoords(null);abrirBar(bar)})} onAdd={addBar} onClose={cerrarAdd} uploadImage={uploadImage} initialCoords={pendingCoords} centro={centroCiudad||medio(grupoPrincipal(bares.filter(b=>b.lat!=null&&b.lng!=null),3000))}/>}
        {debatePost&&<DebateModal bar={debatePost.bares?.name?.trim()} resenas={feed.filter(x=>x.bar_id===debatePost.bar_id)} onClose={()=>setDebatePost(null)} onComentar={()=>{ const bar=bares.find(b=>b.id===debatePost.bar_id); setDebatePost(null); if(bar) abrirBar(bar,"debate"); }}/>}
        {selectedBar&&<BarDetalleModal key={selectedBar.id} bar={selectedBar} vivo={bares.find(b=>b.id===selectedBar.id)||selectedBar} onToggleFav={toggleFav} onSubirFotos={()=>pedirFotos({barId:selectedBar.id})} onVerFotos={(fotos,i)=>setVisor({fotos,i})} tabInicial={selectedBar.tabInicial} soloOpinion={selectedBar.soloOpinion} userId={userId} profile={profile} onClose={cerrarFicha} onRefresh={refrescarFicha} onBorrado={()=>{refetch();setSelectedBar(null)}} onOpenProfile={abrirPerfil}/>}
        {perfilVer&&<PerfilAmigo personaId={perfilVer} bares={bares} posts={posts} onClose={()=>setPerfilVer(null)} onOpenBar={bar=>salirDe("ficha",()=>{setPerfilVer(null);setSelectedBar(bar)})} onVerPost={id=>salirDe("ficha",()=>{setPerfilVer(null);setSelectedBar(null);abrirPost(id)})}/>}
        {showEditPerfil&&<EditPerfilModal profile={profile} onClose={cerrarEditPerfil} onRefresh={()=>window.location.reload()}/>}
        {verProblemas&&<ProblemasPanel onClose={()=>setVerProblemas(false)}/>}
        {doble&&<TirarDoble grupo={grupo} userId={userId} onClose={()=>setDoble(false)}/>}
        {showNotifs&&<NotifPanel onAjustes={()=>{setShowNotifs(false);setShowAjustes(true)}} notifs={notifs} onClose={()=>setShowNotifs(false)} onMarkRead={()=>{markAllRead();setShowNotifs(false)}} onAbrir={n=>{ if(!n.read) marcarLeida(n.id); abrirAviso(n); }}/>}
        </Suspense>
        {subir&&<SubirFoto archivos={subir.archivos} barInicial={subir.barId} diaInicial={subir.dia} grupo={grupo} grupos={grupos} bares={bares} userId={userId} uploadImage={uploadImage} onCrearBar={b=>addBar({name:b.name,...b.coords},{avisar:false})} onPublicar={publicarFotos} onHistoria={addHistorias} onHecho={fotoPublicada} onClose={cerrarSubir}/>}
        {visor&&<Visor fotos={visor.fotos} inicial={visor.i} onClose={()=>setVisor(null)}/>}
        {fotoGrande&&<FotoAmpliada src={fotoGrande} onClose={()=>setFotoGrande(null)}/>}
        <UIHost/>
      </div>
    </GrupoContext.Provider>
  );
}
