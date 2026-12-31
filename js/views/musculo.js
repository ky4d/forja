// Ficha de un músculo: dónde está, qué hace, cuánto lo has trabajado y con qué ejercicios.
// Se abre desde la figura, en su propia ventana para no cerrar lo que haya debajo.
import { AnimationView } from '../anim/view.js';
import { closeSheet } from '../anim/motion.js';
import { EX } from '../data/exercises.js';
import { MUSC } from '../tresd/nombres.js';
import { CUERPO, TODOS_3D, clave3D } from '../tresd/mapa.js';
import { escena3D } from '../tresd/figura.js';
import { store } from '../logic/store.js';
import { bodyData } from './bodymap.js';
import { mountCanvases, openExercise } from './ui.js';
import { ICON } from './icons.js';
import { esc, $, $$ } from '../util.js';

const CORTA = 5;
export function openMuscle(g, { de = '' } = {}) {
  const m = MUSC[g], EJ = escena3D()?.EJ; if (!m || !EJ) return;
  const d = $('#musdlg') || document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'musdlg' })); d.closingFx?.(); d.setAttribute('aria-label', 'Ficha del músculo');
  const con = f => TODOS_3D.filter(id => EX[id] && id !== 'cuerpo' && f(EJ[clave3D(id)], EJ[clave3D(id)].musculos[g] || 0)).map(id => EX[id]);
  const listas = [['Lo trabajan de lleno', con((e, x) => !e.estira && x >= .9)], ['También ayuda en', con((e, x) => !e.estira && x > 0 && x < .9)], ['Para estirarlo', con((e, x) => e.estira && x >= .9)]].filter(l => l[1].length);
  const s = m.de && bodyData(store.get().history, 'semana')[m.de];
  const fila = e => `<button class="irow2" type="button" data-mex="${e.id}"><canvas class="mth" data-ex="${e.id}" aria-hidden="true"></canvas><span class="tx"><strong>${esc(e.name)}</strong></span><span class="chev" aria-hidden="true">›</span></button>`;
  d.innerHTML = `<div class="ficha"><div class="fi-bar"><button class="fi-b" id="mclose" type="button" aria-label="Cerrar">${ICON.back}</button></div>
    <div class="fi-scroll"><div class="foco mu-foco"><div class="fo-fig"><canvas id="mcanvas" aria-hidden="true"></canvas></div></div>
      <div class="fi-info"><h2 class="mu-h">${esc(m.n)}</h2><p class="mu-q">${esc(m.q)}</p><p class="mu-dia"><b>En el día a día.</b> ${esc(m.dia)}</p>
        ${s ? `<p class="mu-sem"><b>${esc(s.text)}</b><span>${esc(s.state)}${m.de === 'core' || m.de === 'espalda' || m.de === 'hombros' || m.de === 'pecho' || m.de === 'gluteos' || m.de === 'gemelos' ? ', contando toda la zona' : ''}</span></p>` : ''}
        ${listas.map(([t, l], i) => `<section class="mu-l"><h3>${t}</h3><div class="ilist">${l.slice(0, CORTA).map(fila).join('')}</div>${l.length > CORTA ? `<button class="btn small" type="button" data-mas="${i}">Ver los ${l.length}</button>` : ''}</section>`).join('')}
      </div></div></div>`;
  const v = new AnimationView($('#mcanvas', d), CUERPO, { autoplay: false, live: true, touch: true, mas: { tinta: { m: { [g]: 1 } }, enfoque: m.vista, lleva: x => { if (x !== g) openMuscle(x, { de }); } } });
  const pon = r => { mountCanvases(r); $$('[data-mex]', r).forEach(b => b.onclick = () => { const id = b.dataset.mex; if (id === de) return closeSheet(d); v.destroy(); d.close(); openExercise(EX[id], { plain: document.documentElement.classList.contains('inlive') }); }); };
  pon(d);
  $$('[data-mas]', d).forEach(b => b.onclick = () => { const l = b.previousElementSibling; l.innerHTML = listas[b.dataset.mas][1].map(fila).join(''); b.remove(); pon(l); });
  $('#mclose', d).onclick = () => closeSheet(d); d.onclick = e => { if (e.target === d) closeSheet(d); }; d.onclose = () => v.destroy();
  $('.fi-scroll', d).scrollTop = 0; if (!d.open) d.showModal();
}
