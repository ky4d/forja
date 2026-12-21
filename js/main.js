// Arranque y enrutado por hash.
import { setRender } from './nav.js';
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
import { initTheme } from './theme.js';
import { render as rest } from './views/rest.js';
import { render as free, freeActive } from './views/free.js';
import { restState, restActive } from './logic/rest.js';
import { fmtTime } from './util.js';
import { render as achievements } from './views/achievements.js';
import { render as month } from './views/month.js';
import { render as photos } from './views/photos.js';
import { render as plates } from './views/plates.js';
import { render as cardio } from './views/cardio.js';
import { syncAchievements, unseenCount } from './logic/achievements.js';

const ROUTES = {
  inicio: home, objetivo: goal, perfil: profile, ejercicios: library, sesiones: renderSessions, circuitos: renderCircuits,
  semanal: renderWeekly, mensual: renderMonthly, crear: builder, progreso: progress, entrenar: player, descanso: rest, libre: free, logros: achievements, resumen: month, fotos: photos, discos: plates, cardio,
};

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
  const name = ROUTES[location.hash.slice(1)] ? location.hash.slice(1) : 'inicio';
  cleanup?.(); cleanup = null;
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + name));
  document.getElementById('navlive').hidden = !activeWorkout() || name === 'entrenar';
  route = name; restBar(); achBadge();
  document.getElementById('navfree').hidden = !freeActive() || name === 'libre';
  app.innerHTML = '';
  app.onclick = app.oninput = null;
  cleanup = ROUTES[name](app) || null;
  scrollTo(0, 0);
}

// Punto en «Logros» cuando hay medallas nuevas sin ver
function achBadge() {
  const a = document.querySelector('#nav a[href="#logros"]'), n = route === 'logros' ? 0 : unseenCount();
  a?.classList.toggle('newdot', n > 0);
  a?.setAttribute('aria-label', n ? `Logros (${n} ${n === 1 ? 'nuevo' : 'nuevos'})` : 'Logros');
}
document.addEventListener('forja:ach', achBadge);

setRender(go);
addEventListener('hashchange', go);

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
splash();
hot?.snapshot?.(() => ({ workout: snapshot(), draft: draftSnap() }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});

// Modo sin conexión: guarda la app en el dispositivo cuando se abre desde su propia web
// (en sitios donde no se permite, como una vista incrustada, simplemente no se activa).
try {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
  }
} catch {}
