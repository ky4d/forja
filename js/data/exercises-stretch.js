// Estiramientos para la vuelta a la calma: al menos uno por grupo muscular.
// Se eligen solos al acabar un entreno según los músculos trabajados (js/logic/stretch.js).
const A0 = ['ankleN', 0, .05];
const stand = (x = {}) => ({ anchor: A0, torso: 0, arms: [4, 4], legs: [0, 0], ...x });
const MAT = { type: 'mat', x0: -.95, x1: 1.05 };

export const STRETCH = [
  {
    id: 'estiramiento-pecho', name: 'Estiramiento de pecho', type: 'movilidad', primary: ['pecho'], secondary: ['hombros', 'biceps'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 1, secs: 30, rest: 10 },
    desc: 'De pie, entrelazas las manos detrás de la espalda y abres el pecho llevando los brazos atrás y arriba.',
    steps: ['De pie, entrelaza las manos detrás de la espalda.', 'Estira los codos y junta las escápulas.', 'Saca el pecho y sube un poco las manos.', 'Mantén y respira.'],
    tips: ['Si no llegas a entrelazar las manos, agarra una toalla.'],
    mistakes: ['Echar la cabeza hacia delante.', 'Arquear la zona lumbar en lugar de abrir el pecho.'],
    breath: 'Inspira abriendo el pecho y espira relajando los hombros.',
    anim: {
      hl: ['torso', 'upper'], frames: [
        { p: stand({ arms: [-8, -8] }), hold: .4, d: 1.4, l: 'Manos entrelazadas detrás' },
        { p: stand({ torso: -6, head: -6, arms: [-50, -50] }), hold: 3, d: 1.4, l: 'Saca el pecho, brazos atrás' },
      ],
    },
  },
  {
    id: 'estiramiento-hombro', name: 'Estiramiento de hombro cruzado', type: 'movilidad', primary: ['hombros'], secondary: ['espalda'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 2, secs: 30, rest: 5 },
    desc: 'Cruzas un brazo estirado por delante del pecho y lo acercas con el otro brazo. Estira la parte de atrás del hombro.',
    steps: ['De pie, estira un brazo al frente a la altura del pecho.', 'Crúzalo hacia el otro lado.', 'Con la otra mano, acércalo al pecho por encima del codo.', 'Mantén 30 s y cambia de brazo.'],
    tips: ['Mantén el hombro bajo, lejos de la oreja.'],
    mistakes: ['Tirar del codo con fuerza.', 'Girar el tronco para «hacer trampa».'],
    breath: 'Respiración lenta; relaja el hombro al espirar.',
    anim: {
      hl: ['upper'], frames: [
        { p: stand({ arms: [4, 4] }), hold: .4, d: 1.3, l: 'Brazo cruzado al pecho' },
        { p: stand({ armN: [84, 88], armF: { ik: [.24, 1.45], bend: [0, -1] } }), hold: 3, d: 1.3, l: 'Acércalo por encima del codo' },
      ],
    },
  },
  {
    id: 'estiramiento-triceps', name: 'Estiramiento de tríceps', type: 'movilidad', primary: ['triceps'], secondary: ['hombros'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 2, secs: 30, rest: 5 },
    desc: 'Con el brazo por encima de la cabeza y el codo doblado, llevas la mano hacia la espalda y empujas suave el codo con la otra mano.',
    steps: ['Sube un brazo por encima de la cabeza.', 'Dobla el codo y deja caer la mano hacia la espalda.', 'Con la otra mano, empuja el codo suavemente hacia atrás.', 'Mantén 30 s y cambia de brazo.'],
    tips: ['Mantén la cabeza recta, sin empujarla con el brazo.'],
    mistakes: ['Arquear la espalda.', 'Forzar el codo.'],
    breath: 'Respiración tranquila.',
    anim: {
      hl: ['upper'], frames: [
        { p: stand(), hold: .4, d: 1.4, l: 'Brazo arriba, codo doblado' },
        { p: stand({ armN: [176, -12], armF: { ik: [.06, 1.8], bend: [1, 0] } }), hold: 3, d: 1.4, l: 'Empuja suave el codo' },
      ],
    },
  },
  {
    id: 'estiramiento-dorsal', name: 'Estiramiento de dorsal en la pared', type: 'movilidad', primary: ['espalda'], secondary: ['hombros', 'isquios'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 1, secs: 30, rest: 10 },
    desc: 'Con las manos apoyadas en una pared o una máquina a la altura de la cadera, llevas la cadera atrás y dejas caer el pecho.',
    steps: ['Apoya las manos en una pared, un poste o una máquina, a la altura de la cadera.', 'Da unos pasos atrás con los brazos estirados.', 'Lleva la cadera atrás y deja caer el pecho hacia el suelo.', 'Mantén y respira notando los costados.'],
    tips: ['Flexiona un poco las rodillas si tiran los isquiotibiales.'],
    mistakes: ['Encoger los hombros hacia las orejas.', 'Redondear la zona lumbar.'],
    breath: 'Lleva el aire a los costados de la espalda.',
    anim: {
      hl: ['torso', 'upper'], props: [{ type: 'wall', x0: 1.14, x1: 1.22, h: 1.5 }], frames: [
        { p: { anchor: A0, torso: 55, head: 0, legs: [4, 4], arms: { ik: [1.12, 1.0], bend: [0, 1] } }, hold: .4, d: 1.6, l: 'Manos en la pared' },
        { p: { anchor: A0, torso: 96, head: 0, legs: [14, 14], arms: { ik: [1.12, 1.0], bend: [0, 1] } }, hold: 3, d: 1.6, l: 'Cadera atrás, pecho abajo' },
      ],
    },
  },
  {
    id: 'estiramiento-gemelos', name: 'Estiramiento de gemelos en la pared', type: 'movilidad', primary: ['gemelos'], secondary: [],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 2, secs: 30, rest: 5 },
    desc: 'Con las manos en la pared y una pierna atrás estirada, empujas el talón contra el suelo.',
    steps: ['Manos en la pared a la altura del pecho.', 'Lleva una pierna atrás con la rodilla estirada.', 'Dobla la rodilla de delante y empuja el talón de atrás contra el suelo.', 'Mantén 30 s y cambia de pierna.'],
    tips: ['La punta del pie de atrás mira al frente.'],
    mistakes: ['Levantar el talón de atrás.', 'Doblar la rodilla de atrás.'],
    breath: 'Respiración lenta y profunda.',
    anim: {
      hl: ['shin'], props: [{ type: 'wall', x0: 1.0, x1: 1.08, h: 1.8 }], frames: [
        { p: { anchor: A0, torso: 18, legN: [-16, -16], legF: [26, 6], arms: { ik: [.98, 1.3], bend: [0, -1] } }, hold: .4, d: 1.5, l: 'Pierna de atrás estirada' },
        { p: { anchor: A0, torso: 24, legN: [-24, -24, 70], legF: [36, -4], arms: { ik: [.98, 1.3], bend: [0, -1] } }, hold: 3, d: 1.5, l: 'Talón al suelo, rodilla de delante doblada' },
      ],
    },
  },
  {
    id: 'estiramiento-gluteo', name: 'Estiramiento de glúteo sentado', type: 'movilidad', primary: ['gluteos'], secondary: ['lumbares'],
    equip: ['esterilla'], level: 0, mode: 'time', def: { sets: 2, secs: 30, rest: 5 },
    desc: 'Sentado en el suelo, cruzas un pie por encima de la pierna estirada y abrazas esa rodilla hacia el pecho.',
    steps: ['Siéntate con las piernas estiradas.', 'Dobla una rodilla y cruza ese pie por encima de la otra pierna.', 'Abraza la rodilla y llévala hacia el hombro contrario.', 'Espalda recta. Mantén 30 s y cambia de lado.'],
    tips: ['Si no puedes sentarte recto, apoya la otra mano detrás.'],
    mistakes: ['Encorvar la espalda.', 'Levantar el glúteo del suelo.'],
    breath: 'Respiración lenta, relajando la cadera al espirar.',
    anim: {
      hl: ['glute', 'thigh'], props: [MAT], frames: [
        { p: { anchor: ['hip', 0, .13], torso: -4, legF: [88, 92, 170], legN: { ik: [.34, .07], bend: [0, 1], foot: 100 }, armF: [20, 40], armN: [-30, -10] }, hold: .4, d: 1.5, l: 'Cruza el pie por encima' },
        { p: { anchor: ['hip', 0, .13], torso: 4, legF: [88, 92, 170], legN: { ik: [.26, .07], bend: [0, 1], foot: 100 }, armN: { ik: [.3, .52], bend: [1, -1] }, armF: [-30, -10] }, hold: 3, d: 1.5, l: 'Abraza la rodilla hacia el pecho' },
      ],
    },
  },
  {
    id: 'rodillas-pecho', name: 'Rodillas al pecho', type: 'movilidad', primary: ['lumbares'], secondary: ['gluteos'],
    equip: ['esterilla'], level: 0, mode: 'time', def: { sets: 1, secs: 30, rest: 10 },
    desc: 'Tumbado boca arriba, abrazas las rodillas contra el pecho para relajar la zona lumbar.',
    steps: ['Túmbate boca arriba.', 'Lleva las dos rodillas al pecho.', 'Abrázalas por debajo de las rodillas.', 'Respira y, si te apetece, balancéate suave de lado a lado.'],
    tips: ['Deja la cabeza apoyada en la esterilla.'],
    mistakes: ['Tirar de las rodillas con fuerza.'],
    breath: 'Respiración lenta, llevando el aire a la espalda baja.',
    anim: {
      hl: ['torso'], props: [MAT], frames: [
        { p: { anchor: ['hip', .1, .14], torso: -90, head: 0, legs: [150, 20, 100], arms: [100, 100] }, hold: .4, d: 1.6, l: 'Rodillas hacia el pecho' },
        { p: { anchor: ['hip', .1, .14], torso: -90, head: 0, legs: [-150, 95, 170], arms: { ik: [.12, .52], bend: [0, 1] } }, hold: 3, d: 1.6, l: 'Abrázalas y respira' },
      ],
    },
  },
  {
    id: 'cobra', name: 'Cobra', type: 'movilidad', primary: ['core'], secondary: ['lumbares', 'pecho'],
    equip: ['esterilla'], level: 0, mode: 'time', def: { sets: 1, secs: 30, rest: 10 },
    desc: 'Tumbado boca abajo, estiras los brazos para levantar el pecho y estirar el abdomen, con la cadera en el suelo.',
    steps: ['Túmbate boca abajo con las manos bajo los hombros.', 'Empuja el suelo y sube el pecho.', 'Deja la cadera apoyada y los hombros lejos de las orejas.', 'Sube solo hasta donde la espalda lo permita sin molestias.'],
    tips: ['Si molesta la zona lumbar, apóyate en los antebrazos (esfinge).'],
    mistakes: ['Despegar la cadera del suelo.', 'Encoger los hombros.'],
    breath: 'Inspira al subir, respira tranquilo arriba.',
    anim: {
      hl: ['torso'], props: [MAT], frames: [
        { p: { anchor: ['hip', -.1, .12], torso: 84, head: -10, legs: [-92, -92, -170], arms: { ik: [.36, .06], bend: [-1, .3] } }, hold: .4, d: 1.6, l: 'Manos bajo los hombros' },
        { p: { anchor: ['hip', -.1, .12], torso: 48, head: -25, legs: [-92, -92, -170], arms: { ik: [.36, .06], bend: [-1, .3] } }, hold: 3, d: 1.6, l: 'Sube el pecho, cadera abajo' },
      ],
    },
  },
  // --- Movilidad para calentar (los elige el calentamiento a medida) ----------
  {
    id: 'balanceo-piernas', name: 'Balanceo de piernas', type: 'movilidad', primary: ['gluteos', 'isquios'], secondary: ['piernas'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 2, secs: 20, rest: 5 },
    desc: 'De pie y apoyado con una mano, balanceas una pierna adelante y atrás, cada vez un poco más amplio. Despierta la cadera antes de entrenar pierna.',
    steps: ['De pie, apóyate con una mano en una pared o una máquina.', 'Balancea la pierna de fuera hacia delante y hacia atrás.', 'Empieza suave y ve ampliando el recorrido.', 'Haz 20 segundos y cambia de pierna.'],
    tips: ['El tronco se queda recto: se mueve solo la pierna.', 'Es movilidad, no fuerza: sin tirones.'],
    mistakes: ['Arquear la espalda al llevar la pierna atrás.', 'Empezar con balanceos muy amplios.'],
    breath: 'Respiración normal y tranquila.',
    anim: {
      hl: ['thigh', 'glute'], frames: [
        { p: stand({ armN: [4, 4], armF: [30, 40], legF: [-30, -40] }), hold: 0, d: .7, l: 'Hacia delante' },
        { p: stand({ armN: [4, 4], armF: [30, 40], legF: [60, 40] }), hold: 0, d: .7, l: 'Hacia atrás' },
      ],
    },
  },
  {
    id: 'gusano', name: 'Gusano', type: 'movilidad', primary: ['isquios', 'hombros'], secondary: ['core', 'pecho'],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 1, reps: 5, rest: 15 },
    desc: 'Desde de pie, apoyas las manos en el suelo y caminas con ellas hasta la plancha, y vuelves. Calienta todo el cuerpo a la vez.',
    steps: ['De pie, inclínate y apoya las manos en el suelo (dobla un poco las rodillas si hace falta).', 'Camina con las manos hacia delante hasta quedar en plancha.', 'Vuelve caminando con las manos hacia los pies.', 'Sube despacio y repite.'],
    tips: ['Los pies no se mueven.', 'En la plancha, cadera alineada y abdomen firme.'],
    mistakes: ['Dejar caer la cadera en la plancha.', 'Ir con prisa.'],
    breath: 'Espira al bajar hacia el suelo y respira con calma en la plancha.',
    anim: {
      hl: ['torso', 'thigh'], props: [MAT], frames: [
        { p: { anchor: ['toeN', .15, .05], torso: 0, arms: [4, 4], legs: [0, 0] }, hold: .2, d: 1, l: 'Inclínate y apoya las manos' },
        { p: { anchor: ['toeN', .15, .05], torso: 128, head: 10, arms: { ik: [.48, .04], bend: [1, 0] }, legs: [6, -6] }, hold: .2, d: 1.3, l: 'Camina con las manos hasta la plancha' },
        { p: { anchor: ['toeN', .15, .05], torso: 76, arms: [0, 0], legs: [-76, -76, 30] }, hold: .5, d: 1.3, l: 'Vuelve caminando con las manos' },
        { p: { anchor: ['toeN', .15, .05], torso: 128, head: 10, arms: { ik: [.48, .04], bend: [1, 0] }, legs: [6, -6] }, hold: .2, d: 1, l: 'Sube despacio' },
      ],
    },
  },
];
