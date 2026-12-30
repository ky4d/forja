// Página de un ejercicio (#ejercicio=id): evolución, mejores series, próxima marca e historial.
import { EX } from '../data/exercises.js';
import { AnimationView } from '../anim/view.js';
import { store } from '../logic/store.js';
import { exerciseSeries, metricOf, isWeighted, e1rm, records } from '../logic/stats.js';
import { suggestKg, stepOf } from '../logic/adapt.js';
import { exerciseSession } from '../logic/workout.js';
import { startWorkout } from './player.js';
import { openExercise, muscleList, typeName } from './ui.js';
import { favButton, bindFavs } from './fav.js';
import { lineChart } from './charts.js';
import { noteWidget } from './note.js';
import { targetFor, goalText, status, STATUS } from '../logic/targets.js';
import { setTag } from '../logic/special.js';
import { gl } from './gloss.js';
import { ICON } from './icons.js';
import { navigate } from '../nav.js';
import { esc, $, parseISO } from '../util.js';

const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 });
const dl = s => parseISO(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const setTxt = s => s.secs != null ? `${s.secs} s` : `${s.reps}${s.kg ? ` × ${nf(s.kg)} kg` : ' reps'}`;
const REPS = [1, 3, 5, 8, 10, 12];

// Lo mínimo que hace falta para batir la mejor marca
export function nextMark(hist, id) {
  const m = metricOf(id), rec = records(hist).find(r => r.id === id);
  if (!rec) return null;
  if (m.key !== 'rm') return { text: `${rec.best + 1} ${m.unit}`, why: `Tu mejor marca es ${rec.best} ${m.unit}.` };
  const beats = (kg, r) => Math.round(e1rm(kg, r) * 10) / 10 > rec.best;
  const target = EX[id].def?.reps || 8, kg0 = suggestKg(hist, id).kg, stp = stepOf(id);
  // Con el peso que te toca; si haría falta pasar de 12 reps, con el siguiente peso
  for (let kg = kg0, n = 0; n < 40; kg += stp, n++) for (let r = Math.min(target, 12); r <= 12; r++) if (kg > 0 && beats(kg, r)) return { text: `${r} × ${nf(kg)} kg`, why: `Superaría tu mejor 1RM estimado (${nf(rec.best)} kg).` };
  return null;
}

export function render(app, id) {
  const ex = EX[id];
  if (!ex) { navigate('ejercicios'); return; }
  const hist = store.get().history, m = metricOf(id), w = isWeighted(id), ser = exerciseSeries(hist, id);
  const days = hist.map(h => ({ h, sets: (h.log || []).filter(s => s.ex === id && !s.warm) })).filter(x => x.sets.length);
  const sets = days.flatMap(x => x.sets.map(s => ({ ...s, date: x.h.date })));
  const vol = sets.reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0), reps = sets.reduce((t, s) => t + (s.reps || 0), 0), secs = sets.reduce((t, s) => t + (s.secs || 0), 0);
  const bestDay = ser.length ? ser.reduce((a, b) => b.y > a.y ? b : a) : null, nm = nextMark(hist, id);
  const byReps = w ? REPS.map(r => ({ r, s: sets.filter(s => s.kg && s.reps >= r).sort((a, b) => b.kg - a.kg || b.reps - a.reps || (a.date < b.date ? -1 : 1))[0] })).filter(x => x.s) : [];
  const top = w ? [] : [...sets].filter(s => m.of(s) != null).sort((a, b) => m.of(b) - m.of(a)).slice(0, 3);
  const back = history.length > 1, tg = targetFor(id), goalable = ex.type === 'fuerza' || ex.type === 'core';

  const goalLink = () => !goalable ? '' : `<a class="card2 wgoal" href="#metas=${id}"><span class="ic">${ICON.target}</span><span class="tx"><strong>${tg ? `Meta: ${esc(goalText(tg))}` : 'Ponerme una meta'}</strong><span>${tg ? `Para el ${esc(dl(tg.date))} · ${STATUS[status(tg).k].toLowerCase()}` : 'Una marca y una fecha, con el camino semana a semana'}</span></span><span class="chev" aria-hidden="true">›</span></a>`;

  app.innerHTML = `<section class="wrap pad exhist">
    ${back ? '<button class="link exback" type="button" id="exback">‹ Volver</button>' : ''}
    <header class="exhero card2"><canvas id="excv" aria-hidden="true"></canvas>
      <div><span class="ctype">${esc(typeName(ex.type))}</span><h1>${esc(ex.name)}</h1><p class="muted">${esc(muscleList(ex.primary))}</p>
        <div class="actions"><button class="btn primary" type="button" id="extrain">${ICON.play}Practicar</button><button class="btn" type="button" id="extech">Ver técnica</button></div></div>${favButton('ex', id, ex.name)}</header>
    ${days.length ? `
    <div class="stats stats2">
      <div><i class="si s1">${ICON.target}</i><b>${bestDay ? `${nf(bestDay.y)} ${m.unit}` : '—'}</b><span>${w ? `mejor ${gl('1rm', '1RM')} estimado` : 'mejor marca'}</span></div>
      <div><i class="si s2">${ICON.cal}</i><b>${days.length}</b><span>${days.length === 1 ? 'sesión' : 'sesiones'}</span></div>
      <div><i class="si s3">${ICON.layers}</i><b>${sets.filter(s => !s.mini).length}</b><span>series</span></div>
      <div><i class="si s4">${ICON.dumbbell}</i><b>${vol ? (vol >= 1000 ? `${nf(vol / 1000)} t` : `${Math.round(vol)} kg`) : reps ? reps.toLocaleString('es-ES') : `${Math.max(1, Math.round(secs / 60))} min`}</b><span>${vol ? 'levantados' : reps ? 'repeticiones' : 'en total'}</span></div>
    </div>
    ${nm ? `<div class="nextmark"><span class="ni">${ICON.trend}</span><div><span class="ctype">Próxima marca a batir</span><strong>${esc(nm.text)}</strong><span>${esc(nm.why)}</span></div></div>` : ''}
    ${ser.length ? `<section class="card2"><header><h2>Evolución</h2></header>
      <p class="muted small">${w ? '1RM estimado de tu mejor serie de cada día (lo que podrías levantar una vez).' : `${esc(m.name)} de cada día.`}</p><div id="exchart"></div></section>` : ''}
    ${byReps.length || top.length ? `<section class="card2"><header><h2>Mejores series</h2></header>
      <ul class="bestl">${byReps.length ? byReps.map(({ r, s }) => `<li><span>${r === 1 ? '1 repetición' : `${r} repeticiones o más`}</span><b>${nf(s.kg)} kg</b><small>${s.reps} reps · ${esc(dl(s.date))}</small></li>`).join('')
        : top.map((s, i) => `<li><span>${i + 1}.ª</span><b>${esc(setTxt(s))}</b><small>${esc(dl(s.date))}</small></li>`).join('')}</ul></section>` : ''}
    ${goalLink()}
    <section class="card2"><header><h2>Historial</h2><a href="#historial">Todos ›</a></header>
      <ul class="exdays" id="exdays"></ul><button class="btn wide" type="button" id="exmore" hidden>Ver más</button></section>`
    : `${goalLink()}<div class="panel emptyp"><h3>Aún no lo has hecho</h3><p>Cuando completes series de este ejercicio verás aquí tu evolución, tus mejores series y la próxima marca a batir.</p></div>`}
    <div class="notebox" id="exnote"></div>
  </section>`;

  new AnimationView($('#excv', app), ex, { live: true, touch: true, tempo: store.get().tempo });
  $('#exback', app)?.addEventListener('click', () => history.back());
  $('#extrain', app).onclick = () => startWorkout(exerciseSession(ex));
  $('#extech', app).onclick = () => openExercise(ex);
  bindFavs(app);
  noteWidget($('#exnote', app), id);
  if (!days.length) return;
  if (ser.length) lineChart($('#exchart', app), ser.map(s => ({ t: parseISO(s.date), y: s.y, tip: [dl(s.date), `${m.name}: ${nf(s.y)} ${m.unit}`, ...(w ? [`Hasta ${nf(s.kg)} kg`] : []), `${s.sets} ${s.sets === 1 ? 'serie' : 'series'}`] })), { fmt: v => nf(v) });
  let shown = 10;
  const list = () => {
    $('#exdays', app).innerHTML = days.slice(0, shown).map(({ h, sets: ss }) => { const best = bestDay?.date === h.date; return `<li><div><strong>${esc(dl(h.date))}</strong><span>${esc(h.name)}</span>${best ? '<em>Mejor marca</em>' : ''}</div><p>${ss.map(s => `<span>${esc(setTxt(s))}${setTag(s) ? ` <small>${esc(setTag(s))}</small>` : ''}</span>`).join('')}</p></li>`; }).join('');
    const more = $('#exmore', app); more.hidden = shown >= days.length;
    more.onclick = () => { shown += 20; list(); };
  };
  list();
}
