// Ejercicios de gimnasio: poleas, máquinas y más variantes con pesos libres.
// Las poleas se dibujan con el accesorio 'cable' y los respaldos inclinados con 'line' (js/anim/skeleton.js).
const A0 = ['ankleN', 0, .05];
const stand = (x = {}) => ({ anchor: A0, torso: 0, arms: [4, 4], legs: [0, 0], ...x });
const SEAT = { type: 'box', x0: -.28, x1: .22, h: .45 };
const SIT = { root: [0, .5], legs: [90, 0, 90] };
const MAT = { type: 'mat', x0: -.95, x1: 1.05 };
const BACKREST = { type: 'line', a: [-.15, .45], b: [-.2, 1.15], w: .07 };

export const GYM = [
  // --- Poleas ----------------------------------------------------------------
  {
    id: 'jalon-pecho', name: 'Jalón al pecho', type: 'fuerza', primary: ['espalda', 'biceps'], secondary: ['hombros'],
    equip: ['polea'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 75 },
    desc: 'Sentado en la máquina de jalón, tiras de la barra desde arriba hasta la parte alta del pecho. La alternativa perfecta a las dominadas.',
    steps: ['Ajusta el rodillo para que los muslos queden sujetos.', 'Agarra la barra algo más abierta que los hombros.', 'Saca el pecho, inclínate un poco atrás y tira de la barra hasta la clavícula llevando los codos abajo.', 'Sube despacio hasta estirar los brazos sin soltar la tensión.'],
    tips: ['Piensa en llevar los codos a los bolsillos.', 'Baja los hombros antes de tirar.'],
    mistakes: ['Tirar con impulso echándose muy atrás.', 'Bajar la barra por detrás de la nuca.', 'Encoger los hombros.'],
    breath: 'Espira al tirar, inspira al subir.',
    anim: {
      hl: ['upper', 'torso'], props: [SEAT, { type: 'cable', x: .8, y: 1.95, px: .12 }], frames: [
        { p: { ...SIT, torso: -8, arms: { ik: [.08, 1.6], bend: [.3, 1] } }, hold: .3, d: 1, l: 'Tira hasta el pecho' },
        { p: { ...SIT, torso: -14, arms: { ik: [.1, 1.12], bend: [-.6, -1] } }, hold: .25, d: 1.3, l: 'Sube despacio' },
      ],
    },
  },
  {
    id: 'remo-polea', name: 'Remo en polea baja', type: 'fuerza', primary: ['espalda'], secondary: ['biceps', 'hombros'],
    equip: ['polea'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 75 },
    desc: 'Sentado frente a la polea baja, tiras del agarre hacia el abdomen juntando las escápulas, con el tronco quieto.',
    steps: ['Siéntate con los pies en los apoyos y las rodillas un poco flexionadas.', 'Agarra el triángulo con los brazos estirados y la espalda recta.', 'Tira hacia el ombligo llevando los codos atrás y pegados.', 'Estira los brazos despacio sin redondear la espalda.'],
    tips: ['Junta las escápulas al final de cada repetición.', 'El tronco casi no se mueve.'],
    mistakes: ['Balancearse adelante y atrás.', 'Redondear la espalda al estirar.', 'Tirar con los hombros encogidos.'],
    breath: 'Espira al tirar, inspira al estirar.',
    anim: {
      hl: ['upper', 'torso'], props: [{ type: 'box', x0: -.3, x1: .25, h: .38 }, { type: 'cable', x: 1.12, y: .62, top: .9 }], frames: [
        { p: { root: [0, .43], torso: 6, legs: { ik: [.86, .3], bend: [0, 1], foot: 170 }, arms: { ik: [.76, .72], bend: [0, -1] } }, hold: .25, d: 1, l: 'Tira hacia el ombligo' },
        { p: { root: [0, .43], torso: -2, legs: { ik: [.86, .3], bend: [0, 1], foot: 170 }, arms: { ik: [.24, .7], bend: [-1, 0] } }, hold: .3, d: 1.2, l: 'Estira los brazos despacio' },
      ],
    },
  },
  {
    id: 'triceps-polea', name: 'Extensión de tríceps en polea', type: 'fuerza', primary: ['triceps'], secondary: [],
    equip: ['polea'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'De pie frente a la polea alta, empujas la cuerda o la barra hacia abajo estirando los codos, que se quedan pegados al cuerpo.',
    steps: ['Ponte frente a la polea alta con un pie un poco adelantado.', 'Agarra la cuerda con los codos pegados a los costados.', 'Estira los codos hasta que los brazos queden rectos.', 'Sube despacio hasta que los antebrazos pasen de la horizontal.'],
    tips: ['Solo se mueven los antebrazos.', 'Con cuerda, separa las manos al final.'],
    mistakes: ['Despegar los codos del cuerpo.', 'Echar el peso del cuerpo encima.'],
    breath: 'Espira al empujar, inspira al subir.',
    anim: {
      hl: ['fore', 'upper'], props: [{ type: 'cable', x: .55, y: 2.05 }], frames: [
        { p: stand({ torso: 8, arms: [-4, 120] }), hold: .2, d: .9, l: 'Empuja hacia abajo' },
        { p: stand({ torso: 8, arms: [-4, 8] }), hold: .3, d: 1.2, l: 'Sube despacio' },
      ],
    },
  },
  {
    id: 'curl-polea', name: 'Curl de bíceps en polea', type: 'fuerza', primary: ['biceps'], secondary: [],
    equip: ['polea'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Curl con la polea baja: el cable mantiene la tensión en todo el recorrido, también abajo.',
    steps: ['De pie frente a la polea baja, agarra la barra con las palmas hacia arriba.', 'Codos pegados al cuerpo.', 'Sube flexionando los codos hasta los hombros.', 'Baja despacio hasta estirar.'],
    tips: ['Da un paso atrás para que el cable no roce las piernas.'],
    mistakes: ['Mover los codos hacia delante.', 'Balancear el tronco.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['fore', 'upper'], props: [{ type: 'cable', x: .55, y: .12, top: .5 }], frames: [
        { p: stand({ arms: [2, 6] }), hold: .15, d: .9, l: 'Sube flexionando el codo' },
        { p: stand({ arms: [6, 145] }), hold: .25, d: 1.3, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'face-pull', name: 'Face pull', type: 'fuerza', primary: ['hombros'], secondary: ['espalda'],
    equip: ['polea'], level: 1, mode: 'reps', def: { sets: 3, reps: 15, rest: 60 },
    desc: 'Con la cuerda a la altura de la cara, tiras hacia los ojos abriendo los codos. Fortalece la parte de atrás del hombro y mejora la postura.',
    steps: ['Pon la polea a la altura de la cara y agarra la cuerda con las palmas hacia abajo.', 'Da un paso atrás con los brazos estirados.', 'Tira de la cuerda hacia la frente con los codos altos y abiertos.', 'Aguanta un instante y vuelve despacio.'],
    tips: ['Usa poco peso: es un ejercicio de control.', 'Al final, las manos quedan a los lados de la cabeza.'],
    mistakes: ['Bajar los codos y convertirlo en un remo.', 'Echar el cuerpo atrás para tirar.'],
    breath: 'Espira al tirar, inspira al volver.',
    anim: {
      hl: ['upper'], props: [{ type: 'cable', x: 1.05, y: 1.62, top: 1.9 }], frames: [
        { p: stand({ torso: -3, arms: { ik: [.55, 1.56], bend: [0, -1] } }), hold: .2, d: 1, l: 'Tira hacia la cara, codos altos' },
        { p: stand({ torso: -3, arms: { ik: [.16, 1.66], bend: [-1, .4] } }), hold: .5, d: 1.2, l: 'Vuelve despacio' },
      ],
    },
  },

  // --- Máquinas --------------------------------------------------------------
  {
    id: 'prensa-piernas', name: 'Prensa de piernas', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['isquios'],
    equip: ['maquina'], level: 0, mode: 'reps', def: { sets: 4, reps: 12, rest: 90 },
    desc: 'Tumbado en la prensa inclinada, bajas la plataforma doblando las rodillas y la empujas con todo el pie. Mucha carga en las piernas sin cargar la espalda.',
    steps: ['Siéntate con la espalda y la cadera bien apoyadas en el respaldo.', 'Pies en el centro de la plataforma, a la anchura de la cadera.', 'Quita los seguros y baja la plataforma hasta que las rodillas lleguen cerca del pecho.', 'Empuja con todo el pie hasta casi estirar, sin bloquear las rodillas.'],
    tips: ['La zona lumbar nunca se despega del respaldo.', 'Pies más altos trabajan más glúteo e isquios.'],
    mistakes: ['Bloquear las rodillas arriba.', 'Bajar tanto que la cadera se levanta del asiento.', 'Empujar con las puntas.'],
    breath: 'Inspira al bajar, espira al empujar.',
    anim: {
      hl: ['thigh', 'glute'], props: [
        { type: 'line', a: [-.62, .98], b: [.06, .36], w: .08 },
        { type: 'line', a: [.4, .58], b: [1, 1.04], w: .05 },
        { type: 'line', at: 'ankleN', a: [.12, -.04], b: [-.1, .25], w: .06 },
      ], frames: [
        { p: { root: [0, .5], torso: -50, arms: { ik: [.2, .5], bend: [0, -1] }, legs: { ik: [.72, .98], bend: [-1, -1], foot: -143 } }, hold: .2, d: 1.2, l: 'Baja la plataforma despacio' },
        { p: { root: [0, .5], torso: -50, arms: { ik: [.2, .5], bend: [0, -1] }, legs: { ik: [.38, .72], bend: [-1, 1], foot: -143 } }, hold: .2, d: 1, l: 'Empuja con todo el pie' },
      ],
    },
  },
  {
    id: 'extension-cuadriceps', name: 'Extensión de cuádriceps', type: 'fuerza', primary: ['piernas'], secondary: [],
    equip: ['maquina'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Sentado en la máquina, estiras las rodillas levantando el rodillo con los tobillos. Aísla el cuádriceps.',
    steps: ['Ajusta el respaldo para que la rodilla quede en el eje de la máquina.', 'Rodillo apoyado en la parte baja de la tibia, sobre el tobillo.', 'Estira las rodillas hasta tener las piernas rectas.', 'Baja despacio sin dejar caer el peso.'],
    tips: ['Agarra las asas para que la cadera no se levante.', 'Aguanta un segundo arriba.'],
    mistakes: ['Dar patadas con impulso.', 'Despegar la cadera del asiento.'],
    breath: 'Espira al estirar, inspira al bajar.',
    anim: {
      hl: ['thigh'], props: [SEAT, BACKREST], frames: [
        { p: { root: [0, .5], torso: -6, arms: { ik: [.1, .5], bend: [0, -1] }, legs: [90, 4, 90] }, hold: .2, d: 1, l: 'Estira las rodillas' },
        { p: { root: [0, .5], torso: -6, arms: { ik: [.1, .5], bend: [0, -1] }, legs: [90, 88, 170] }, hold: .5, d: 1.3, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'curl-femoral', name: 'Curl femoral sentado', type: 'fuerza', primary: ['isquios'], secondary: ['gemelos'],
    equip: ['maquina'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Sentado en la máquina, con el rodillo detrás de los tobillos, doblas las rodillas llevando los talones hacia abajo y atrás.',
    steps: ['Ajusta la máquina para que la rodilla quede en el eje.', 'Rodillo detrás de los tobillos y almohadilla sobre los muslos.', 'Dobla las rodillas llevando los talones bajo el asiento.', 'Vuelve despacio hasta casi estirar.'],
    tips: ['Mantén la espalda pegada al respaldo.', 'Controla la vuelta: ahí está la mitad del trabajo.'],
    mistakes: ['Despegar la cadera.', 'Recorridos cortos con demasiado peso.'],
    breath: 'Espira al doblar, inspira al estirar.',
    anim: {
      hl: ['thigh', 'shin'], props: [SEAT, BACKREST], frames: [
        { p: { root: [0, .5], torso: -6, arms: { ik: [.1, .5], bend: [0, -1] }, legs: [90, 86, 170] }, hold: .2, d: 1, l: 'Dobla las rodillas' },
        { p: { root: [0, .5], torso: -6, arms: { ik: [.1, .5], bend: [0, -1] }, legs: [90, -12, 90] }, hold: .4, d: 1.3, l: 'Vuelve despacio' },
      ],
    },
  },
  {
    id: 'press-pecho-maquina', name: 'Press de pecho en máquina', type: 'fuerza', primary: ['pecho', 'triceps'], secondary: ['hombros'],
    equip: ['maquina'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 75 },
    desc: 'Sentado con la espalda apoyada, empujas las asas al frente hasta estirar los brazos. Un press guiado, ideal para empezar o para acabar el pecho.',
    steps: ['Ajusta el asiento para que las asas queden a la altura del pecho.', 'Espalda pegada al respaldo y escápulas juntas.', 'Empuja las asas al frente hasta casi estirar los codos.', 'Vuelve despacio hasta notar el pecho estirado.'],
    tips: ['Los codos van un poco por debajo de los hombros.'],
    mistakes: ['Despegar la espalda del respaldo.', 'Bloquear los codos con un golpe.'],
    breath: 'Espira al empujar, inspira al volver.',
    anim: {
      hl: ['upper', 'torso'], props: [SEAT, BACKREST], frames: [
        { p: { root: [0, .5], torso: -6, legs: [90, 0, 90], arms: { ik: [.13, .96], bend: [-1, -.5] } }, hold: .2, d: 1, l: 'Empuja al frente' },
        { p: { root: [0, .5], torso: -6, legs: [90, 0, 90], arms: { ik: [.5, .98], bend: [0, -1] } }, hold: .2, d: 1.2, l: 'Vuelve despacio' },
      ],
    },
  },

  // --- Pesos libres ----------------------------------------------------------
  {
    id: 'press-inclinado-mancuernas', name: 'Press inclinado con mancuernas', type: 'fuerza', primary: ['pecho', 'hombros'], secondary: ['triceps'],
    equip: ['mancuernas', 'banco'], level: 1, mode: 'reps', def: { sets: 3, reps: 10, rest: 90 },
    desc: 'Press de pecho en un banco inclinado unos 30-45°. Pone más trabajo en la parte alta del pecho y en el hombro.',
    steps: ['Inclina el respaldo entre 30 y 45° y siéntate con los pies en el suelo.', 'Sube las mancuernas a los lados del pecho, con los codos por debajo de los hombros.', 'Empuja hacia arriba hasta casi juntar las mancuernas sobre los hombros.', 'Baja despacio hasta notar el pecho estirado.'],
    tips: ['Escápulas juntas y pegadas al respaldo.', 'Cuanto más inclinado, más trabaja el hombro.'],
    mistakes: ['Arquear la espalda para levantar más.', 'Abrir los codos a 90°.', 'Chocar las mancuernas arriba.'],
    breath: 'Inspira al bajar, espira al empujar.',
    anim: {
      hl: ['upper', 'torso'], equip: { type: 'dumbbell' }, props: [
        { type: 'line', a: [-.08, .42], b: [-.66, .86], w: .08 },
        { type: 'line', a: [-.08, .42], b: [.24, .42], w: .08 },
        { type: 'line', a: [-.02, .4], b: [-.02, 0], w: .04 },
      ], frames: [
        { p: { root: [0, .52], torso: -55, head: 10, legs: { ik: [.56, .05], bend: [1, 1] }, arms: { ik: [-.27, .93], bend: [-1, -1] } }, hold: .2, d: 1.2, l: 'Baja a los lados del pecho' },
        { p: { root: [0, .52], torso: -55, head: 10, legs: { ik: [.56, .05], bend: [1, 1] }, arms: { ik: [-.23, 1.36], bend: [-1, -.3] } }, hold: .15, d: .9, l: 'Empuja hacia arriba' },
      ],
    },
  },
  {
    id: 'curl-martillo', name: 'Curl martillo', type: 'fuerza', primary: ['biceps'], secondary: [],
    equip: ['mancuernas'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Curl con las palmas mirándose, como si sujetaras un martillo. Trabaja el bíceps y el antebrazo.',
    steps: ['De pie, una mancuerna en cada mano con las palmas hacia el cuerpo.', 'Codos pegados a los costados.', 'Sube las mancuernas sin girar las muñecas.', 'Baja despacio hasta estirar los brazos.'],
    tips: ['Puedes alternar los brazos.', 'Las muñecas quedan rectas todo el tiempo.'],
    mistakes: ['Balancear el cuerpo.', 'Adelantar los codos al subir.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['fore', 'upper'], equip: { type: 'dumbbell' }, frames: [
        { p: stand({ arms: [0, 0] }), hold: .15, d: .9, l: 'Sube sin girar la muñeca' },
        { p: stand({ arms: [4, 135] }), hold: .25, d: 1.3, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'subida-cajon', name: 'Subida al cajón', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['isquios', 'core'],
    equip: ['cajon'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 60 },
    desc: 'Subes a un cajón o banco empujando con la pierna de delante, sin impulsarte con la de atrás. Pierna a pierna, muy útil para el equilibrio.',
    steps: ['Ponte frente a un cajón a la altura de la rodilla y apoya un pie entero encima.', 'Inclina un poco el tronco hacia delante.', 'Empuja con el talón del pie de arriba hasta subir del todo.', 'Baja despacio con la otra pierna y repite.'],
    tips: ['Haz todas las repeticiones de una pierna y luego cambia.', 'Con mancuernas en las manos se vuelve un ejercicio de fuerza muy completo.'],
    mistakes: ['Impulsarse con la pierna de abajo.', 'Rodilla de arriba que se va hacia dentro.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['thigh', 'glute'], props: [{ type: 'box', x0: .22, x1: .72, h: .45 }], frames: [
        { p: { anchor: ['ankleF', -.05, .05], torso: 18, arms: [10, 20], legF: [-4, -4], legN: { ik: [.36, .5], bend: [1, .6] } }, hold: .2, d: 1.1, l: 'Empuja con el talón de arriba' },
        { p: { anchor: ['ankleN', .36, .5], torso: 4, arms: [4, 6], legN: [0, 0], legF: { ik: [.42, .5], bend: [1, .6] } }, hold: .3, d: 1.2, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'press-frances', name: 'Press francés', type: 'fuerza', primary: ['triceps'], secondary: [],
    equip: ['barra', 'banco'], level: 1, mode: 'reps', def: { sets: 3, reps: 10, rest: 75 },
    desc: 'Tumbado en el banco con una barra, doblas los codos bajándola hacia la frente y la subes estirándolos. Uno de los mejores ejercicios de tríceps.',
    steps: ['Túmbate en el banco con la barra sobre el pecho, brazos estirados.', 'Inclina un poco los brazos hacia la cabeza.', 'Dobla los codos y baja la barra hacia la frente.', 'Estira los codos sin moverlos de sitio.'],
    tips: ['Una barra Z cuida las muñecas.', 'Empieza con poco peso: la barra pasa cerca de la cabeza.'],
    mistakes: ['Abrir los codos hacia fuera.', 'Mover los hombros en lugar de los codos.'],
    breath: 'Inspira al bajar, espira al estirar.',
    anim: {
      hl: ['fore', 'upper'], equip: { type: 'barbell', at: 'hand', r: .2 }, props: [{ type: 'bench', x0: -.25, x1: .8, h: .42 }], frames: [
        { p: { root: [0, .48], torso: 90, legs: [-88, 8, -90], arms: [168, 168] }, hold: .2, d: 1.2, l: 'Baja hacia la frente' },
        { p: { root: [0, .48], torso: 90, legs: [-88, 8, -90], arms: [160, 62] }, hold: .15, d: 1, l: 'Estira los codos' },
      ],
    },
  },
  // --- Tren inferior sin máquinas ------------------------------------------------
  {
    id: 'zancada-atras', name: 'Zancada hacia atrás', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['isquios', 'core'],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 60 },
    desc: 'Das un paso largo hacia atrás y bajas la rodilla hacia el suelo. Más fácil para las rodillas que la zancada hacia delante y muy buena para el glúteo.',
    steps: ['De pie, pies a la anchura de la cadera.', 'Da un paso largo hacia atrás apoyando la punta del pie.', 'Baja hasta que la rodilla de atrás casi toque el suelo, con la de delante sobre el tobillo.', 'Empuja con el talón de delante para volver a la posición inicial.'],
    tips: ['Alterna las piernas o haz todas con una y luego con la otra.', 'Con mancuernas en las manos se convierte en un ejercicio de fuerza.'],
    mistakes: ['Paso demasiado corto: la rodilla de delante se va muy adelante.', 'Dejar caer el tronco hacia delante.', 'Golpear la rodilla contra el suelo.'],
    breath: 'Inspira al bajar, espira al volver.',
    anim: {
      hl: ['thigh', 'glute'], frames: [
        { p: stand({ arms: [8, 8] }), hold: .3, d: 1.2, l: 'Paso atrás y baja' },
        { p: { anchor: A0, torso: 4, arms: [8, 8], legN: [80, -10], legF: { ik: [-.88, .16], bend: [.3, -1], foot: 0 } }, hold: .2, d: 1.1, l: 'Vuelve empujando con el pie de delante' },
      ],
    },
  },
  {
    id: 'sentadilla-sumo', name: 'Sentadilla sumo', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['isquios', 'core'],
    equip: ['kettlebell'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Sentadilla con los pies muy separados y las puntas hacia fuera, sujetando una kettlebell o mancuerna entre las piernas. Trabaja más el glúteo y la cara interna del muslo.',
    steps: ['Separa los pies bastante más que los hombros, con las puntas hacia fuera.', 'Sujeta la kettlebell con los brazos estirados entre las piernas.', 'Baja con el tronco recto, llevando las rodillas hacia fuera.', 'Sube empujando el suelo y aprieta el glúteo arriba.'],
    tips: ['Las rodillas apuntan hacia donde apuntan los pies.', 'El tronco se queda más vertical que en la sentadilla normal.'],
    mistakes: ['Rodillas que se cierran hacia dentro.', 'Redondear la espalda para bajar el peso.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['thigh', 'glute'], equip: { type: 'kettlebell', at: 'hand' }, frames: [
        { p: stand({ arms: [2, 2] }), hold: .3, d: 1.2, l: 'Baja con el tronco recto' },
        { p: { anchor: A0, torso: 20, legs: [78, -32], arms: [-4, -4] }, hold: .2, d: 1, l: 'Sube y aprieta el glúteo' },
      ],
    },
  },
  {
    id: 'buenos-dias', name: 'Buenos días', type: 'fuerza', primary: ['isquios', 'lumbares'], secondary: ['gluteos'],
    equip: ['barra'], level: 1, mode: 'reps', def: { sets: 3, reps: 10, rest: 75 },
    desc: 'Con la barra sobre la espalda, inclinas el tronco hacia delante llevando la cadera atrás, como una reverencia. Fortalece isquiotibiales y lumbares.',
    steps: ['Coloca la barra sobre la parte alta de la espalda, como en la sentadilla.', 'Rodillas un poco flexionadas y espalda recta.', 'Lleva la cadera atrás e inclina el tronco hasta casi la horizontal.', 'Sube empujando la cadera adelante.'],
    tips: ['Empieza sin peso o con la barra sola.', 'Para cuando notes que la espalda deja de estar recta.'],
    mistakes: ['Redondear la espalda.', 'Doblar mucho las rodillas y convertirlo en sentadilla.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['thigh', 'glute', 'torso'], equip: { type: 'barbell', at: 'back', r: .2 }, frames: [
        { p: { anchor: A0, torso: 2, arms: [-30, 150], legs: [3, -3] }, hold: .3, d: 1.4, l: 'Cadera atrás, espalda recta' },
        { p: { anchor: A0, torso: 78, arms: [50, 230], legs: [22, -8] }, hold: .2, d: 1.1, l: 'Sube empujando la cadera' },
      ],
    },
  },
  {
    id: 'puente-isquios', name: 'Puente de isquiotibiales', type: 'fuerza', primary: ['isquios', 'gluteos'], secondary: ['lumbares'],
    equip: ['esterilla'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 45 },
    desc: 'Un puente de glúteo con los pies lejos y apoyados en los talones: así trabaja mucho más la parte de atrás del muslo.',
    steps: ['Túmbate boca arriba con las piernas casi estiradas y los talones en el suelo.', 'Brazos en el suelo a los lados.', 'Clava los talones y sube la cadera hasta alinear hombros, cadera y rodillas.', 'Baja despacio sin apoyar del todo la cadera.'],
    tips: ['Con los talones sobre un banco o un cajón es más difícil.', 'Puedes hacerlo a una pierna.'],
    mistakes: ['Empujar con la zona lumbar en vez de con los talones.', 'Subir demasiado arqueando la espalda.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['thigh', 'glute'], props: [MAT], frames: [
        { p: { anchor: ['shoulder', .55, .12], torso: 90, arms: [-90, -90], legs: { ik: [-.66, .06], bend: [0, 1], foot: 170 } }, hold: .2, d: .9, l: 'Clava los talones y sube' },
        { p: { anchor: ['shoulder', .55, .12], torso: 108, arms: [-90, -90], legs: { ik: [-.66, .06], bend: [0, 1], foot: 170 } }, hold: .6, d: 1, l: 'Baja despacio' },
      ],
    },
  },
  // --- Pecho, hombro y pierna: cinco que ya tenían figura 3D -------------------
  {
    id: 'elevaciones-laterales', name: 'Elevaciones laterales', type: 'fuerza', primary: ['hombros'], secondary: [],
    equip: ['mancuernas'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Subes las mancuernas hacia los lados hasta la altura de los hombros. Es el ejercicio que más trabaja la parte lateral del hombro, la que da anchura.',
    steps: ['De pie, con una mancuerna en cada mano a los lados y las palmas mirando al cuerpo.', 'Codos un poco flexionados y fijos.', 'Sube los brazos hacia los lados, un poco por delante del cuerpo, hasta la altura de los hombros.', 'Aguanta un instante y baja despacio.'],
    tips: ['Usa poco peso: con 12 repeticiones limpias basta.', 'Piensa en llevar los codos hacia fuera, no las manos hacia arriba.'],
    mistakes: ['Balancear el cuerpo para subir.', 'Encoger los hombros hacia las orejas.', 'Subir las manos más que los codos.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: { // vista de frente: es un movimiento hacia los lados
      hl: ['upper'], equip: { type: 'dumbbell' }, frames: [
        { p: stand({ armN: [8, 12], armF: [-8, -12], legN: [5, 5], legF: [-5, -5, -90], anchor: null, root: [0, .95] }), hold: .15, d: 1, l: 'Sube hasta los hombros' },
        { p: stand({ armN: [84, 88], armF: [-84, -88], legN: [5, 5], legF: [-5, -5, -90], anchor: null, root: [0, .95] }), hold: .3, d: 1.4, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'fondos-paralelas', name: 'Fondos en paralelas', type: 'fuerza', primary: ['pecho', 'triceps'], secondary: ['hombros'],
    equip: ['paralelas'], level: 2, mode: 'reps', def: { sets: 3, reps: 8, rest: 90 },
    desc: 'Con el cuerpo suspendido entre dos barras, bajas doblando los codos y subes hasta estirar los brazos. De los mejores ejercicios de empuje con tu propio peso.',
    steps: ['Agarra las barras, sube con los brazos estirados y baja los hombros, lejos de las orejas.', 'Inclina un poco el tronco hacia delante y cruza los pies detrás.', 'Baja despacio hasta que los hombros queden casi a la altura de los codos.', 'Empuja las barras hasta estirar los brazos.'],
    tips: ['Más inclinado trabaja más el pecho; más recto, el tríceps.', 'Si aún no te salen, usa una goma, la máquina asistida o los fondos en banco.'],
    mistakes: ['Bajar demasiado y forzar el hombro.', 'Encoger los hombros.', 'Rebotar abajo o balancear las piernas.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['upper', 'fore'], props: [{ type: 'line', a: [-.42, 1.05], b: [.42, 1.05], w: .035 }, { type: 'line', a: [-.36, 0], b: [-.36, 1.05], w: .035 }, { type: 'line', a: [.36, 0], b: [.36, 1.05], w: .035 }], frames: [
        { p: { anchor: ['handN', 0, 1.05], torso: 8, arms: [-6, 2], legs: [-8, -70, 20] }, hold: .25, d: 1.3, l: 'Baja con control' },
        { p: { anchor: ['handN', 0, 1.05], torso: 26, arms: [-78, 6], legs: [-4, -70, 20] }, hold: .2, d: 1, l: 'Empuja hasta estirar los brazos' },
      ],
    },
  },
  {
    id: 'zancada-mancuernas', name: 'Zancadas con mancuernas', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['isquios', 'core'],
    equip: ['mancuernas'], level: 1, mode: 'reps', def: { sets: 3, reps: 12, rest: 75 },
    desc: 'La zancada de siempre con una mancuerna en cada mano: más carga para cuádriceps y glúteos sin necesidad de barra.',
    steps: ['De pie, con una mancuerna en cada mano y los brazos estirados a los lados.', 'Da un paso largo hacia delante y baja recto.', 'Para cuando la rodilla de atrás casi toque el suelo, con la de delante sobre el tobillo.', 'Empuja con el pie de delante para volver y cambia de pierna.'],
    tips: ['Cuenta las repeticiones de las dos piernas: 12 son 6 con cada una.', 'Deja las mancuernas quietas, colgando a los lados.'],
    mistakes: ['Dar un paso demasiado corto.', 'Inclinar el tronco hacia delante por el peso.', 'Dejar que la rodilla de delante se vaya hacia dentro.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['thigh', 'glute'], equip: { type: 'dumbbell' }, frames: [
        { p: { anchor: ['ankleN', .3, .05], torso: 0, arms: [2, 2], legN: [35, -5], legF: { ik: [-.58, .16], bend: [.3, -1], foot: 0 } }, hold: .2, d: 1.2, l: 'Baja la rodilla de atrás hacia el suelo' },
        { p: { anchor: ['ankleN', .3, .05], torso: 2, arms: [2, 2], legN: [80, -10], legF: { ik: [-.58, .16], bend: [.3, -1], foot: 0 } }, hold: .2, d: 1, l: 'Empuja con el pie de delante' },
      ],
    },
  },
  {
    id: 'gemelos-maquina', name: 'Elevación de gemelos en máquina', type: 'fuerza', primary: ['gemelos'], secondary: [],
    equip: ['maquina'], level: 0, mode: 'reps', def: { sets: 3, reps: 15, rest: 60 },
    desc: 'De pie, con las almohadillas sobre los hombros y la punta de los pies en un escalón, subes y bajas los talones con carga y todo el recorrido.',
    steps: ['Coloca los hombros bajo las almohadillas y la punta de los pies en el escalón.', 'Con las rodillas casi estiradas, deja bajar los talones hasta notar el estiramiento.', 'Sube los talones todo lo que puedas.', 'Aprieta un segundo arriba y baja despacio.'],
    tips: ['Vale más el recorrido completo que mucho peso.', 'Reparte el apoyo entre el dedo gordo y el pequeño.'],
    mistakes: ['Rebotar abajo.', 'Doblar las rodillas para ayudarte.', 'Hacer solo medio recorrido.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['shin'], props: [{ type: 'box', x0: .04, x1: .34, h: .12 }, { type: 'line', at: 'shoulder', a: [-.12, .07], b: [.3, .07], w: .07 }], frames: [
        { p: { anchor: ['toeN', .15, .17], torso: 0, arms: [20, 150], legs: [0, 0, 108] }, hold: .25, d: .8, l: 'Sube todo lo que puedas' },
        { p: { anchor: ['toeN', .15, .17], torso: 0, arms: [20, 150], legs: [0, 0, 50] }, hold: .6, d: 1.4, l: 'Baja hasta estirar' },
      ],
    },
  },
  {
    id: 'contractora', name: 'Contractora de pecho', type: 'fuerza', primary: ['pecho'], secondary: ['hombros'],
    equip: ['maquina'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Sentado con la espalda apoyada, juntas los brazos por delante como en un abrazo. Trabaja el pecho sin cansar apenas el tríceps: ideal para acabar.',
    steps: ['Ajusta el asiento para que las asas queden a la altura del pecho.', 'Espalda apoyada, hombros abajo y codos un poco flexionados.', 'Junta los brazos por delante apretando el pecho.', 'Abre despacio hasta notar el pecho estirado, sin pasarte.'],
    tips: ['Piensa en abrazar un árbol: los codos no cambian de ángulo.', 'Aguanta un segundo con las asas juntas.'],
    mistakes: ['Abrir demasiado y forzar el hombro.', 'Doblar y estirar los codos como en un press.', 'Despegar la espalda del respaldo.'],
    breath: 'Espira al juntar, inspira al abrir.',
    anim: {
      hl: ['upper', 'torso'], props: [SEAT, BACKREST], frames: [
        { p: { ...SIT, torso: -6, arms: { ik: [.12, 1.02], bend: [-1, -.2] } }, hold: .25, d: 1.1, l: 'Junta los brazos por delante' },
        { p: { ...SIT, torso: -6, arms: { ik: [.47, 1.02], bend: [0, -1] } }, hold: .4, d: 1.4, l: 'Abre despacio' },
      ],
    },
  },
];
