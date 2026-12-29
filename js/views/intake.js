// Tarjeta de Inicio: proteína y agua de hoy, con botones rápidos, deshacer y
// los últimos 7 días (más oscuro = más cerca del objetivo, misma escala que «Constancia»).
import { P_STEPS, W_STEPS, targets, dayIntake, addIntake, lastDays } from '../logic/intake.js';
import { esc, $, $$, DAYS_SHORT, dayIndex } from '../util.js';

const nf = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
const litres = ml => ml >= 1000 ? `${nf(ml / 1000)} l` : `${ml} ml`;
const lvl = (v, t) => !v ? 0 : v >= t ? 4 : v >= t * .8 ? 3 : v >= t * .5 ? 2 : 1;
const PCT = ['nada', 'menos de la mitad', 'más de la mitad', 'casi', 'objetivo cumplido'];

// Resumen de una línea para la fila plegada
export function intakeLine() {
  const t = targets(), d = dayIntake();
  return `${d.p} de ${t.protein} g · ${litres(d.w)} de ${litres(t.water)}`;
}

let undo = []; // últimas sumas de esta visita, para deshacer

function meter(label, v, t, fmt) {
  const pct = Math.min(100, Math.round(v / t * 100));
  return `<div class="imeter"><div class="ihead"><strong>${label}</strong><span><b>${fmt(v)}</b> de ${fmt(t)}${v >= t ? ' ✓' : ''}</span></div>
    <div class="abar" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${v}" aria-valuetext="${fmt(v)} de ${fmt(t)}"><i style="width:${pct}%"></i></div></div>`;
}

function html() {
  const t = targets(), d = dayIntake(), days = lastDays(7);
  const row = (name, key, tk, fmt) => `<div class="iweek"><span>${name}</span>${days.map(x => `<i class="h${lvl(x[key], x[tk])}" title="${esc(`${DAYS_SHORT[dayIndex(x.d)]} ${x.d.getDate()}: ${fmt(x[key])} de ${fmt(x[tk])}`)}"></i>`).join('')}</div>`;
  return `<div class="intake">
    <div class="sechead"><h2>Proteína y agua de hoy</h2></div>
    ${meter('Proteína', d.p, t.protein, v => `${v} g`)}
    <div class="ibtns">${P_STEPS.map(g => `<button class="btn small" type="button" data-ik="p" data-amt="${g}">+${g} g</button>`).join('')}</div>
    ${meter('Agua', d.w, t.water, litres)}
    <div class="ibtns">${W_STEPS.map(ml => `<button class="btn small" type="button" data-ik="w" data-amt="${ml}">+ ${ml === 250 ? 'Vaso' : 'Botella'} (${ml} ml)</button>`).join('')}
      ${undo.length ? '<button class="link small" type="button" id="iundo">Deshacer</button>' : ''}</div>
    <p class="muted small">${t.known ? `Objetivo con tu peso: ${t.fromPlan ? `${nf(t.perKg)} g de proteína por kilo, según tu objetivo` : '1,6 g de proteína por kilo'} y unos 35 ml de agua por kilo${t.train ? ', más medio litro porque hoy entrenas' : ''}.` : 'Objetivo orientativo: <a href="#perfil=medidas">apunta tu peso en Mi perfil</a> para ajustarlo a ti.'}
      Referencias: 100 g de pollo o atún ≈ 25 g · 1 huevo ≈ 6 g · 1 yogur griego ≈ 10 g · 1 batido ≈ 25 g.</p>
    <details class="iwk"><summary>Últimos 7 días</summary>
      <div class="iweeks" aria-hidden="true">${row('Proteína', 'p', 'tp', v => `${v} g`)}${row('Agua', 'w', 'tw', litres)}
        <div class="iweek days"><span></span>${days.map(x => `<b>${DAYS_SHORT[dayIndex(x.d)]}</b>`).join('')}</div></div>
      <div class="hleg" aria-hidden="true"><span>Nada</span><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><span>Objetivo</span></div>
      <div class="scroll"><table class="sr"><thead><tr><th>Día</th><th>Proteína</th><th>Agua</th></tr></thead>
        <tbody>${days.map(x => `<tr><td>${esc(x.d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }))}</td><td>${x.p} de ${x.tp} g (${PCT[lvl(x.p, x.tp)]})</td><td>${litres(x.w)} de ${litres(x.tw)} (${PCT[lvl(x.w, x.tw)]})</td></tr>`).join('')}</tbody></table></div>
    </details>
  </div>`;
}

export function intakeCard(box, onChange) {
  if (!box) return;
  undo = [];
  const draw = (focusSel) => {
    const open = $('.iwk', box)?.open;
    box.innerHTML = html();
    if (open) $('.iwk', box).open = true;
    if (focusSel) { $(focusSel, box)?.focus(); onChange?.(); }
  };
  box.onclick = e => {
    const b = e.target.closest('[data-ik]');
    if (b) { const amt = +b.dataset.amt; addIntake(b.dataset.ik, amt); undo.push([b.dataset.ik, amt]); return draw(`[data-ik="${b.dataset.ik}"][data-amt="${amt}"]`); }
    if (e.target.closest('#iundo')) { const u = undo.pop(); if (u) addIntake(u[0], -u[1]); draw(undo.length ? '#iundo' : '[data-ik]'); }
  };
  draw();
}
