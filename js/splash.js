// Pantalla de bienvenida al abrir la app: logo, una figura entrenando y lo que toca hoy.
// Se ve una vez por apertura (al recargar dentro de la misma sesión no vuelve a salir).
import { EX } from './data/exercises.js';
import { AnimationView, ON_RED } from './anim/view.js';
import { plannedFor } from './logic/workout.js';
import { store } from './logic/store.js';
import { today } from './util.js';

const MIN_MS = 3000; // unos 3 segundos desde que se abre la app

function greeting() {
  const h = new Date().getHours();
  const hi = h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  const name = store.get().profile?.name?.trim();
  return name ? `${hi}, ${name.split(/\s+/)[0]}` : hi;
}

function todayLine() {
  try {
    const p = plannedFor(today());
    if (p.paused) return 'Plan en pausa. ¡A descansar!';
    if (!p.session) return 'Hoy toca descanso';
    return `Hoy: ${p.session.name}${p.optional ? ' (opcional)' : ''}`;
  } catch { return 'Entrena con buena técnica'; }
}

// `mirada` se cumple cuando se sabe si hay versión nueva: hasta entonces no se entra (5 s como mucho)
export function splash(mirada) {
  const el = document.getElementById('splash');
  if (!el) return;
  if (document.documentElement.classList.contains('nosplash')) { el.remove(); return; }
  try { sessionStorage.setItem('forjaSplash', '1'); } catch {}

  el.querySelector('#sphi').textContent = greeting();
  el.querySelector('#spline').textContent = todayLine();
  const view = new AnimationView(el.querySelector('#spcanvas'), EX['sentadilla-barra'], { palette: ON_RED, at: .1, live: true, tone: 'blanco', first: true });

  let done = false;
  const close = () => {
    if (done) return; done = true;
    el.classList.add('out');
    const end = () => { view.destroy(); el.remove(); };
    el.addEventListener('transitionend', end, { once: true });
    setTimeout(end, 600); // por si no llega transitionend
  };
  el.addEventListener('click', close);
  // Tiempo mínimo contado desde que se abrió la app
  const wait = () => Promise.race([mirada, new Promise(f => setTimeout(f, 5000))]).then(() => setTimeout(close, document.getElementById('bajando') ? 300 : Math.max(0, MIN_MS - performance.now()))); // con la pantalla de descarga encima, sobra
  document.readyState === 'complete' ? wait() : addEventListener('load', wait, { once: true });
}
