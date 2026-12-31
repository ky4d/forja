// Pantalla de carga: solo el nombre, en medio. Se quita en cuanto la app está lista.
// Se ve una vez por apertura (al recargar dentro de la misma sesión no vuelve a salir).
const MIN_MS = 700; // lo justo para que no sea un parpadeo

// `mirada` se cumple cuando se sabe si hay versión nueva: hasta entonces no se entra (5 s como mucho)
export function splash(mirada) {
  const el = document.getElementById('splash');
  if (!el) return;
  if (document.documentElement.classList.contains('nosplash')) { el.remove(); return; }
  try { sessionStorage.setItem('forjaSplash', '1'); } catch {}
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
  Promise.race([mirada, new Promise(f => setTimeout(f, 5000))]).then(() => setTimeout(close, Math.max(0, MIN_MS - performance.now())));
}
