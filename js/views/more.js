// «Más» de Progreso: lo que no se mira a diario, en una lista.
import { ICON } from './icons.js';
import { linkRow } from './fold.js';
import { evaluate, unseenCount } from '../logic/achievements.js';
import { esc, today } from '../util.js';

export const MORE = ['resumen', 'logros', 'metas', 'series', 'tests', 'comparar', 'ano'];

export function render(app) {
  const L = evaluate().level, n = unseenCount(), y = today().getFullYear();
  app.innerHTML = `<section class="wrap pad morepage">
    <header class="phead2"><span class="ctype">Progreso</span><h1>Más</h1></header>
    <div class="folds">
      ${linkRow('resumen', { icon: ICON.cal, title: 'Resumen del mes', sub: 'Días, kilos, récords y cambios del cuerpo' })}
      ${linkRow('logros', { icon: ICON.star, title: 'Logros', sub: `Nivel ${L.n} · ${esc(L.title)}${n ? ` · ${n} ${n === 1 ? 'nuevo' : 'nuevos'}` : ''}`, cls: n ? 'newdot' : '' })}
      ${linkRow('metas', { icon: ICON.target, title: 'Metas', sub: 'Una marca, una fecha y el camino' })}
      ${linkRow('series', { icon: ICON.layers, title: 'Series de la semana', sub: 'Qué músculos se quedan cortos' })}
      ${linkRow('tests', { icon: ICON.gauge, title: 'Tests de forma', sub: 'Flexiones, plancha y sentadillas cada 4 semanas' })}
      ${linkRow('comparar', { icon: ICON.swap, title: 'Comparar dos entrenos', sub: 'Serie a serie: qué ha subido y qué ha bajado' })}
      ${linkRow('ano', { icon: ICON.trend, title: 'Tu año', sub: `El resumen de ${y}, pantalla a pantalla` })}
    </div>
  </section>`;
}
