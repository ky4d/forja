// Cardio por intervalos (#intervalos): elegir o crear una serie, hacerla guiada con pitidos y
// guardar el tiempo de cada tramo. Los tramos por tiempo pasan solos; los de distancia, al tocar.
// Se calcula con la hora real, así que no se desajusta si la pantalla se apaga un momento.
import { EX } from '../data/exercises.js';
import { KINDS, saveCardio, favouriteKind, paceText } from '../logic/cardio.js';
import { allFor, saveMine, removeMine, segments, guess, totalGuess, label, workText, recovery, keyOf, intOf, attempts, bestAvg, avgLap, lapText, metersText, secsText, intText } from '../logic/intervals.js';
import { newId } from '../logic/custom.js';
import { AnimationView } from '../anim/view.js';
import { keepAwake } from '../logic/gym.js';
import { syncAchievements } from '../logic/achievements.js';
import { celebrateHTML } from './achievements.js';
import { beep, unlockAudio } from './player.js';
import { CARDIO_EX } from './card.js';
import { diaryHTML, bindDiary } from './diary.js';
import { gl } from './gloss.js';
import { ICON } from './icons.js';
import { esc, $, $$, fmtTime, iso, today, parseISO } from '../util.js';

const KEY = 'forja.intervalos', PREP = 5;
const NAME = { prep: 'Prepárate', warm: 'Calentamiento', work: 'Fuerte', rest: 'Suave', cool: 'Vuelta a la calma' };
const TIP = { warm: 'Empieza muy suave y ve subiendo poco a poco.', work: 'Fuerte pero controlado: que te cueste hablar.', rest: 'Afloja hasta recuperar el aire. Sigue moviéndote.', cool: 'Muy suave hasta que baje el pulso.' };
let kind = null, draft = null, done = null, off = false, msg = '';
let R = null; // en curso: { x, kind, i (-1 = preparación), acc, t0, laps, moved (s de tramos acabados) }
try { R = JSON.parse(localStorage.getItem(KEY)); if (!(R?.x?.work?.length && KINDS[R.kind])) R = null; else R.t0 = null; } catch { R = null; }
const persist = () => { try { if (R) localStorage.setItem(KEY, JSON.stringify({ ...R, acc: el(), t0: null })); else localStorage.removeItem(KEY); } catch {} };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && R) persist(); });
const el = () => R.acc + (R.t0 ? (Date.now() - R.t0) / 1000 : 0);
export const intervalActive = () => !!R;

// Dibujo de la sesión: una barra por tramo, tan ancha como dura
const bars = (x, k, cur = -1) => { const segs = segments(x); return `<div class="ivbars" aria-hidden="true">${segs.map((s, i) => `<i class="${s.k}${i === cur ? ' on' : i < cur ? ' ok' : ''}" style="flex-grow:${Math.max(12, Math.round(guess(s, k)))}"></i>`).join('')}</div>`; };

