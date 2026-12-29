// Diario del entreno: una nota en cada sesión (entry.note), con atajos para lo más habitual.
// Se guarda sola mientras escribes y se ve en el historial y en el buscador.
import { store } from '../logic/store.js';
import { esc, $, $$ } from '../util.js';

export const MAX_NOTE = 500;
export const QUICK = ['Dormí mal', 'Con energía', 'Con prisa', 'En compañía', 'Me molestó algo', 'Máquina distinta'];
export const cleanNote = t => String(t || '').trim().slice(0, MAX_NOTE);

export const diaryHTML = e => `<div class="diary"><label for="dnotetxt"><strong>¿Algo que recordar de hoy?</strong></label>
  <div class="chips dquick" role="group" aria-label="Atajos">${QUICK.map(q => `<button type="button" data-q="${q}">${q}</button>`).join('')}</div>
  <textarea id="dnotetxt" rows="2" maxlength="${MAX_NOTE}" placeholder="Ej.: cambié el agarre y fue mejor">${esc(e?.note || '')}</textarea>
  <span class="dstat" id="dnotest" role="status"></span></div>`;

export function bindDiary(root, entry) {
  const ta = $('#dnotetxt', root); if (!ta || !entry) return;
  let t = 0;
  const save = () => {
    clearTimeout(t); const n = cleanNote(ta.value);
    if (n === (entry.note || '')) return;
    if (n) entry.note = n; else delete entry.note;
    store.set({ history: store.get().history });
    const s = $('#dnotest', root); if (s) s.textContent = store.saveFailed() ? 'No se ha podido guardar.' : 'Guardado en tu historial.';
  };
  ta.oninput = () => { clearTimeout(t); t = setTimeout(save, 400); };
  ta.onchange = ta.onblur = save;
  $$('[data-q]', root).forEach(b => b.onclick = () => {
    const v = ta.value.trim(), q = b.dataset.q;
    if (!v.toLowerCase().includes(q.toLowerCase())) ta.value = v ? `${v.replace(/[.,;]$/, '')}. ${q}` : q;
    save();
  });
}
