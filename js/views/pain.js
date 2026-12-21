// Molestias (#molestias): marcas las articulaciones que te molestan y las sesiones
// cambian solas los ejercicios que las cargan.
import { EX } from '../data/exercises.js';
import { ZONES, painZones, togglePain, painSince, avoided, applyPain, hurts, safeAlt } from '../logic/pain.js';
import { applySwaps } from '../logic/swap.js';
import { plannedFor } from '../logic/workout.js';
import { store } from '../logic/store.js';
import { BASE } from './bodymap.js';
import { esc, $, $$, today } from '../util.js';

// Puntos de cada zona sobre la silueta (viewBox 120 × 260)
const DOTS = {
  hombro: [[33, 58], [87, 58]], codo: [[26, 106], [94, 106], [26, 146], [94, 146]], lumbar: [[60, 124]],
  cadera: [[47, 138], [73, 138]], rodilla: [[48, 198], [72, 198]], tobillo: [[48, 246], [72, 246]],
};

const sinceText = d => d == null ? '' : d === 0 ? 'desde hoy' : d === 1 ? 'desde ayer' : `desde hace ${d} días`;

// Cambios que tendría la sesión de hoy: [{ from, to, zone }] (to = null si se quita)
export function todayChanges() {
  const p = plannedFor(today());
  if (!p.session) return [];
  const base = applySwaps(p.session), items = base.blocks.flatMap(b => b.items || []);
  const swapped = applyPain(base).blocks.flatMap(b => b.items || []).filter(i => i.painFrom).map(i => ({ from: i.painFrom, to: i.ex, zone: i.painZone }));
  const removed = items.filter(i => hurts(i.ex) && !safeAlt(i.ex)).map(i => ({ from: i.ex, to: null, zone: hurts(i.ex) }));
  return [...swapped, ...removed].filter((c, k, all) => all.findIndex(x => x.from === c.from && x.to === c.to) === k);
}

export function render(app) {
  const draw = () => {
    const on = painZones(), av = avoided(on), ch = todayChanges();
    app.innerHTML = `<section class="wrap pad pain">
      <h1>Molestias</h1>
      <p class="lead">Marca dónde te molesta y tus sesiones cambiarán solas los ejercicios que cargan esa zona por otros que no la cargan. Cuando ya no te moleste, desmárcala.</p>
      <div class="painwrap">
        <figure class="painfig"><svg viewBox="0 0 120 260" role="img" aria-label="Silueta con las zonas marcadas: ${esc(on.map(z => ZONES[z].name).join(', ') || 'ninguna')}">${BASE}
          ${Object.entries(DOTS).map(([z, pts]) => pts.map(([x, y]) => `<circle class="pdot${on.includes(z) ? ' on' : ''}" cx="${x}" cy="${y}" r="${on.includes(z) ? 7 : 5}" data-zone="${z}"/>`).join('')).join('')}
        </svg></figure>
        <div>
          <div class="painlist" role="group" aria-label="Zonas con molestias">${Object.entries(ZONES).map(([z, v]) => `<button class="painbtn${on.includes(z) ? ' on' : ''}" type="button" data-zone="${z}" aria-pressed="${on.includes(z)}"><strong>${esc(v.name)}</strong><span>${on.includes(z) ? esc(sinceText(painSince(z))) : 'Sin molestias'}</span></button>`).join('')}</div>
          ${on.length ? `<button class="btn small" id="painclear" type="button">Ya no me molesta nada</button>` : ''}
        </div>
      </div>
      ${on.length ? `<div class="banner dark painsum"><div><span class="ctype">Así cambia tu entreno</span><br>
          <strong>${av.length} ${av.length === 1 ? 'ejercicio se evita' : 'ejercicios se evitan'}</strong>
          ${ch.length ? `<p>Hoy: ${ch.map(c => c.to ? `${esc(EX[c.to].name)} en lugar de ${esc(EX[c.from].name)}` : `sin ${esc(EX[c.from].name)} (no hay alternativa que no cargue la zona)`).join(' · ')}.</p>` : '<p>Tu sesión de hoy no necesita cambios.</p>'}</div></div>
        <details class="painav"><summary>Ver los ejercicios que se evitan</summary><ul>${av.map(e => `<li>${esc(e.name)}</li>`).join('')}</ul></details>` : ''}
      <p class="small muted">Esto ajusta los ejercicios, no sustituye a un médico o fisioterapeuta. Si el dolor es fuerte, va a más o dura más de un par de semanas, consúltalo. Los estiramientos y la movilidad no se quitan, porque suelen venir bien; si alguno te duele, sáltalo.</p>
    </section>`;
    $$('[data-zone]', app).forEach(b => b.onclick = () => { togglePain(b.dataset.zone); draw(); $(`button[data-zone="${b.dataset.zone}"]`, app)?.focus(); });
    const cl = $('#painclear', app);
    if (cl) cl.onclick = () => { store.set({ pain: {} }); draw(); };
  };
  draw();
}
