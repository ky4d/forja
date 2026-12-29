// Gráficas SVG mínimas (barras, línea temporal, mapa de calor) con tooltip.
// Se redibujan al cambiar el ancho del contenedor.
import { esc } from '../util.js';
import { an, whenSeen } from '../anim/motion.js';

// Alturas de la última vez que se dibujó cada gráfica en esta pantalla: al cambiar de dato,
// las barras pasan de una altura a otra en vez de volver a crecer
const last = new Map();
export const forgetCharts = () => last.clear();

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent?.append(n);
  return n;
};

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v)), f = v / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

// Tooltip: lines = [título, detalle...]
function tooltip(box) {
  const t = document.createElement('div');
  t.className = 'tip'; t.hidden = true; t.setAttribute('role', 'status');
  box.append(t);
  return {
    show(lines, x, y) {
      t.innerHTML = lines.map((l, i) => i ? `<span>${esc(l)}</span>` : `<b>${esc(l)}</b>`).join('');
      t.hidden = false;
      const bw = box.clientWidth, tw = t.offsetWidth;
      t.style.left = Math.max(0, Math.min(bw - tw, x - tw / 2)) + 'px';
      t.style.top = Math.max(0, y - t.offsetHeight - 10) + 'px';
    },
    hide() { t.hidden = true; },
  };
}

function mount(box, draw) {
  box.classList.add('chart');
  let w = 0, first = true; // solo se anima al aparecer, no al girar el móvil
  const run = () => { const nw = box.clientWidth; if (nw && nw !== w) { w = nw; box.querySelectorAll('svg,.tip').forEach(n => n.remove()); draw(w, first); first = false; } };
  const ro = new ResizeObserver(run);
  ro.observe(box);
  run();
}

const yAxis = (svg, W, H, m, max, fmt) => {
  const g = el('g', { class: 'grid' }, svg);
  for (let i = 0; i <= 2; i++) {
    const v = max * i / 2, y = H - m.b - (H - m.t - m.b) * i / 2;
    el('line', { x1: m.l, x2: W - m.r, y1: y, y2: y }, g);
    el('text', { x: m.l - 6, y: y + 4, 'text-anchor': 'end' }, g).textContent = fmt(v);
  }
};

// items: [{ label, value, tip: [..] }]
export function barChart(box, items, { fmt = v => v, height = 200, highlightLast = true } = {}) {
  const old = last.get(box.id), rel = items.map(i => i.value), top = niceMax(Math.max(...rel));
  if (box.id) last.set(box.id, rel.map(v => v / top));
  mount(box, (W, first) => {
    const anims = [], H = height, m = { t: 12, r: 4, b: 24, l: 40 };
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img' }, box);
    const max = niceMax(Math.max(...items.map(i => i.value)));
    yAxis(svg, W, H, m, max, fmt);
    const pw = W - m.l - m.r, band = pw / items.length, bw = Math.max(4, Math.min(36, band * .62));
    const ph = H - m.t - m.b, every = Math.ceil(items.length * 46 / pw);
    const tip = tooltip(box);
    items.forEach((it, i) => {
      const cx = m.l + band * (i + .5), h = it.value / max * ph, x = cx - bw / 2, y = H - m.b - h;
      if (h > 0) {
        const r = Math.min(4, h, bw / 2);
        const bar = el('path', { class: 'bar' + (highlightLast && i === items.length - 1 ? ' last' : ''), d: `M${x},${H - m.b}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${H - m.b}Z` }, svg);
        const from = old?.length === items.length ? old[i] * ph / h : 0;
        if (first) anims.push(an(bar, [{ transform: `scaleY(${from})` }, { transform: 'none' }], 420, { delay: old ? 0 : i * 35 }));
      }
      if ((items.length - 1 - i) % every === 0) el('text', { class: 'xl', x: cx, y: H - 6, 'text-anchor': 'middle' }, svg).textContent = it.label;
      const hit = el('rect', { class: 'hit', x: m.l + band * i, y: m.t, width: band, height: ph, tabindex: 0 }, svg);
      const on = () => { hit.classList.add('on'); tip.show(it.tip, cx, Math.min(y, H - m.b - 4)); };
      const off = () => { hit.classList.remove('on'); tip.hide(); };
      hit.addEventListener('pointerenter', on); hit.addEventListener('focus', on);
      hit.addEventListener('pointerleave', off); hit.addEventListener('blur', off);
    });
    whenSeen(svg, anims);
    svg.setAttribute('aria-label', items.map(i => `${i.label}: ${fmt(i.value)}`).join('; '));
  });
}

