// Imagen para compartir un entreno, un formato o tu año: se dibuja en el móvil
// (1080 × 1350), sin subir nada a ningún sitio.
import { closeSheet } from '../anim/motion.js';
import { EX } from '../data/exercises.js';
import { clipOf } from '../anim/view.js';
import { drawScene, sample } from '../anim/skeleton.js';
import { quiere3D, clave3D, imagen3D } from '../tresd/mapa.js';
import { newRecords, isWeighted, metricOf } from '../logic/stats.js';
import { scoreText, KINDS } from '../logic/formats.js';
import { setTag } from '../logic/special.js';
import { kmText, paceText } from '../logic/cardio.js';
import { store } from '../logic/store.js';
import { ICON } from './icons.js';
import { esc, $, parseISO, fmtMin } from '../util.js';

// Animación que representa cada tipo de cardio (los demás no tienen)
export const CARDIO_EX = { correr: 'cinta-correr', caminar: 'cinta-correr', bici: 'bici-estatica', remo: 'remo-ergometro' };

const W = 1080, H = 1350, M = 72;
const PAL = { fig: '#ffffff', far: 'rgba(255,255,255,.38)', hl: '#ff6a3d', hlFar: 'rgba(255,106,61,.45)', plate: '#ffffff', hub: '#16181d', floor: 'rgba(255,255,255,.22)', prop: 'rgba(255,255,255,.28)', mat: 'rgba(255,255,255,.12)', shadow: 'rgba(0,0,0,.25)' };
const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');

// Datos de la tarjeta a partir de un entreno guardado
export function cardOfEntry(h, prs = null) {
  const log = (h.log || []).filter(s => EX[s.ex] && !s.warm), hist = store.get().history, i = hist.indexOf(h);
  prs ??= log.length ? newRecords(h, i >= 0 ? hist.slice(i + 1) : hist.filter(x => x.date < h.date)) : [];
  const main = log.filter(s => EX[s.ex].type !== 'movilidad'), ids = [...new Set((main.length ? main : log).map(s => s.ex))];
  const vol = log.reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0);
  const rows = ids.map(id => {
    const ss = log.filter(s => s.ex === id && !s.mini), m = metricOf(id), best = ss.reduce((a, b) => (m.of(b) ?? 0) > (m.of(a) ?? 0) ? b : a, ss[0]);
    if (!best) return null;
    return { name: EX[id].name, val: best.secs != null ? `${ss.length} × ${best.secs} s` : `${ss.length} × ${best.reps}${best.kg ? ` · ${nf(best.kg)} kg` : ''}`, w: vol && isWeighted(id) ? 1 : 0, pr: prs.some(p => p.id === id) };
  }).filter(Boolean).sort((a, b) => b.pr - a.pr || b.w - a.w);
  // Un solo ejercicio: se ven todas sus series
  if (rows.length === 1) {
    let n = 0;
    rows.splice(0, 1, ...log.filter(s => s.ex === ids[0]).map(s => ({ name: s.mini ? `+ ${setTag(s)}` : `Serie ${++n}`, val: s.secs != null ? `${s.secs} s` : `${s.reps}${s.kg ? ` × ${nf(s.kg)} kg` : ' reps'}`, pr: false })));
  }
  const date = parseISO(h.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const kpis = h.cardio ? [[fmtMin(h.secs), 'tiempo'], ...(h.cardio.km ? [[kmText(h.cardio.km), 'distancia']] : []), ...(h.cardio.int ? [[`${h.cardio.int.laps.length}`, 'intervalos']] : h.cardio.km ? [[paceText(h.cardio.kind, h.secs, h.cardio.km), 'ritmo']] : [])]
    : [[fmtMin(h.secs), 'tiempo'], [String(h.sets || log.length), 'series'], vol ? [vol >= 1000 ? `${nf(vol / 1000)} t` : `${Math.round(vol)} kg`, 'levantados'] : [String(ids.length), ids.length === 1 ? 'ejercicio' : 'ejercicios']];
  return { title: h.name, sub: date, kpis, rows, num: h.cardio ? (h.cardio.km ? nf(h.cardio.km) : String(Math.max(1, Math.round(h.secs / 60)))) : String(h.sets || log.length), ex: h.cardio ? CARDIO_EX[h.cardio.kind] : ids.find(id => EX[id].name === rows[0]?.name) || ids[0],
    hero: h.fmt ? { label: `${KINDS[h.fmt.kind].name} · resultado`, val: scoreText(h.fmt.kind, h.fmt.score, h.fmt.per) }
      : prs.length ? { label: prs.length === 1 ? 'Nuevo récord' : `${prs.length} récords nuevos`, val: `${EX[prs[0].id].name}: ${nf(prs[0].value)} ${prs[0].metric.unit}${prs[0].metric.key === 'rm' ? ' (1RM est.)' : ''}` } : null };
}

