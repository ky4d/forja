// Pantalla de bienvenida al abrir la app: la palabra Forja se calienta como el hierro, suben chispas,
// la figura hace el primer ejercicio del día y debajo se lee lo que toca hoy.
// Se ve una vez por apertura (al recargar dentro de la misma sesión no vuelve a salir).
import { EX } from './data/exercises.js';
import { AnimationView, reducedMotion } from './anim/view.js';
import { plannedFor, mainOf, exercisesOf, buildSteps, totalSecs } from './logic/workout.js';
import { todaySession } from './logic/short.js';
import { store } from './logic/store.js';
import { today, fmtMin } from './util.js';

const MIN_MS = 3000; // unos 3 segundos desde que se abre la app

function greeting() {
  const h = new Date().getHours();
  const hi = h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  const name = store.get().profile?.name?.trim();
  return name ? `${hi}, ${name.split(/\s+/)[0]}` : hi;
}

// Ejercicios de pie que llenan bien la portada; si hoy no hay ninguno, sale la sentadilla
const LUCEN = ['sentadilla-barra', 'peso-muerto', 'press-militar', 'dominadas', 'remo-barra', 'curl-biceps', 'elevaciones-laterales', 'sentadilla-goblet', 'sentadilla-sumo', 'kettlebell-swing', 'curl-martillo', 'elevaciones-frontales', 'zancada-mancuernas', 'peso-muerto-rumano', 'sentadilla', 'zancada'];

// Lo que toca hoy: título, línea de debajo y ejercicio de la figura
function hoy() {
  try {
    const p = plannedFor(today());
    if (p.paused) return { t: 'En pausa', l: 'Tu plan te espera a la vuelta', ex: 'circulos-brazos' };
    if (!p.session) return { t: 'Hoy, descanso', l: 'Recuperar también es entrenar', ex: 'circulos-brazos' };
    const { session, mod, secs } = todaySession(p), ids = mainOf(session), n = exercisesOf(session).length;
    return { t: session.name, l: `${fmtMin(secs ?? totalSecs(buildSteps(session, mod)))}, ${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}${p.optional ? ', opcional' : ''}`, ex: ids.find(i => LUCEN.includes(i)) };
  } catch { return { t: 'A entrenar', l: 'Con buena técnica' }; }
}

// Chispas que suben desde abajo, como al golpear el hierro
function chispas(c) {
  if (reducedMotion) return () => {};
  const x = c.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), W = c.width = c.clientWidth * d, H = c.height = c.clientHeight * d, azar = (a, b) => a + Math.random() * (b - a);
  const nace = y => ({ x: azar(.05, .95) * W, y: y ?? H * azar(.72, 1), vx: azar(-14, 14) * d, vy: -azar(50, 190) * d, r: azar(.6, 1.9) * d, t: 0, dura: azar(1.2, 3), f: azar(0, 6) });
  const P = Array.from({ length: 46 }, () => ({ ...nace(H * azar(.3, 1)), t: azar(0, 1) })); let raf = 0, antes = performance.now();
  const pinta = ya => {
    const dt = Math.min(.05, (ya - antes) / 1000); antes = ya; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    P.forEach((p, i) => {
      p.t += dt; if (p.t > p.dura || p.y < -10) { P[i] = nace(); return; }
      p.x += (p.vx + Math.sin(p.t * 3 + p.f) * 16 * d) * dt; p.y += p.vy * dt; p.vy *= 1 - .25 * dt; const v = 1 - p.t / p.dura;
      x.strokeStyle = `rgba(255,${Math.round(70 + 130 * v)},${Math.round(20 + 70 * v)},${(Math.min(1, p.t * 5) * v).toFixed(2)})`; x.lineWidth = p.r * 2; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .03, p.y - p.vy * .045); x.stroke();
    });
    raf = requestAnimationFrame(pinta);
  };
  raf = requestAnimationFrame(pinta); return () => cancelAnimationFrame(raf);
}

// `mirada` se cumple cuando se sabe si hay versión nueva: hasta entonces no se entra (5 s como mucho)
export function splash(mirada) {
  const el = document.getElementById('splash');
  if (!el) return;
  if (document.documentElement.classList.contains('nosplash')) { el.remove(); return; }
  try { sessionStorage.setItem('forjaSplash', '1'); } catch {}

  const h = hoy(), q = i => el.querySelector(i);
  q('#sphola').textContent = greeting(); q('#sphi').textContent = h.t; q('#spline').textContent = h.l;
  const view = new AnimationView(q('#spcanvas'), EX[h.ex] || EX['sentadilla-barra'], { at: .1, live: true, first: true, crop: true }), apaga = chispas(q('#spchispas'));

  let done = false;
  const close = () => {
    if (done) return; done = true;
    el.classList.add('out');
    const end = () => { apaga(); view.destroy(); el.remove(); };
    el.addEventListener('transitionend', e => { if (e.target === el) end(); });
    setTimeout(end, 600); // por si no llega transitionend
  };
  el.addEventListener('click', close);
  // Tiempo mínimo contado desde que se abrió la app
  const wait = () => Promise.race([mirada, new Promise(f => setTimeout(f, 5000))]).then(() => setTimeout(close, document.getElementById('bajando') ? 300 : Math.max(0, MIN_MS - performance.now()))); // con la pantalla de descarga encima, sobra
  document.readyState === 'complete' ? wait() : addEventListener('load', wait, { once: true });
}