// pts: [{ t: Date, y, tip: [..] }] en orden cronológico
export function lineChart(box, pts, { fmt = v => v, height = 220, dateFmt } = {}) {
  mount(box, (W, first) => {
    const anims = [], H = height, m = { t: 14, r: 12, b: 24, l: 44 };
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img' }, box);
    const ys = pts.map(p => p.y), lo0 = Math.min(...ys), hi0 = Math.max(...ys);
    const span = Math.max(hi0 - lo0, Math.abs(hi0) * .1, 1);
    const step = niceMax(span / 2) / 2 || 1;
    const lo = Math.floor((lo0 - span * .15) / step) * step, hi = Math.ceil((hi0 + span * .15) / step) * step;
    const t0 = +pts[0].t, t1 = Math.max(+pts.at(-1).t, t0 + 864e5);
    const X = t => m.l + (W - m.l - m.r) * (pts.length === 1 ? .5 : (t - t0) / (t1 - t0));
    const Y = v => H - m.b - (H - m.t - m.b) * (v - lo) / (hi - lo);
    const g = el('g', { class: 'grid' }, svg);
    for (let i = 0; i <= 2; i++) {
      const v = lo + (hi - lo) * i / 2, y = Y(v);
      el('line', { x1: m.l, x2: W - m.r, y1: y, y2: y }, g);
      el('text', { x: m.l - 6, y: y + 4, 'text-anchor': 'end' }, g).textContent = fmt(v);
    }
    const df = dateFmt || (d => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }));
    const ticks = pts.length < 2 ? [pts[0]] : [pts[0], pts[Math.floor((pts.length - 1) / 2)], pts.at(-1)];
    [...new Set(ticks)].forEach((p, i, a) => el('text', { class: 'xl', x: X(+p.t), y: H - 6, 'text-anchor': a.length === 1 ? 'middle' : i === 0 ? 'start' : i === a.length - 1 ? 'end' : 'middle' }, svg).textContent = df(p.t));
    if (pts.length > 1) {
      const line = el('path', { class: 'line', d: pts.map((p, i) => `${i ? 'L' : 'M'}${X(+p.t)},${Y(p.y)}`).join('') }, svg), len = first ? Math.ceil(line.getTotalLength()) : 0;
      if (len) anims.push(an(line, [{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }], 700));
    }
    const cross = el('line', { class: 'cross', y1: m.t, y2: H - m.b, x1: 0, x2: 0, visibility: 'hidden' }, svg);
    pts.forEach((p, i) => { const dot = el('circle', { class: 'dot' + (i === pts.length - 1 ? ' last' : ''), cx: X(+p.t), cy: Y(p.y), r: 4 }, svg); if (first) anims.push(an(dot, [{ opacity: 0 }, { opacity: 1 }], 160, { delay: pts.length > 1 ? 600 * (X(+p.t) - m.l) / (W - m.l - m.r) : 0 })); });
    whenSeen(svg, anims);
    const focus = el('circle', { class: 'dot focus', r: 5.5, cx: 0, cy: 0, visibility: 'hidden' }, svg);
    const tip = tooltip(box);
    const hit = el('rect', { class: 'hitall', x: m.l, y: 0, width: W - m.l - m.r, height: H, tabindex: 0 }, svg);
    let idx = pts.length - 1;
    const showAt = i => {
      idx = i; const p = pts[i], x = X(+p.t), y = Y(p.y);
      cross.setAttribute('x1', x); cross.setAttribute('x2', x);
      focus.setAttribute('cx', x); focus.setAttribute('cy', y);
      cross.setAttribute('visibility', 'visible'); focus.setAttribute('visibility', 'visible');
      tip.show(p.tip, x, y);
    };
    const off = () => { cross.setAttribute('visibility', 'hidden'); focus.setAttribute('visibility', 'hidden'); tip.hide(); };
    hit.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect(), x = e.clientX - r.left;
      let best = 0;
      pts.forEach((p, i) => { if (Math.abs(X(+p.t) - x) < Math.abs(X(+pts[best].t) - x)) best = i; });
      showAt(best);
    });
    hit.addEventListener('pointerleave', off);
    hit.addEventListener('focus', () => showAt(idx));
    hit.addEventListener('blur', off);
    hit.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); showAt(Math.max(0, idx - 1)); }
      if (e.key === 'ArrowRight') { e.preventDefault(); showAt(Math.min(pts.length - 1, idx + 1)); }
    });
    svg.setAttribute('aria-label', pts.map(p => `${df(p.t)}: ${fmt(p.y)}`).join('; '));
  });
}

// cells: [[{ level 0-4, tip:[..] } x7] por semana]  (columnas = semanas, filas = lunes..domingo)
export function heatmap(box, weeks, rowLabels) {
  box.classList.add('chart');
  box.innerHTML = `<div class="heat" style="--w:${weeks.length}">
    ${rowLabels.map((l, r) => `<span class="hl">${r % 2 ? '' : esc(l)}</span>${weeks.map((w, c) => {
      const cell = w[r];
      return cell ? `<i class="h${cell.level}" data-c="${c}" data-r="${r}" tabindex="-1"></i>` : '<i class="hx"></i>';
    }).join('')}`).join('')}
  </div>`;
  const tip = tooltip(box);
  box.querySelector('.heat').addEventListener('pointerover', e => {
    const c = e.target.closest('[data-c]');
    if (!c) return tip.hide();
    const cell = weeks[+c.dataset.c][+c.dataset.r];
    const br = box.getBoundingClientRect(), cr = c.getBoundingClientRect();
    tip.show(cell.tip, cr.left - br.left + cr.width / 2, cr.top - br.top);
  });
  box.addEventListener('pointerleave', () => tip.hide());
}
