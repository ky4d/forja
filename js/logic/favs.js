// Favoritos: ejercicios (ex), sesiones (ses) y circuitos (circ) marcados con una estrella.
import { store } from './store.js';

export const favs = kind => store.get().favs?.[kind] || [];
export const isFav = (kind, id) => favs(kind).includes(id);
export function toggleFav(kind, id) {
  const l = favs(kind), on = !l.includes(id);
  store.set({ favs: { ...(store.get().favs || {}), [kind]: on ? [...l, id] : l.filter(x => x !== id) } });
  return on;
}
// Los favoritos primero, sin cambiar el orden del resto
export const favFirst = (list, kind) => [...list].sort((a, b) => isFav(kind, b.id) - isFav(kind, a.id));
