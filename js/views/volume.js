// Series de la semana (#series): cuántas lleva cada músculo, cuántas quedan en el
// plan y con qué completar las que faltan.
import { EX } from '../data/exercises.js';
import { MUSCLES } from '../data/catalog.js';
import { gl } from './gloss.js';
import { weekVolume, suggestFor, completeSession, AIMS, aim } from '../logic/volume.js';
import { exerciseSession } from '../logic/workout.js';
import { store } from '../logic/store.js';
import { startWorkout } from './player.js';
import { openExercise } from './ui.js';
import { ICON } from './icons.js';
import { esc, $, $$, today, mondayOf, addDays } from '../util.js';

const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const list = a => a.join(', ').replace(/, ([^,]*)$/, (_, x) => ` ${/^h?i(?![ae])/i.test(x) ? 'e' : 'y'} ${x}`);

export function render(app) {
  const draw = () => {
    const vol = weekVolume(), a = AIMS.find(x => x.v === aim()), quick = completeSession(vol), mon = mondayOf(today()), sun = addDays(mon, 6);
    const ok = vol.rows.filter(r => r.done >= r.goal).length, tired = vol.short.filter(r => r.tired);
    app.innerHTML = `<section class="wrap pad volpage">
      <header class="phead2"><span class="ctype">Del ${mon.getDate()} al ${esc(sun.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }))}</span><h1>Series de la semana</h1></header>
      <p class="lead">${!vol.short.length ? (vol.next.length ? 'Si haces las sesiones que te quedan, llegas en todos los músculos.' : 'Has llegado en todos los músculos. ¡Semana redonda!') : `Tras lo que te queda del plan, se quedan cortos: ${esc(vol.short.length > 5 ? `${vol.short.slice(0, 4).map(r => MUSCLES[r.m].toLowerCase()).join(', ')} y ${vol.short.length - 4} más` : list(vol.short.map(r => MUSCLES[r.m].toLowerCase())))}.`}</p>
      <div class="seg" role="group" aria-label="Objetivo de series">${AIMS.map(x => `<button type="button" data-aim="${x.v}" class="${x.v === a.v ? 'on' : ''}" aria-pressed="${x.v === a.v}">${x.name}</button>`).join('')}</div>
      <p class="muted small volaim">${a.desc} Es tu ${gl('volumen', 'volumen')}. Unas ${a.v} series a la semana por músculo grande; los pequeños necesitan menos porque ya trabajan de apoyo.</p>
      ${quick ? `<article class="todaymini"><div><span class="ctype">Para completar</span><strong>${quick.blocks[0].items.length} ${quick.blocks[0].items.length === 1 ? 'ejercicio' : 'ejercicios'} · ${quick.blocks[0].items.reduce((t, i) => t + i.sets, 0)} series</strong><span class="tm-meta">${esc(quick.blocks[0].items.map(i => `${EX[i.ex].name} × ${i.sets}`).join(' · '))}</span></div><button class="btn light" type="button" id="volgo">${ICON.play}Empezar</button></article>` : ''}
      ${tired.length ? `<p class="sugg">Hoy deja descansar ${esc(list(tired.map(r => MUSCLES[r.m].toLowerCase())))}: ya trabajaron entre ayer y hoy.</p>` : ''}
      <section class="card2"><header><h2>Por músculo</h2><span class="muted small">${ok} de ${vol.rows.length} completos</span></header>
        <div class="volleg" aria-hidden="true"><span><i class="d"></i>Hechas</span><span><i class="p"></i>En el plan</span><span><i class="m"></i>Faltan</span></div>
        <ul class="volrows">${[...vol.rows].sort((x, y) => y.miss / y.goal - x.miss / x.goal || y.left / y.goal - x.left / x.goal).map(r => {
          const d = Math.min(1, r.done / r.goal) * 100, p = Math.min(100 - d, r.plan / r.goal * 100), sg = r.miss ? suggestFor(r.m, 2) : [];
          return `<li><div class="vh2"><strong>${esc(MUSCLES[r.m])}</strong><span>${nf(r.done)} de ${r.goal}${r.miss ? ` · <b>faltan ${r.miss}</b>` : r.left ? ' · llega con el plan' : ' · completo'}</span></div>
            <div class="volbar" role="img" aria-label="${nf(r.done)} hechas, ${nf(r.plan)} previstas, objetivo ${r.goal}"><i class="d" style="width:${d}%"></i><i class="p" style="width:${p}%"></i></div>
            ${sg.length ? `<div class="volsg">${sg.map(e => `<button class="btn small" type="button" data-ex="${e.id}">${esc(e.name)}</button>`).join('')}</div>` : ''}</li>`; }).join('')}</ul></section>
      ${vol.next.length ? `<p class="muted small">Contamos lo que te queda: ${esc(vol.next.map(n => `${n.name} (${n.d.toLocaleDateString('es-ES', { weekday: 'long' })})`).join(', '))}.</p>` : ''}
      <p class="muted small">El músculo principal de cada ejercicio suma una serie y los secundarios, media. El cardio y los estiramientos no cuentan.</p></section>`;
    $$('[data-aim]', app).forEach(b => b.onclick = () => { store.set({ weekSets: +b.dataset.aim }); draw(); $(`[data-aim="${b.dataset.aim}"]`, app).focus(); });
    $('#volgo', app)?.addEventListener('click', () => startWorkout(quick));
    $$('[data-ex]', app).forEach(b => b.onclick = () => openExercise(EX[b.dataset.ex]));
  };
  draw();
}
