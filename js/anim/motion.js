// Movimiento de la interfaz. Regla de la casa: la pantalla ya está en su estado final y la
// animación solo cuenta cómo ha llegado hasta ahí. Si se corta, o si el móvil tiene activado
// «Reducir movimiento», no falta nada ni hay que esperar.
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => mq.matches || !Element.prototype.animate;
export const EASE = 'cubic-bezier(.2,.8,.2,1)', POP = 'cubic-bezier(.3,1.7,.5,1)';

// Anima un elemento y vuelve a su estilo normal al acabar. Devuelve la animación, o null si no hay
export function an(el, frames, ms = 260, { delay = 0, easing = EASE, fill = 'backwards' } = {}) {
  if (!el || calm()) return null;
  try { return el.animate(frames, { duration: ms, delay, easing, fill }); } catch { return null; }
}
export const pulse = (el, to = 1.3, ms = 380) => an(el, [{ transform: 'none' }, { transform: `scale(${to})`, offset: .35 }, { transform: 'none' }], ms);
export const pop = (el, ms = 420, delay = 0) => an(el, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], ms, { delay, easing: POP });
export const rise = (el, delay = 0, y = 16) => an(el, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], 320, { delay });
export const drawPath = (el, ms = 280, delay = 0) => an(el, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], ms, { delay });
// Marca de hecho que se puede dibujar con drawPath()
export const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 13l5 5L20 7"/></svg>';

// Cifra que sube (o baja) hasta su valor. El texto final es siempre el que ya había en pantalla
export function count(el, from, to, ms = 600, fmt = v => Math.round(v).toLocaleString('es-ES'), delay = 0) {
  if (!el || calm() || from === to) return;
  const end = el.textContent, t0 = performance.now() + delay;
  el.textContent = fmt(from);
  const step = t => {
    if (!el.isConnected) return;
    const k = Math.min(1, Math.max(0, (t - t0) / ms));
    el.textContent = k < 1 ? fmt(from + (to - from) * (1 - (1 - k) ** 3)) : end;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Lo último que se enseñó de algo (experiencia, día completado), para animar solo el cambio
const KEY = 'forja.visto';
export function seen(key, value) {
  try { const all = JSON.parse(localStorage.getItem(KEY)) || {}, old = all[key]; if (old !== value) { all[key] = value; localStorage.setItem(KEY, JSON.stringify(all)); } return old; } catch { return value; }
}

// La marca de la pestaña activa se desliza de la anterior a la nueva
export function slidePill(nav, from) {
  const to = nav?.querySelector('[aria-current]');
  nav?.querySelector('.pillfx')?.remove(); nav?.classList.remove('mv');
  if (!to || !from || calm()) return;
  const cs = getComputedStyle(to), a = nav.getBoundingClientRect(), b = to.getBoundingClientRect();
  if (!b.width || !from.width || /rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) return;
  if (Math.abs(b.left - from.left) < 2) return;
  const i = document.createElement('i'); i.className = 'pillfx'; i.setAttribute('aria-hidden', 'true');
  i.style.cssText = `left:${b.left - a.left - nav.clientLeft + nav.scrollLeft}px;top:${b.top - a.top - nav.clientTop}px;width:${b.width}px;height:${b.height}px;background:${cs.backgroundColor};border-radius:${cs.borderRadius};box-shadow:${cs.boxShadow}`;
  nav.prepend(i); nav.classList.add('mv');
  const m = an(i, [{ transform: `translateX(${from.left - b.left}px)`, width: from.width + 'px' }, { transform: 'none', width: b.width + 'px' }], 300);
  const end = () => { if (i.isConnected) { i.remove(); nav.classList.remove('mv'); } };
  if (m) m.onfinish = m.oncancel = end; else end();
}

// Entrada de una pantalla: desde la derecha (1), desde la izquierda (-1) o solo aparecer (0)
export function enterScreen(app, dir) {
  // Con barras fijas dentro no se puede desplazar: saltarían de sitio
  if (app.querySelector('.pdock,.year,.phviewer')) dir = 0;
  for (const x of app.children) an(x, [{ opacity: 0, ...(dir ? { transform: `translateX(${dir * 28}px)` } : {}) }, { opacity: 1, ...(dir ? { transform: 'none' } : {}) }], dir ? 260 : 200);
}

// Cierra una ventana deslizándola hacia abajo. La entrada está en la hoja de estilos (dialog[open])
export function closeSheet(d) {
  if (!d.open || d.closingFx) return;
  const sheet = d.getBoundingClientRect().bottom >= innerHeight - 2; // pegada abajo, como en el móvil
  const m = an(d, [{ transform: 'none', opacity: 1 }, sheet ? { transform: 'translateY(100%)', opacity: 1 } : { transform: 'translateY(18px)', opacity: 0 }], 200, { easing: 'ease-in', fill: 'forwards' });
  if (!m) return d.close();
  const end = () => { if (d.closingFx !== end) return; d.closingFx = null; clearTimeout(late); d.classList.remove('closing'); if (d.open) d.close(); m.cancel(); };
  const late = setTimeout(end, 500); // por si el navegador no avisa del final
  d.closingFx = end; d.classList.add('closing');
  m.onfinish = end;
}

// Apartados plegados: se abren y se cierran empujando lo de abajo
document.addEventListener('click', e => {
  const sum = e.target.closest?.('details.fold > summary'); if (!sum || calm()) return;
  const d = sum.parentElement, body = sum.nextElementSibling; if (!body) return;
  e.preventDefault();
  if (d.foldFx) { const was = d.foldFx; d.foldFx = null; was.cancel(); body.style.overflow = ''; if (d.classList.contains('closing')) { d.classList.remove('closing'); return; } }
  const opening = !d.open; if (opening) d.open = true;
  const cs = getComputedStyle(body), full = { height: body.offsetHeight + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1 };
  const none = { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0 };
  d.classList.toggle('closing', !opening);
  const m = an(body, opening ? [none, full] : [full, none], opening ? 280 : 200, { fill: 'both' });
  if (!m) { d.open = opening; d.classList.remove('closing'); return; }
  d.foldFx = m; body.style.overflow = 'hidden';
  const end = () => { if (d.foldFx !== m) return; d.foldFx = null; clearTimeout(late); body.style.overflow = ''; if (!opening) { d.open = false; d.classList.remove('closing'); } m.cancel(); };
  const late = setTimeout(end, 600);
  m.onfinish = end;
});

// En el iPhone, los botones solo se hunden al tocarlos si la página escucha los toques
document.addEventListener('touchstart', () => {}, { passive: true });

// Gráficas: esperan paradas en su primer fotograma hasta que se ven
export function whenSeen(el, anims) {
  anims = anims.filter(Boolean); if (!anims.length) return;
  if (typeof IntersectionObserver === 'undefined') return;
  anims.forEach(a => a.pause());
  const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); anims.forEach(a => a.play()); } }, { threshold: .2 });
  io.observe(el);
}

