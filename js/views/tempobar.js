// Guía de ritmo sobre la animación: Frena · Aguanta · Fuerza, con la cuenta de cada fase.
import { esc } from '../util.js';

// Devuelve update(): pinta la fase en la que va la vista. onPhase avisa en cada cambio de fase.
export function tempoBar(box, view, onPhase) {
  let key = null, last = '';
  return () => {
    const ph = view.phases, k = ph ? ph.map(p => p.k + p.secs).join() : '';
    if (k !== key) {
      key = k; last = ''; box.hidden = !ph;
      box.innerHTML = ph ? ph.map(p => `<span class="tp${p.secs ? '' : ' zero'}" style="flex-grow:${p.secs}"><i></i><em>${esc(p.name)}</em><b>${p.secs}</b></span>`).join('') : '';
      view.resize(); // la figura deja sitio a la barra
    }
    if (!ph) return;
    const now = view.phase, els = box.children;
    ph.forEach((p, i) => {
      els[i].classList.toggle('on', i === now.i);
      els[i].firstChild.style.transform = `scaleX(${i < now.i ? 1 : i === now.i ? now.frac : 0})`;
      const t = String(i === now.i ? now.left : p.secs); if (els[i].lastChild.textContent !== t) els[i].lastChild.textContent = t;
    });
    if (last !== now.i) { if (last !== '' && view.playing) onPhase?.(ph[now.i]); last = now.i; }
  };
}
