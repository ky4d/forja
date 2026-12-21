// Calculadora de discos (#discos): peso total → discos de cada lado, con la barra
// y los discos que haya en tu gimnasio.
import { store } from '../logic/store.js';
import { ALL_PLATES, BARS, platePrefs, savePlatePrefs, platesFor, plateSVG, plateText, usesBar } from '../logic/plates.js';
import { esc, $, $$ } from '../util.js';

let kg = null;
const nf = n => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });

export function render(app) {
  if (kg == null) {
    // Empieza con el último peso que usaste con barra
    const last = store.get().history.flatMap(h => h.log || []).find(s => s.kg && usesBar(s.ex));
    kg = last?.kg || 60;
  }
  draw(app);
}

function draw(app) {
  const p = platePrefs(), r = platesFor(kg, p);
  const step = Math.min(...p.avail) * 2;
  const quick = [40, 60, 80, 100, 120, 140];
  app.innerHTML = `<section class="wrap pad platepage">
    <h1>Calculadora de discos</h1>
    <p class="lead">Pon el peso total que quieres levantar y te digo qué discos van a cada lado de la barra.</p>
    <div class="panel pcalc">
      <div class="fstep big"><span>Peso total (kg)</span>
        <div><button class="btn round" type="button" data-d="${-step}" aria-label="Menos">−</button>
        <input id="pkg" type="number" inputmode="decimal" min="0" step="${step}" value="${kg}" aria-label="Peso total en kilos">
        <button class="btn round" type="button" data-d="${step}" aria-label="Más">+</button></div></div>
      <div class="chips scroll" aria-label="Pesos rápidos">${quick.map(q => `<button type="button" data-q="${q}" class="${q === kg ? 'on' : ''}">${q} kg</button>`).join('')}</div>
      <div class="pbig" id="pout">${out(r, p)}</div>
    </div>

    <h2>Tu gimnasio</h2>
    <div class="two">
      <div><h3>Barra</h3>
        <div class="list">${BARS.map(([v, n]) => `<label class="row radio"><input type="radio" name="bar" value="${v}" ${v === p.bar ? 'checked' : ''}><strong>${esc(n)}</strong></label>`).join('')}</div>
      </div>
      <div><h3>Discos disponibles</h3>
        <p class="muted small">Desmarca los que no haya. Se usa la misma configuración en las series de aproximación y al entrenar.</p>
        <div class="pavail">${ALL_PLATES.map(w => `<label class="pchip"><input type="checkbox" data-plate="${w}" ${p.avail.includes(w) ? 'checked' : ''}><span>${nf(w)} kg</span></label>`).join('')}</div>
      </div>
    </div>
  </section>`;

  const set = v => { kg = Math.max(0, Math.round(v * 100) / 100); $('#pkg', app).value = kg; $('#pout', app).innerHTML = out(platesFor(kg, platePrefs()), platePrefs()); $$('[data-q]', app).forEach(b => b.classList.toggle('on', +b.dataset.q === kg)); };
  $$('[data-d]', app).forEach(b => b.onclick = () => set(kg + +b.dataset.d));
  $$('[data-q]', app).forEach(b => b.onclick = () => set(+b.dataset.q));
  $('#pkg', app).oninput = e => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (v >= 0) { kg = v; $('#pout', app).innerHTML = out(platesFor(kg, platePrefs()), platePrefs()); } };
  $$('input[name="bar"]', app).forEach(i => i.onchange = () => { savePlatePrefs({ bar: +i.value }); draw(app); });
  $$('[data-plate]', app).forEach(i => i.onchange = () => {
    const avail = $$('[data-plate]', app).filter(x => x.checked).map(x => +x.dataset.plate);
    if (!avail.length) { i.checked = true; return; }
    savePlatePrefs({ avail }); draw(app);
  });
}

function out(r, p) {
  const n = r.side.length;
  return `${plateSVG(kg, p)}
    <p class="ptext"><b>${esc(plateText(kg, p))}</b></p>
    <p class="muted small">${r.below ? '' : `Barra de ${nf(p.bar)} kg + ${n} ${n === 1 ? 'disco' : 'discos'} a cada lado = ${nf(r.total)} kg.`}${!r.exact && !r.below ? ` Con tus discos no se puede hacer ${nf(kg)} kg exactos.` : ''}</p>`;
}
