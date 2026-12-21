// Sesiones diarias, circuitos, planes semanales y programas mensuales.

// Circuitos: se trabaja por tiempo, pasando de un ejercicio a otro.
// work/rest en segundos; roundRest = descanso entre vueltas.
export const CIRCUITS = [
  {
    id: 'hiit-20', name: 'HIIT 20', level: 1, work: 40, rest: 20, rounds: 4, roundRest: 60,
    desc: 'Cinco ejercicios explosivos en intervalos 40/20. Quema mucho en poco tiempo.',
    items: ['burpees', 'sentadilla-salto', 'mountain-climbers', 'rodillas-altas', 'flexiones'],
  },
  {
    id: 'tabata-core', name: 'Tabata de core', level: 0, work: 20, rest: 10, rounds: 2, roundRest: 30,
    desc: 'Ocho intervalos de 20 s a tope con 10 s de pausa. Cuatro ejercicios, dos vueltas.',
    items: ['plancha', 'crunch', 'mountain-climbers', 'puente-gluteos'],
  },
  {
    id: 'fuerza-total', name: 'Fuerza total', level: 1, work: 45, rest: 15, rounds: 3, roundRest: 90,
    desc: 'Circuito con kettlebell y peso corporal para todo el cuerpo.',
    items: ['kettlebell-swing', 'flexiones', 'zancada', 'remo-barra', 'plancha'],
  },
  {
    id: 'express-10', name: 'Express 10 minutos', level: 0, work: 30, rest: 15, rounds: 3, roundRest: 30,
    desc: 'Sin material y para cualquier sitio. Perfecto para días con poco tiempo.',
    items: ['sentadilla', 'flexiones', 'crunch', 'rodillas-altas'],
  },
  {
    id: 'pliometria', name: 'Pliometría', level: 2, work: 30, rest: 30, rounds: 3, roundRest: 90,
    desc: 'Saltos explosivos con pausas largas para llegar fresco a cada intervalo. Potencia y agilidad.',
    items: ['saltos-cajon', 'sentadilla-salto', 'burpees', 'rodillas-altas'],
  },
  {
    id: 'cardio-sin-saltos', name: 'Cardio sin saltos', level: 0, work: 40, rest: 20, rounds: 3, roundRest: 60,
    desc: 'Sube el pulso sin impacto: cuida rodillas y tobillos y no molesta a los vecinos.',
    items: ['boxeo-sombra', 'sentadilla', 'mountain-climbers', 'toques-hombro'],
  },
  {
    id: 'comba-boxeo', name: 'Comba y boxeo', level: 1, work: 45, rest: 15, rounds: 4, roundRest: 60,
    desc: 'Comba, golpes y saltos encadenados, como en un entreno de boxeo. Necesitas una comba.',
    items: ['saltar-comba', 'boxeo-sombra', 'saltos-tijera', 'sprawl'],
  },
  {
    id: 'maquinas-cardio', name: 'Ruta de máquinas', level: 1, work: 90, rest: 30, rounds: 2, roundRest: 90,
    desc: 'Vuelta por las máquinas de cardio del gimnasio, más las cuerdas de batalla.',
    items: ['remo-ergometro', 'bici-estatica', 'cuerdas-batalla', 'cinta-correr'],
  },
];

// Sesiones diarias: bloques con ejercicios (series × reps o segundos) o un circuito.
const warm = { name: 'Calentamiento', warm: true, items: [{ ex: 'circulos-brazos', sets: 1, secs: 30, rest: 10 }, { ex: 'rodillas-altas', sets: 1, secs: 60, rest: 15 }, { ex: 'sentadilla', sets: 1, reps: 10, rest: 30 }] };
const cool = { name: 'Vuelta a la calma', cool: true, items: [{ ex: 'estiramiento-isquios', sets: 1, secs: 30, rest: 10 }, { ex: 'estiramiento-cuadriceps', sets: 1, secs: 30, rest: 10 }, { ex: 'postura-nino', sets: 1, secs: 40, rest: 0 }] };

