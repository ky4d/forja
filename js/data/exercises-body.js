// Ampliación con peso corporal: empuje, tirón, glúteo, core y cardio sin material
// (o con muy poco). Mismos campos y formato de poses que exercises.js.
const MAT = { type: 'mat', x0: -.95, x1: 1.05 };
const BACK = { anchor: ['hip', 0, .1], torso: 90 };
const QUAD = { torso: 77, arms: [0, 0] };

export const BODY = [
  // ---------- Empuje ----------
  {
    id: 'flexiones-rodillas', name: 'Flexiones con rodillas apoyadas', type: 'fuerza', primary: ['pecho', 'triceps'], secondary: ['hombros', 'core'],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'La versión más fácil de la flexión: apoyas las rodillas en lugar de los pies. Perfecta para aprender la técnica y sumar volumen.',
    steps: ['Manos en el suelo algo más abiertas que los hombros y rodillas apoyadas detrás.', 'Forma una línea recta de rodillas a cabeza: cadera ni arriba ni abajo.', 'Baja el pecho entre las manos con los codos a unos 45° del cuerpo.', 'Empuja el suelo hasta estirar los brazos.'],
    tips: ['Cuando hagas 3 series de 15 con buena técnica, pasa a las flexiones normales.'],
    mistakes: ['Doblar la cadera y bajar solo la cabeza.', 'Abrir los codos en cruz.'],
    breath: 'Inspira al bajar, espira al empujar.',
    anim: {
      hl: ['upper', 'torso'], props: [MAT], frames: [
        { p: { anchor: ['kneeN', -.3, .06], torso: 62, legs: [-62, -90, -90], arms: { ik: [.6, .04], bend: [-.6, 1] } }, hold: .2, d: 1, l: 'Baja el pecho en bloque' },
        { p: { anchor: ['kneeN', -.3, .06], torso: 80, legs: [-80, -90, -90], arms: { ik: [.6, .04], bend: [-.6, 1] } }, hold: .15, d: .8, l: 'Empuja el suelo' },
      ],
    },
  },
  {
    id: 'flexiones-diamante', name: 'Flexiones diamante', type: 'fuerza', primary: ['triceps', 'pecho'], secondary: ['hombros', 'core'],
    equip: ['corporal'], level: 1, mode: 'reps', def: { sets: 3, reps: 10, rest: 75 },
    desc: 'Flexiones con las manos juntas bajo el pecho, formando un rombo con pulgares e índices. Cargan mucho más los tríceps.',
    steps: ['Junta las manos bajo el pecho tocándose pulgares e índices.', 'Cuerpo recto de cabeza a talones, abdomen y glúteos apretados.', 'Baja con los codos pegados al cuerpo, apuntando hacia atrás.', 'Empuja hasta estirar los brazos por completo.'],
    tips: ['Si aún no puedes, hazlas con las rodillas apoyadas.'],
    mistakes: ['Abrir los codos hacia fuera.', 'Hundir la zona lumbar.'],
    breath: 'Inspira al bajar, espira al empujar.',
    anim: {
      hl: ['upper', 'fore'], props: [MAT], frames: [
        { p: { anchor: ['toeN', -.75, 0], torso: 70.2, legs: [-70.2, -70.2, 30], arms: { ik: [.47, .04], bend: [-1, .2] } }, hold: .2, d: 1.1, l: 'Codos pegados, hacia atrás' },
        { p: { anchor: ['toeN', -.75, 0], torso: 82, legs: [-82, -82, 30], arms: { ik: [.47, .04], bend: [-1, .2] } }, hold: .15, d: .8, l: 'Estira los brazos del todo' },
      ],
    },
  },
  {
    id: 'flexiones-pica', name: 'Flexiones en pica', type: 'fuerza', primary: ['hombros', 'triceps'], secondary: ['pecho', 'core'],
    equip: ['corporal'], level: 1, mode: 'reps', def: { sets: 3, reps: 8, rest: 75 },
    desc: 'Con la cadera en alto formando una V invertida, bajas la cabeza hacia el suelo entre las manos. Es el press de hombro sin material.',
    steps: ['Desde la posición de flexión, camina con los pies hacia las manos y sube la cadera.', 'Brazos y espalda en línea, piernas casi estiradas.', 'Dobla los codos y baja la cabeza hacia el suelo, un poco por delante de las manos.', 'Empuja hasta volver a estirar los brazos.'],
    tips: ['Cuanto más cerca estén los pies de las manos, más difícil.'],
    mistakes: ['Bajar la cadera y convertirla en una flexión normal.', 'Apoyar la cabeza en el suelo.'],
    breath: 'Inspira al bajar, espira al empujar.',
    anim: {
      hl: ['upper', 'fore'], props: [MAT], frames: [
        { p: { anchor: ['ankleN', -.54, .08], torso: 140, head: -10, legs: [-19.5, -19.5, 115], arms: { ik: [.48, .04], bend: [-1, .2] } }, hold: .2, d: 1.1, l: 'Baja la cabeza entre las manos' },
        { p: { anchor: ['ankleN', -.54, .08], torso: 152, head: -20, legs: [-38.9, -38.9, 115], arms: { ik: [.48, .04], bend: [-1, .2] } }, hold: .15, d: .9, l: 'Empuja y estira los brazos' },
      ],
    },
  },
  {
    id: 'fondos-suelo', name: 'Fondos en el suelo', type: 'fuerza', primary: ['triceps'], secondary: ['hombros', 'pecho'],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Sentado en el suelo con las manos detrás, elevas la cadera y flexionas los codos. Trabaja los tríceps sin banco ni silla.',
    steps: ['Siéntate con las rodillas dobladas y las manos detrás de la cadera, dedos hacia los pies.', 'Despega la cadera unos centímetros del suelo.', 'Dobla los codos hacia atrás hasta casi tocar el suelo con la cadera.', 'Empuja con las palmas hasta estirar los brazos.'],
    tips: ['Si tienes una silla estable, prueba los fondos en banco: más recorrido.'],
    mistakes: ['Mover la cadera arriba y abajo sin doblar los codos.', 'Encoger los hombros hacia las orejas.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['upper', 'fore'], props: [MAT], frames: [
        { p: { anchor: ['handN', -.3, .04], torso: -45, arms: [-10, -10], legs: { ik: [.62, .06], bend: [.2, 1] } }, hold: .2, d: 1, l: 'Baja doblando los codos' },
        { p: { anchor: ['handN', -.3, .04], torso: -38, arms: [-58, 18], legs: { ik: [.62, .06], bend: [.2, 1] } }, hold: .15, d: .9, l: 'Empuja hasta estirar' },
      ],
    },
  },
  // ---------- Tirón ----------
  {
    id: 'remo-invertido', name: 'Remo invertido', type: 'fuerza', primary: ['espalda', 'biceps'], secondary: ['core', 'hombros'],
    equip: ['dominadas'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 75 },
    desc: 'Colgado bajo una barra baja con los talones en el suelo, tiras del pecho hacia la barra. El paso previo a las dominadas.',
    steps: ['Barra a la altura de la cadera. Agárrala algo más abierto que los hombros.', 'Cuélgate con el cuerpo recto y los talones en el suelo.', 'Tira del pecho hacia la barra juntando las escápulas.', 'Baja despacio hasta estirar los brazos.'],
    tips: ['Más vertical es más fácil; con los pies más adelante, más difícil.', 'En casa vale una mesa muy sólida, agarrando el borde.'],
    mistakes: ['Dejar caer la cadera.', 'Tirar con el cuello hacia delante.'],
    breath: 'Espira al tirar, inspira al bajar.',
    anim: {
      hl: ['torso', 'upper'], props: [{ type: 'bar', x: .58, y: 1.02 }], frames: [
        { p: { anchor: ['ankleN', -.85, .07], torso: 74, legs: [-74, -74, 160], arms: { ik: [.58, 1.02], bend: [-.3, -1] } }, hold: .2, d: 1, l: 'Pecho a la barra' },
        { p: { anchor: ['ankleN', -.85, .07], torso: 60, legs: [-60, -60, 150], arms: { ik: [.58, 1.02], bend: [-.3, -1] } }, hold: .3, d: 1.3, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'elevaciones-y', name: 'Elevaciones en Y boca abajo', type: 'fuerza', primary: ['espalda', 'hombros'], secondary: ['lumbares'],
    equip: ['esterilla'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 45 },
    desc: 'Tumbado boca abajo, elevas los brazos estirados en forma de Y apretando las escápulas. Trabaja la espalda alta y mejora la postura sin material.',
    steps: ['Túmbate boca abajo con los brazos estirados por delante en forma de Y, pulgares hacia arriba.', 'Mirada al suelo y piernas relajadas en la esterilla.', 'Junta las escápulas y eleva los brazos y el pecho unos centímetros.', 'Aguanta dos segundos y baja despacio.'],
    tips: ['Piensa en llevar los omóplatos hacia los bolsillos de atrás.'],
    mistakes: ['Subir con impulso.', 'Levantar las piernas: aquí trabaja solo la parte de arriba.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['upper', 'torso'], props: [MAT], frames: [
        { p: { anchor: ['hip', 0, .12], torso: 90, arms: [95, 95], legs: [-90, -90, -90] }, hold: .2, d: .9, l: 'Escápulas juntas, brazos arriba' },
        { p: { anchor: ['hip', 0, .12], torso: 82, head: -6, arms: [112, 112], legs: [-90, -90, -90] }, hold: 1, d: 1, l: 'Aguanta y baja despacio' },
      ],
    },
  },
  // ---------- Pierna y glúteo ----------
  {
    id: 'sentadilla-pared', name: 'Sentadilla en pared', type: 'fuerza', primary: ['piernas'], secondary: ['gluteos'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 3, secs: 40, rest: 45 },
    desc: 'Con la espalda apoyada en una pared, bajas hasta que los muslos quedan paralelos al suelo y aguantas. Fortalece mucho los cuádriceps sin impacto.',
    steps: ['Apoya la espalda en una pared con los pies un paso por delante.', 'Baja deslizando la espalda hasta que las rodillas formen 90°.', 'Rodillas encima de los tobillos y peso en los talones.', 'Aguanta el tiempo indicado respirando con normalidad.'],
    tips: ['Si cuesta demasiado, sube un poco: menos de 90° es más fácil.'],
    mistakes: ['Rodillas por delante de las puntas de los pies.', 'Apoyar las manos en los muslos.'],
    breath: 'Respiración continua; no aguantes el aire.',
    anim: {
      hl: ['thigh'], props: [{ type: 'box', x0: -.42, x1: -.34, h: 1.75 }], frames: [
        { p: { anchor: ['hip', -.26, .5], torso: 0, arms: [60, 60], legs: [90, 0] }, hold: 0, d: 2, l: 'Muslos paralelos al suelo' },
        { p: { anchor: ['hip', -.26, .5], torso: 0, arms: [66, 66], legs: [90, 0] }, hold: 0, d: 2, l: 'Aguanta y respira' },
      ],
    },
  },
  {
    id: 'puente-una-pierna', name: 'Puente de glúteo a una pierna', type: 'fuerza', primary: ['gluteos'], secondary: ['isquios', 'core'],
    equip: ['esterilla'], level: 1, mode: 'reps', def: { sets: 3, reps: 10, rest: 45 },
    desc: 'El puente de glúteo con una sola pierna apoyada y la otra estirada. Dobla el trabajo de cada glúteo sin necesidad de peso.',
    steps: ['Boca arriba, un pie apoyado cerca del glúteo y la otra pierna estirada.', 'Empuja con el talón apoyado y sube la cadera.', 'Arriba, la pierna estirada queda en línea con el tronco.', 'Baja despacio sin apoyar del todo. Completa las reps y cambia de pierna.'],
    tips: ['La cadera no debe girar: mantén las dos caderas a la misma altura.'],
    mistakes: ['Empujar con la pierna estirada en el aire.', 'Arquear la zona lumbar.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['glute', 'thigh'], props: [MAT], frames: [
        { p: { anchor: ['shoulder', .55, .12], torso: 92, arms: [-90, -90], legN: { ik: [-.3, .06], bend: [0, 1], foot: -90 }, legF: [-98, -98, -120] }, hold: .2, d: .9, l: 'Sube con el talón apoyado' },
        { p: { anchor: ['shoulder', .55, .12], torso: 112, arms: [-90, -90], legN: { ik: [-.3, .06], bend: [0, 1], foot: -90 }, legF: [-112, -112, -130] }, hold: .7, d: 1, l: 'Aprieta y baja despacio' },
      ],
    },
  },
  {
    id: 'patada-gluteo', name: 'Patada de glúteo', type: 'fuerza', primary: ['gluteos'], secondary: ['isquios', 'core'],
    equip: ['esterilla'], level: 0, mode: 'reps', def: { sets: 3, reps: 15, rest: 45 },
    desc: 'A cuatro patas, empujas una pierna hacia atrás y arriba con la rodilla doblada. Aísla el glúteo con muy poco esfuerzo para la espalda.',
    steps: ['A cuatro patas: manos bajo los hombros y rodillas bajo la cadera.', 'Con la rodilla doblada a 90°, empuja la planta del pie hacia el techo.', 'Sube hasta que el muslo quede en línea con la espalda.', 'Baja sin apoyar la rodilla. Completa las reps y cambia de pierna.'],
    tips: ['Para hacerlo más difícil, pon una goma por encima de las rodillas.'],
    mistakes: ['Arquear la espalda para subir más.', 'Girar la cadera hacia un lado.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['glute', 'thigh'], props: [MAT], frames: [
        { p: { ...QUAD, anchor: ['kneeN', 0, .06], legN: [0, -90, -90], legF: [0, -90, -150] }, hold: .1, d: .8, l: 'Empuja el pie hacia el techo' },
        { p: { ...QUAD, anchor: ['kneeN', 0, .06], legN: [0, -90, -90], legF: [-100, 175, 90] }, hold: .4, d: .9, l: 'Aprieta y baja sin apoyar' },
      ],
    },
  },
  // ---------- Core ----------
  {
    id: 'hollow', name: 'Hollow hold (barca)', type: 'core', primary: ['core'], secondary: ['hombros'],
    equip: ['esterilla'], level: 1, mode: 'time', def: { sets: 3, secs: 25, rest: 45 },
    desc: 'Boca arriba, despegas hombros y piernas del suelo formando una barca y aguantas con la zona lumbar pegada. Un básico de la gimnasia.',
    steps: ['Túmbate boca arriba con los brazos estirados por encima de la cabeza.', 'Pega la zona lumbar al suelo apretando el abdomen.', 'Despega hombros y piernas estiradas unos centímetros.', 'Aguanta sin que la lumbar se separe del suelo.'],
    tips: ['Versión fácil: rodillas dobladas y brazos junto al cuerpo.'],
    mistakes: ['Arquear la espalda baja.', 'Subir demasiado las piernas: más bajo es más difícil.'],
    breath: 'Respiraciones cortas sin soltar el abdomen.',
    anim: {
      hl: ['torso'], props: [MAT], frames: [
        { p: { ...BACK, torso: 74, head: 8, arms: [110, 110], legs: [-104, -104, -104] }, hold: 0, d: 2, l: 'Lumbar pegada al suelo' },
        { p: { ...BACK, torso: 77, head: 8, arms: [106, 106], legs: [-101, -101, -101] }, hold: 0, d: 2, l: 'Aguanta respirando' },
      ],
    },
  },
  {
    id: 'toques-hombro', name: 'Plancha con toques de hombro', type: 'core', primary: ['core'], secondary: ['hombros', 'pecho'],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 3, reps: 16, rest: 45 },
    desc: 'En plancha alta, tocas el hombro contrario con cada mano por turnos sin que la cadera se mueva. Core antirrotación y hombros estables.',
    steps: ['Plancha alta con las manos bajo los hombros y los pies algo separados.', 'Levanta una mano y toca el hombro contrario.', 'Vuelve a apoyarla y repite con la otra.', 'La cadera debe quedarse quieta todo el tiempo.'],
    tips: ['Separa más los pies si la cadera se balancea.'],
    mistakes: ['Balancear la cadera de lado a lado.', 'Ir deprisa.'],
    breath: 'Respira en cada toque, sin aguantar el aire.',
    anim: {
      hl: ['torso'], reps: 2, props: [MAT], frames: [
        { p: { anchor: ['toeN', -.75, 0], torso: 74, legs: [-74, -74, 30], armF: { ik: [.6, .04], bend: [-.6, 1] }, armN: [65, 175] }, hold: .25, d: .5, l: 'Toca el hombro contrario' },
        { p: { anchor: ['toeN', -.75, 0], torso: 74, legs: [-74, -74, 30], arms: { ik: [.6, .04], bend: [-.6, 1] } }, hold: .1, d: .4, l: 'Cadera quieta' },
        { p: { anchor: ['toeN', -.75, 0], torso: 74, legs: [-74, -74, 30], armN: { ik: [.6, .04], bend: [-.6, 1] }, armF: [65, 175] }, hold: .25, d: .5, l: 'Cambia de mano' },
        { p: { anchor: ['toeN', -.75, 0], torso: 74, legs: [-74, -74, 30], arms: { ik: [.6, .04], bend: [-.6, 1] } }, hold: .1, d: .4, l: 'Cadera quieta' },
      ],
    },
  },
  // ---------- Cardio ----------
  {
    id: 'zancada-salto', name: 'Zancadas con salto', type: 'cardio', primary: ['cardio', 'piernas'], secondary: ['gluteos'],
    equip: ['corporal'], level: 1, mode: 'time', def: { sets: 3, secs: 30, rest: 45 },
    desc: 'Desde una zancada, saltas y cambias de pierna en el aire para caer en la zancada contraria. Sube mucho las pulsaciones y trabaja la potencia.',
    steps: ['Colócate en zancada con las dos rodillas dobladas.', 'Salta hacia arriba con fuerza.', 'En el aire, cambia la pierna de delante por la de detrás.', 'Aterriza suave en zancada y encadena el siguiente salto.'],
    tips: ['Si es demasiado, alterna zancadas hacia atrás sin salto.'],
    mistakes: ['Aterrizar con la pierna estirada.', 'Dejar que la rodilla de delante se vaya hacia dentro.'],
    breath: 'Respiración rápida y rítmica.',
    anim: {
      hl: ['thigh', 'glute'], reps: 2, frames: [
        { p: { anchor: ['ankleN', .3, .05], torso: 8, armN: [-40, -10], armF: [40, 80], legN: [75, -8], legF: { ik: [-.55, .17], bend: [.3, -1], foot: 0 } }, hold: .05, d: .3, l: 'Salta y cambia de pierna' },
        { p: { anchor: ['hip', 0, 1.2], torso: 2, armN: [10, 20], armF: [10, 20], legN: [10, -15], legF: [-10, -30] }, hold: 0, d: .3, l: 'Cambia en el aire' },
        { p: { anchor: ['ankleF', .3, .05], torso: 8, armF: [-40, -10], armN: [40, 80], legF: [75, -8], legN: { ik: [-.55, .17], bend: [.3, -1], foot: 0 } }, hold: .05, d: .3, l: 'Aterriza en zancada' },
        { p: { anchor: ['hip', 0, 1.2], torso: 2, armN: [10, 20], armF: [10, 20], legF: [10, -15], legN: [-10, -30] }, hold: 0, d: .3, l: 'Cambia en el aire' },
      ],
    },
  },
];
