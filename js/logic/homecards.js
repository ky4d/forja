// Qué tarjetas de «Hoy» se quedan siempre abiertas (store.home = { act: true, … }).
// Las demás van plegadas en una fila con su resumen.
import { store } from './store.js';

export const HOME_CARDS = [
  ['intake', 'Proteína y agua', 'Con los botones para sumar a mano'],
  ['act', 'Tu actividad', 'Sesiones, minutos y días seguidos'],
  ['level', 'Nivel y reto del mes', 'Lo que llevas del reto'],
  ['last', 'Últimos entrenamientos', 'Los cuatro últimos, para repetirlos'],
  ['notes', 'Todos los avisos', 'Si no, solo el más importante'],
];
export const pinned = id => !!store.get().home?.[id];
export const setPinned = (id, on) => store.set({ home: { ...store.get().home, [id]: !!on } });
