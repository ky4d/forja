// Arranque y enrutado por hash.
import { setRender } from './nav.js';
import { render as home } from './views/home.js';
import { render as library } from './views/library.js';
import { renderSessions, renderCircuits } from './views/routines.js';
import { renderWeekly, renderMonthly } from './views/plans.js';
import { render as player, snapshot, restore, activeWorkout } from './views/player.js';

const ROUTES = {
  inicio: home, ejercicios: library, sesiones: renderSessions, circuitos: renderCircuits,
  semanal: renderWeekly, mensual: renderMonthly, entrenar: player,
};

const app = document.getElementById('app');
let cleanup = null;

function go() {
  const name = ROUTES[location.hash.slice(1)] ? location.hash.slice(1) : 'inicio';
  cleanup?.(); cleanup = null;
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + name));
  document.getElementById('navlive').hidden = !activeWorkout() || name === 'entrenar';
  app.innerHTML = '';
  cleanup = ROUTES[name](app) || null;
  scrollTo(0, 0);
}

setRender(go);
addEventListener('hashchange', go);

function start(data) {
  if (data?.workout) restore(data.workout);
  go();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ workout: snapshot() }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
