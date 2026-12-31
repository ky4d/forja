// Pantalla de carga: el nombre y una barra que se carga (todo en CSS, para que empiece antes que el código).
// Se ve una vez por apertura (al recargar dentro de la misma sesión no vuelve a salir).
const MIN_MS = 1500; // lo que dura la animación

// Devuelve una promesa que se cumple cuando ya no está.
// `mirada` se cumple cuando se sabe si hay versión nueva: hasta entonces no se entra (5 s como mucho)
export function splash(mirada) {
  const el = document.getElementById('splash');
  if (!el) return Promise.resolve();
  if (document.documentElement.classList.contains('nosplash')) { el.remove(); return Promise.resolve(); }
  try { sessionStorage.setItem('forjaSplash', '1'); } catch {}
  return new Promise(ya => {
    const close = () => { el.classList.add('out'); setTimeout(() => { el.remove(); ya(); }, 480); };
    Promise.race([mirada, new Promise(f => setTimeout(f, 5000))]).then(() => setTimeout(close, Math.max(0, MIN_MS - performance.now())));
  });
}
