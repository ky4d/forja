// Compartir una rutina (enlace y código QR) e importarla (#importar=…).
import { closeSheet } from '../anim/motion.js';
import { EX } from '../data/exercises.js';
import { CIRC } from '../data/routines.js';
import qrcode from '../vendor/qrcode.js';
import { shareLink, decode, unpack, saveImported } from '../logic/share.js';
import { navigate } from '../nav.js';
import { esc, $ } from '../util.js';

// Código QR como SVG (módulos oscuros en un solo trazado)
export function qrSVG(text) {
  const q = qrcode(0, 'L'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 4;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" role="img" aria-label="Código QR del enlace" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

export async function openShare(kind, x) {
  const dlg = $('#dlg');
  const url = await shareLink(kind, x);
  let qr = '';
  try { qr = qrSVG(url); } catch { /* enlace demasiado largo para un QR */ }
  dlg.innerHTML = `<div class="dhead"><div><span class="ctype">Compartir ${kind === 's' ? 'sesión' : 'circuito'}</span><h2>${esc(x.name)}</h2></div><button class="icon" id="shclose" aria-label="Cerrar">✕</button></div>
    <div class="share">
      ${qr ? `<div class="qrbox">${qr}<p class="small muted">Que lo escaneen con la cámara del móvil.</p></div>` : ''}
      <div>
        <p>Quien abra el enlace verá la rutina y podrá guardarla en su Forja. La rutina va dentro del enlace: no se sube a ningún sitio.</p>
        <label class="nf wide"><span>Enlace</span><input id="shurl" readonly value="${esc(url)}"></label>
        <div class="actions">${navigator.share ? '<button class="btn primary" id="shgo" type="button">Compartir…</button>' : ''}<button class="btn${navigator.share ? '' : ' primary'}" id="shcopy" type="button">Copiar enlace</button></div>
        <p class="small" id="shmsg" role="status"></p>
      </div>
    </div>`;
  const msg = t => { $('#shmsg', dlg).textContent = t; };
  $('#shclose', dlg).onclick = () => closeSheet(dlg);
  dlg.onclick = e => { if (e.target === dlg) closeSheet(dlg); };
  $('#shgo', dlg)?.addEventListener('click', () => navigator.share({ title: `Rutina «${x.name}» · Forja`, text: `Te paso mi rutina «${x.name}» para Forja:`, url }).catch(() => {}));
  $('#shcopy', dlg).onclick = async () => {
    try { await navigator.clipboard.writeText(url); msg('Enlace copiado.'); }
    catch { const i = $('#shurl', dlg); i.select(); msg('Selecciónalo y cópialo.'); }
  };
  if (!dlg.open) dlg.showModal();
}

const presc = it => `${it.sets} × ${it.reps != null ? it.reps : it.secs + ' s'}`;

export function render(app, arg) {
  app.innerHTML = '<section class="wrap pad"><p>Abriendo la rutina…</p></section>';
  (async () => {
    let r;
    try { r = unpack(await decode(arg || '')); }
    catch {
      app.innerHTML = `<section class="wrap pad"><h1>Rutina compartida</h1><p class="empty">Este enlace no se puede leer: puede que esté cortado. Pide que te lo vuelvan a enviar.</p><a class="btn" href="#crear">Ir a mis rutinas</a></section>`;
      return;
    }
    const x = r.kind === 's' ? r.session : r.circ;
    const circName = id => r.circuits.find(c => c.id === id)?.name || CIRC[id]?.name || 'Circuito';
    app.innerHTML = `<section class="wrap pad">
      <span class="ctype">Te han compartido ${r.kind === 's' ? 'una sesión' : 'un circuito'}</span>
      <h1>${esc(x.name)}</h1>
      ${x.desc ? `<p class="lead">${esc(x.desc)}</p>` : ''}
      ${r.lost ? `<p class="sugg down">${r.lost} ${r.lost === 1 ? 'ejercicio no existe' : 'ejercicios no existen'} en tu versión de Forja y se ${r.lost === 1 ? 'ha quitado' : 'han quitado'}.</p>` : ''}
      ${r.kind === 's' ? x.blocks.map(b => `<h2>${esc(b.name)}</h2>${b.circuit ? `<p>Circuito: ${esc(circName(b.circuit))}</p>` : `<div class="list">${b.items.map(it => `<div class="row static"><strong>${esc(EX[it.ex].name)}</strong><span>${presc(it)} · descanso ${it.rest} s${it.pair ? ' · unido al anterior' : ''}</span></div>`).join('')}</div>`}`).join('')
        : `<p>${x.work} s de trabajo · ${x.rest} s de descanso · ${x.rounds} vueltas</p><div class="list">${x.items.map(id => `<div class="row static"><strong>${esc(EX[id].name)}</strong></div>`).join('')}</div>`}
      <div class="actions" style="margin-top:18px"><button class="btn primary" id="imsave" type="button">Guardar en mis rutinas</button><a class="btn" href="#crear">Ahora no</a></div>
    </section>`;
    $('#imsave', app).onclick = () => { saveImported(r); history.replaceState(null, '', '#crear'); navigate('crear'); };
  })();
}
