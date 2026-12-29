// Comparar dos entrenos (#comparar, o #comparar=N,M con sus puestos en el historial): totales y
// cada ejercicio serie a serie, con lo que ha subido y lo que ha bajado.
import { EX } from '../data/exercises.js';
import { store } from '../logic/store.js';
import { candidates, comparable, compare, suggest } from '../logic/compare.js';
import { kmText, paceText, fmtPace, KINDS as CARDIO } from '../logic/cardio.js';
import { lapText } from '../logic/intervals.js';
import { scoreText } from '../logic/formats.js';
import { setTag } from '../logic/special.js';
import { gl } from './gloss.js';
import { esc, $, parseISO, fmtTime } from '../util.js';

let A = null, B = null;
const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const day = (h, o = { day: 'numeric', month: 'short' }) => parseISO(h.date).toLocaleDateString('es-ES', o);
const setTxt = s => s ? (s.secs != null ? `${s.secs} s` : `${s.kg ? `${nf(s.kg)} kg × ` : ''}${s.reps}${s.kg ? '' : ' reps'}`) + (setTag(s) ? ` <small>${esc(setTag(s))}</small>` : '') : '—';

export function render(app, arg) {
  const hist = store.get().history, [i, j] = (arg || '').split(',');
  A = hist[+i] && i !== '' && i != null && comparable(hist[+i]) ? hist[+i] : hist.find(h => comparable(h) && suggest(hist, h)) || null;
  B = A && j != null && hist[+j] && hist[+j] !== A ? hist[+j] : A ? suggest(hist, A) : null;
  draw(app);
}

const delta = (d, txt) => `<span class="cdelta ${d > 0 ? 'up' : d < 0 ? 'down' : 'eq'}"><i aria-hidden="true">${d > 0 ? '▲' : d < 0 ? '▼' : '='}</i>${esc(txt)}</span>`;
// Una serie contra su pareja: 1 mejor, -1 peor, 0 igual
function setDir(a, b) {
  if (!a || !b) return null;
  if (a.secs != null || b.secs != null) return Math.sign((a.secs || 0) - (b.secs || 0));
  const k = (a.kg || 0) - (b.kg || 0), r = (a.reps || 0) - (b.reps || 0);
  return k * r < 0 ? 0 : Math.sign(k || r); // más peso y menos repeticiones (o al revés): ni mejor ni peor
}
function rowText(r) {
  if (r.dir == null) return '';
  if (!r.dir) return 'Igual';
  const s = r.dir > 0 ? '+' : '−', u = r.m.unit;
  if (r.by === 'top') return `${s}${nf(Math.abs(r.va - r.vb))} ${u}${r.m.key === 'rm' ? ' de fuerza' : ''}`;
  return `${s}${nf(Math.abs(r.wa - r.wb))} ${r.A.some(x => x.kg) ? 'kg movidos' : r.m.key === 'secs' ? 's en total' : 'reps en total'}`;
}

function draw(app) {
  const hist = store.get().history, list = hist.filter(comparable).slice(0, 150);
  const opt = (h, sel) => `<option value="${hist.indexOf(h)}" ${h === sel ? 'selected' : ''}>${esc(day(h, { day: 'numeric', month: 'short', year: '2-digit' }))} · ${esc(h.name)}</option>`;
  const c = A ? candidates(hist, A) : { eq: [], some: [] };
  app.innerHTML = `<section class="wrap pad cmppage icx">
    <header class="phead2"><span class="ctype">Lado a lado</span><h1>Comparar entrenos</h1></header>
    ${list.length < 2 ? '<p class="empty">Cuando tengas al menos dos entrenos guardados podrás compararlos aquí.</p>' : `<div class="card2 cmppick">
      <label class="nf wide"><span>Este entreno</span><select id="ca">${A && !list.includes(A) ? opt(A, A) : ''}${list.map(h => opt(h, A)).join('')}</select></label>
      <label class="nf wide"><span>Comparado con</span><select id="cb" ${c.eq.length + c.some.length ? '' : 'disabled'}>${c.eq.length ? `<optgroup label="El mismo entreno">${c.eq.slice(0, 100).map(h => opt(h, B)).join('')}</optgroup>` : ''}${c.some.length ? `<optgroup label="${A?.cardio ? 'Otras sesiones' : 'Con ejercicios en común'}">${c.some.slice(0, 60).map(h => opt(h, B)).join('')}</optgroup>` : ''}${c.eq.length + c.some.length ? '' : '<option>Ninguno se parece</option>'}</select></label></div>
      ${A && B ? result() : `<p class="empty">No hay otro entreno con ejercicios en común con «${esc(A?.name || '')}». Elige otro arriba.</p>`}`}
  </section>`;
  const go = () => { history.replaceState(null, '', `#comparar=${hist.indexOf(A)}${B ? ',' + hist.indexOf(B) : ''}`); const y = scrollY; draw(app); scrollTo(0, y); };
  $('#ca', app)?.addEventListener('change', e => { A = hist[+e.target.value]; B = suggest(hist, A); go(); $('#ca', app)?.focus({ preventScroll: true }); });
  $('#cb', app)?.addEventListener('change', e => { B = hist[+e.target.value]; go(); $('#cb', app)?.focus({ preventScroll: true }); });
}

