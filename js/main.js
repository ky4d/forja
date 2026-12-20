// Arranque y enrutado por hash.
import { setRender } from './nav.js';
import { render as home } from './views/home.js';
import { render as library } from './views/library.js';
import { renderSessions, renderCircuits } from './views/routines.js';
import { renderWeekly, renderMonthly } from './views/plans.js';
import { render as player, snapshot, restore, activeWorkout } from './views/player.js';
import { render as builder, snapshot as draftSnap, restore as draftRestore } from './views/builder.js';
import { syncCustom } from './logic/custom.js';
import { render as progress } from './views/progress.js';
import { render as goal } from './views/goal.js';
import { render as profile } from './views/profile.js';
import { splash } from './splash.js';
import { initTheme } from './theme.js';

const ROUTES = {
  inicio: home, objetivo: goal, perfil: profile, ejercicios: library, sesiones: renderSessions, circuitos: renderCircuits,
  semanal: renderWeekly, mensual: renderMonthly, crear: builder, progreso: progress, entrenar: player,
};

const app = document.getElementById('app');
let cleanup = null;

function go() {
  const name = ROUTES[location.hash.slice(1)] ? location.hash.slice(1) : 'inicio';
  cleanup?.(); cleanup = null;
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + name));
  document.getElementById('navlive').hidden = !activeWorkout() || name === 'entrenar';
  app.innerHTML = '';
  app.onclick = app.oninput = null;
  cleanup = ROUTES[name](app) || null;
  scrollTo(0, 0);
}

setRender(go);
addEventListener('hashchange', go);

function start(data) {
  if (data?.workout) restore(data.workout);
  if (data?.draft) draftRestore(data.draft);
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
