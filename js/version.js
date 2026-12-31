// Versión de la app guardada en el dispositivo. Al abrir, si hay versión nueva, la descarga con una
// pantalla que no deja pasar hasta terminar; sin conexión, o si se atasca, se entra con la que ya hay.
const sw = () => navigator.serviceWorker;
const RECIEN = 20000, QUIETO = 15000, FUERA = 60000; // ms: recién abierta · descarga sin avanzar · tiempo fuera para contar como abrirla otra vez
const registra = () => sw().register('sw.js', { updateViaCache: 'none' });
let reg = null, pendiente = false, habia = false, libre = () => true, abierta = 0, pantalla = null;

// Pregunta a la copia guardada qué versión es; de paso completa los archivos que le falten
export const estado = () => new Promise(ok => {
  const c = sw()?.controller; if (!c) return ok(null);
  const m = new MessageChannel(); m.port1.onmessage = e => ok(e.data);
  c.postMessage('estado', [m.port2]); setTimeout(() => ok(null), 20000);
});

// Busca una versión nueva: 'nueva' (se está bajando o ya está), 'igual' o 'sin' (sin conexión)
export async function busca() {
  if (pendiente) return 'nueva';
  if (!reg) return 'sin';
  try { await reg.update(); } catch { return 'sin'; }
  return reg.installing || reg.waiting || pendiente ? 'nueva' : 'igual';
}

function aviso() {
  if (document.getElementById('nueva') || pantalla) return;
  const d = Object.assign(document.createElement('div'), { id: 'nueva', className: 'nueva' }); d.setAttribute('role', 'status');
  d.innerHTML = '<span>Hay una versión nueva</span><button type="button">Actualizar</button>';
  d.lastChild.onclick = () => location.reload();
  document.body.append(d);
}

const megas = b => b < 1e5 ? `${Math.max(1, Math.round(b / 1e3))} KB` : `${(b / 1e6).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;

// Pantalla de descarga: tapa la app hasta que la versión nueva está entera
export function descarga() {
  if (pantalla) return;
  const d = document.createElement('div'), antes = document.activeElement; d.className = 'bajando'; d.id = 'bajando';
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'bjt'); d.tabIndex = -1;
  d.innerHTML = `<div class="sp-brand"><svg viewBox="0 0 32 20" aria-hidden="true"><rect x="0" y="4" width="5" height="12" rx="1"/><rect x="5" y="1" width="5" height="18" rx="1"/><rect x="10" y="8.5" width="12" height="3"/><rect x="22" y="1" width="5" height="18" rx="1"/><rect x="27" y="4" width="5" height="12" rx="1"/></svg><b>Kovat</b></div>
    <h1 id="bjt"></h1><p class="bj-n" aria-hidden="true"></p>
    <div class="bj-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-labelledby="bjt"><i></i></div>
    <p class="bj-d" role="status"></p>
    <div class="bj-b"><button type="button" class="bj-otra" hidden>Reintentar</button><button type="button" class="bj-entra" hidden>${habia ? 'Entrar con la versión actual' : 'Entrar sin esperar'}</button></div>`;
  const q = s => d.querySelector(s), t = q('#bjt'), n = q('.bj-n'), barra = q('.bj-barra'), det = q('.bj-d'), otra = q('.bj-otra'), entra = q('.bj-entra');
  const resto = [...document.body.children].filter(e => !e.inert); let tope, w = null;
  const vigila = () => { clearTimeout(tope); tope = setTimeout(() => { det.textContent = 'La conexión va lenta. Puedes entrar ya: la descarga sigue mientras tanto.'; entra.hidden = false; }, QUIETO); };
  const pinta = (hecho, total) => {
    const p = total ? Math.min(100, Math.floor(hecho / total * 100)) : 0;
    n.textContent = `${p} %`; barra.firstChild.style.width = p + '%'; barra.setAttribute('aria-valuenow', p);
    if (total) det.textContent = `${megas(hecho)} de ${megas(total)}`;
  };
  const cierra = () => {
    clearTimeout(tope); pantalla = null; resto.forEach(e => { e.inert = false; });
    d.classList.add('out'); setTimeout(() => d.remove(), 450); antes?.focus?.({ preventScroll: true });
  };
  const empieza = otraVez => {
    t.textContent = habia ? 'Descargando la última versión' : 'Preparando Kovat'; otra.hidden = entra.hidden = true; vigila();
    if (!otraVez) { pinta(0, 0); det.textContent = habia ? 'Mirando qué ha cambiado…' : 'Se guarda en el móvil para que funcione sin internet'; }
    w = reg?.installing || reg?.waiting; let ultimo = w;
    w?.addEventListener('statechange', () => { if (pantalla && ultimo === w && w.state === 'redundant' && !pendiente) falla(); else if (w.state === 'activated') fin(); });
    if (pendiente || !w && reg?.active) fin();
  };
  const falla = () => {
    clearTimeout(tope); t.textContent = 'No se ha podido descargar'; otra.hidden = entra.hidden = false;
    det.textContent = 'Lo que ya ha bajado se queda guardado y seguirá la próxima vez.';
  };
  let ya = false;
  const fin = () => {
    if (ya || !pantalla) return; ya = true; clearTimeout(tope); entra.hidden = otra.hidden = true;
    pinta(1, 1); det.textContent = 'Lista'; setTimeout(() => habia ? location.reload() : cierra(), 500);
  };
  otra.onclick = async () => {
    otra.hidden = entra.hidden = true; t.textContent = habia ? 'Descargando la última versión' : 'Preparando Kovat'; det.textContent = 'Buscando conexión…';
    try { reg = await registra(); } catch { return falla(); }
    const r = await busca();
    if (r === 'sin') falla(); else empieza(true);
  };
  entra.onclick = () => { cierra(); if (pendiente) mira(); };
  document.getElementById('nueva')?.remove();
  pantalla = { avance: e => { if (!ya && otra.hidden) { pinta(e.hecho, e.total); if (entra.hidden) vigila(); } }, fin };
  resto.forEach(e => { e.inert = true; }); document.body.append(d); d.focus({ preventScroll: true }); empieza();
}

const mira = () => { if (pendiente && !pantalla && libre()) aviso(); };

// Al abrir (o al volver tras un rato fuera): si hay algo que bajar y no hay nada a medias, sale la pantalla
async function alAbrir() {
  abierta = Date.now(); const r = await busca();
  if (r === 'nueva' && libre() && Date.now() - abierta < RECIEN) descarga();
}

// Devuelve una promesa que se cumple cuando ya se sabe si hay que descargar algo
export async function vigilaVersion(o) {
  libre = o.libre; habia = !!sw().controller; let fuera = 0;
  sw().addEventListener('controllerchange', () => { if (habia) { pendiente = true; pantalla ? pantalla.fin() : mira(); } });
  sw().addEventListener('message', e => { if (e.data?.total) pantalla?.avance(e.data); });
  sw().startMessages?.();
  addEventListener('hashchange', mira); // a mitad de un entreno no molesta: sale al terminar
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { fuera = Date.now(); return; }
    if (fuera && Date.now() - fuera > FUERA) alAbrir(); else reg?.update().catch(() => {});
  });
  try { reg = await registra(); } catch { return; }
  if (!habia) { if (reg.installing && libre()) descarga(); return; }
  await alAbrir(); estado();
}
