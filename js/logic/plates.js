// Calculadora de discos: qué poner a cada lado de la barra para un peso total.
// Barra y discos disponibles se ajustan en la pantalla de la calculadora (store.plates).
import { store } from './store.js';
import { EX } from '../data/exercises.js';

export const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];
export const BARS = [[20, 'Olímpica (20 kg)'], [15, 'Olímpica corta (15 kg)'], [10, 'Barra ligera (10 kg)'], [7, 'Barra Z (7 kg)']];
const DEF = { bar: 20, avail: [25, 20, 15, 10, 5, 2.5, 1.25] };

export const platePrefs = () => ({ ...DEF, ...(store.get().plates || {}) });
export const savePlatePrefs = patch => store.set({ plates: { ...platePrefs(), ...patch } });
export const usesBar = id => !!EX[id]?.equip.includes('barra');

// { side: [discos de un lado, de mayor a menor], total, exact, below }
export function platesFor(kg, p = platePrefs()) {
  const avail = [...p.avail].sort((a, b) => b - a);
  if (!(kg > 0)) return { side: [], total: p.bar, exact: kg === p.bar, below: false };
  if (kg < p.bar) return { side: [], total: p.bar, exact: false, below: true };
  let rest = Math.round((kg - p.bar) / 2 * 1000) / 1000;
  const side = [];
  for (const w of avail) while (rest >= w - 1e-9) { side.push(w); rest = Math.round((rest - w) * 1000) / 1000; }
  const total = Math.round((p.bar + 2 * side.reduce((a, b) => a + b, 0)) * 100) / 100;
  return { side, total, exact: Math.abs(total - kg) < 1e-6, below: false };
}

const nf = n => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });
export function plateText(kg, p = platePrefs()) {
  const r = platesFor(kg, p);
  if (r.below) return `Menos que la barra sola (${nf(p.bar)} kg)`;
  if (!r.side.length) return 'Barra sola';
  const groups = [];
  for (const w of r.side) { const g = groups.at(-1); if (g?.w === w) g.n++; else groups.push({ w, n: 1 }); }
  return `Por lado: ${groups.map(g => g.n > 1 ? `${g.n}×${nf(g.w)}` : nf(g.w)).join(' + ')}${r.exact ? '' : ` (≈ ${nf(r.total)} kg)`}`;
}

// Dibujo de la barra con los discos de un lado (alto según el peso)
const H = { 25: 44, 20: 44, 15: 40, 10: 34, 5: 26, 2.5: 22, 2: 20, 1.25: 18, 1: 16, 0.5: 14 };
const W = w => w >= 20 ? 9 : w >= 10 ? 7 : 5;
export function plateSVG(kg, p = platePrefs()) {
  const r = platesFor(kg, p);
  let x = 30;
  const plates = r.side.map(w => { const h = H[w] || 16, wd = W(w), out = `<rect class="pl p${String(w).replace('.', '_')}" x="${x}" y="${25 - h / 2}" width="${wd}" height="${h}" rx="1.5"/>`; x += wd + 1; return out; }).join('');
  return `<svg class="platesvg" viewBox="0 0 ${Math.max(120, x + 34)} 50" aria-hidden="true"><rect class="barend" x="0" y="22" width="${Math.max(120, x + 34)}" height="6" rx="2"/><rect class="collar" x="24" y="17" width="5" height="16" rx="1"/>${plates}<rect class="collar" x="${x + 1}" y="19" width="4" height="12" rx="1"/></svg>`;
}
export function plateHTML(kg) {
  return `<div class="plates" aria-live="polite">${plateSVG(kg)}<span>${plateText(kg)}</span></div>`;
}
