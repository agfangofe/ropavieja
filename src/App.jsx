import { useEffect, useState, lazy, Suspense } from "react";
import Icono from './components/Icono'
import SinConexion from './components/SinConexion'
import { useAuth } from "./hooks/useAuth";
import { useBares } from "./hooks/useBares";
import { useFeed } from "./hooks/useFeed";
import { useNotificaciones } from "./hooks/useNotificaciones";
import { useHistorias } from "./hooks/useHistorias";
import { usePosts } from "./hooks/usePosts";
import { useQuedadas } from "./hooks/useQuedadas";
import { computeBadges } from "./lib/badges";
import { compararPrecio, formatPrecio, precioComparable, preciosDe } from "./lib/precio";
import LoginPage from "./pages/LoginPage";
import { useAtras } from "./hooks/useAtras";
import { borrarMiCuenta } from "./lib/cuenta";
import { leerTema, guardarTema } from "./lib/tema";
import { tecla } from "./lib/tecla";
const AddBarModal = lazy(() => cargar(() => import("./components/AddBarModal")));
const DebateModal = lazy(() => cargar(() => import("./components/DebateModal")));
const ProblemasPanel = lazy(() => cargar(() => import("./components/ProblemasPanel")));
const MapaReal = lazy(() => cargar(() => import("./components/MapaReal")));
const BarDetalleModal = lazy(() => cargar(() => import("./components/BarDetalleModal")));
const EditPerfilModal = lazy(() => cargar(() => import("./components/EditPerfilModal")));
const PerfilAmigo = lazy(() => cargar(() => import("./components/PerfilAmigo")));
const NotifPanel = lazy(() => cargar(() => import("./components/NotifPanel")));
import HistoriasCarrusel from "./components/HistoriasCarrusel";
import RespuestasHistoria from "./components/RespuestasHistoria";
const NuevoPostModal = lazy(() => cargar(() => import("./components/NuevoPostModal")));
const QuedadasPanel = lazy(() => cargar(() => import("./components/QuedadasPanel")));
const EstadisticasPanel = lazy(() => cargar(() => import("./components/EstadisticasPanel")));
import AvisosBanner from "./components/AvisosBanner";
import InstalarApp from "./components/InstalarApp";
import FotoAmpliada from "./components/FotoAmpliada";
import ConQuien from "./components/ConQuien";
import FotosPost from "./components/FotosPost";
import PerfilExtras from "./components/PerfilExtras";
import { UIHost, confirmar, toast } from "./lib/ui";
import IconoFavorito from "./components/IconoFavorito";
import ProximaQuedada from "./components/ProximaQuedada";
import { cargar } from "./lib/carga";
import { olvidarInvitacion } from "./lib/invitacion";
import { GrupoContext, useGrupos, useInvitacion } from "./hooks/useGrupos";
import GruposModal, { SinGrupo, InvitacionModal, compartirGrupo, invitarPorWhatsApp } from "./components/Grupos";
import Bienvenida from "./components/Bienvenida";
import DondeVamos from "./components/DondeVamos";
import Novedades from "./components/Novedades";
import ProblemaModal from "./components/ProblemaModal";
import { anotarPantalla } from "./lib/problemas";
import { conocioLoAnterior, hayNovedades, marcarVistas } from "./lib/novedades";
import { supabase } from "./lib/supabase";


const CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --red:#D94F3D;--red-light:#F5E8E6;--red-dark:#9C3327;
  --amber:#D4873A;--amber-light:#FDF0E4;
  --green:#3A7D5B;--green-light:#E4F2EB;
  --gray-50:#F7F6F4;--gray-100:#EDEBE7;--gray-200:#D8D4CC;
  --gray-400:#75716A;--gray-600:#5C5852;
  --purple-light:#EEEAF8;--purple:#6B5EA8;
  --ink:#1A1916;--paper:#FDFCFA;
  --chrome:#1A1916;--on-chrome:#FDFCFA;--chrome-soft:#5C5852; /* barras oscuras: no cambian con el tema */
  --border:rgba(26,25,22,0.1);--border-strong:rgba(26,25,22,0.18);
  --radius:12px;--radius-lg:18px;
  --font-brand:"Syne",sans-serif;--font-display:"Instrument Sans",sans-serif;--font-body:"Instrument Sans",sans-serif;
  color-scheme:light;
}
/* Tema oscuro: el del móvil (auto) o el que se elija en el perfil. La cabecera del perfil es oscura en los dos: dentro se usan los colores del tema claro */
@media (prefers-color-scheme:dark){
:root:not([data-tema=claro]){
  --red-light:#3B2420;--red-dark:#F0A090;
  --amber-light:#3A2B1A;
  --green:#6FBF93;--green-light:#1B3226;
  --gray-50:#1C1B18;--gray-100:#2A2925;--gray-200:#3C3A35;
  --gray-400:#A39E95;--gray-600:#C4BFB6;
  --purple-light:#2B2640;--purple:#A99BE0;
  --ink:#F3F0EA;--paper:#131210;
  --border:rgba(243,240,234,0.12);--border-strong:rgba(243,240,234,0.22);
  color-scheme:dark;
}
:root:not([data-tema=claro]) .profile-hero{--red-light:#F5E8E6;--gray-50:#F7F6F4;--gray-100:#EDEBE7;--gray-200:#D8D4CC;--gray-400:#A9A59D;--gray-600:#5C5852;--ink:#1A1916;--paper:#FDFCFA;--border:rgba(26,25,22,0.1);--border-strong:rgba(26,25,22,0.18)}
}
:root[data-tema=oscuro]{
  --red-light:#3B2420;--red-dark:#F0A090;
  --amber-light:#3A2B1A;
  --green:#6FBF93;--green-light:#1B3226;
  --gray-50:#1C1B18;--gray-100:#2A2925;--gray-200:#3C3A35;
  --gray-400:#A39E95;--gray-600:#C4BFB6;
  --purple-light:#2B2640;--purple:#A99BE0;
  --ink:#F3F0EA;--paper:#131210;
  --border:rgba(243,240,234,0.12);--border-strong:rgba(243,240,234,0.22);
  color-scheme:dark;
}
:root[data-tema=oscuro] .profile-hero{--red-light:#F5E8E6;--gray-50:#F7F6F4;--gray-100:#EDEBE7;--gray-200:#D8D4CC;--gray-400:#A9A59D;--gray-600:#5C5852;--ink:#1A1916;--paper:#FDFCFA;--border:rgba(26,25,22,0.1);--border-strong:rgba(26,25,22,0.18)}
body{font-family:var(--font-body);background:var(--gray-50);color:var(--ink);-webkit-font-smoothing:antialiased}
.app-shell{min-height:100vh;display:flex;flex-direction:column;max-width:480px;margin:0 auto;background:var(--paper);position:relative;box-shadow:0 2px 8px rgba(26,25,22,0.1),0 8px 24px rgba(26,25,22,0.07)}
.app-shell.en-mapa{min-height:0;height:100vh;height:100dvh;overflow:hidden}
.topbar{background:var(--chrome);padding:14px 18px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:50}
.logo{font-family:var(--font-brand);font-size:24px;font-weight:800;color:var(--on-chrome);letter-spacing:-0.5px;display:flex;align-items:center;gap:8px}
.logo-dot{width:9px;height:9px;border-radius:50%;background:var(--red);display:inline-block}
.viernes-chip{font-size:12px;font-weight:500;background:var(--amber);color:white;padding:2px 8px;border-radius:20px}
.grupo-chip{display:flex;align-items:center;gap:4px;min-width:0;max-width:44vw;margin:0 auto 0 12px;padding:6px 12px;border-radius:20px;border:none;background:var(--chrome-soft);color:var(--on-chrome);font-family:var(--font-body);font-size:12px;font-weight:600;cursor:pointer}
.grupo-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.user-chip{width:32px;height:32px;border-radius:50%;background:var(--red);display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:12px;font-weight:700;color:white;cursor:pointer;overflow:hidden}
.user-chip img{width:100%;height:100%;object-fit:cover}
.bottom-nav{background:var(--chrome);display:flex;position:sticky;bottom:0;z-index:50}
.nav-item{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 4px 12px;background:none;border:none;cursor:pointer;color:#A9A59D;font-family:var(--font-body);font-size:12px;font-weight:500;transition:color 0.15s}
.nav-item.active{color:var(--on-chrome)}
.nav-item svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nav-fab{flex:1;display:flex;flex-direction:column;align-items:center;padding:4px 4px 12px;background:none;border:none;cursor:pointer}
.fab-circle{width:44px;height:44px;border-radius:50%;background:var(--red);display:flex;align-items:center;justify-content:center;margin-top:-20px;border:3px solid var(--ink)}
.section{flex:1;overflow-y:auto;padding-bottom:8px}
.rank-header{padding:16px 16px 8px;display:flex;align-items:center;justify-content:space-between}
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
.bar-name{font-family:var(--font-display);font-size:16px;font-weight:700;color:var(--ink);display:flex;align-items:center;gap:5px;overflow-wrap:break-word;line-height:1.25}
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
.empty-state{padding:40px 20px;text-align:center;color:var(--gray-400);font-size:14px}
.empty-state .emoji{font-size:36px;margin-bottom:10px}
.empty-state .title{font-family:var(--font-display);font-weight:700;margin-bottom:6px;color:var(--ink)}
`;

const COLORS = ["var(--red)","var(--amber)","var(--green)","var(--purple)","var(--gray-600)"];

function initials(name) {
  if (!name) return "?";
  return name.split(" ").slice(0,2).map(w=>w[0]).join("").toUpperCase();
}

function timeAgo(d) {
  const s = (Date.now()-new Date(d).getTime())/1000;
  if(s<60) return "ahora mismo";
  if(s<3600) return `hace ${Math.floor(s/60)}min`;
  if(s<86400) return `hace ${Math.floor(s/3600)}h`;
  return `hace ${Math.floor(s/86400)} días`;
}

function Avatar({profile,size=30,bgIdx=0,onClick}) {
  const bg = COLORS[bgIdx%COLORS.length];
  const s = {width:size,height:size,borderRadius:"50%",background:bg,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"var(--font-display)",fontSize:size*0.33,fontWeight:800,color:"white",flexShrink:0,overflow:"hidden",cursor:onClick?"pointer":undefined};
  const extra = onClick ? {onClick, role:"button", tabIndex:0, "aria-label":`Ver perfil de ${profile?.display_name||"alguien"}`, onKeyDown:e=>{if(e.key==="Enter")onClick()}} : {};
  if(profile?.avatar_url) return <div style={s} {...extra}><img src={profile.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/></div>;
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

const Cargando = () => <div style={{padding:24,textAlign:"center",color:"var(--gray-400)",fontSize:13}}>Cargando…</div>;

export default function App() {
  const {session,profile,loading:authLoading,signInWithGoogle,signOut} = useAuth();
  const userId = session?.user?.id;
  const {grupos,grupo,cargando:gruposCargando,error:gruposError,cambiar:cambiarGrupo,crear:crearGrupo,unirse,renombrar,renovarEnlace,expulsar,salir,recargar:recargarGrupos} = useGrupos(userId);
  const invitacion = useInvitacion();
  const [showGrupos,setShowGrupos] = useState(false);
  const [tema,setTema] = useState(leerTema);
  const [novedades,setNovedades] = useState(null); // null = según el perfil, true = abiertas a mano, false = cerradas
  const {bares,loading:baresLoading,addBar,toggleFav,addCheckin,uploadImage,refetch} = useBares(userId,grupo);
  const {feed,loading:feedLoading,toggleLike,postComment,toggleReaccion,addEmojiComment} = useFeed(userId,grupo);
  const {notifs,unread,markAllRead} = useNotificaciones(userId);
  const {historias,addHistoria,refetch:refetchHistorias} = useHistorias(userId,grupo);
  const {posts,createPost,deletePost,quitarEtiqueta,cambiarEtiquetas,toggleLike:togglePostLike,addComment:addPostComment,deleteComment:deletePostComment} = usePosts(userId,grupo);
  const {quedadas,createQuedada,toggleAsistencia,deleteQuedada} = useQuedadas(userId,grupo);

  const [tab,setTab] = useState("ranking");
  const [rankMode,setRankMode] = useState("global");
  const [rankFilter,setRankFilter] = useState("score"); // score | precio | visitas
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
  const abrirPerfil = uid => { if(!uid) return; if(uid===userId){ setPerfilVer(null); setSelectedBar(null); setTab("perfil"); } else setPerfilVer(uid); };
  const [showNotifs,setShowNotifs] = useState(false);
  const [showNewPost,setShowNewPost] = useState(false);
  const [feedTab,setFeedTab] = useState("todo"); // todo | resenas | posts | quedadas | stats

  const [quedarEn,setQuedarEn] = useState(null); // null | { bar } : abre el formulario de quedada
  const verQuedadas = () => { setSelectedBar(null); setTab("feed"); setFeedTab("quedadas"); };
  const proponerQuedada = (bar,hoy=false) => { setQuedarEn({bar,hoy}); verQuedadas(); };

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
  useEffect(()=>{ anotarPantalla(tab==="feed"?`feed/${feedTab}`:tab); },[tab,feedTab]);

  // Botón «atrás» del móvil: de la pantalla de abajo a la de arriba
  const novedadesAbiertas = !!grupo && (novedades ?? hayNovedades(profile)) && !(invitacion.codigo&&invitacion.info&&!grupos.some(g=>g.id===invitacion.info.grupo_id));
  useAtras([
    {abierta:!!session&&tab!=="ranking",cerrar:()=>setTab("ranking")},
    {abierta:showGrupos,cerrar:()=>setShowGrupos(false)},
    {abierta:showNotifs,cerrar:()=>setShowNotifs(false)},
    {abierta:showNewPost,cerrar:()=>setShowNewPost(false)},
    {abierta:showAdd,cerrar:()=>{setShowAdd(false);setPendingCoords(null)}},
    {abierta:!!selectedBar,cerrar:()=>setSelectedBar(null)},
    {abierta:!!perfilVer,cerrar:()=>setPerfilVer(null)},
    {abierta:showEditPerfil,cerrar:()=>setShowEditPerfil(false)},
    {abierta:!!debatePost,cerrar:()=>setDebatePost(null)},
    {abierta:!!respuestasDe,cerrar:()=>setRespuestasDe(null)},
    {abierta:contarProblema,cerrar:()=>setContarProblema(false)},
    {abierta:verProblemas,cerrar:()=>setVerProblemas(false)},
    {abierta:novedadesAbiertas,cerrar:()=>{ if(hayNovedades(profile)&&userId) marcarVistas(userId); setNovedades(false); }},
    {abierta:!!fotoGrande,cerrar:()=>setFotoGrande(null)},
  ]);

  const isViernes = new Date().getDay()===5 && new Date().getHours()>=18;

  if(authLoading) return <><style>{CSS}</style><div className="loading-screen">Barrio<span style={{color:"var(--red)"}}>.</span></div></>;
  if(!session) return <LoginPage onLogin={signInWithGoogle} invitacion={invitacion.codigo&&invitacion.info}/>;
  if(gruposCargando) return <><style>{CSS}</style><div className="loading-screen" style={{flexDirection:"column",gap:16}}>
    <div>Barrio<span style={{color:"var(--red)"}}>.</span></div>
    {gruposError&&<button onClick={recargarGrupos} style={{background:"var(--red)",color:"white",border:"none",borderRadius:12,padding:"12px 20px",fontSize:14,fontWeight:700,cursor:"pointer"}}>Sin conexión. Reintentar</button>}
  </div></>;

  const borrarCuenta = async () => {
    const ok = await confirmar("¿Borrar tu cuenta?",{boton:"Borrar mi cuenta",detalle:"Se borran tu perfil, tus opiniones, fotos, posts y quedadas. Los bares que añadiste se quedan para el resto, sin tu nombre. No se puede deshacer."});
    if(!ok) return;
    try { await borrarMiCuenta(); toast("Cuenta borrada. Gracias por haber estado en Barrio"); setTimeout(()=>window.location.replace("/"),1200); }
    catch(e) { console.error(e); toast("No se pudo borrar la cuenta. Prueba otra vez o cuéntanoslo","error"); }
  };

  const cerrarInvitacion = () => { olvidarInvitacion(); invitacion.quitar(); };
  const yaDentro = invitacion.info && grupos.some(g=>g.id===invitacion.info.grupo_id);
  const modalInvitacion = invitacion.codigo && invitacion.info && !yaDentro &&
    <InvitacionModal info={invitacion.info} onAceptar={async()=>{await unirse(invitacion.codigo);cerrarInvitacion()}} onRechazar={cerrarInvitacion}/>;
  if(!grupo) return <><style>{CSS}</style><div className="app-shell" style={{overflowY:"auto"}}>
    <SinGrupo nombre={profile?.display_name} onCrear={crearGrupo} onUnirse={unirse} onSalir={signOut}/>{modalInvitacion}<UIHost/>
  </div></>;

  const verNovedades = !modalInvitacion && (novedades ?? hayNovedades(profile));
  const cerrarNovedades = () => { if(hayNovedades(profile)) marcarVistas(userId); setNovedades(false); };

  const porPrecio = rankFilter === "precio" || (isViernes && rankMode === "global");

  const sorted = (() => {
    let list = [...bares]
    // Personal mode: only bars I added or favorited
    if (rankMode === "personal") {
      list = list.filter(b => b.added_by === userId || b.isFav || b.userVisited || localCheckins[b.id])
    }
    // Viernes: cheapest first
    if (isViernes && rankMode === "global") {
      return list.sort(compararPrecio(bebidaPrecio))
    }
    // Sort by filter
    switch(rankFilter) {
      case 'precio': return list.sort(compararPrecio(bebidaPrecio))
      case 'visitas': return list.sort((a,b) => (b.checkinCount||0)-(a.checkinCount||0))
      default: return list.sort((a,b) => (b.avgScore??0)-(a.avgScore??0))
    }
  })();

  const handleCheckin = async(barId) => {
    await addCheckin(barId);
    setLocalCheckins(p=>({...p,[barId]:true}));
  };

  const sendComment = async(resenaId) => {
    const t = commentInputs[resenaId]||"";
    await postComment(resenaId,t);
    setCommentInputs(p=>({...p,[resenaId]:""}));
  };

  const abrirBar = (bar,tabInicial="info") => setSelectedBar({...bar,tabInicial});
  // Un aviso puede ser de otro de tus grupos: se cambia a él antes de abrirlo
  const irAlGrupoDe = async(tabla,id) => {
    if(!id) return;
    const {data} = await supabase.from(tabla).select("grupo_id").eq("id",id).maybeSingle();
    if(data&&data.grupo_id!==grupo.id) cambiarGrupo(data.grupo_id);
  };
  const abrirPost = async postId => { await irAlGrupoDe("posts",postId); setTab("feed"); setFeedTab("posts"); let n=0; const ver=()=>{ const el=document.getElementById(`post-${postId}`); if(el) el.scrollIntoView({behavior:"smooth",block:"start"}); else if(n++<15) setTimeout(ver,200); }; setTimeout(ver,300); };
  const abrirFotosBar = barId => { const bar=bares.find(b=>b.id===barId); if(bar) abrirBar(bar,"galeria"); };

  const myPosts = feed.filter(f=>f.user_id===userId);
  const myAvg = myPosts.length ? (myPosts.reduce((s,f)=>s+(f.score||0),0)/myPosts.length).toFixed(1).replace(".",",") : "—";

  return (
    <GrupoContext.Provider value={grupo}>
      <style>{CSS}</style>
      <div className={`app-shell${tab==="mapa"?" en-mapa":""}`}>

        <div className="topbar">
          <div className="logo">
            <span className="logo-dot"/>
            Barrio
          </div>
          <button className="grupo-chip" aria-label={`Grupo: ${grupo.nombre}. Cambiar o invitar`} onClick={()=>setShowGrupos(true)}><span>{grupo.nombre}</span> ▾</button>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <div role="button" tabIndex={0} aria-label={unread>0?`Avisos, ${unread} sin leer`:"Avisos"} style={{position:'relative',cursor:'pointer',padding:10,margin:-10}} onClick={()=>setShowNotifs(p=>!p)} onKeyDown={tecla(()=>setShowNotifs(p=>!p))}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
              {unread>0 && <div style={{position:'absolute',top:-6,right:-8,minWidth:18,height:18,padding:'0 4px',borderRadius:9,background:'var(--red)',color:'white',fontSize:12,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center'}}>{unread}</div>}
            </div>
            <div className="user-chip" role="button" tabIndex={0} aria-label="Mi perfil" onClick={()=>setTab("perfil")} onKeyDown={tecla(()=>setTab("perfil"))}>
              {profile?.avatar_url ? <img src={profile.avatar_url} alt=""/> : initials(profile?.display_name)}
            </div>
          </div>
        </div>

        <SinConexion/>
        <InstalarApp/>
        <AvisosBanner userId={userId}/>

        {tab==="ranking" && (
          <div className="section">
            <ProximaQuedada quedadas={quedadas} userId={userId} onAbrir={verQuedadas} onProponer={hoy=>proponerQuedada(null,hoy)} onToggleAsistencia={toggleAsistencia}/>

            {grupo.ids.length<3 && grupo.codigo && (
              <div style={{margin:"12px 12px 0",padding:"14px",background:"var(--red-light)",borderRadius:"var(--radius-lg)"}}>
                <div style={{fontFamily:"var(--font-display)",fontSize:14,fontWeight:700,color:"var(--ink)"}}>{grupo.ids.length===1?`Estás solo en «${grupo.nombre}»`:`Sois ${grupo.ids.length} en «${grupo.nombre}»`}</div>
                <div style={{fontSize:13,color:"var(--gray-600)",margin:"4px 0 10px"}}>Manda el enlace a tus amigos y empezad a puntuar.</div>
                <button className="primary-btn" style={{background:"#1F9D55"}} onClick={()=>invitarPorWhatsApp(grupo)}>Invitar por WhatsApp</button>
                <button className="cancel-lnk" style={{color:"var(--gray-600)",paddingBottom:0}} onClick={()=>compartirGrupo(grupo)}>Otras formas de compartir</button>
              </div>
            )}

            <Bienvenida bares={bares} userId={userId} onAbrir={bar=>abrirBar(bar,"opinion")}/>

            <DondeVamos bares={bares} onVerBar={bar=>abrirBar(bar)} onQuedar={bar=>proponerQuedada(bar,true)}/>

            <div className="rank-header">
              <div className="toggle-wrap">
                <button className={`toggle-opt${rankMode==="global"?" on":""}`} onClick={()=>setRankMode("global")}>Global</button>
                <button className={`toggle-opt${rankMode==="personal"?" on":""}`} onClick={()=>setRankMode("personal")}>El mío</button>
                <button className={`toggle-opt${rankMode==="stats"?" on":""}`} onClick={()=>setRankMode("stats")} aria-label="Estadísticas"><Icono n="estadisticas" solo/></button>
              </div>
            </div>

            {/* Filters */}
            {rankMode !== "stats" && (
              <div style={{display:"flex",gap:6,padding:"0 12px 10px"}}>
                {[["score",<><Icono n="estrella"/>Mejor</>],["precio",<><Icono n="euro"/>Más barato</>],["visitas",<><Icono n="pin"/>Más visitado</>]].map(([id,label])=>(
                  <button key={id} onClick={()=>setRankFilter(id)} style={{flex:"1 1 0",minWidth:0,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",minHeight:36,padding:"6px 8px",border:"1px solid var(--border)",borderRadius:20,fontSize:12,fontWeight:600,cursor:"pointer",background:rankFilter===id?"var(--ink)":"var(--gray-50)",color:rankFilter===id?"var(--paper)":"var(--gray-600)",fontFamily:"var(--font-display)"}}>
                    {label}
                  </button>
                ))}
              </div>
            )}

            {isViernes && rankMode==="global" && <div style={{padding:"0 12px 10px"}}><span className="viernes-chip" style={{marginLeft:0}}>Modo Viernes 🍺 los más baratos primero</span></div>}

            {rankMode !== "stats" && porPrecio && (
              <div style={{padding:"0 12px 10px"}}>
                <div className="toggle-wrap" style={{width:"fit-content"}}>
                  <button className={`toggle-opt${bebidaPrecio==="cerveza"?" on":""}`} onClick={()=>setBebidaPrecio("cerveza")}><Icono n="cerveza"/>Cerveza</button>
                  <button className={`toggle-opt${bebidaPrecio==="vermut"?" on":""}`} onClick={()=>setBebidaPrecio("vermut")}><Icono n="vermut"/>Vermut</button>
                </div>
              </div>
            )}

            {/* Stats panel inside ranking */}
            {rankMode === "stats" && <Suspense fallback={<Cargando/>}><EstadisticasPanel bares={bares} feed={feed} userId={userId} /></Suspense>}

            {baresLoading && rankMode!=="stats" && <SkelBares/>}

            {rankMode !== "stats" && sorted.map((bar,i)=>(
              <div key={bar.id} className={`bar-card${bar.isCrown?" crown":""}${bar.isHot?" hot-card":""}`} role="button" tabIndex={0} aria-label={`Abrir ${bar.name}`} onClick={()=>setSelectedBar(bar)} onKeyDown={tecla(()=>setSelectedBar(bar))}>
                <div className="card-main">
                  <span className={`rank-num${i===0?" gold":i===1?" silver":i===2?" bronze":""}`}>{i+1}</span>
                  <div className="bar-thumb">{bar.image_url?<img src={bar.image_url} alt={bar.name}/>:<span>🍺</span>}</div>
                  <div className="bar-info">
                    <div className="bar-name">{bar.name}{bar.isCrown&&<span>👑</span>}</div>
                    {bar.barrio?.trim()&&<div className="bar-meta">{bar.barrio}</div>}
                  </div>
                  <div className="bar-right">
                    <span className="score-num">{bar.avgScore?bar.avgScore.toFixed(1).replace(".",","):"—"}</span>
                    <span className="score-sub">{bar.reviewCount} {bar.reviewCount===1?"voto":"votos"}</span>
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
            ))}

            {!baresLoading&&sorted.length===0&&rankMode!=="stats"&&(
              <div className="empty-state">
                <div className="emoji">🍺</div>
                <div className="title">{rankMode==="personal"?"Aún no tienes bares propios":"Aún no hay bares"}</div>
                <div>{rankMode==="personal"?"Añade bares o marca favoritos para verlos aquí":"Sé el primero en añadir uno con el botón +"}</div>
              </div>
            )}
          </div>
        )}

        {tab==="mapa" && (
          <div className="section" style={{display:"flex",flexDirection:"column",overflow:"hidden",minHeight:0,paddingBottom:0}}>
            <Suspense fallback={<Cargando/>}><MapaReal
              bares={bares}
              localCheckins={localCheckins}
              onCheckin={handleCheckin}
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
          <div className="section">
            <HistoriasCarrusel key={grupo.id} grupo={grupo} grupos={grupos} onVerRespuestas={setRespuestasDe} historias={historias} userId={userId} onAdd={addHistoria} uploadImage={uploadImage} onDelete={refetchHistorias} />

            {/* Feed sub-tabs */}
            <div style={{display:"flex",gap:3,background:"var(--gray-100)",borderRadius:10,padding:3,margin:"10px 12px 0"}}>
              {[["todo","Todo"],["resenas","Reseñas"],["posts","Posts"],["quedadas","Quedadas"]].map(([id,label])=>(
                <button key={id} onClick={()=>setFeedTab(id)} style={{flex:1,padding:"6px 2px",border:"none",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",background:feedTab===id?"var(--paper)":"none",color:feedTab===id?"var(--ink)":"var(--gray-600)",boxShadow:feedTab===id?"0 1px 3px rgba(0,0,0,0.1)":"none",fontFamily:"var(--font-display)"}}>
                  {label}
                </button>
              ))}
            </div>

            {/* New post button */}
            {(feedTab==="todo"||feedTab==="posts") && (
              <div style={{padding:"10px 12px 0"}}>
                <button onClick={()=>setShowNewPost(true)} style={{width:"100%",padding:"11px 14px",background:"var(--gray-50)",border:"1px solid var(--border)",borderRadius:"var(--radius-lg)",cursor:"pointer",textAlign:"left",color:"var(--gray-400)",fontSize:13,fontFamily:"var(--font-body)",display:"flex",alignItems:"center",gap:10}}>
                  <Avatar profile={profile} size={28} />
                  ¿Qué está pasando en el barrio?
                </button>
              </div>
            )}

            {/* Quedadas tab */}
            {feedTab==="quedadas" && (
              <Suspense fallback={<Cargando/>}><QuedadasPanel proponer={quedarEn} onProponerUsado={()=>setQuedarEn(null)} quedadas={quedadas} userId={userId} bares={bares} onCreateQuedada={createQuedada} onToggleAsistencia={toggleAsistencia} onDeleteQuedada={deleteQuedada} /></Suspense>
            )}

            {/* Stats tab */}
            {feedTab==="stats" && (
              <Suspense fallback={<Cargando/>}><EstadisticasPanel bares={bares} feed={feed} userId={userId} /></Suspense>
            )}

            {/* Free posts */}
            {(feedTab==="todo"||feedTab==="posts") && (
              <div className="feed-wrap">
                {posts.map((post,pi)=>(
                  <div key={post.id} id={`post-${post.id}`} className="feed-card" style={{marginTop:pi===0?8:0}}>
                    <div className="feed-header">
                      <Avatar profile={post.profiles} size={30} bgIdx={pi+10} onClick={()=>abrirPerfil(post.user_id)}/>
                      <div>
                        <div className="feed-user-name" style={{cursor:"pointer"}} role="button" tabIndex={0} onClick={()=>abrirPerfil(post.user_id)} onKeyDown={tecla(()=>abrirPerfil(post.user_id))}>{post.profiles?.display_name||"Alguien"}</div>
                        {post.bar_id
                          ? <div className="feed-bar-ref" style={{cursor:"pointer"}} role="button" tabIndex={0} onClick={()=>abrirFotosBar(post.bar_id)} onKeyDown={tecla(()=>abrirFotosBar(post.bar_id))}><Icono n="pin"/>{post.bares?.name}</div>
                          : <div className="feed-bar-ref"><Icono n="chat"/>Post libre</div>}
                      </div>
                      <span className="feed-time">{timeAgo(post.created_at)}</span>
                      {(post.user_id===userId || (grupo.soyAdmin&&!grupo.ids.includes(post.user_id))) && (
                        <button aria-label="Eliminar post" onClick={async()=>{ if(await confirmar('¿Eliminar este post?', post.bar_fotos?.length ? { detalle: 'Sus fotos se borrarán también de la ficha del bar.' } : undefined)) deletePost(post.id) }} style={{background:"none",border:"none",color:"var(--gray-400)",cursor:"pointer",fontSize:14,padding:0}}><Icono n="cerrar" size={16} solo/></button>
                      )}
                    </div>
                    <ConQuien etiquetas={post.post_etiquetas} userId={userId} esMio={post.user_id===userId} onGuardar={(antes,ahora)=>cambiarEtiquetas(post.id,antes,ahora)} onOpenProfile={abrirPerfil} onQuitarme={async()=>{ if(await confirmar("¿Quitarte de este post?")) quitarEtiqueta(post.id) }}/>
                    {post.image_url&&<img className="feed-img" src={post.image_url} alt=""/>}
                    {post.bar_fotos?.length>0&&<FotosPost fotos={post.bar_fotos} bar={post.bares?.name} onOpenBar={()=>abrirFotosBar(post.bar_id)}/>}
                    {post.text&&<div className="feed-body"><div className="feed-text">{post.text}</div></div>}

                    {/* Post comments */}
                    <div className="comments-wrap">
                      {(post.post_comentarios||[]).map((c,ci)=>(
                        <div key={c.id} className="comment-row">
                          <Avatar profile={c.profiles} size={24} bgIdx={ci+5} onClick={()=>abrirPerfil(c.user_id)}/>
                          <div className="c-body">
                            <div className="c-user" style={{cursor:"pointer"}} role="button" tabIndex={0} onClick={()=>abrirPerfil(c.user_id)} onKeyDown={tecla(()=>abrirPerfil(c.user_id))}>{c.profiles?.display_name||"Alguien"}</div>
                            <div className="c-text">{c.text}</div>
                          </div>
                          {c.user_id===userId&&<button aria-label="Eliminar comentario" onClick={()=>deletePostComment(c.id)} style={{background:"none",border:"none",color:"var(--gray-400)",cursor:"pointer",fontSize:12,padding:0,flexShrink:0}}><Icono n="cerrar" size={16} solo/></button>}
                        </div>
                      ))}
                      <div className="add-comment-row">
                        <Avatar profile={profile} size={24}/>
                        <input
                          value={commentInputs[`post-${post.id}`]||""}
                          onChange={e=>setCommentInputs(p=>({...p,[`post-${post.id}`]:e.target.value}))}
                          onKeyDown={e=>{ if(e.key==="Enter"){ addPostComment(post.id, commentInputs[`post-${post.id}`]||""); setCommentInputs(p=>({...p,[`post-${post.id}`]:""})) }}}
                          placeholder="Comenta..."
                        />
                        <button className="send-btn" onClick={()=>{ addPostComment(post.id, commentInputs[`post-${post.id}`]||""); setCommentInputs(p=>({...p,[`post-${post.id}`]:""})) }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
                        </button>
                      </div>
                    </div>

                    <div className="feed-actions-row">
                      <button className={`action-btn${post.userLiked?" liked":""}`} onClick={()=>togglePostLike(post.id,post.userLiked)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill={post.userLiked?"var(--red)":"none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
                        {post.likeCount}
                      </button>
                      <button className="action-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z"/></svg>
                        {(post.post_comentarios||[]).length}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Reseñas feed */}
            {(feedTab==="todo"||feedTab==="resenas") && (
              <div className="feed-wrap">
                {feedLoading&&<SkelFeed/>}
                {!feedLoading&&feed.length===0&&(
                  <div className="empty-state">
                    <div className="emoji" style={{color:"var(--gray-400)"}}><Icono n="vacio" size={40} solo/></div>
                    <div className="title">El feed está vacío</div>
                    <div>Añade un bar y escribe la primera reseña</div>
                  </div>
                )}
                {feed.map((post,pi)=>(
                  <div key={post.id} className={`feed-card${post.isHot?" hot":""}`}>
                    {post.isHot&&<div className="hot-banner"><Icono n="fuego"/>Opinión caliente en {post.bares?.name}</div>}
                    <div className="feed-header">
                      <Avatar profile={post.profiles} size={30} bgIdx={pi} onClick={()=>abrirPerfil(post.user_id)}/>
                      <div>
                        <div className="feed-user-name" style={{cursor:"pointer"}} role="button" tabIndex={0} onClick={()=>abrirPerfil(post.user_id)} onKeyDown={tecla(()=>abrirPerfil(post.user_id))}>{post.profiles?.display_name||"Alguien"}</div>
                        <div className="feed-bar-ref"><Icono n="pin"/>{post.bares?.name}</div>
                      </div>
                      <span className="feed-time">{timeAgo(post.created_at)}</span>
                    </div>
                    {post.image_url&&<img className="feed-img" src={post.image_url} alt="Bar"/>}
                    <div className="feed-body">
                      <div className="feed-text">{post.review_text||"(Sin reseña)"}</div>
                      {post.score!=null&&<span className="nota-chip">★ {post.score}/5</span>}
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
                        <button className="send-btn" onClick={()=>sendComment(post.id)}>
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
                      {post.isHot&&<button className="debate-open-btn" onClick={()=>setDebatePost(post)}><Icono n="debate"/>Debate</button>}
                    </div>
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
                {profile?.avatar_url?<img src={profile.avatar_url} alt="Tu foto de perfil"/>:initials(profile?.display_name)}
              </div>
              <div className="profile-name-big">{profile?.display_name||session.user.email}</div>
              <div className="profile-city">{profile?.ciudad||'Madrid'} · desde {new Date(session.user.created_at).getFullYear()}</div>
              {profile?.bio && <div style={{fontSize:13,color:'rgba(253,252,250,0.75)',marginTop:8,padding:'0 16px',lineHeight:1.45}}>{profile.bio}</div>}
              <PerfilExtras perfil={profile} bares={bares} onOpenBar={setSelectedBar}/>
              <button onClick={()=>setShowEditPerfil(true)} style={{marginTop:10,background:'none',border:'1px solid rgba(255,255,255,0.2)',color:'var(--gray-400)',borderRadius:20,padding:'4px 14px',fontSize:12,cursor:'pointer',fontFamily:'var(--font-body)'}}>
                <Icono n="lapiz"/>Editar perfil
              </button>
              <div className="badge-strip">
                {computeBadges(userId, bares, feed, posts).map(b => (
                  <span key={b.id} className="badge" style={{background:'var(--gray-600)',color:'var(--paper)'}}>{b.emoji} {b.label}</span>
                ))}
              </div>
            </div>
            <div className="stats-grid">
              <div className="stat-cell"><div className="stat-num">{myPosts.length}</div><div className="stat-label">Reseñas</div></div>
              <div className="stat-cell"><div className="stat-num">{bares.filter(b=>b.added_by===userId).length}</div><div className="stat-label">Bares añadidos</div></div>
              <div className="stat-cell"><div className="stat-num">{myAvg}</div><div className="stat-label">Nota media</div></div>
            </div>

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
                </div>
              ))}
              {bares.filter(b=>b.userVisited||localCheckins[b.id]).length===0&&(
                <div style={{fontSize:13,color:"var(--gray-400)",padding:"12px 0"}}>Aún no has marcado ninguna visita</div>
              )}
            </div>
            <AvisosBanner userId={userId} variante="perfil"/>
            <div style={{margin:"24px 12px 0"}}>
              <div style={{fontSize:12,fontWeight:700,color:"var(--gray-400)",textTransform:"uppercase",letterSpacing:".06em",marginBottom:8}}>Apariencia</div>
              <div role="radiogroup" aria-label="Apariencia" style={{display:"flex",gap:4,background:"var(--gray-100)",borderRadius:12,padding:4}}>
                {[["auto","Automático"],["claro","Claro"],["oscuro","Oscuro"]].map(([v,t])=>(
                  <button key={v} role="radio" aria-checked={tema===v} onClick={()=>{setTema(v);guardarTema(v)}} style={{flex:1,minHeight:40,border:"none",borderRadius:9,cursor:"pointer",fontFamily:"inherit",fontSize:13,fontWeight:700,background:tema===v?"var(--paper)":"transparent",color:tema===v?"var(--ink)":"var(--gray-600)"}}>{t}</button>
                ))}
              </div>
            </div>
            <button onClick={()=>setContarProblema(true)} style={{display:"block",width:"calc(100% - 24px)",margin:"12px 12px 0",padding:"13px 14px",textAlign:"left",background:"var(--paper)",border:"1px solid var(--border-strong)",borderRadius:"var(--radius-lg)",fontFamily:"var(--font-body)",fontSize:14,fontWeight:600,color:"var(--ink)",cursor:"pointer"}}><Icono n="ayuda"/>¿Algo no va bien? Cuéntanoslo</button>
            {llevaLaApp&&<button className="signout-btn" style={{marginBottom:0,color:"var(--gray-600)"}} onClick={()=>setVerProblemas(true)}>Ver problemas avisados</button>}
            {conocioLoAnterior(profile)&&<button className="signout-btn" style={{marginBottom:0}} onClick={()=>setNovedades(true)}>Ver novedades</button>}
            <button className="signout-btn" onClick={signOut}>Cerrar sesión</button>
            <div style={{display:"flex",justifyContent:"center",gap:18,flexWrap:"wrap",margin:"4px 12px 24px"}}>
              <a href="/privacidad.html" target="_blank" rel="noopener noreferrer" style={{fontSize:12,color:"var(--gray-400)",padding:"8px 0"}}>Política de privacidad</a>
              <button className="signout-btn" style={{margin:0,padding:"8px 0"}} onClick={borrarCuenta}>Borrar mi cuenta</button>
            </div>
          </div>
        )}

        <div className="bottom-nav">
          {[
            {id:"ranking",label:"Ranking",d:"M3 21v-6h6v6M9 21V6h6v15M15 21v-4h6v4M2 21h20M11 10.5l1.5-1.5v6"},
            {id:"mapa",label:"Mapa",d:"M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13V7m0 13l6-3m-6-10l6-3m0 16l4.553-2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 9m0 8V9"},
          ].map(n=>(
            <button key={n.id} className={`nav-item${tab===n.id?" active":""}`} onClick={()=>setTab(n.id)}>
              <svg viewBox="0 0 24 24"><path d={n.d}/></svg>{n.label}
            </button>
          ))}
          <button className="nav-fab" onClick={()=>setShowAdd(true)}>
            <div className="fab-circle">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>
            </div>
          </button>
          {[
            {id:"feed",label:"Feed",d:"M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1M19 20a2 2 0 002-2V8a2 2 0 00-2-2h-5M8 12h3m-3 4h8M8 8h1"},
            {id:"perfil",label:"Perfil",d:"M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"},
          ].map(n=>(
            <button key={n.id} className={`nav-item${tab===n.id?" active":""}`} onClick={()=>setTab(n.id)}>
              <svg viewBox="0 0 24 24"><path d={n.d}/></svg>{n.label}
            </button>
          ))}
        </div>

        {showGrupos&&<GruposModal grupos={grupos} grupo={grupo} userId={userId} onCambiar={cambiarGrupo} onCrear={crearGrupo} onUnirse={unirse} onRenombrar={renombrar} onRenovarEnlace={renovarEnlace} onExpulsar={expulsar} onSalir={salir} onRecargar={recargarGrupos} onOpenProfile={abrirPerfil} onClose={()=>setShowGrupos(false)}/>}
        {modalInvitacion}
        {contarProblema&&<ProblemaModal onClose={()=>setContarProblema(false)}/>}
        {respuestasDe&&<RespuestasHistoria historiaId={respuestasDe} onOpenProfile={uid=>{setRespuestasDe(null);abrirPerfil(uid)}} onClose={()=>setRespuestasDe(null)}/>}
        {verNovedades&&<Novedades grupo={grupos[0]} vistas={profile?.novedades_vistas??0} onClose={cerrarNovedades} onVerMapa={()=>{cerrarNovedades();setTab("mapa")}}/>}
        <Suspense fallback={null}>
        {showAdd&&<AddBarModal onAdd={addBar} onClose={()=>{setShowAdd(false);setPendingCoords(null)}} uploadImage={uploadImage} initialCoords={pendingCoords}/>}
        {debatePost&&<DebateModal post={debatePost} onClose={()=>setDebatePost(null)}/>}
        {selectedBar&&<BarDetalleModal bar={selectedBar} esFav={!!bares.find(b=>b.id===selectedBar.id)?.isFav} onToggleFav={toggleFav} onQuedar={proponerQuedada} tabInicial={selectedBar.tabInicial} userId={userId} profile={profile} allProfiles={bares.flatMap(b=>b.resenas||[]).map(r=>r.profiles).filter(Boolean)} uploadImage={uploadImage} onClose={()=>setSelectedBar(null)} onRefresh={()=>{refetch();setSelectedBar(null)}} onOpenProfile={abrirPerfil}/>}
        {perfilVer&&<PerfilAmigo personaId={perfilVer} bares={bares} posts={posts} onClose={()=>setPerfilVer(null)} onOpenBar={bar=>{setPerfilVer(null);setSelectedBar(bar)}}/>}
        {showEditPerfil&&<EditPerfilModal profile={profile} bares={bares} onClose={()=>setShowEditPerfil(false)} onRefresh={()=>window.location.reload()}/>}
        {verProblemas&&<ProblemasPanel onClose={()=>setVerProblemas(false)}/>}
        {showNotifs&&<NotifPanel onRespuestaClick={id=>{setShowNotifs(false);setRespuestasDe(id)}} onProblemaClick={()=>{setShowNotifs(false);setVerProblemas(true)}} onQuedadaClick={async id=>{setShowNotifs(false);await irAlGrupoDe("quedadas",id);verQuedadas()}} notifs={notifs} bares={bares} onClose={()=>setShowNotifs(false)} onMarkRead={()=>{markAllRead();setShowNotifs(false)}} onPostClick={id=>{setShowNotifs(false);abrirPost(id)}} onBarClick={(bar,tabInicial)=>{setShowNotifs(false);abrirBar(bar,tabInicial)}}/>}
        {showNewPost&&<NuevoPostModal userId={userId} onPost={createPost} onClose={()=>setShowNewPost(false)} uploadImage={uploadImage}/>}
        </Suspense>
        {fotoGrande&&<FotoAmpliada src={fotoGrande} onClose={()=>setFotoGrande(null)}/>}
        <UIHost/>
      </div>
    </GrupoContext.Provider>
  );
}
