// Une las animaciones de la app con la escena 3D: la carga la primera vez que hace falta, la presta
// al lienzo que esté encima y avisa si no se puede usar (entonces se ve la figura de siempre).
import { clave3D } from './mapa.js';

let escena = null, cargando = null, roto = false, motivo = '';
const cola = []; // vistas que quieren la figura; la última que se ve es la que la tiene
const avisa = () => { for (const v of [...cola]) v.redraw3d(); };

function carga() {
  if (escena || cargando || roto) return;
  cargando = turno.then(() => import('./escena.js')).then(m => m.crear({ alCaer: () => { roto = true; suelta(); avisa(); }, alVolver: () => { roto = false; avisa(); } }))
    .then(e => { escena = e; avisa(); }, e => { console.warn('Sin figura 3D:', e); roto = true; motivo = String(e?.message || e).slice(0, 160); avisa(); })
    .finally(() => { cargando = null; });
}
function suelta() { escena?.el.remove(); document.querySelectorAll('.has3d').forEach(x => x.classList.remove('has3d')); document.querySelectorAll('.t3ui').forEach(x => x.remove()); duena = null; }
let duena = null;
const vale = v => v.c.isConnected && v.c.clientWidth && clave3D(v.ex.id);
const encima = () => cola.find(v => v.primero && vale(v)) || cola.findLast(vale); // la bienvenida tapa todo lo demás

// Montar la figura bloquea un momento la pantalla: espera a que termine la animación de entrada
let turno = Promise.resolve();
export const espera3D = p => { turno = p; };
export const falla3D = () => roto;
export const motivo3D = () => (roto ? motivo || 'El navegador ha cerrado el 3D' : '');
export function pide(v) { if (!cola.includes(v)) cola.push(v); carga(); }
export function deja(v) {
  const i = cola.indexOf(v); if (i >= 0) cola.splice(i, 1);
  if (duena === v) { suelta(); encima()?.redraw3d(); }
}
export const escena3D = () => escena;

const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.6 4-8 4"/><path d="M14.5 13.2 11.5 16l3 2.8"/></svg>';
const VISTAS = [['Frente', 0], ['Lado', 90], ['Espalda', 180], ['Manos', 'manos'], ['Pies', 'pies']];

function monta(v) {
  suelta(); duena = v; escena.olvida(); v.puesta = false;
  const caja = v.c.parentElement; v.c.after(escena.el); escena.despierta(); caja.classList.add('has3d');
  if (!v.toca) return;
  const el = (t, o) => Object.assign(document.createElement(t), o);
  // Vistas: el botón abre la fila; tocar otra vez la que está puesta devuelve la figura a su sitio
  const b = el('button', { type: 'button', className: 't3ui t3turn', innerHTML: ICONO, title: 'Cambiar de vista' }), f = el('div', { className: 't3ui t3vis', hidden: true });
  b.setAttribute('aria-label', 'Cambiar de vista'); b.setAttribute('aria-expanded', 'false'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', 'Vista de la figura');
  let puesta = null, cierra = 0;
  const abre = si => { v.menu = si; v.redraw3d(); f.hidden = !si; b.hidden = si; b.setAttribute('aria-expanded', si); clearTimeout(cierra); if (si) { p.hidden = true; cierra = setTimeout(() => { const foco = f.contains(document.activeElement); abre(false); if (foco) b.focus(); }, 7000); } };
  const marca = () => f.childNodes.forEach(x => { x.classList.toggle('on', x.v === puesta); x.setAttribute('aria-pressed', x.v === puesta); });
  f.append(...VISTAS.map(([t, x]) => { const q = el('button', { type: 'button', textContent: t }); q.v = x; q.onclick = e => { e.stopPropagation(); if (puesta === x) { puesta = null; escena.vuelve(); } else { puesta = x; if (typeof x === 'number') escena.mira(x); else escena.acerca(x); } marca(); abre(true); }; return q; }));
  escena.el.onpointermove = e => { if (puesta != null && e.buttons && typeof puesta === 'number') { puesta = null; marca(); } };
  // Nombre del músculo que se toca, con el paso a su ficha
  const p = el('button', { type: 'button', className: 't3ui t3mus', hidden: true }), voz = el('p', { className: 't3ui sr' }); voz.setAttribute('role', 'status'); let fin = 0, cual = null;
  p.onclick = e => { e.stopPropagation(); if (!cual) return; p.hidden = true; if (v.lleva) v.lleva(cual); else import('../views/musculo.js').then(m => m.openMuscle(cual, { de: v.ex.id })); };
  b.onclick = e => { e.stopPropagation(); marca(); abre(true); };
  v.di3d = m => {
    if (f.hidden === false) abre(false);
    if (!m) { p.hidden = true; return; }
    cual = m.g; const papel = v.papel ? v.papel(m.g) : m.papel, tx = el('span', { className: 'tx' }); tx.append(el('b', { textContent: m.nombre }), ...(papel ? [el('span', { textContent: papel })] : []));
    p.replaceChildren(tx, el('span', { className: 'chev', textContent: '›', ariaHidden: 'true' })); p.setAttribute('aria-label', `${m.nombre}${papel ? '. ' + papel : ''}. Ver ficha`); voz.textContent = m.nombre + (papel ? ': ' + papel : '');
    p.hidden = false; clearTimeout(fin); fin = setTimeout(() => { p.hidden = true; }, 6000);
  };
  escena.el.after(b, f, p, voz);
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
  escena.mide(c.clientWidth, c.clientHeight, { top: (v.gap?.top || 0) / d, bottom: (v.gap?.bottom || 0) / d + (v.menu ? 42 : 0), corta: v.crop });
  escena.el.classList.toggle('cerca', !!escena.cerca); escena.tine(v.tinta || null); escena.error(v.fallo || null);
  if (!v.puesta) { v.puesta = true; if (v.enfoque) escena.enfoca(...v.enfoque); else if (v.giro != null) escena.mira(v.giro, 5, true); }
  return escena.dibuja(q, dt);
}
