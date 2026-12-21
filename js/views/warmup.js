// Series de aproximación: calentamiento progresivo antes de la serie fuerte
// de un ejercicio con carga (por ejemplo, para 80 kg: barra × 10, 40 × 5, 55 × 3, 70 × 1).
import { EX } from '../data/exercises.js';
import { stepOf } from '../logic/adapt.js';
import { platePrefs, plateText } from '../logic/plates.js';

const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const roundTo = (v, s) => Math.round(v / s) * s;

// Devuelve [{ reps, kg, pct }] de menos a más peso; vacío si la carga es ligera
export function warmupSets(id, kg) {
  const ex = EX[id];
  if (!ex || !(kg > 0)) return [];
  const step = stepOf(id), barbell = ex.equip.includes('barra');
  const plan = barbell
    ? [[0, 10], [.5, 5], [.7, 3], [.85, 1]]
    : [[.5, 8], [.75, 4]];
  const BAR = platePrefs().bar;
  if (barbell && kg < BAR + 15) return [];
  if (!barbell && kg < 8) return [];
  const out = [];
  for (const [pct, reps] of plan) {
    let w = pct === 0 ? BAR : roundTo(kg * pct, step);
    if (barbell) w = Math.max(BAR, w);
    if (w >= kg - step / 2) continue;
    if (pct === .85 && kg < 60) continue; // con poco peso basta con dos o tres series
    if (out.length && w <= out.at(-1).kg) continue;
    out.push({ reps, kg: w, pct });
  }
  return out;
}

// Bloque desplegable con las series y un botón para marcar cada una como hecha
export function warmupHTML(id, kg, reps, open = false) {
  const sets = warmupSets(id, kg);
  const barbell = EX[id]?.equip.includes('barra');
  if (!sets.length) return `<details class="warm" id="fwarm" hidden></details>`;
  return `<details class="warm" id="fwarm"${open ? ' open' : ''}>
    <summary>Series de aproximación para ${nf(kg)} kg <span class="muted">(${sets.length})</span></summary>
    <p class="small muted">Calienta subiendo poco a poco antes de tu serie fuerte. Descansa 30–60 s entre ellas; no cuentan como series de trabajo.</p>
    <ol>${sets.map(s => `<li><span><b>${s.reps}</b> ${s.reps === 1 ? "rep" : "reps"} × <b>${nf(s.kg)} kg</b>${s.pct === 0 ? ' <small>(barra vacía)</small>' : ` <small>(${Math.round(s.pct * 100)} %)</small>`}${barbell && s.pct ? `<small class="wplates">${esc(plateText(s.kg).replace('Por lado: ', 'por lado '))}</small>` : ''}</span><button class="btn small" type="button" data-warm="${s.reps}|${s.kg}">Hecha</button></li>`).join('')}</ol>
    ${barbell ? `<p class="small muted">Con barra de ${nf(platePrefs().bar)} kg. <a class="link" href="#discos">Cambiar barra o discos</a></p>` : ''}
  </details>`;
}

export const warmupText = (id, kg) => warmupSets(id, kg).map(s => `${s.reps}×${nf(s.kg)}`).join(' · ');