function result() {
  const r = compare(A, B), gap = Math.round((parseISO(A.date) - parseISO(B.date)) / 864e5);
  const when = !gap ? 'el mismo día' : `${Math.abs(gap) < 14 ? `${Math.abs(gap)} ${Math.abs(gap) === 1 ? 'día' : 'días'}` : `${Math.round(Math.abs(gap) / 7)} semanas`} ${gap > 0 ? 'antes' : 'después'}`;
  const sa = (A.log || []).filter(s => !s.warm && !s.mini).length, sb = (B.log || []).filter(s => !s.warm && !s.mini).length;
  const tot = (name, a, b, d, txt) => `<tr><th scope="row">${name}</th><td>${a}</td><td>${b}</td><td>${txt == null ? '' : delta(d, txt)}</td></tr>`;
  const sg = n => n > 0 ? '+' : n < 0 ? '−' : '', kgd = r.kg[0] - r.kg[1], secd = Math.round(A.secs - B.secs);
  const verdict = r.cardio ? (r.cardio.faster > 0 ? 'Vas más rápido' : r.cardio.faster < 0 ? 'Fuiste más lento' : r.cardio.lap || r.cardio.pa && r.cardio.pb ? 'Ritmo parecido' : 'Lado a lado')
    : r.up && !r.down ? 'Vas a mejor' : r.down && !r.up ? 'Fue más flojo' : !r.up && !r.down ? 'Vas igual' : r.up > r.down ? 'Mejor en general' : r.up < r.down ? 'Peor en general' : 'Unos suben y otros bajan';
  const n = (v, one, many) => v ? `<b>${v}</b> ${v === 1 ? one : many}` : '';
  const main = r.rows.filter(x => x.dir != null), alone = r.rows.filter(x => x.dir == null);
  return `<div class="todaymini cmpv"><div><span class="ctype">${esc(day(A))} y ${esc(day(B))} · ${when}</span><strong>${verdict}</strong>
      ${r.cardio ? '' : `<span class="tm-meta">${[n(r.up, 'ejercicio sube', 'ejercicios suben'), n(r.eq, 'igual', 'iguales'), n(r.down, 'baja', 'bajan')].filter(Boolean).join(' · ')}</span>`}</div></div>
    <section class="card2"><header><h2>En total</h2></header><table class="cmpt"><thead><tr><td></td><th scope="col">${esc(day(A))}</th><th scope="col">${esc(day(B))}</th><th scope="col"><span class="sr">Diferencia</span></th></tr></thead><tbody>
      ${tot('Duración', fmtTime(A.secs), fmtTime(B.secs), 0, null)}
      ${r.cardio && (A.cardio.km || B.cardio.km) ? tot('Distancia', A.cardio.km ? kmText(A.cardio.km) : '—', B.cardio.km ? kmText(B.cardio.km) : '—', Math.sign((A.cardio.km || 0) - (B.cardio.km || 0)), A.cardio.km && B.cardio.km ? sg(A.cardio.km - B.cardio.km) + kmText(Math.abs(A.cardio.km - B.cardio.km)) : null) : ''}
      ${r.cardio && r.cardio.pa && r.cardio.pb ? tot(CARDIO[r.cardio.kind].pace === 'speed' ? 'Velocidad' : 'Ritmo', esc(paceText(r.cardio.kind, A.secs, A.cardio.km)), esc(paceText(r.cardio.kind, B.secs, B.cardio.km)), r.cardio.faster, r.cardio.faster ? `${fmtPace(r.cardio.kind, Math.abs(r.cardio.pa - r.cardio.pb))} ${r.cardio.faster > 0 ? 'más rápido' : 'más lento'}` : 'Igual') : ''}
      ${r.cardio?.lap ? tot('Media por tramo', lapText(r.cardio.lap[0]), lapText(r.cardio.lap[1]), r.cardio.faster, r.cardio.faster ? `${nf(Math.abs(r.cardio.lap[0] - r.cardio.lap[1]))} s ${r.cardio.faster > 0 ? 'más rápido' : 'más lento'}` : 'Igual') : ''}
      ${sa || sb ? tot('Series', sa, sb, Math.sign(sa - sb), sa === sb ? 'Igual' : sg(sa - sb) + Math.abs(sa - sb)) : ''}
      ${r.kg[0] || r.kg[1] ? tot('Kilos movidos', nf(Math.round(r.kg[0])), nf(Math.round(r.kg[1])), Math.sign(Math.round(kgd)), Math.round(kgd) ? sg(kgd) + nf(Math.abs(Math.round(kgd))) : 'Igual') : ''}
      ${A.fmt && B.fmt && A.fmt.id === B.fmt.id ? tot('Marca', esc(scoreText(A.fmt.kind, A.fmt.score, A.fmt.per)), esc(scoreText(B.fmt.kind, B.fmt.score, B.fmt.per)), Math.sign(A.fmt.score - B.fmt.score), A.fmt.score === B.fmt.score ? 'Igual' : A.fmt.score > B.fmt.score ? 'Mejor' : 'Peor') : ''}
    </tbody></table>${secd && Math.abs(secd) >= 60 ? `<p class="muted small">Duró ${Math.round(Math.abs(secd) / 60)} min ${secd > 0 ? 'más' : 'menos'}.</p>` : ''}
    ${A.note || B.note ? `<div class="cmpnotes">${[A, B].filter(h => h.note).map(h => `<p><b>${esc(day(h))}:</b> ${esc(h.note)}</p>`).join('')}</div>` : ''}</section>
    ${main.map(x => { const k = Math.max(x.A.length, x.B.length); return `<section class="card2 cmpx"><header><h2><a href="#ejercicio=${x.id}">${esc(EX[x.id].name)}</a></h2>${delta(x.dir, rowText(x))}</header>
      <table class="cmpt"><thead><tr><th scope="col">Serie</th><th scope="col">${esc(day(A))}</th><th scope="col">${esc(day(B))}</th><th scope="col"><span class="sr">Diferencia</span></th></tr></thead><tbody>
      ${[...Array(k)].map((_, i) => { const d = setDir(x.A[i], x.B[i]); return `<tr><th scope="row">${i + 1}</th><td>${setTxt(x.A[i])}</td><td>${setTxt(x.B[i])}</td><td class="cmpd ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d == null ? '' : d > 0 ? '▲<span class="sr">mejor</span>' : d < 0 ? '▼<span class="sr">peor</span>' : '='}</td></tr>`; }).join('')}
      ${x.m.key === 'rm' && x.va && x.vb ? `<tr class="cmprm"><th scope="row">${gl('1rm', '1RM')}</th><td>${nf(x.va)} kg</td><td>${nf(x.vb)} kg</td><td></td></tr>` : ''}</tbody></table></section>`; }).join('')}
    ${alone.length ? `<section class="card2"><header><h2>Solo en uno de los dos</h2></header><ul class="cmpalone">${alone.map(x => `<li><span>${esc(EX[x.id].name)}</span><span class="muted">${esc(day(x.A.length ? A : B))} · ${(l => `${l.length} ${l.length === 1 ? 'serie' : 'series'}`)(x.A.length ? x.A : x.B)}</span></li>`).join('')}</ul></section>` : ''}`;
}