const font = (w, s) => `${w} ${s}px "Hanken Grotesk", system-ui, sans-serif`;
// Recorta con «…» lo que no quepa
function fit(g, t, max) { if (g.measureText(t).width <= max) return t; while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trimEnd() + '…'; }
// Postura más reconocible: la mitad del recorrido
const poseAt = ex => { const c = clipOf(ex), f = c.frames; return f[Math.min(f.length - 1, 1)].t0 + 1e-3; };

// La figura del ejercicio dentro de un hueco: la 3D (imagen fija) o, si no se puede, el muñeco de siempre
async function figura(g, ex, tono, pal, x, y, w, h) {
  if (quiere3D() && clave3D(ex.id)) try {
    const i = new Image(); i.src = imagen3D(ex.id, tono); await i.decode();
    const k = Math.min(w * .96 / i.width, h * .96 / i.height), a = i.width * k, b = i.height * k;
    g.imageSmoothingQuality = 'high'; g.drawImage(i, x + (w - a) / 2, y + (h - b) / 2, a, b); return;
  } catch { /* sin la imagen: el muñeco */ }
  const f = document.createElement('canvas'), cl = clipOf(ex); f.width = w; f.height = h;
  drawScene(f.getContext('2d'), w, h, cl, sample(cl, poseAt(ex)).pose, pal); g.drawImage(f, x, y);
}

