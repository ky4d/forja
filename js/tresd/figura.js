// Une las animaciones de la app con la escena 3D: la carga la primera vez que hace falta, la presta
// al lienzo que esté encima y avisa si no se puede usar (entonces se ve la figura de siempre).
import { clave3D } from './mapa.js';

let escena = null, cargando = null, roto = false, motivo = '';
const cola = []; // vistas que quieren la figura; la última que se ve es la que la tiene
const avisa = () => { for (const v of [...cola]) v.redraw3d(); };

function carga() {
  if (escena || cargando || roto) return;
  cargando = import('./escena.js').then(m => m.crear({ alCaer: () => { roto = true; suelta(); avisa(); }, alVolver: () => { roto = false; avisa(); } }))
    .then(e => { escena = e; avisa(); }, e => { console.warn('Sin figura 3D:', e); roto = true; motivo = String(e?.message || e).slice(0, 160); avisa(); })
    .finally(() => { cargando = null; });
}
function suelta() { escena?.el.remove(); document.querySelectorAll('.has3d').forEach(x => x.classList.remove('has3d')); document.querySelectorAll('.t3ui').forEach(x => x.remove()); duena = null; }
let duena = null;
const vale = v => v.c.isConnected && v.c.clientWidth && clave3D(v.ex.id);
const encima = () => cola.find(v => v.primero && vale(v)) || cola.findLast(vale); // la bienvenida tapa todo lo demás

export const falla3D = () => roto;
export const motivo3D = () => (roto ? motivo || 'El navegador ha cerrado el 3D' : '');
export function pide(v) { if (!cola.includes(v)) cola.push(v); carga(); }
export function deja(v) {
  const i = cola.indexOf(v); if (i >= 0) cola.splice(i, 1);
  if (duena === v) { suelta(); encima()?.redraw3d(); }
}
export const escena3D = () => escena;

const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.6 4-8 4"/><path d="M14.5 13.2 11.5 16l3 2.8"/></svg>';
const VISTAS = [[0, 'de frente'], [90, 'de lado'], [180, 'de espaldas']];

function monta(v) {
  suelta(); duena = v;
  const caja = v.c.parentElement; v.c.after(escena.el); escena.despierta(); caja.classList.add('has3d');
  if (!v.toca) return;
  // Botón para girarla sin arrastrar, y nombre del músculo que se toca
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 't3ui t3turn', innerHTML: ICONO, title: 'Girar la figura' }); b.setAttribute('aria-label', 'Girar la figura');
  const p = Object.assign(document.createElement('p'), { className: 't3ui t3mus', hidden: true }); p.setAttribute('role', 'status');
  let fin = 0; const di = (a, z) => { p.replaceChildren(Object.assign(document.createElement('b'), { textContent: a }), ...(z ? [Object.assign(document.createElement('span'), { textContent: z })] : [])); p.hidden = false; clearTimeout(fin); fin = setTimeout(() => { p.hidden = true; }, 3500); };
  b.onclick = e => { e.stopPropagation(); const a = escena.angulo(), dif = g => Math.abs(((g - a) % 360 + 540) % 360 - 180), cerca = VISTAS.reduce((x, y) => dif(y[0]) < dif(x[0]) ? y : x), s = dif(cerca[0]) < 15 ? VISTAS[(VISTAS.indexOf(cerca) + 1) % 3] : VISTAS[0]; escena.mira(s[0]); di('Vista ' + s[1]); };
  v.di3d = m => { if (m) di(m.nombre, m.papel); else p.hidden = true; };
  escena.el.after(b, p);
}

// Dibuja la vista con la figura 3D. Devuelve false si ahora no puede (cargando, sin 3D o la tiene otra)
export function dibuja3D(v, q, tono, dt) {
  if (!escena || roto || !escena.vivo()) return false;
  if (duena !== v || !escena.el.isConnected) { if (encima() !== v) return false; monta(v); }
  const c = v.c, k = clave3D(v.ex.id), d = c.width / (c.clientWidth || 1);
  Object.assign(escena.el.style, { left: c.offsetLeft + 'px', top: c.offsetTop + 'px', width: c.offsetWidth + 'px', height: c.offsetHeight + 'px' });
  if (v.toca) { const p = c.parentElement, s = p.style; s.setProperty('--t3l', c.offsetLeft + 'px'); s.setProperty('--t3r', p.clientWidth - c.offsetLeft - c.offsetWidth + 'px'); s.setProperty('--t3b', p.clientHeight - c.offsetTop - c.offsetHeight + 'px'); }
  escena.viste(tono);
  escena.pon(k, v.ex.name, v.toca ? m => v.di3d?.(m) : null);
  escena.mide(c.clientWidth, c.clientHeight, { top: (v.gap?.top || 0) / d, bottom: (v.gap?.bottom || 0) / d, corta: v.crop });
  return escena.dibuja(q, dt);
}
