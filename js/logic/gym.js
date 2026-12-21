// Modo gimnasio: durante el entreno guiado, pantalla oscura con botones grandes,
// voz activada y la pantalla encendida (si el navegador lo permite).
import { store } from './store.js';
import { voiceSupported, voiceOn, setVoice } from './voice.js';

let lock = null;
export const gymPref = () => !!store.get().gym;

async function keepAwake(on) {
  try {
    if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener?.('release', () => { lock = null; }); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
// Al volver a la app, el bloqueo de pantalla se ha perdido: se pide otra vez
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.documentElement.classList.contains('gym')) keepAwake(true); });

// Activa o desactiva el aspecto del modo gimnasio en la página (no cambia la preferencia)
export function gymLook(on) {
  document.documentElement.classList.toggle('gym', on);
  keepAwake(on);
}

// Cambia la preferencia guardada; al activarlo, también enciende la voz
export function setGym(on) {
  store.set({ gym: on });
  if (on && voiceSupported() && !voiceOn()) setVoice(true);
}
