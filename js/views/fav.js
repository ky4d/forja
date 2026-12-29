// Botón de estrella para marcar favoritos.
import { an, POP } from '../anim/motion.js';
import { isFav, toggleFav } from '../logic/favs.js';
import { ICON } from './icons.js';
import { esc, $$ } from '../util.js';

export const favButton = (kind, id, name) => { const on = isFav(kind, id); return `<button class="pround favbtn${on ? ' on' : ''}" type="button" data-fav="${kind}:${esc(id)}" aria-pressed="${on}" aria-label="Favorito: ${esc(name)}" title="${on ? 'Quitar de favoritos' : 'Añadir a favoritos'}">${ICON.star}</button>`; };

export function bindFavs(root, after) {
  $$('[data-fav]', root).forEach(b => b.onclick = e => {
    e.stopPropagation();
    const i = b.dataset.fav.indexOf(':'), on = toggleFav(b.dataset.fav.slice(0, i), b.dataset.fav.slice(i + 1));
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.title = on ? 'Quitar de favoritos' : 'Añadir a favoritos';
    if (on) an(b.firstElementChild, [{ transform: 'scale(.5) rotate(-40deg)' }, { transform: 'none' }], 460, { easing: POP });
    after?.(on);
    document.dispatchEvent(new CustomEvent('forja:fav'));
  });
}
