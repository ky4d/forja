// Notas por ejercicio (store.notes = { ejercicio: { text, date } }): ajustes de la
// máquina, agarre, molestias… Se ven y se editan allí donde aparece el ejercicio.
import { store } from '../logic/store.js';
import { esc, iso, today, parseISO } from '../util.js';

export const noteOf = id => store.get().notes?.[id] || null;
export function saveNote(id, text) {
  const notes = { ...(store.get().notes || {}) };
  text = text.trim().slice(0, 500);
  if (text) notes[id] = { text, date: iso(today()) }; else delete notes[id];
  store.set({ notes });
}

// Pinta la nota de un ejercicio dentro de box y la deja lista para editar
export function noteWidget(box, id, { compact = false } = {}) {
  if (!box) return;
  let editing = false;
  const draw = () => {
    const n = noteOf(id);
    if (editing) {
      box.innerHTML = `<div class="note edit"><label class="sr" for="notetxt-${esc(id)}">Nota</label>
        <textarea id="notetxt-${esc(id)}" rows="3" maxlength="500" placeholder="Ej.: asiento en el 4, agarre medio, me molesta el hombro si bajo mucho">${esc(n?.text || '')}</textarea>
        <div class="actions"><button class="btn small primary" type="button" data-n="save">Guardar nota</button>${n ? '<button class="btn small" type="button" data-n="del">Borrar</button>' : ''}<button class="btn small" type="button" data-n="no">Cancelar</button></div></div>`;
      const ta = box.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    } else if (n) {
      box.innerHTML = `<div class="note"><span class="ntag">Tu nota</span><p>${esc(n.text)}</p><button class="link small" type="button" data-n="edit">Editar · ${esc(parseISO(n.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }))}</button></div>`;
    } else {
      box.innerHTML = `<button class="link small addnote" type="button" data-n="edit">+ Añadir una nota a este ejercicio</button>`;
    }
  };
  box.onclick = e => {
    const a = e.target.closest('[data-n]')?.dataset.n; if (!a) return;
    if (a === 'edit') editing = true;
    else if (a === 'no') editing = false;
    else if (a === 'save') { saveNote(id, box.querySelector('textarea').value); editing = false; }
    else if (a === 'del') { saveNote(id, ''); editing = false; }
    draw();
    if (!editing) box.querySelector('[data-n]')?.focus();
  };
  box.onkeydown = e => { if (e.key === 'Escape' && editing) { e.preventDefault(); e.stopPropagation(); editing = false; draw(); } };
  draw();
}
