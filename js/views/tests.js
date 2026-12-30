// Tests de forma (#tests): flexiones, plancha y sentadillas en un minuto cada 4 semanas.
import { EX } from '../data/exercises.js';
import { AnimationView } from '../anim/view.js';
import { TESTS, TEST, EVERY, listOf, addTest, removeTest, nextOf, varOf } from '../logic/tests.js';
import { hurts, ZONES } from '../logic/pain.js';
import { keepAwake } from '../logic/gym.js';
import { beep, unlockAudio } from './player.js';
import { lineChart } from './charts.js';
import { ICON } from './icons.js';
import { esc, $, $$, parseISO, fmtTime } from '../util.js';

const dl = d => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const val = (t, v) => t.unit === 's' ? (v >= 60 ? `${fmtTime(v)} min` : `${v} s`) : `${v} ${v === 1 ? 'rep' : 'reps'}`;
let T = null, msg = ''; // prueba en curso: { id, var, state: 'intro'|'prep'|'run'|'save', t0, v }

export function render(app) {
  let timer = 0;
  const draw = () => { clearInterval(timer); document.documentElement.classList.toggle('inlive', T?.state === 'run'); keepAwake(T?.state === 'run'); T ? run() : list(); };

  function list() {
    app.innerHTML = `<section class="wrap pad tests">
      <header class="phead2"><span class="ctype">Cada 4 semanas</span><h1>Tests de forma</h1></header>
      <p class="lead">Tres pruebas cortas para ver cuánto mejoras. Hazlas descansado, tras calentar unos minutos y siempre igual, para que se puedan comparar.</p>
      ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span></div>` : ''}
      <div class="tgrid">${TESTS.map(t => {
        const n = nextOf(t.id), v = n.last ? varOf(n.last) : null, l = v ? listOf(t.id, v) : [], first = l[0], last = n.last, diff = l.length > 1 ? last.v - first.v : null;
        return `<article class="card2 tcard" data-t="${t.id}"><header><h2>${esc(t.name)}</h2></header>
          ${last ? `<div class="tnow"><b>${esc(val(t, last.v))}</b>${diff != null ? `<span class="${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : '−'}${esc(val(t, Math.abs(diff)))} desde el ${esc(dl(parseISO(first.date)))}</span>` : `<span class="muted">${esc(dl(parseISO(last.date)))} · tu punto de partida</span>`}</div>
            ${t.vars.length > 1 ? `<p class="muted small">Variante: ${esc(t.vars.find(x => x.id === v)?.name || '')}</p>` : ''}
            ${l.length > 1 ? `<div class="tchart"></div>` : ''}` : `<p class="muted">${esc(t.how)}</p>`}
          <p class="small ${n.last && n.days <= 0 ? 'tdue' : 'muted'}">${!n.last ? 'Aún no la has hecho.' : n.days <= 0 ? 'Ya toca repetirla.' : `Repítela el ${esc(dl(n.due))} (en ${n.days} ${n.days === 1 ? 'día' : 'días'}).`}</p>
          <button class="btn${!n.last || n.days <= 0 ? ' primary' : ''} wide" type="button" data-go="${t.id}">${n.last ? 'Repetir la prueba' : 'Hacer la prueba'}</button>
          ${last ? `<button class="link small tdel" type="button" data-del="${t.id}">Borrar el último resultado</button>` : ''}</article>`;
      }).join('')}</div></section>`;
    msg = '';
    $$('.tcard', app).forEach(c => { const box = $('.tchart', c), t = TEST[c.dataset.t]; if (!box) return; const v = varOf(nextOf(t.id).last);
      lineChart(box, listOf(t.id, v).map(e => ({ t: parseISO(e.date), y: e.v, tip: [dl(parseISO(e.date)), val(t, e.v)] })), { height: 150, fmt: v => v.toLocaleString('es-ES') }); });
    $$('[data-go]', app).forEach(b => b.onclick = () => { const l = nextOf(b.dataset.go).last; T = { id: b.dataset.go, var: l ? varOf(l) : TEST[b.dataset.go].vars[0].id, state: 'intro' }; draw(); scrollTo(0, 0); });
    $$('[data-del]', app).forEach(b => b.onclick = () => { const l = nextOf(b.dataset.del).last; if (confirm('¿Borrar el último resultado de esta prueba?')) { removeTest(l.id, varOf(l), l.date); msg = 'Resultado borrado.'; draw(); } });
  }

  function run() {
    const t = TEST[T.id], z = hurts(T.var), prev = listOf(t.id, T.var).at(-1), st = T.state;
    app.innerHTML = `<section class="wrap pad tests"><button class="link exback" type="button" id="tback">‹ Todas las pruebas</button>
      <header class="phead2"><h1>${esc(t.name)}</h1></header>
      <div class="card2 trun"><canvas id="tcv" aria-hidden="true"></canvas>
      ${st === 'intro' ? `<p>${esc(t.how)}</p>
          ${t.vars.length > 1 ? `<div class="seg" role="group" aria-label="Variante">${t.vars.map(v => `<button type="button" data-var="${v.id}" class="${v.id === T.var ? 'on' : ''}" aria-pressed="${v.id === T.var}">${esc(v.name)}</button>`).join('')}</div>` : ''}
          ${z ? `<p class="sugg down">Marcaste molestia en ${esc(ZONES[z].de)} y esta prueba la carga. Mejor déjala para cuando no moleste.</p>` : ''}
          ${prev ? `<p class="muted">La última vez: <b>${esc(val(t, prev.v))}</b>.</p>` : ''}
          <button class="btn primary wide" type="button" id="tgo">${ICON.play}${t.kind === 'libre' ? 'Ya las he hecho: apuntar' : 'Empezar'}</button>`
      : st === 'save' ? `<p>${t.unit === 's' ? 'Este es tu tiempo. Corrígelo si hace falta:' : '¿Cuántas has hecho?'}</p>
          <div class="fstep big"><div><button class="btn round" type="button" data-d="-1" aria-label="Menos">−</button><input id="tv" type="number" inputmode="numeric" min="0" max="3600" value="${T.v}" aria-label="${t.unit === 's' ? 'Segundos' : 'Repeticiones'}"><button class="btn round" type="button" data-d="1" aria-label="Más">+</button></div><span>${t.unit === 's' ? 'segundos' : 'repeticiones'}</span></div>
          <button class="btn primary wide" type="button" id="tsave">${ICON.check}Guardar resultado</button>`
      : `<div class="tclock" id="tclock" role="timer"></div><p class="muted" id="tsay" role="status"></p>
          <button class="btn primary wide" type="button" id="tstop">${t.kind === 'crono' ? 'Parar' : 'Terminar antes'}</button>`}
      </div></section>`;
    const view = new AnimationView($('#tcv', app), EX[T.var], { live: true, touch: true });
    $('#tback', app).onclick = () => { T = null; draw(); };
    $$('[data-var]', app).forEach(b => b.onclick = () => { T.var = b.dataset.var; draw(); });
    $('#tgo', app)?.addEventListener('click', () => {
      unlockAudio();
      if (t.kind === 'libre') { T.state = 'save'; T.v = prev?.v || 10; } else { T.state = 'run'; T.t0 = Date.now() + 5000; T.beeped = null; }
      draw();
    });
    const toSave = v => { T.state = 'save'; T.v = v; draw(); };
    $('#tstop', app)?.addEventListener('click', () => {
      const e = (Date.now() - T.t0) / 1000;
      if (e < 0) { T.state = 'intro'; return draw(); }
      toSave(t.kind === 'crono' ? Math.max(1, Math.floor(e)) : prev?.v || 20);
    });
    $$('[data-d]', app).forEach(b => b.onclick = () => { const i = $('#tv', app); i.value = Math.max(0, (parseInt(i.value) || 0) + +b.dataset.d); });
    $('#tsave', app)?.addEventListener('click', () => {
      const v = Math.min(3600, Math.max(0, parseInt($('#tv', app).value) || 0));
      if (!v) { $('#tv', app).focus(); return; }
      addTest(t.id, T.var, v);
      msg = !prev ? `Guardado: ${val(t, v)}. Es tu punto de partida; repítela en ${EVERY / 7} semanas.` : v > prev.v ? `¡Has mejorado! ${val(t, v)}, ${val(t, v - prev.v)} más que la última vez.` : `Guardado: ${val(t, v)}. La última vez hiciste ${val(t, prev.v)}.`;
      T = null; draw(); scrollTo(0, 0);
    });
    if (st === 'run') {
      const tick = () => {
        const e = (Date.now() - T.t0) / 1000, c = $('#tclock', app), s = $('#tsay', app);
        const prep = e < 0, left = prep ? Math.ceil(-e) : t.kind === 'minuto' ? Math.ceil(60 - e) : null;
        const say = prep ? 'Prepárate…' : t.kind === 'minuto' ? '¡Cuenta las repeticiones!' : '¡Aguanta!';
        c.textContent = prep ? left : fmtTime(t.kind === 'minuto' ? 60 - e : Math.floor(e));
        if (s.textContent !== say) { s.textContent = say; if (!prep) beep(1200, .3); }
        view.playing = !prep;
        if (left != null && left <= 3 && left > 0 && T.beeped !== `${prep}${left}`) { T.beeped = `${prep}${left}`; beep(740, .1); }
        if (!prep && t.kind === 'minuto' && e >= 60) { beep(500, .7); toSave(prev?.v || 20); }
      };
      tick(); timer = setInterval(tick, 100);
    }
  }
  draw();
  return () => { clearInterval(timer); T = null; keepAwake(false); document.documentElement.classList.remove('inlive'); };
}
