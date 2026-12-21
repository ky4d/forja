// Ampliación de la biblioteca: mismos campos y formato de poses que exercises.js.
const A0 = ['ankleN', 0, .05];
const stand = (x = {}) => ({ anchor: A0, torso: 0, arms: [4, 4], legs: [0, 0], ...x });
const MAT = { type: 'mat', x0: -.95, x1: 1.05 };

// Cuadrupedia y suelo
const QUAD = { torso: 77, arms: [0, 0], legs: [0, -90, -90] };
const BACK = { anchor: ['hip', 0, .1], torso: 90 };

export const MORE = [
  // ---------- Fuerza: tren inferior ----------
  {
    id: 'hip-thrust', name: 'Hip thrust', type: 'fuerza', primary: ['gluteos'], secondary: ['isquios', 'core'],
    equip: ['barra', 'banco'], level: 1, mode: 'reps', def: { sets: 4, reps: 10, rest: 90 },
    desc: 'Con la espalda alta apoyada en un banco, empujas la cadera hacia arriba con la barra sobre ella. El mejor ejercicio para el glúteo.',
    steps: ['Apoya la parte baja de las escápulas en el borde del banco.', 'Barra sobre la cadera (usa una almohadilla) y pies apoyados a la anchura de la cadera.', 'Empuja con los talones hasta que el tronco quede paralelo al suelo.', 'Aprieta glúteos arriba, mentón hacia el pecho, y baja controlando.'],
    tips: ['Arriba, las espinillas deben quedar verticales: ajusta la distancia de los pies.'],
    mistakes: ['Arquear la zona lumbar en lugar de extender la cadera.', 'Empujar con las puntas.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['glute', 'thigh'], equip: { type: 'barbell', at: 'hand', r: .2 }, props: [{ type: 'bench', x0: -.6, x1: .03, h: .42 }], frames: [
        { p: { anchor: ['shoulder', 0, .47], torso: -60, head: 0, arms: { ik: [.44, .28], bend: [0, 1] }, legs: { ik: [.95, .05], bend: [1, 1] } }, hold: .2, d: .9, l: 'Empuja con los talones' },
        { p: { anchor: ['shoulder', 0, .47], torso: -90, head: 30, arms: { ik: [.5, .55], bend: [0, 1] }, legs: { ik: [.95, .05], bend: [1, 1] } }, hold: .6, d: 1, l: 'Aprieta glúteos y baja controlando' },
      ],
    },
  },
  {
    id: 'sentadilla-bulgara', name: 'Sentadilla búlgara', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['isquios', 'core'],
    equip: ['banco'], level: 1, mode: 'reps', def: { sets: 3, reps: 10, rest: 75 },
    desc: 'Zancada con el pie de atrás elevado en un banco. Mucha carga sobre la pierna delantera sin necesidad de barra.',
    steps: ['De espaldas a un banco, apoya el empeine de un pie sobre él.', 'El pie delantero, un paso largo por delante.', 'Baja recto hasta que el muslo delantero quede casi paralelo al suelo.', 'Sube empujando con el talón delantero. Completa las reps y cambia de pierna.'],
    tips: ['Inclina un poco el tronco para cargar más el glúteo; recto para más cuádriceps.'],
    mistakes: ['Pie delantero demasiado cerca del banco.', 'Empujar con la pierna de atrás.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['thigh', 'glute'], props: [{ type: 'bench', x0: -.85, x1: -.35, h: .45 }], frames: [
        { p: { anchor: ['ankleN', .35, .05], torso: 10, arms: [6, 6], legN: [25, -5], legF: { ik: [-.42, .52], bend: [.3, -1], foot: -90 } }, hold: .2, d: 1.1, l: 'Baja recto' },
        { p: { anchor: ['ankleN', .35, .05], torso: 16, arms: [6, 6], legN: [75, -12], legF: { ik: [-.42, .52], bend: [.3, -1], foot: -90 } }, hold: .2, d: 1, l: 'Sube con el talón de delante' },
      ],
    },
  },
  {
    id: 'peso-muerto-rumano', name: 'Peso muerto rumano', type: 'fuerza', primary: ['isquios', 'gluteos'], secondary: ['lumbares'],
    equip: ['mancuernas'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 75 },
    desc: 'Bisagra de cadera con las rodillas casi fijas: las mancuernas bajan pegadas a las piernas y notas el estiramiento detrás del muslo.',
    steps: ['De pie con una mancuerna en cada mano delante de los muslos.', 'Rodillas un poco flexionadas y fijas durante todo el movimiento.', 'Lleva la cadera atrás y baja las mancuernas pegadas a las piernas hasta media tibia.', 'Vuelve arriba empujando la cadera hacia delante.'],
    tips: ['Para cuando notes tensión en los isquios, no cuando toques el suelo.'],
    mistakes: ['Convertirlo en sentadilla doblando las rodillas.', 'Redondear la espalda para bajar más.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['thigh', 'glute'], equip: { type: 'dumbbell' }, frames: [
        { p: stand({ arms: [0, 0], legs: [3, -3] }), hold: .2, d: 1.4, l: 'Cadera atrás, espalda neutra' },
        { p: { anchor: A0, torso: 80, arms: [0, 0], legs: [25, -10] }, hold: .2, d: 1, l: 'Sube empujando la cadera' },
      ],
    },
  },
  {
    id: 'sentadilla-goblet', name: 'Sentadilla goblet', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['core'],
    equip: ['kettlebell'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Sentadilla sujetando una pesa contra el pecho. El peso delante ayuda a mantener el tronco erguido: ideal para aprender.',
    steps: ['Sujeta la kettlebell por los lados del asa, pegada al pecho.', 'Pies algo más abiertos que los hombros.', 'Baja entre las piernas con los codos rozando el interior de las rodillas.', 'Sube empujando el suelo sin separar la pesa del pecho.'],
    tips: ['Usa los codos para empujar suavemente las rodillas hacia fuera abajo.'],
    mistakes: ['Dejar caer la pesa hacia delante.', 'Talones que se levantan.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['thigh', 'glute'], equip: { type: 'kettlebell', at: 'hand' }, frames: [
        { p: stand({ arms: { ik: [.18, 1.32], bend: [.2, -1] } }), hold: .3, d: 1.2, l: 'Baja con el pecho alto' },
        { p: { anchor: A0, torso: 38, legs: [85, -25], arms: { ik: [.16, .72], bend: [.2, -1] } }, hold: .2, d: .9, l: 'Sube empujando el suelo' },
      ],
    },
  },
  {
    id: 'elevacion-talones', name: 'Elevación de talones', type: 'fuerza', primary: ['gemelos'], secondary: [],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 3, reps: 20, rest: 45 },
    desc: 'De pie, subes sobre las puntas de los pies y bajas despacio. Fortalece gemelos y tobillos.',
    steps: ['De pie, pies a la anchura de la cadera. Apóyate en una pared si lo necesitas.', 'Sube los talones lo más alto que puedas.', 'Aguanta un segundo arriba.', 'Baja despacio hasta apoyar de nuevo.'],
    tips: ['Hazlo en el borde de un escalón para ganar recorrido.'],
    mistakes: ['Rebotar abajo.', 'Dejar que los tobillos se vayan hacia fuera.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['shin'], frames: [
        { p: { anchor: ['toeN', .15, .05], torso: 0, arms: [4, 4], legs: [0, 0, 90] }, hold: .2, d: .7, l: 'Sube a las puntas' },
        { p: { anchor: ['toeN', .15, .05], torso: 0, arms: [4, 4], legs: [0, 0, 50] }, hold: .6, d: 1.1, l: 'Baja despacio' },
      ],
    },
  },
  // ---------- Fuerza: tren superior ----------
  {
    id: 'press-banca-mancuernas', name: 'Press de banca con mancuernas', type: 'fuerza', primary: ['pecho', 'triceps'], secondary: ['hombros'],
    equip: ['mancuernas', 'banco'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 90 },
    desc: 'Como el press de banca, pero con una mancuerna en cada mano: más recorrido y cada brazo trabaja por su cuenta.',
    steps: ['Siéntate con las mancuernas sobre los muslos y túmbate llevándolas al pecho.', 'Empuja hasta estirar los brazos sobre el pecho.', 'Baja abriendo un poco los codos hasta notar el estiramiento del pecho.', 'Vuelve a empujar juntando ligeramente las mancuernas arriba.'],
    tips: ['Es más seguro que la barra si entrenas sin compañero.'],
    mistakes: ['Bajar demasiado y forzar el hombro.', 'Chocar las mancuernas arriba.'],
    breath: 'Inspira al bajar, espira al empujar.',
    anim: {
      hl: ['upper', 'torso'], equip: { type: 'dumbbell' }, props: [{ type: 'bench', x0: -.25, x1: .8, h: .42 }], frames: [
        { p: { root: [0, .48], torso: 90, legs: [-88, 8, -90], arms: { ik: [.55, 1.06], bend: [-1, 0] } }, hold: .2, d: 1.2, l: 'Baja abriendo un poco los codos' },
        { p: { root: [0, .48], torso: 90, legs: [-88, 8, -90], arms: { ik: [.5, .64], bend: [-1, -.3] } }, hold: .15, d: .9, l: 'Empuja hacia arriba' },
      ],
    },
  },
  {
    id: 'remo-mancuerna', name: 'Remo con mancuerna', type: 'fuerza', primary: ['espalda'], secondary: ['biceps', 'hombros'],
    equip: ['mancuernas', 'banco'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Con una mano apoyada en el banco, tiras de la mancuerna hacia la cadera con la otra. Espalda a un brazo y sin cargar la zona lumbar.',
    steps: ['Apoya una rodilla y la mano del mismo lado en el banco, con el tronco casi paralelo al suelo.', 'La mancuerna cuelga con el brazo estirado.', 'Tira llevando el codo hacia atrás y arriba, hacia la cadera.', 'Baja controlando. Completa las reps y cambia de brazo.'],
    tips: ['Piensa en mover el codo, no la mano.'],
    mistakes: ['Girar el tronco para subir más.', 'Encoger el hombro hacia la oreja.'],
    breath: 'Espira al tirar, inspira al bajar.',
    anim: {
      hl: ['torso', 'upper'], equip: { type: 'dumbbell' }, props: [{ type: 'bench', x0: -.42, x1: .85, h: .48 }], frames: [
        { p: { anchor: A0, torso: 75, legN: [20, -10], legF: [27, -90, -95], armF: { ik: [.5, .53], bend: [-1, 0] }, armN: { ik: [.45, .55], bend: [-1, 0] } }, hold: .15, d: .8, l: 'Codo atrás, hacia la cadera' },
        { p: { anchor: A0, torso: 75, legN: [20, -10], legF: [27, -90, -95], armF: { ik: [.5, .53], bend: [-1, 0] }, armN: { ik: [.28, .85], bend: [-.5, 1] } }, hold: .3, d: 1.1, l: 'Baja controlando' },
      ],
    },
  },
  {
    id: 'elevaciones-frontales', name: 'Elevaciones frontales', type: 'fuerza', primary: ['hombros'], secondary: [],
    equip: ['mancuernas'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Subir las mancuernas por delante con los brazos casi estirados hasta la altura de los hombros.',
    steps: ['De pie, mancuernas delante de los muslos.', 'Codos ligeramente flexionados y fijos.', 'Sube los brazos por delante hasta la altura de los hombros.', 'Baja despacio sin balancearte.'],
    tips: ['Usa poco peso: el hombro es una articulación pequeña.'],
    mistakes: ['Dar impulso con la espalda.', 'Subir por encima de la cabeza.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['upper'], equip: { type: 'dumbbell' }, frames: [
        { p: stand({ arms: [6, 10] }), hold: .15, d: 1, l: 'Sube hasta los hombros' },
        { p: stand({ arms: [90, 94] }), hold: .3, d: 1.3, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'extension-triceps', name: 'Extensión de tríceps sobre la cabeza', type: 'fuerza', primary: ['triceps'], secondary: [],
    equip: ['mancuernas'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Con una mancuerna sujeta con ambas manos detrás de la cabeza, estiras los codos hacia arriba.',
    steps: ['De pie, sujeta una mancuerna con las dos manos por encima de la cabeza.', 'Codos apuntando al techo y cerca de la cabeza.', 'Baja la mancuerna por detrás de la cabeza flexionando solo los codos.', 'Estira los brazos hasta arriba.'],
    tips: ['Aprieta el abdomen para no arquear la espalda.'],
    mistakes: ['Abrir los codos hacia fuera.', 'Mover los brazos en lugar de solo los antebrazos.'],
    breath: 'Inspira al bajar, espira al estirar.',
    anim: {
      hl: ['upper'], equip: { type: 'dumbbell' }, frames: [
        { p: stand({ arms: [176, 178] }), hold: .2, d: 1.2, l: 'Baja por detrás de la cabeza' },
        { p: stand({ arms: [172, -15] }), hold: .2, d: 1, l: 'Estira los codos' },
      ],
    },
  },
  // ---------- Core ----------
  {
    id: 'superman', name: 'Superman', type: 'core', primary: ['lumbares'], secondary: ['gluteos', 'espalda'],
    equip: ['esterilla'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 45 },
    desc: 'Boca abajo, elevas a la vez brazos, pecho y piernas. Fortalece toda la parte de atrás del tronco.',
    steps: ['Túmbate boca abajo con los brazos estirados por delante.', 'Mirada al suelo, cuello largo.', 'Eleva brazos, pecho y piernas unos centímetros a la vez.', 'Aguanta dos segundos y baja despacio.'],
    tips: ['Es un movimiento corto: más altura no es mejor.'],
    mistakes: ['Echar la cabeza hacia atrás.', 'Hacerlo con impulso.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['torso', 'glute'], props: [MAT], frames: [
        { p: { anchor: ['hip', 0, .12], torso: 90, arms: [90, 90], legs: [-90, -90, -90] }, hold: .3, d: .9, l: 'Eleva brazos, pecho y piernas' },
        { p: { anchor: ['hip', 0, .12], torso: 80, head: -5, arms: [100, 100], legs: [-100, -100, -100] }, hold: 1, d: 1, l: 'Aguanta y baja despacio' },
      ],
    },
  },
  {
    id: 'bird-dog', name: 'Bird dog', type: 'core', primary: ['core', 'lumbares'], secondary: ['gluteos', 'hombros'],
    equip: ['esterilla'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 45 },
    desc: 'A cuatro patas, estiras a la vez un brazo y la pierna contraria manteniendo la espalda quieta.',
    steps: ['A cuatro patas: manos bajo los hombros y rodillas bajo la cadera.', 'Estira un brazo al frente y la pierna contraria hacia atrás.', 'Mantén dos segundos sin girar la cadera.', 'Vuelve y cambia de lado.'],
    tips: ['Imagina un vaso de agua sobre la zona lumbar que no puede caerse.'],
    mistakes: ['Arquear la espalda al estirar la pierna.', 'Ir rápido.'],
    breath: 'Espira al estirar, inspira al volver.',
    anim: {
      hl: ['torso', 'thigh'], reps: 2, props: [MAT], frames: [
        { p: { anchor: ['kneeF', 0, .06], ...QUAD }, hold: .3, d: .8, l: 'Brazo y pierna contraria' },
        { p: { anchor: ['kneeF', 0, .06], ...QUAD, armF: [90, 90], armN: [0, 0], legN: [-90, -90, -90], legF: [0, -90, -90] }, hold: 1.2, d: .8, l: 'Mantén la espalda quieta' },
        { p: { anchor: ['kneeN', 0, .06], ...QUAD }, hold: .3, d: .8, l: 'Cambia de lado' },
        { p: { anchor: ['kneeN', 0, .06], ...QUAD, armN: [90, 90], armF: [0, 0], legF: [-90, -90, -90], legN: [0, -90, -90] }, hold: 1.2, d: .8, l: 'Mantén la espalda quieta' },
      ],
    },
  },
  {
    id: 'elevacion-piernas', name: 'Elevación de piernas', type: 'core', primary: ['core'], secondary: [],
    equip: ['esterilla'], level: 1, mode: 'reps', def: { sets: 3, reps: 12, rest: 45 },
    desc: 'Tumbado boca arriba, subes las piernas estiradas hasta la vertical y las bajas sin tocar el suelo.',
    steps: ['Túmbate boca arriba con los brazos a los lados y las palmas en el suelo.', 'Pega la zona lumbar al suelo.', 'Sube las piernas estiradas hasta que apunten al techo.', 'Baja despacio hasta casi rozar el suelo.'],
    tips: ['Si notas la zona lumbar, flexiona un poco las rodillas.'],
    mistakes: ['Despegar la zona lumbar al bajar.', 'Dejar caer las piernas.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['torso', 'thigh'], props: [MAT], frames: [
        { p: { ...BACK, arms: [-90, -90], legs: [-93, -93, -93] }, hold: .1, d: 1, l: 'Sube las piernas estiradas' },
        { p: { ...BACK, arms: [-90, -90], legs: [-178, -178, -150] }, hold: .2, d: 1.4, l: 'Baja despacio, lumbar pegada' },
      ],
    },
  },
  {
    id: 'dead-bug', name: 'Dead bug', type: 'core', primary: ['core'], secondary: [],
    equip: ['esterilla'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 45 },
    desc: 'Boca arriba con brazos y piernas en el aire, estiras un brazo y la pierna contraria sin despegar la espalda.',
    steps: ['Boca arriba, brazos al techo y rodillas a 90° sobre la cadera.', 'Pega la zona lumbar al suelo.', 'Baja a la vez un brazo hacia atrás y la pierna contraria hacia delante.', 'Vuelve al centro y cambia de lado.'],
    tips: ['Lento y controlado: la clave es que la espalda no se despegue.'],
    mistakes: ['Arquear la zona lumbar.', 'Bajar el mismo brazo y la misma pierna.'],
    breath: 'Espira al estirar, inspira al volver.',
    anim: {
      hl: ['torso'], reps: 2, props: [MAT], frames: [
        { p: { ...BACK, arms: [180, 180], legs: [180, -90, -90] }, hold: .2, d: .9, l: 'Brazo atrás y pierna contraria' },
        { p: { ...BACK, armN: [95, 95], armF: [180, 180], legF: [-95, -95, -95], legN: [180, -90, -90] }, hold: .4, d: .9, l: 'Vuelve al centro' },
        { p: { ...BACK, arms: [180, 180], legs: [180, -90, -90] }, hold: .2, d: .9, l: 'Cambia de lado' },
        { p: { ...BACK, armF: [95, 95], armN: [180, 180], legN: [-95, -95, -95], legF: [180, -90, -90] }, hold: .4, d: .9, l: 'Vuelve al centro' },
      ],
    },
  },
  // ---------- Cardio ----------
  {
    id: 'saltos-cajon', name: 'Saltos al cajón', type: 'cardio', primary: ['piernas', 'gluteos'], secondary: ['gemelos', 'cardio'],
    equip: ['cajon'], level: 1, mode: 'reps', def: { sets: 4, reps: 8, rest: 60 },
    desc: 'Salto con los dos pies sobre un cajón estable. Potencia de piernas con aterrizaje controlado.',
    steps: ['De pie frente al cajón, a medio paso de distancia.', 'Baja a media sentadilla llevando los brazos atrás.', 'Salta lanzando los brazos y aterriza con los dos pies en el cajón, en sentadilla suave.', 'Ponte de pie arriba y baja del cajón andando, no saltando.'],
    tips: ['Empieza con un cajón bajo: la altura viene con la técnica.'],
    mistakes: ['Aterrizar con las piernas rígidas.', 'Bajar saltando hacia atrás.'],
    breath: 'Espira en el salto.',
    anim: {
      hl: ['thigh', 'glute'], props: [{ type: 'box', x0: .5, x1: 1.05, h: .5 }], frames: [
        { p: stand({ arms: [0, 0] }), hold: .2, d: .45, l: 'Carga: brazos atrás' },
        { p: { anchor: A0, torso: 35, legs: [80, -25], arms: [-40, -30] }, hold: 0, d: .3, l: 'Salta' },
        { p: { anchor: ['ankleN', .35, .78], torso: 10, legs: [70, -40, 60], arms: [160, 160] }, hold: 0, d: .3, l: 'Aterriza suave' },
        { p: { anchor: ['ankleN', .68, .55], torso: 30, legs: [75, -20], arms: [60, 60] }, hold: .1, d: .5, l: 'Ponte de pie' },
        { p: { anchor: ['ankleN', .68, .55], torso: 0, legs: [0, 0], arms: [0, 0] }, hold: .4, d: .9, l: 'Baja andando' },
      ],
    },
  },
  // ---------- Movilidad ----------
  {
    id: 'circulos-brazos', name: 'Círculos de brazos', type: 'movilidad', primary: ['hombros'], secondary: [],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 1, secs: 30, rest: 10 },
    desc: 'Grandes círculos con los brazos estirados para calentar los hombros.',
    steps: ['De pie, brazos estirados a los lados del cuerpo.', 'Dibuja círculos amplios hacia delante.', 'Haz la mitad del tiempo hacia delante y la otra mitad hacia atrás.'],
    tips: ['Empieza con círculos pequeños y ve agrandándolos.'],
    mistakes: ['Encoger los hombros.', 'Arquear la espalda al subir los brazos.'],
    breath: 'Respiración tranquila.',
    anim: {
      hl: ['upper'], frames: [
        { p: stand({ arms: [0, 0] }), d: .4, l: 'Círculos amplios' },
        { p: stand({ arms: [90, 90] }), d: .4, l: 'Círculos amplios' },
        { p: stand({ arms: [180, 180] }), d: .4, l: 'Círculos amplios' },
        { p: stand({ arms: [270, 270] }), d: .4, l: 'Círculos amplios' },
      ],
    },
  },
  {
    id: 'postura-nino', name: 'Postura del niño', type: 'movilidad', primary: ['lumbares'], secondary: ['espalda', 'hombros'],
    equip: ['esterilla'], level: 0, mode: 'time', def: { sets: 1, secs: 40, rest: 10 },
    desc: 'De rodillas, te sientas sobre los talones y llevas el pecho al suelo con los brazos estirados. Relaja la espalda.',
    steps: ['De rodillas, con los dedos gordos de los pies juntos.', 'Siéntate sobre los talones.', 'Inclina el tronco hasta apoyar la frente y estira los brazos al frente.', 'Respira hondo y relaja la espalda.'],
    tips: ['Separa las rodillas si te molesta la cadera.'],
    mistakes: ['Forzar si duelen las rodillas.'],
    breath: 'Respiración lenta, llevando el aire a la espalda.',
    anim: {
      hl: ['torso'], props: [MAT], frames: [
        { p: { anchor: ['kneeN', 0, .06], torso: 0, arms: [0, 0], legs: [0, -90, -90] }, hold: .5, d: 1.8, l: 'Siéntate sobre los talones' },
        { p: { anchor: ['kneeN', 0, .06], torso: 95, arms: [92, 92], legs: [72, -90, -90] }, hold: 4, d: 1.8, l: 'Relaja y respira' },
      ],
    },
  },
  {
    id: 'estiramiento-flexores', name: 'Estiramiento de flexores de cadera', type: 'movilidad', primary: ['piernas'], secondary: ['core'],
    equip: ['esterilla'], level: 0, mode: 'time', def: { sets: 2, secs: 30, rest: 10 },
    desc: 'Con una rodilla en el suelo, adelantas la cadera para estirar la parte delantera del muslo de atrás. Muy útil si pasas muchas horas sentado.',
    steps: ['Rodilla de atrás en el suelo, el otro pie delante.', 'Aprieta el glúteo de la pierna de atrás.', 'Lleva la cadera hacia delante sin arquear la espalda.', 'Sube el brazo del lado de atrás para estirar más. Cambia de lado.'],
    tips: ['Pon una toalla bajo la rodilla.'],
    mistakes: ['Arquear la zona lumbar en lugar de mover la cadera.'],
    breath: 'Respiración lenta y profunda.',
    anim: {
      hl: ['thigh'], props: [MAT], frames: [
        { p: { anchor: ['kneeF', -.2, .06], torso: 0, armN: [20, 20], armF: [10, 10], legF: [-5, -90, -90], legN: { ik: [.4, .05], bend: [1, .3] } }, hold: .5, d: 1.6, l: 'Cadera hacia delante' },
        { p: { anchor: ['kneeF', -.2, .06], torso: -5, armN: [20, 20], armF: [170, 170], legF: [-25, -90, -90], legN: { ik: [.4, .05], bend: [1, .3] } }, hold: 3, d: 1.6, l: 'Glúteo apretado, brazo arriba' },
      ],
    },
  },
];
