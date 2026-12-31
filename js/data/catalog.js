// Catálogos: tipos de ejercicio, grupos musculares, material y niveles.

export const TYPES = [
  { id: 'fuerza', name: 'Fuerza', desc: 'Mover una carga, o tu propio cuerpo, para ganar fuerza y masa muscular. Series cortas y descansos completos.' },
  { id: 'cardio', name: 'Cardio y HIIT', desc: 'Movimientos rápidos que suben el pulso. Se trabajan por tiempo, con intervalos de esfuerzo y pausa.' },
  { id: 'core', name: 'Core', desc: 'Abdomen, lumbares y glúteos estabilizando el tronco. Base para todo lo demás.' },
  { id: 'movilidad', name: 'Movilidad', desc: 'Estiramientos y rango de movimiento para calentar, recuperar y prevenir lesiones.' },
];

export const MUSCLES = {
  piernas: 'Cuádriceps', gluteos: 'Glúteos', isquios: 'Isquiotibiales', gemelos: 'Gemelos',
  pecho: 'Pecho', espalda: 'Espalda', lumbares: 'Lumbares', hombros: 'Hombros',
  biceps: 'Bíceps', triceps: 'Tríceps', core: 'Abdomen', cardio: 'Cardiovascular',
};

export const EQUIP = {
  corporal: 'Peso corporal', barra: 'Barra', mancuernas: 'Mancuernas', banco: 'Banco',
  dominadas: 'Barra de dominadas', kettlebell: 'Kettlebell', esterilla: 'Esterilla', cajon: 'Cajón', polea: 'Polea', maquina: 'Máquina', paralelas: 'Barras paralelas',
  comba: 'Comba', cuerdas: 'Cuerdas de batalla',
  goma: 'Goma larga', minibanda: 'Minibanda', trx: 'TRX', rueda: 'Rueda abdominal', fitball: 'Fitball',
  mochila: 'Mochila con peso', garrafas: 'Garrafas de agua', silla: 'Silla o sofá firme', mesa: 'Mesa resistente', escalon: 'Escalón', toalla: 'Toalla',
};

export const LEVELS = ['Principiante', 'Intermedio', 'Avanzado'];
