// Tarjeta «Estira lo que has trabajado», para el final de un entreno
import { MUSCLES } from '../data/catalog.js';
import { stretchSession, stretchMinutes, loadOfLog } from '../logic/stretch.js';
import { esc } from '../util.js';

export function stretchCardHTML(log, { dark = false } = {}) {
  const s = stretchSession(loadOfLog(log));
  if (!s.muscles.length) return '';
  const names = s.muscles.map(m => MUSCLES[m].toLowerCase());
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : names[0];
  return `<div class="stcard${dark ? ' dark' : ''}"><div><span class="ctype">Vuelta a la calma · ${stretchMinutes(s)} min</span>
    <strong>Estira lo que has trabajado</strong><p>${s.blocks[0].items.length} estiramientos guiados para ${esc(list)}.</p></div>
    <button class="btn primary" type="button" data-stretch>Empezar estiramientos</button></div>`;
}
export const stretchFromLog = log => stretchSession(loadOfLog(log));
