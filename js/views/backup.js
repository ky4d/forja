// Sección «Copia de seguridad»: guardar todos los datos en un archivo (o como texto)
// y restaurarlos, por ejemplo al cambiar de móvil.
import { store } from '../logic/store.js';
import { conCuenta } from '../cuenta/sync.js';
import { backupText, backupName, markBackup, summary, summaryText, parseBackup, restore, daysSinceBackup } from '../logic/backup.js';
import { esc, $ } from '../util.js';
import { exportPhotos, photosBytes } from '../logic/photos.js';

let pending = null, msg = '', showText = false, withPhotos = true;
export const resetBackup = () => { pending = null; msg = ''; showText = false; };

const fmtDay = s => new Date(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

function statusLine() {
  if (conCuenta() && daysSinceBackup() == null) return { warn: false, text: 'Aún no has hecho ninguna copia.' };
  const d = daysSinceBackup(), has = !conCuenta() && summary(store.get()).workouts + summary(store.get()).measures > 0;
  if (d == null) return { warn: has, text: has ? 'Aún no has hecho ninguna copia. Si borras la app o cambias de móvil, perderás tus datos.' : 'Aún no has hecho ninguna copia.' };
  const when = d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`;
  return { warn: d > 30 && has, text: `Última copia: ${when}.${d > 30 && has ? ' Te recomiendo hacer una nueva.' : ''}` };
}

export function backupHTML() {
  const st = store.get(), s = statusLine();
  return `<section class="panel backup" id="copia">
    <h3>Copia de seguridad</h3>
    <p class="muted">${conCuenta() ? 'Tus datos ya están en tu cuenta, menos las fotos' : 'Tus datos solo están en este dispositivo'}: ${esc(summaryText(summary(st)))}. Guarda una copia en Archivos, iCloud o donde quieras, y restáurala si cambias de móvil o borras la app.</p>
    <p class="bkstate${s.warn ? ' late' : ''}">${esc(s.text)}</p>
    ${st.photos?.length ? `<label class="fauto bkph"><input type="checkbox" id="bkphotos" ${withPhotos ? 'checked' : ''}> Incluir las fotos de progreso (${st.photos.length}, ${photosBytes() * 1.37 < 1e6 ? 'menos de 1 MB' : `unos ${Math.round(photosBytes() * 1.37 / 1e6)} MB`}). «Copiar como texto» no las incluye.</label>` : ''}
    <div class="actions">
      <button class="btn primary" id="bksave" type="button">Guardar copia</button>
      <button class="btn" id="bkcopy" type="button">Copiar como texto</button>
      <label class="btn" for="bkfile">Restaurar desde archivo</label>
      <input type="file" id="bkfile" accept=".json,application/json,text/plain" hidden>
    </div>
    <details class="bkpaste"${showText ? ' open' : ''}><summary>Restaurar pegando el texto</summary>
      <textarea id="bktext" class="bk" rows="4" placeholder="Pega aquí el texto de tu copia de seguridad"></textarea>
      <button class="btn" id="bkread" type="button">Comprobar copia</button>
    </details>
    ${pending ? `<div class="bkconfirm" role="alert">
      <p><strong>Copia${pending.exported ? ` del ${esc(fmtDay(pending.exported))}` : ''}</strong><br>${esc(summaryText(summary(pending.data)))}${summary(pending.data).name ? ` · perfil de ${esc(summary(pending.data).name)}` : ''}</p>
      <p class="small">Sustituirá todos tus datos actuales (${esc(summaryText(summary(st)))})${conCuenta() ? ', también en tu cuenta y en tus otros dispositivos' : ''}. Si quieres conservarlos, guarda antes una copia.</p>
      <div class="actions"><button class="btn primary" id="bkdo" type="button">Reemplazar mis datos</button><button class="btn" id="bkno" type="button">Cancelar</button></div>
    </div>` : ''}
    <p class="small bkmsg" id="bkmsg" role="status">${esc(msg)}</p>
  </section>`;
}

export function bindBackup(root, redraw) {
  const say = t => { msg = t; redraw(); };

  $('#bksave', root).onclick = async () => {
    const inc = !!$('#bkphotos', root)?.checked;
    let photos = null;
    if (inc) { $('#bkmsg', root).textContent = 'Preparando la copia con fotos…'; try { photos = await exportPhotos(); } catch { return say('No se han podido leer las fotos. Prueba sin incluirlas.'); } }
    const text = backupText(photos), name = backupName();
    const file = typeof File === 'function' ? new File([text], name, { type: 'application/json' }) : null;
    // En el móvil: menú de compartir (Guardar en Archivos, iCloud, AirDrop, correo…)
    if (file && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Copia de Forja' }); markBackup(); return say('Copia guardada.'); }
      catch (e) { if (e?.name === 'AbortError') return; }
    }
    // En el ordenador (o si no se puede compartir): descarga del archivo
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      markBackup();
      say(`Copia descargada como «${name}». Si no aparece el archivo, usa «Copiar como texto».`);
    } catch { say('No se pudo guardar el archivo aquí. Usa «Copiar como texto».'); }
  };

  $('#bkphotos', root)?.addEventListener('change', e => { withPhotos = e.target.checked; });
  $('#bkcopy', root).onclick = async () => {
    const text = backupText();
    try { await navigator.clipboard.writeText(text); markBackup(); say('Copiado. Pégalo en una nota o un mensaje para guardarlo.'); }
    catch {
      showText = true; redraw();
      const ta = $('#bktext', root); ta.value = text; ta.select();
      $('#bkmsg', root).textContent = 'No se pudo copiar automáticamente: el texto está seleccionado arriba, cópialo tú.';
    }
  };

  const check = text => {
    try { pending = parseBackup(text); msg = ''; }
    catch (e) { pending = null; msg = e.message; }
    redraw();
    $('#bkdo', root)?.focus();
  };
  $('#bkfile', root).onchange = async e => {
    const f = e.target.files?.[0]; if (!f) return;
    if (f.size > 4e8) return say('Ese archivo es demasiado grande para ser una copia de Forja.');
    check(await f.text());
  };
  $('#bkread', root).onclick = () => { showText = true; check($('#bktext', root).value); };
  $('#bkno', root)?.addEventListener('click', () => { pending = null; msg = ''; redraw(); });
  $('#bkdo', root)?.addEventListener('click', async () => {
    const s = summary(pending.data), p = pending;
    pending = null; showText = false;
    try { await restore(p.data, p.photos); say(`Copia restaurada: ${summaryText(s)}.`); }
    catch (e) { say(e.message); }
  });
}