// Récord nuevo: la cifra sube desde la marca de antes, un brillo cruza la tarjeta y salta la estrella
export function playRecord(box) {
  const r = box?.querySelector('.newrec'); if (!r || calm()) return;
  an(r, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], 260);
  r.querySelectorAll('[data-a]').forEach(b => count(b, +b.dataset.a, +b.dataset.b, 650, v => (Math.round(v * 10) / 10).toLocaleString('es-ES'), 250));
  an(r.querySelector('.shine'), [{ transform: 'translateX(-120%)', opacity: 1 }, { transform: 'translateX(330%)', opacity: 1 }], 850, { delay: 300 });
  an(r.querySelector('.nrs'), [{ transform: 'scale(0) rotate(-70deg)' }, { transform: 'none' }], 480, { delay: 550, easing: POP });
}

// Capa que aparece un momento encima de algo y se quita sola. No tapa los toques
export function flash(box, cls, html, hold = 350) {
  if (!box || calm()) return null;
  box.querySelector(':scope > .' + cls)?.remove();
  const x = document.createElement('div'); x.className = 'flashfx ' + cls; x.setAttribute('aria-hidden', 'true'); x.innerHTML = html;
  box.append(x);
  const m = an(x, [{ opacity: 1 }, { opacity: 1, offset: hold / (hold + 250) }, { opacity: 0 }], hold + 250, { easing: 'linear', fill: 'both' });
  if (m) m.onfinish = m.oncancel = () => x.remove(); else x.remove();
  return x;
}
