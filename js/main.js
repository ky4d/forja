// Arranque y enrutado por hash.
import { setRender, navigateNow, landing } from './nav.js';
import { render as home } from './views/home.js';
import { render as library } from './views/library.js';
import { renderSessions, renderCircuits } from './views/routines.js';
import { renderWeekly, renderMonthly } from './views/plans.js';
import { render as player, snapshot, restore, activeWorkout, loadLive } from './views/player.js';
import { render as builder, snapshot as draftSnap, restore as draftRestore } from './views/builder.js';
import { syncCustom } from './logic/custom.js';
import { render as progress } from './views/progress.js';
import { render as goal } from './views/goal.js';
import { render as profile } from './views/profile.js';
import { splash } from './splash.js';
import { espera3D } from './tresd/figura.js';
import { vigilaVersion } from './version.js';
import { initTheme, applyTheme } from './theme.js';
import { render as rest } from './views/rest.js';
import { render as free, freeActive } from './views/free.js';
import { restState, restActive } from './logic/rest.js';
import { fmtTime } from './util.js';
import { render as achievements } from './views/achievements.js';
import { render as month } from './views/month.js';
import { render as photos } from './views/photos.js';
import { render as plates } from './views/plates.js';
import { render as cardio } from './views/cardio.js';
import { render as pain } from './views/pain.js';
import { render as importar } from './views/share.js';
import { render as week } from './views/week.js';
import { render as exercise } from './views/exercise.js';
import { render as formats } from './views/formats.js';
import { render as tests } from './views/tests.js';
import { render as historial } from './views/history.js';
import { render as targets } from './views/targets.js';
import { render as volume } from './views/volume.js';
import { render as year } from './views/year.js';
import { render as buscar, fresh as newSearch } from './views/search.js';
import { render as pausa } from './views/pause.js';
import { render as comparar } from './views/compare.js';
import { render as glosario, initGloss } from './views/gloss.js';
import { render as mas, MORE } from './views/more.js';
import { render as intervalos } from './views/intervals.js';
import { render as casa } from './views/casa.js';
import { render as cuenta } from './views/cuenta.js';
import { arrancaCuenta } from './cuenta/sync.js';
import { slidePill, enterScreen } from './anim/motion.js';
import { forgetCharts } from './views/charts.js';
import { syncAchievements, unseenCount } from './logic/achievements.js';

const ROUTES = {
  inicio: home, objetivo: goal, perfil: profile, ejercicios: library, sesiones: renderSessions, circuitos: renderCircuits,
  semanal: renderWeekly, mensual: renderMonthly, crear: builder, progreso: progress, entrenar: player, descanso: rest, libre: free, logros: achievements, resumen: month, fotos: photos, discos: plates, cardio, molestias: pain, importar, semana: week, ejercicio: exercise, formatos: formats, tests,
  historial, metas: targets, series: volume, ano: year, buscar, pausa, comparar, glosario, intervalos, mas, casa, cuenta,
};

// Barra inferior: cada pantalla pertenece a una de las cinco pestañas, y algunas pestañas
// tienen subapartados que se muestran arriba como fichas. Lo menos diario de Progreso va en «Más».
const GROUPS = {
  inicio: { routes: ['inicio', 'semana'] },
  ejercicios: { routes: ['ejercicios', 'sesiones', 'circuitos', 'semanal', 'mensual', 'crear', 'importar'],
    sub: [['ejercicios', 'Ejercicios'], ['sesiones', 'Sesiones'], ['circuitos', 'Circuitos'], ['semanal', 'Planes']] }, // «Crear» es un botón en cada lista
  entrenar: { routes: ['entrenar', 'libre', 'descanso', 'discos', 'formatos', 'intervalos', 'casa'], sub: [['entrenar', '‹ Entrenar']] },
  progreso: { routes: ['progreso', 'cardio', 'resumen', 'logros', 'tests', 'ejercicio', 'historial', 'metas', 'series', 'ano', 'comparar', 'mas'],
    sub: [['progreso', 'Resumen'], ['cardio', 'Cardio'], ['historial', 'Historial'], ['mas', 'Más']] },
  perfil: { routes: ['perfil', 'objetivo', 'molestias', 'fotos', 'pausa', 'glosario', 'cuenta'],
    sub: [['perfil', '‹ Yo']] }, // «Yo» es una lista: desde cada apartado se vuelve a ella
};
// Lugar de cada pantalla en la barra, para saber hacia qué lado se mueve la siguiente
function place(name) {
  if (name === 'buscar') return null;
  const tab = tabOf(name), chip = chipOf(name), k = (GROUPS[tab].sub || []).findIndex(([r]) => r === chip);
  return Object.keys(GROUPS).indexOf(tab) * 100 + (k >= 0 ? k * 10 + (chip === name ? 0 : 5) : GROUPS[tab].routes[0] === name ? 0 : 50);
}
const chipOf = name => MORE.includes(name) ? 'mas' : name === 'mensual' ? 'semanal' : name;
const tabOf = r => Object.keys(GROUPS).find(k => GROUPS[k].routes.includes(r)) || 'inicio';