export function render(app) {
  let timer = 0, view = null;
  kind ??= favouriteKind();
  const draw = () => {
    clearInterval(timer); view?.destroy(); view = null;
    document.documentElement.classList.toggle('infmt', !!R); document.documentElement.classList.toggle('inlive', !!R); keepAwake(!!R);
    R ? live() : done ? summary() : draft ? editor() : list();
  };

  function list() {
    app.innerHTML = `<section class="wrap pad ivpage icx"><header class="phead2"><span class="ctype">Cardio</span><h1>Intervalos</h1></header>
      <p class="lead">Tramos fuertes con recuperación. ${gl('intervalos', '¿Qué son?')} Mejoran el fondo en menos tiempo, y Forja te avisa con un pitido en cada cambio.</p>
      ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span></div>` : ''}
      <div class="chips scroll" role="group" aria-label="Tipo de cardio">${Object.entries(KINDS).filter(([k]) => k !== 'senderismo').map(([k, v]) => `<button type="button" data-kind="${k}" class="${k === kind ? 'on' : ''}" aria-pressed="${k === kind}">${esc(v.name)}</button>`).join('')}</div>
      <label class="fauto"><input type="checkbox" id="ivoff" ${off ? 'checked' : ''}><span>Ya he calentado: solo los intervalos</span></label>
      <div class="fmgrid">${allFor(kind).map(x => { const n = attempts(kind, keyOf(x.work)).length, b = bestAvg(kind, keyOf(x.work)), y = trim(x);
        return `<article class="card2 fmcard"><span class="fmk iv">${esc(x.custom ? 'Tuyo' : x.level)} · ${Math.round(totalGuess(y, kind) / 60)} min${x.work.some(w => w.m) ? ' aprox.' : ''}</span><h2>${esc(label(x.work))}</h2><p class="ivname"><b>${esc(x.name)}.</b> ${esc(x.desc || '')}</p>
          ${bars(y, kind)}<p class="muted small">Recuperación: ${recovery(x.work)}${y.warm ? ` · ${y.warm} min para calentar` : ''}${y.cool ? ` · ${y.cool} min al final` : ''}</p>
          ${n ? `<p class="fmbest">${ICON.trend}<span>${b ? `Tu mejor media: <b>${lapText(avgLap(b.cardio.int))}</b> · ` : ''}${n} ${n === 1 ? 'vez' : 'veces'}</span></p>` : ''}
          <div class="actions"><button class="btn primary" type="button" data-start="${esc(x.id)}">${ICON.play}Empezar</button>${x.custom ? `<button class="btn" type="button" data-del="${esc(x.id)}">Borrar</button>` : ''}</div></article>`; }).join('')}
        <button class="newcard" type="button" id="ivnew"><strong>Crear los tuyos</strong><span>Cuántos, de cuánto y con qué recuperación.</span></button></div>
      <p class="muted small">Deja la pantalla encendida: con el iPhone bloqueado no suenan los avisos. Si tienes algún problema de corazón o llevas mucho sin moverte, consulta antes con un médico.</p></section>`;
    msg = '';
    $$('[data-kind]', app).forEach(b => b.onclick = () => { kind = b.dataset.kind; draw(); $(`[data-kind="${kind}"]`, app)?.focus({ preventScroll: true }); });
    $('#ivoff', app).onchange = e => { off = e.target.checked; const y = scrollY; draw(); scrollTo(0, y); $('#ivoff', app).focus({ preventScroll: true }); };
    $$('[data-start]', app).forEach(b => b.onclick = () => begin(trim(allFor(kind).find(x => x.id === b.dataset.start))));
    $$('[data-del]', app).forEach(b => b.onclick = () => { if (confirm('¿Borrar estos intervalos? Lo que ya hiciste se queda en el historial.')) { removeMine(b.dataset.del); draw(); } });
    $('#ivnew', app).onclick = () => { draft = { name: '', n: 6, unit: kind === 'correr' || kind === 'remo' || kind === 'nadar' ? 'm' : 's', m: kind === 'nadar' ? 50 : kind === 'remo' ? 500 : 400, s: 60, r: 60, warm: 8, cool: 5 }; draw(); scrollTo(0, 0); };
  }
  const trim = x => off ? { ...x, warm: 0, cool: 0 } : x;

  function editor() {
    const d = draft, num = (id, t, v, a, b, st = 1) => `<label class="nf"><span>${t}</span><input id="${id}" type="number" inputmode="numeric" min="${a}" max="${b}" step="${st}" value="${v}"></label>`;
    app.innerHTML = `<section class="wrap pad ivpage icx"><button class="link exback" type="button" id="edno">‹ Intervalos</button><header class="phead2"><h1>Crear los tuyos</h1></header>
      <form class="card2 ivform" id="edf" novalidate><label class="nf wide"><span>Nombre</span><input id="edname" maxlength="40" value="${esc(d.name)}" placeholder="Ej.: Series del jueves"></label>
        <div class="nf"><span>Cada tramo se mide por</span><div class="seg" role="group" aria-label="Medida">${[['s', 'Tiempo'], ['m', 'Distancia']].map(([k, t]) => `<button type="button" data-u="${k}" class="${k === d.unit ? 'on' : ''}" aria-pressed="${k === d.unit}">${t}</button>`).join('')}</div></div>
        <div class="ivnums">${num('edn', 'Tramos', d.n, 2, 30)}${d.unit === 'm' ? num('edv', 'Metros', d.m, 25, 5000, 25) : num('edv', 'Segundos', d.s, 10, 1200, 5)}${num('edr', 'Recuperación (s)', d.r, 0, 600, 5)}${num('edw', 'Calentar (min)', d.warm, 0, 30)}${num('edc', 'Al final (min)', d.cool, 0, 30)}</div>
        <div id="edprev"></div><button class="btn primary wide" type="submit">Guardar</button></form></section>`;
    const lim = (id, a, b, z) => { const v = Math.round(parseFloat($('#' + id, app).value)); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : z; };
    const read = () => { d.name = $('#edname', app).value; d.n = lim('edn', 2, 30, 6); d.unit === 'm' ? d.m = lim('edv', 25, 5000, 400) : d.s = lim('edv', 10, 1200, 60); d.r = lim('edr', 0, 600, 60); d.warm = lim('edw', 0, 30, 0); d.cool = lim('edc', 0, 30, 0); };
    const make = () => ({ kind, custom: true, name: d.name.trim() || 'Mis intervalos', desc: '', warm: d.warm, cool: d.cool, work: Array.from({ length: d.n }, () => ({ [d.unit]: d.unit === 'm' ? d.m : d.s, r: d.r })) });
    const prev = () => { read(); const x = make(); $('#edprev', app).innerHTML = `<p><b>${esc(label(x.work))}</b> · unos ${Math.round(totalGuess(x, kind) / 60)} min</p>${bars(x, kind)}`; };
    prev();
    $$('input[type=number]', app).forEach(i => i.oninput = prev);
    $$('[data-u]', app).forEach(b => b.onclick = () => { read(); d.unit = b.dataset.u; draw(); $(`[data-u="${d.unit}"]`, app).focus(); });
    $('#edno', app).onclick = () => { draft = null; draw(); };
    $('#edf', app).onsubmit = e => { e.preventDefault(); read(); saveMine({ id: newId('int'), ...make() }); draft = null; msg = 'Guardados. Los tienes al final de la lista.'; draw(); scrollTo(0, 0); };
  }

  function begin(x) {
    unlockAudio(); done = null;
    R = { x, kind, i: -1, acc: 0, t0: Date.now(), laps: [], moved: 0 };
    persist(); draw(); scrollTo(0, 0);
  }

  function live() {
    const segs = segments(R.x), nWork = R.x.work.length, sgOf = i => i < 0 ? { k: 'prep', s: PREP } : segs[i], ex = EX[CARDIO_EX[R.kind]];
    const total = segs.reduce((t, s) => t + guess(s, R.kind), 0), last = attempts(R.kind, keyOf(R.x.work))[0];
    app.innerHTML = `<section class="play live2 fmlive ivlive"><div class="wrap">
      <div class="ptop"><button class="pround" id="ivq" type="button" aria-label="Salir sin terminar (queda en pausa)">${ICON.down}</button>
        <div class="ptitle"><span class="ctype">${esc(KINDS[R.kind].name)} · intervalos</span><strong>${esc(label(R.x.work))}</strong></div>
        <span class="clock" id="ivtot" title="Tiempo total"></span><button class="btn small pendbtn" id="ivend" type="button">Terminar</button></div>
      <div id="ivb"></div>
      <div class="pgrid"><div class="stage big" id="ivstage"><canvas id="ivcv"></canvas></div>
      <div class="pside"><div class="pcard"><div class="pmain"><p class="pset" id="ivset"></p><h1 id="ivname"></h1><p class="muted fmnext" id="ivnext"></p></div>
        <div class="pring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rt" cx="60" cy="60" r="52"/><circle class="rv" id="ivring" cx="60" cy="60" r="52" pathLength="100"/></svg><div class="count" id="ivcount"></div></div></div>
        <p class="hint" id="ivtip"></p><ol class="ivlaps" id="ivlaps" aria-label="Tramos hechos"></ol>
        ${last ? `<p class="muted small">La última vez: ${esc(intText(last.cardio.int))}.</p>` : ''}
        <div class="pdock"><button class="btn primary wide" id="ivgo" type="button"></button>
          <div class="ctrls"><button class="pround big" id="ivprev" type="button" aria-label="Repetir este tramo o volver al anterior">${ICON.prev}</button><button class="pplay" id="ivplay" type="button"></button><button class="pround big" id="ivskip" type="button" aria-label="Pasar al siguiente tramo">${ICON.next}</button></div></div>
      </div></div></div></section>`;
    const $i = id => $('#' + id, app);
    if (ex) view = new AnimationView($i('ivcv'), ex, { autoplay: true, live: true, touch: true }); else $i('ivstage').hidden = true;
    let drawn = null, tic = '';
    // Pasa al tramo siguiente; left: segundos de más que ya son del siguiente
    const advance = (left = 0, quiet = false) => {
      const s = sgOf(R.i), e = Math.max(0, el() - left);
      if (s.k === 'work') R.laps[s.n] = Math.round(e * 10) / 10;
      if (s.k !== 'prep') R.moved += e;
      R.i++; R.acc = left; if (R.t0) R.t0 = Date.now();
      if (R.i >= segs.length) { R.i = segs.length; return finish(); }
      if (!quiet) beep(sgOf(R.i).k === 'work' ? 1200 : 600, .3);
      persist();
    };
    const paint = () => {
      if (!R) return;
      let s = sgOf(R.i), e = el();
      while (s.s != null && e >= s.s) { advance(e - s.s); if (!R) return; s = sgOf(R.i); e = el(); }
      const playing = !!R.t0, left = s.s != null ? s.s - e : null, work = s.k === 'work';
      if (view) { view.playing = playing && s.k !== 'prep'; view.speed = work ? 1.35 : .6; }
      $i('ivstage').classList.toggle('resting', !work);
      app.querySelector('.ivlive').dataset.k = s.k;
      $i('ivtot').textContent = fmtTime(Math.floor(R.moved + (s.k === 'prep' ? 0 : e)));
      $i('ivcount').innerHTML = `<b class="t">${fmtTime(left ?? Math.floor(e))}</b><span>${left != null ? (s.k === 'prep' ? 'empieza en' : 'quedan') : metersText(s.m)}</span>`;
      $i('ivring').style.strokeDasharray = `${left != null ? Math.max(0, Math.min(1, left / s.s)) * 100 : 100} 100`;
      if (drawn !== R.i) {
        drawn = R.i; const nx = segs[R.i + 1], w = work || s.k === 'rest';
        $i('ivb').innerHTML = bars(R.x, R.kind, R.i);
        $i('ivset').textContent = s.k === 'prep' ? 'Empezamos' : w ? `${work ? 'Tramo' : 'Recuperación'} ${s.n + 1} de ${work ? nWork : nWork - 1}` : NAME[s.k];
        $i('ivname').textContent = work ? `${NAME.work} · ${workText(s)}` : s.k === 'rest' ? `${NAME.rest} · ${secsText(s.s)}` : NAME[s.k];
        $i('ivnext').textContent = nx ? `Después: ${nx.k === 'work' ? `fuerte ${workText(nx)}` : nx.k === 'rest' ? `suave ${secsText(nx.s)}` : NAME[nx.k].toLowerCase()}` : 'Último tramo';
        $i('ivtip').textContent = TIP[s.k] || '';
        $i('ivgo').innerHTML = work && s.m ? `${ICON.check}He hecho los ${metersText(s.m)}` : s.k === 'rest' ? `${ICON.plus}15 s más de recuperación` : ''; $i('ivgo').hidden = !(work && s.m || s.k === 'rest');
        $i('ivlaps').innerHTML = R.laps.map((l, k) => l != null && R.x.work[k].m ? `<li><span>${k + 1}</span><b>${lapText(l)}</b></li>` : '').join('');
        $i('ivprev').disabled = R.i < 0; tic = '';
      }
      $i('ivplay').innerHTML = playing ? `${ICON.pause}<span>Pausa</span>` : `${ICON.play}<span>Seguir</span>`; $i('ivplay').classList.toggle('paused', !playing);
      const lc = left == null ? 0 : Math.ceil(left); if (playing && lc <= 3 && lc > 0 && tic !== R.i + '|' + lc) { tic = R.i + '|' + lc; beep(740, .1); }
    };
    const stop = () => { R.acc = el(); R.t0 = null; persist(); };
    paint(); timer = setInterval(paint, 100);
    $i('ivplay').onclick = () => { unlockAudio(); if (R.t0) stop(); else R.t0 = Date.now(); paint(); };
    $i('ivskip').onclick = () => { advance(); if (R) paint(); };
    $i('ivgo').onclick = () => { if (sgOf(R.i).k === 'rest') { R.acc -= 15; persist(); } else advance(); if (R) paint(); };
    $i('ivprev').onclick = () => { // a los 3 s de empezar vuelve al tramo anterior; después, repite este
      if (el() < 3 && R.i > 0) { R.i--; const s = sgOf(R.i); if (s.k === 'work') delete R.laps[s.n]; }
      R.laps.length = R.laps.findLastIndex(x => x != null) + 1; R.acc = 0; if (R.t0) R.t0 = Date.now(); persist(); paint();
    };
    $i('ivq').onclick = () => { stop(); location.hash = 'cardio'; };
    $i('ivend').onclick = () => { if (!R.laps.length) { if (confirm('Aún no has hecho ningún tramo. ¿Salir sin guardar?')) { R = null; persist(); draw(); } } else { const s = sgOf(R.i); if (s?.k !== 'prep') R.moved += el(); finish(); } };
  }

  function finish() {
    const laps = [...R.laps].map(x => x ?? null), m = R.x.work.reduce((t, w, k) => t + (laps[k] ? w.m || 0 : 0), 0);
    if (!laps.some(Boolean)) { R = null; persist(); draw(); return; }
    done = { x: R.x, kind: R.kind, secs: Math.round(R.moved), laps, m, saved: null };
    beep(500, .7); R = null; persist(); draw(); scrollTo(0, 0);
  }

  function summary() {
    const d = done, int = intOf(d.x, d.laps.filter(Boolean)), avg = avgLap(int), swim = d.kind === 'nadar', kn = KINDS[d.kind], best = Math.min(...d.laps.filter(Boolean));
    const cmp = d.saved && avg ? d.prev ? avg < avgLap(d.prev.cardio.int) - .05 && int.laps.length === int.n ? `¡Tu mejor media! Antes: ${lapText(avgLap(d.prev.cardio.int))}` : `Tu mejor media sigue en ${lapText(avgLap(d.prev.cardio.int))}` : 'Primera marca: ya tienes algo que batir.' : '';
    app.innerHTML = `<section class="wrap pad ivpage icx"><header class="phead2"><span class="ctype">${esc(kn.name)} · ${fmtTime(d.secs)}</span><h1>${esc(int.label)}</h1></header>
      <div class="todaymini fmres"><div><span class="ctype">Tu resultado</span><strong>${avg ? `Media de ${lapText(avg)}` : `${int.laps.length} de ${int.n} tramos`}</strong><span class="tm-meta">${avg ? `por ${metersText(int.m)} · ${esc(paceText(d.kind, avg, int.m / 1000))}` : 'Hechos'}</span>${cmp ? `<span class="tm-meta">${cmp}</span>` : ''}</div></div>
      ${d.x.work.some(w => w.m) ? `<section class="card2"><header><h2>Tramo a tramo</h2></header><ol class="ivres">${d.laps.map((l, k) => l ? `<li${l === best ? ' class="top"' : ''}><span>${k + 1}</span><div class="ivlb"><i style="width:${Math.round(l / Math.max(...d.laps) * 100)}%"></i></div><b>${lapText(l)}</b></li>` : '').join('')}</ol></section>` : ''}
      ${d.saved ? `${celebrateHTML(d.ach)}<div class="card2">${diaryHTML(d.saved)}</div><div class="actions"><a class="btn primary" href="#cardio">Ver mi cardio</a><button class="btn" type="button" id="ivagain">Otra vez</button><button class="btn" type="button" id="ivback">Volver a Intervalos</button></div>`
        : `<section class="card2"><header><h2>Antes de guardar</h2></header><label class="nf wide"><span>Distancia total en ${swim ? 'metros' : 'km'}, contando lo suave (opcional)</span><input id="ivkm" type="number" inputmode="decimal" min="0" step="any" placeholder="${d.m ? `Solo los tramos: ${swim ? d.m : (d.m / 1000).toLocaleString('es-ES')}` : 'La que marca la máquina o el reloj'}"></label>
          <div class="actions"><button class="btn primary" type="button" id="ivsave">${ICON.check}Guardar</button><button class="btn" type="button" id="ivdrop">Descartar</button></div></section>`}</section>`;
    $('#ivsave', app)?.addEventListener('click', () => {
      const v = parseFloat(String($('#ivkm', app).value).replace(',', '.')) || 0, km = Math.max(swim ? v / 1000 : v, d.m / 1000);
      d.prev = bestAvg(d.kind, int.key); d.saved = saveCardio({ kind: d.kind, secs: Math.max(1, d.secs), km, int, name: `${kn.name} · ${int.label}` }).entry; d.ach = syncAchievements(); draw(); scrollTo(0, 0);
    });
    $('#ivdrop', app)?.addEventListener('click', () => { if (confirm('¿Descartar esta sesión?')) { done = null; draw(); } });
    $('#ivagain', app)?.addEventListener('click', () => begin(d.x));
    $('#ivback', app)?.addEventListener('click', () => { done = null; draw(); scrollTo(0, 0); });
    bindDiary(app, d.saved);
  }

  draw();
  return () => {
    clearInterval(timer); view?.destroy();
    if (R?.t0) { R.acc = el(); R.t0 = null; }
    persist(); keepAwake(false); draft = null; if (done?.saved) done = null;
    document.documentElement.classList.remove('infmt', 'inlive');
  };
}