export const SESSIONS = [
  {
    id: 'cuerpo-a', name: 'Cuerpo completo A', short: 'CA', focus: 'Fuerza general', level: 0,
    desc: 'Sin material. Los cuatro patrones básicos: sentadilla, empuje, cadera y core.',
    blocks: [warm, { name: 'Principal', items: [
      { ex: 'sentadilla', sets: 3, reps: 12, rest: 60 }, { ex: 'flexiones', sets: 3, reps: 10, rest: 60 },
      { ex: 'puente-gluteos', sets: 3, reps: 15, rest: 45 }, { ex: 'plancha', sets: 3, secs: 30, rest: 30 },
    ] }, cool],
  },
  {
    id: 'cuerpo-b', name: 'Cuerpo completo B', short: 'CB', focus: 'Fuerza general', level: 0,
    desc: 'Pierna a una pierna, tracción y hombro con material básico.',
    blocks: [warm, { name: 'Principal', items: [
      { ex: 'zancada', sets: 3, reps: 10, rest: 60 }, { ex: 'remo-barra', sets: 3, reps: 10, rest: 75 },
      { ex: 'press-militar', sets: 3, reps: 10, rest: 75 }, { ex: 'crunch', sets: 3, reps: 15, rest: 45 },
      { ex: 'mountain-climbers', sets: 2, secs: 30, rest: 30 },
    ] }, cool],
  },
  {
    id: 'torso', name: 'Torso de fuerza', short: 'TO', focus: 'Pecho, espalda y brazos', level: 1,
    desc: 'Empujes y tracciones pesados, después accesorios de brazo.',
    blocks: [warm, { name: 'Principal', items: [
      { ex: 'press-banca', sets: 4, reps: 8, rest: 120 }, { ex: 'dominadas', sets: 4, reps: 6, rest: 120 },
      { ex: 'press-militar', sets: 3, reps: 10, rest: 90 }, { ex: 'remo-barra', sets: 3, reps: 10, rest: 90 },
    ] }, { name: 'Accesorios', items: [
      { ex: 'curl-biceps', sets: 3, reps: 12, rest: 60 }, { ex: 'fondos-banco', sets: 3, reps: 12, rest: 60 },
    ] }, cool],
  },
  {
    id: 'pierna', name: 'Pierna de fuerza', short: 'PI', focus: 'Piernas y glúteos', level: 1,
    desc: 'Sentadilla y peso muerto pesados, después trabajo unilateral y de cadera.',
    blocks: [warm, { name: 'Principal', items: [
      { ex: 'sentadilla-barra', sets: 4, reps: 8, rest: 150 }, { ex: 'peso-muerto', sets: 4, reps: 6, rest: 150 },
    ] }, { name: 'Accesorios', items: [
      { ex: 'zancada', sets: 3, reps: 10, rest: 75 }, { ex: 'puente-gluteos', sets: 3, reps: 15, rest: 45 },
      { ex: 'kettlebell-swing', sets: 3, reps: 15, rest: 60 },
    ] }, cool],
  },
  {
    id: 'hiit', name: 'HIIT quemagrasa', short: 'HI', focus: 'Cardio intenso', level: 1,
    desc: 'Calentamiento y el circuito HIIT 20 completo.',
    blocks: [warm, { name: 'Circuito', circuit: 'hiit-20' }, cool],
  },
  {
    id: 'core', name: 'Core express', short: 'CO', focus: 'Abdomen y estabilidad', level: 0,
    desc: 'Tabata de core más una plancha final larga.',
    blocks: [{ name: 'Circuito', circuit: 'tabata-core' }, { name: 'Final', items: [{ ex: 'plancha', sets: 1, secs: 60, rest: 0 }] }],
  },
  {
    id: 'movilidad', name: 'Movilidad y recuperación', short: 'MO', focus: 'Recuperación activa', level: 0,
    desc: 'Movimiento suave para recuperar entre días duros.',
    blocks: [{ name: 'Movilidad', items: [
      { ex: 'circulos-brazos', sets: 1, secs: 40, rest: 10 }, { ex: 'rodillas-altas', sets: 1, secs: 45, rest: 15 },
      { ex: 'bird-dog', sets: 2, reps: 8, rest: 20 }, { ex: 'puente-gluteos', sets: 2, reps: 12, rest: 30 },
      { ex: 'estiramiento-flexores', sets: 2, secs: 30, rest: 10 }, { ex: 'estiramiento-isquios', sets: 2, secs: 40, rest: 15 },
      { ex: 'estiramiento-cuadriceps', sets: 2, secs: 30, rest: 15 }, { ex: 'postura-nino', sets: 1, secs: 60, rest: 0 },
    ] }],
  },
  {
    id: 'gluteo', name: 'Glúteo y femoral', short: 'GL', focus: 'Glúteos e isquiotibiales', level: 1,
    desc: 'Hip thrust pesado y trabajo a una pierna para la parte de atrás del muslo y el glúteo.',
    blocks: [warm, { name: 'Principal', items: [
      { ex: 'hip-thrust', sets: 4, reps: 10, rest: 90 }, { ex: 'peso-muerto-rumano', sets: 3, reps: 10, rest: 75 },
    ] }, { name: 'Accesorios', items: [
      { ex: 'sentadilla-bulgara', sets: 3, reps: 10, rest: 75 }, { ex: 'elevacion-talones', sets: 3, reps: 20, rest: 45 },
      { ex: 'superman', sets: 3, reps: 12, rest: 45 },
    ] }, cool],
  },
  {
    id: 'mancuernas', name: 'Torso con mancuernas', short: 'TM', focus: 'Pecho, espalda, hombros y brazos', level: 0,
    desc: 'Todo el tren superior con un par de mancuernas y un banco. Perfecto para entrenar en casa.',
    blocks: [warm, { name: 'Principal', items: [
      { ex: 'press-banca-mancuernas', sets: 3, reps: 10, rest: 90 }, { ex: 'remo-mancuerna', sets: 3, reps: 12, rest: 60 },
      { ex: 'press-militar', sets: 3, reps: 10, rest: 75 },
    ] }, { name: 'Accesorios', items: [
      { ex: 'elevaciones-frontales', sets: 2, reps: 12, rest: 45 }, { ex: 'curl-biceps', sets: 3, reps: 12, rest: 45 },
      { ex: 'extension-triceps', sets: 3, reps: 12, rest: 45 },
    ] }, cool],
  },
  {
    id: 'core-completo', name: 'Core completo', short: 'CC', focus: 'Abdomen y lumbares', level: 0,
    desc: 'Abdomen, lumbares y estabilidad con ejercicios controlados, sin impacto.',
    blocks: [{ name: 'Principal', items: [
      { ex: 'dead-bug', sets: 3, reps: 10, rest: 30 }, { ex: 'bird-dog', sets: 3, reps: 10, rest: 30 },
      { ex: 'elevacion-piernas', sets: 3, reps: 12, rest: 45 }, { ex: 'superman', sets: 3, reps: 12, rest: 45 },
      { ex: 'plancha', sets: 3, secs: 40, rest: 30 },
    ] }, cool],
  },
  {
    id: 'potencia', name: 'Potencia y saltos', short: 'PO', focus: 'Explosividad', level: 2,
    desc: 'Sentadilla goblet para preparar las piernas y el circuito de pliometría.',
    blocks: [warm, { name: 'Activación', items: [{ ex: 'sentadilla-goblet', sets: 2, reps: 10, rest: 60 }] }, { name: 'Circuito', circuit: 'pliometria' }, cool],
  },
];