function tabs(name) {
  // El buscador no es de ninguna pestaña: se marca la lupa
  const tab = name === 'buscar' ? '' : tabOf(name), sub = name === tab && GROUPS[tab].sub?.length === 1 ? null : GROUPS[tab]?.sub, chip = chipOf(name), el = document.getElementById('subnav'), nav = document.getElementById('nav');
  const at = n => n.querySelector('[aria-current]')?.getBoundingClientRect(), wasTab = at(nav), wasSub = !el.hidden && el.dataset.tab === tab && at(el);
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === tab));
  document.getElementById('searchbtn').toggleAttribute('aria-current', !tab);
  el.hidden = !sub; el.dataset.tab = tab;
  el.innerHTML = sub ? sub.map(([r, t]) => `<a href="#${r}"${r === chip ? ' aria-current="page"' : ''}>${t}</a>`).join('') : '';
  el.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  slidePill(nav, wasTab); if (sub) slidePill(el, wasSub);
}

const app = document.getElementById('app');
let cleanup = null, route = '';

// Barra «Descanso · 0:42» en las demás pantallas mientras el temporizador cuenta
function restBar() {
  const bar = document.getElementById('navrest'), s = restState();
  bar.hidden = route === 'descanso' || !(restActive() || s.done);
  if (!bar.hidden) bar.textContent = s.done ? '¡Descanso terminado! · Volver al temporizador' : `Descanso · ${fmtTime(s.remaining)}${s.running ? '' : ' (en pausa)'} · Volver`;
  bar.classList.toggle('done', s.done);
}
document.addEventListener('forja:rest', restBar);

function go() {
  // Algunas rutas llevan un dato detrás de «=» (p. ej. #importar=… con una rutina compartida)
  const [rn, ...rest] = location.hash.slice(1).split('='), arg = rest.join('=');
  const name = ROUTES[rn] ? rn : 'inicio';
  cleanup?.(); cleanup = null;
  document.getElementById('navlive').hidden = !activeWorkout() || name === 'entrenar';
  const was = route; route = name; tabs(name); document.documentElement.classList.toggle('hoy', name === 'inicio'); restBar(); achBadge();
  document.getElementById('navfree').hidden = !freeActive() || name === 'libre';
  app.innerHTML = '';
  app.onclick = app.oninput = null;
  forgetCharts();
  cleanup = ROUTES[name](app, arg) || null;
  scrollTo(0, 0);
  landing(app);
  // Al abrir la app no se mueve nada; después, cada pantalla entra desde su lado
  if (was && (was !== name || name === 'entrenar')) { const a = place(was), b = place(name); enterScreen(app, a == null || b == null ? 0 : Math.sign(b - a)); }
}

// Lupa de la cabecera: abre el buscador vacío y con el teclado listo
document.getElementById('searchbtn').addEventListener('click', e => {
  e.preventDefault(); newSearch(); navigateNow('buscar');
  document.getElementById('gq')?.focus({ preventScroll: true });
});

// Punto en «Progreso» y «Más» cuando hay medallas nuevas sin ver
function achBadge() {
  const n = route === 'logros' ? 0 : unseenCount(), txt = n ? ` (${n} ${n === 1 ? 'logro nuevo' : 'logros nuevos'})` : '';
  const a = document.querySelector('#nav a[data-tab="progreso"]'), s = document.querySelector('#subnav a[href="#mas"]');
  a?.classList.toggle('newdot', n > 0);
  a?.setAttribute('aria-label', 'Progreso' + txt);
  s?.classList.toggle('newdot', n > 0);
}
document.addEventListener('forja:ach', achBadge);

setRender(go);
addEventListener('hashchange', go);

// Pantallas donde se está escribiendo algo que aún no se ha guardado
const ESCRIBE = ['crear', 'formatos', 'intervalos', 'tests', 'importar'];
// ¿Se puede parar para actualizar? No con un entreno, un descanso o un formulario a medias
const libre = () => !activeWorkout() && !loadLive() && !freeActive() && !restActive() && !ESCRIBE.includes(route) && !document.querySelector('dialog[open]');

function start(data) {
  const live = data?.workout || loadLive();
  if (live) restore(live);
  if (data?.draft) draftRestore(data.draft);
  try { syncAchievements(); } catch { /* sin logros si algo falla */ }
  go();
}
const hot = window.claude?.hot;
syncCustom();
initTheme();
initGloss();
// Modo sin conexión: guarda la app en el dispositivo cuando se abre desde su propia web y la mantiene al día
// (en sitios donde no se permite, como una vista incrustada, simplemente no se activa).
let mirada = Promise.resolve();
try {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    mirada = vigilaVersion({ libre }).catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
  }
} catch {}
espera3D(splash(mirada));
// Datos que llegan de la cuenta: se repinta la pantalla, salvo que se esté escribiendo en ella
arrancaCuenta({ libre, alCambiar() {
  syncCustom(); applyTheme(); try { syncAchievements(); } catch {}
  if (route && route !== 'cuenta' && !document.activeElement?.matches('input,textarea,select')) { const y = scrollY; go(); scrollTo(0, y); }
} });
hot?.snapshot?.(() => ({ workout: snapshot(), draft: draftSnap() }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
