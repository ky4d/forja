// Temporizador de descanso independiente (para entrenar por tu cuenta).
// Cuenta con la hora real, así que no se desajusta si cambias de pantalla o la app
// queda un rato en segundo plano. Avisa con pitidos y vibración (donde se pueda)
// y mantiene la pantalla encendida mientras cuenta.
import { store } from './store.js';
import { say, voiceOn, secsWords } from './voice.js';

export const PRESETS = [30, 45, 60, 90, 120, 180, 300];
const KEY = 'forja.rest';

// total: duración elegida · end: cuándo acaba (ms) si está en marcha · left: segundos si está en pausa
// sets: descansos empezados (= series hechas) · done: acaba de terminar
let R = load();
let timer = 0, lastLeft = null, audio = null, lock = null;

function load() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY));
    if (s && s.total > 0) return { ...s, done: false };
  } catch {}
  return { total: store.get().restSecs || 90, end: null, left: null, sets: 0, done: false };
}
function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ total: R.total, end: R.end, left: R.left, sets: R.sets })); } catch {} }
const emit = () => document.dispatchEvent(new CustomEvent('forja:rest'));

export const restState = () => ({ ...R, remaining: remaining(), running: !!R.end });
export const restActive = () => !!R.end || R.left != null;

function remaining() {
  if (R.end) return Math.max(0, Math.ceil((R.end - Date.now()) / 1000));
  if (R.left != null) return R.left;
  return R.total;
}

// --- Sonido, vibración y pantalla encendida --------------------------------------
function unlockAudio() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { audio = null; }
}
function beep(freq, dur, at = 0, vol = .22) {
  if (!audio || !store.get().sound) return;
  try {
    const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'square'; o.frequency.value = freq; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.start(t); o.stop(t + dur);
  } catch {}
}
// El navegador solo deja sonar el audio tras un toque: cualquier toque sirve
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (R.end) unlockAudio(); }, true);
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

async function keepAwake(on) {
  try {
    if (on && !lock && navigator.wakeLock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener?.('release', () => { lock = null; });
    } else if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { if (R.end) keepAwake(true); tick(); }
});

// --- Bucle ------------------------------------------------------------------------
function tick() {
  if (!R.end) return;
  const left = remaining();
  if (left !== lastLeft) {
    if (left > 0 && left <= 3) { if (voiceOn()) say(String(left)); else beep(740, .12); buzz(60); }
    else if (left === 10 && lastLeft != null && R.total > 15) say('Diez segundos');
    lastLeft = left;
    if (left === 0) return finish();
    emit();
  }
}
function run() { clearInterval(timer); lastLeft = null; timer = setInterval(tick, 200); keepAwake(true); }
function halt() { clearInterval(timer); timer = 0; keepAwake(false); }

function finish() {
  halt();
  R.end = null; R.left = null; R.done = true; save();
  beep(1046, .25); beep(1046, .25, .32); beep(1318, .5, .64);
  say('A por la siguiente serie', { queue: true });
  buzz([400, 150, 400]);
  emit();
}

// --- Acciones -----------------------------------------------------------------------
export function startRest(secs = R.total) {
  unlockAudio();
  R.total = secs; R.end = Date.now() + secs * 1000; R.left = null; R.done = false; R.sets += 1;
  store.set({ restSecs: secs });
  say(`Descanso, ${secsWords(secs)}`);
  save(); run(); emit();
}
export function choose(secs) {
  // Elegir otro tiempo: si está contando, vuelve a empezar con el nuevo tiempo sin sumar otra serie
  R.total = secs; store.set({ restSecs: secs });
  if (R.end) { R.end = Date.now() + secs * 1000; lastLeft = null; }
  else if (R.left != null) R.left = secs;
  R.done = false; save(); emit();
}
export function pauseRest() {
  if (!R.end) return;
  R.left = remaining(); R.end = null; halt(); save(); emit();
}
export function resumeRest() {
  if (R.left == null) return;
  unlockAudio();
  R.end = Date.now() + R.left * 1000; R.left = null; save(); run(); emit();
}
export function addTime(d) {
  if (R.end) { R.end = Math.max(Date.now() + 1000, R.end + d * 1000); lastLeft = null; }
  else if (R.left != null) R.left = Math.max(1, R.left + d);
  else { R.total = Math.min(900, Math.max(10, R.total + d)); store.set({ restSecs: R.total }); }
  save(); emit();
}
export function stopRest() { halt(); R.end = null; R.left = null; R.done = false; save(); emit(); }
export function resetSets() { R.sets = 0; save(); emit(); }
export function clearDone() { if (R.done) { R.done = false; emit(); } }

// Si la página se recargó con un descanso en marcha, lo retoma (o lo da por acabado)
if (R.end) { if (remaining() > 0) run(); else { R.end = null; save(); } }