// Planes semanales: una sesión (o null = descanso) por día, de lunes a domingo.
export const WEEKLY = [
  {
    id: 'principiante-3', name: 'Principiante · 3 días', level: 0,
    desc: 'Cuerpo completo en días alternos y movilidad el sábado. El mejor punto de partida.',
    days: ['cuerpo-a', null, 'cuerpo-b', null, 'cuerpo-a', 'movilidad', null],
  },
  {
    id: 'torso-pierna-4', name: 'Torso / Pierna · 4 días', level: 1,
    desc: 'División clásica para ganar fuerza: cada grupo dos veces por semana, más un HIIT opcional.',
    days: ['torso', 'pierna', 'movilidad', 'torso', 'pierna', 'hiit', null],
  },
  {
    id: 'quema-5', name: 'Quema y tono · 5 días', level: 1,
    desc: 'Mezcla de HIIT, fuerza general y core para perder grasa manteniendo músculo.',
    days: ['hiit', 'cuerpo-a', 'core', 'cuerpo-b', 'hiit', 'movilidad', null],
  },
  {
    id: 'casa-4', name: 'En casa con mancuernas · 4 días', level: 0,
    desc: 'Solo necesitas mancuernas, un banco y una esterilla: torso, glúteo, core y cuerpo completo.',
    days: ['mancuernas', null, 'gluteo', 'core-completo', null, 'cuerpo-b', 'movilidad'],
  },
];

