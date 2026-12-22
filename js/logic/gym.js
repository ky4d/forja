// Modo gimnasio: durante el entreno guiado, pantalla oscura con botones grandes
// y la pantalla encendida (si el navegador lo permite). La voz no se toca.
import { store } from './store.js';

let lock = null;
export const gymPref = () => !!store.get().gym;

export async function keepAwake(on) {
  try {
    if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener?.('release', () => { lock = null; }); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
// Al volver a la app, el bloqueo de pantalla se ha perdido: se pide otra vez
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.documentElement.matches('.gym,.infmt')) keepAwake(true); });

// Activa o desactiva el aspecto del modo gimnasio en la página (no cambia la preferencia)
export function gymLook(on) {
  document.documentElement.classList.toggle('gym', on);
  keepAwake(on);
}

// Cambia la preferencia guardada
export function setGym(on) {
  store.set({ gym: on });
}