export async function drawCard(d) {
  try { await Promise.all([750, 650, 600, 500].map(w => document.fonts.load(font(w, 40)))); } catch { /* fuente del sistema */ }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic';
  // La luz, el número gigante y la figura delante, como en la app
  const luz = g.createRadialGradient(W / 2, 330, 0, W / 2, 330, 640); luz.addColorStop(0, '#3a3531'); luz.addColorStop(.5, '#191716'); luz.addColorStop(1, '#0b0b0d');
  g.fillStyle = luz; g.fillRect(0, 0, W, 980);
  const ex = d.ex && EX[d.ex], low = !d.rows.length, alto = low ? 660 : 500;
  if (d.num) { let fs = alto * 1.15; g.font = font(750, fs); const mw = g.measureText(d.num).width; if (mw > W - 2 * M) g.font = font(750, fs *= (W - 2 * M) / mw);
    const q = g.measureText(d.num); g.fillStyle = '#ff4b1f'; g.textAlign = 'center'; g.fillText(d.num, W / 2, 100 + alto / 2 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2); g.textAlign = 'left'; }
  if (ex) await figura(g, ex, 'oscuro', PAL, 60, 90, W - 120, alto + 20);
  g.fillStyle = '#f4f2ee'; g.font = font(650, 40); g.fillText('Kovat', M, 98);
  // Título en una o dos líneas
  const tw = W - 2 * M, words = d.title.split(' '), lines = []; g.font = font(650, 84);
  for (const w of words) { const t = lines.length ? lines.at(-1) + ' ' + w : w; if (lines.length && g.measureText(t).width <= tw) lines[lines.length - 1] = t; else lines.push(w); }
  if (lines.length > 2) { lines[1] = lines.slice(1).join(' '); lines.length = 2; }
  let y = 90 + alto + 104; g.fillStyle = '#f4f2ee';
  lines.forEach(l => { g.fillText(fit(g, l, tw), M, y); y += 84; });
  g.font = font(500, 34); g.fillStyle = '#a19c96'; g.fillText(fit(g, d.sub.charAt(0).toUpperCase() + d.sub.slice(1), tw), M, y - 32); y += 56;
  // Cifras
  const kw = (W - 2 * M - (d.kpis.length - 1) * 20) / d.kpis.length;
  d.kpis.forEach(([v, l], i) => { const x = M + i * (kw + 20);
    let fs = 60; g.font = font(650, fs); while (g.measureText(v).width > kw && fs > 26) g.font = font(650, fs -= 2);
    g.fillStyle = '#f4f2ee'; g.fillText(v, x, y); g.font = font(500, 28); g.fillStyle = '#a19c96'; g.fillText(fit(g, l, kw), x, y + 40); });
  y += 78;
  if (d.hero) { g.font = font(600, 28); g.fillStyle = '#ff6a3d'; g.fillText(d.hero.label, M, y + 26); g.font = font(650, 36); g.fillText(fit(g, d.hero.val, tw), M, y + 72); y += 96; }
  // Las filas se aprietan un poco si hay muchas; lo que no quepa se resume
  const space = 1268 - y, rh = Math.max(48, Math.min(62, space / (d.rows.length || 1))), room = Math.floor(space / rh + .01), rows = d.rows.slice(0, d.rows.length > room ? room - 1 : room), base = rh * .62;
  rows.forEach(r => { g.font = font(650, 32); const vw = g.measureText(r.val).width; g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(r.val, W - M, y + base);
    g.textAlign = 'left'; g.font = font(600, 32); g.fillStyle = r.pr ? '#ff6a3d' : '#cfcbc5'; g.fillText(fit(g, r.name, W - 2 * M - vw - 40), M, y + base);
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(M, y + rh - 4, W - 2 * M, 2); y += rh; });
  if (d.rows.length > rows.length) { g.font = font(600, 28); g.fillStyle = '#a19c96'; g.fillText(`y ${d.rows.length - rows.length} más`, M, y + base); }
  g.font = font(600, 26); g.fillStyle = '#8d8882'; g.fillText('Entrenado con Kovat', M, H - 48);
  return c;
}

// Ventana con la imagen y los botones de compartir y guardar
export async function openCard(d) {
  const dlg = $('#dlg'), c = await drawCard(d);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
  if (!blob) return;
  const name = `kovat-${d.title.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entreno'}.png`;
  const file = new File([blob], name, { type: 'image/png' }), url = URL.createObjectURL(blob);
  let can = false; try { can = !!navigator.canShare?.({ files: [file] }); } catch { /* sin compartir archivos */ }
  dlg.innerHTML = `<div class="dhead"><div><span class="ctype">Imagen para compartir</span><h2>${esc(d.title)}</h2></div><button class="pround" id="cdclose" type="button" aria-label="Cerrar">${ICON.x}</button></div>
    <div class="cardbox"><img src="${url}" alt="Resumen de ${esc(d.title)}: ${esc(d.kpis.map(k => k.join(' ')).join(', '))}">
      <div class="actions">${can ? `<button class="btn primary" type="button" id="cdshare">${ICON.share}Compartir</button>` : ''}<a class="btn${can ? '' : ' primary'}" id="cdsave" href="${url}" download="${esc(name)}">Guardar imagen</a></div>
      <p class="small muted" id="cdmsg" role="status">En el iPhone también puedes mantener pulsada la imagen. Se crea en tu móvil: no se sube a ningún sitio.</p></div>`;
  $('#cdclose', dlg).onclick = () => closeSheet(dlg);
  dlg.onclick = e => { if (e.target === dlg) closeSheet(dlg); };
  dlg.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(url), 1000), { once: true });
  $('#cdshare', dlg)?.addEventListener('click', () => navigator.share({ files: [file] }).catch(e => { if (e?.name !== 'AbortError') $('#cdmsg', dlg).textContent = 'No se ha podido compartir. Prueba con «Guardar imagen».'; }));
  if (!dlg.open) dlg.showModal();
}