// Programas mensuales: 4 semanas sobre un plan semanal, con progresión.
// sets = series que se suman, reps = multiplicador de repeticiones/segundos.
export const MONTHLY = [
  {
    id: 'base', name: 'Base en 4 semanas', weekly: 'principiante-3',
    desc: 'Aprende la técnica, crea el hábito y termina con una semana suave.',
    weeks: [
      { name: 'Adaptación', sets: 0, reps: .8, note: 'Volumen reducido: céntrate en la técnica.' },
      { name: 'Construcción', sets: 0, reps: 1, note: 'Volumen completo.' },
      { name: 'Progresión', sets: 1, reps: 1, note: 'Una serie más por ejercicio.' },
      { name: 'Descarga', sets: -1, reps: .8, note: 'Menos volumen para asimilar.' },
    ],
  },
  {
    id: 'fuerza', name: 'Fuerza en 4 semanas', weekly: 'torso-pierna-4',
    desc: 'Más series y luego más carga con menos repeticiones. Sube el peso cuando bajen las reps.',
    weeks: [
      { name: 'Acumulación', sets: 0, reps: 1, note: 'Peso cómodo, técnica perfecta.' },
      { name: 'Volumen', sets: 1, reps: 1, note: 'Una serie más.' },
      { name: 'Intensidad', sets: 1, reps: .75, note: 'Menos repeticiones: sube el peso un 5-10 %.' },
      { name: 'Descarga', sets: -1, reps: .8, note: 'Peso al 70 %, recupera.' },
    ],
  },
  {
    id: 'definicion', name: 'Definición en 4 semanas', weekly: 'quema-5',
    desc: 'Los intervalos se alargan semana a semana para aumentar el gasto.',
    weeks: [
      { name: 'Inicio', sets: 0, reps: .9, note: 'Intervalos algo más cortos.' },
      { name: 'Ritmo', sets: 0, reps: 1, note: 'Intervalos completos.' },
      { name: 'Empuje', sets: 0, reps: 1.2, note: 'Intervalos un 20 % más largos.' },
      { name: 'Pico', sets: 1, reps: 1.2, note: 'Una vuelta o serie extra.' },
    ],
  },
];

const byId = a => Object.fromEntries(a.map(x => [x.id, x]));
export const CIRC = byId(CIRCUITS), SESS = byId(SESSIONS), WEEK = byId(WEEKLY), MONTH = byId(MONTHLY);
