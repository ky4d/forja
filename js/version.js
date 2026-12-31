// Versión de la app guardada en el dispositivo: busca la nueva y avisa cuando ya está descargada.
const sw = () => navigator.serviceWorker;
let reg = null, pendiente = false;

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
  if (document.getElementById('nueva')) return;
  const d = Object.assign(document.createElement('div'), { id: 'nueva', className: 'nueva' }); d.setAttribute('role', 'status');
  d.innerHTML = '<span>Hay una versión nueva</span><button type="button">Actualizar</button>';
  d.lastChild.onclick = () => location.reload();
  document.body.append(d);
}

export function vigilaVersion({ libre }) {
  const habia = !!sw().controller, mira = () => { if (pendiente && libre()) aviso(); };
  sw().addEventListener('controllerchange', () => { if (habia) { pendiente = true; mira(); } });
  addEventListener('hashchange', mira); // a mitad de un entreno no molesta: sale al terminar
  sw().register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; if (habia) estado(); }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg?.update().catch(() => {}); });
}
