// Modo manos libres: Forja dice en voz alta el ejercicio, la serie, las reps,
// la cuenta atrás y el descanso, para no tener que mirar el móvil.
// Usa la voz del sistema (funciona sin conexión en iPhone).
const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
let voice = null;
function pickVoice() {
  if (!synth) return;
  const vs = synth.getVoices().filter(v => /^es/i.test(v.lang));
  voice = vs.find(v => /es[-_]ES/i.test(v.lang) && v.localService) || vs.find(v => /es[-_]ES/i.test(v.lang)) || vs[0] || null;
}
pickVoice();
synth?.addEventListener?.('voiceschanged', pickVoice);

// La voz empieza siempre desactivada: no se guarda, solo dura mientras la
// enciendas (cada entreno guiado nuevo vuelve a empezar sin voz).
let on = false;
export const voiceSupported = () => !!synth;
export const voiceOn = () => !!synth && on;
export function setVoice(v) {
  on = !!v;
  if (on) { unlockVoice(); say('Voz activada'); } else synth?.cancel();
}

// iOS solo deja hablar después de un toque: se «desbloquea» con el primer toque
let unlocked = false;
export function unlockVoice() {
  if (!synth || unlocked) return;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); unlocked = true; } catch {}
}
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (voiceOn()) unlockVoice(); }, true);

// Dice un texto. Por defecto corta lo que estuviera diciendo (la información nueva manda).
export function say(text, { queue = false, ifIdle = false } = {}) {
  if (!voiceOn() || !text) return;
  if (ifIdle && (synth.speaking || synth.pending)) return;
  try {
    if (!queue) synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang || 'es-ES'; if (voice) u.voice = voice;
    u.rate = 1.05;
    synth.speak(u);
  } catch {}
}

// Números y tiempos dichos con naturalidad
export const kgWords = kg => `${String(kg).replace('.', ' coma ')} kilos`;
export function secsWords(s) {
  s = Math.round(s);
  const m = Math.floor(s / 60), r = s % 60;
  if (!m) return `${r} segundos`;
  const mm = m === 1 ? 'un minuto' : `${m} minutos`;
  return r ? `${mm} y ${r} segundos` : mm;
}
