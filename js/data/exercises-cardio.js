// Cardio: comba, saltos, boxeo de sombra, cuerdas de batalla y máquinas
// (remo, bici estática y cinta). Mismos campos y formato de poses que exercises.js.
const A0 = ['ankleN', 0, .05];
const stand = (x = {}) => ({ anchor: A0, torso: 0, arms: [4, 4], legs: [0, 0], ...x });
const MAT = { type: 'mat', x0: -.95, x1: 1.05 };

// Bici estática: los tobillos dan vueltas alrededor de la biela
const CRANK = [.3, .36], CR = .17;
const pedal = deg => [CRANK[0] + CR * Math.cos(deg * Math.PI / 180), CRANK[1] + CR * Math.sin(deg * Math.PI / 180)];
const bikeFrames = Array.from({ length: 8 }, (_, i) => {
  const a = 90 - i * 45;
  return {
    p: { root: [0, .95], torso: 30, head: -10, arms: { ik: [.62, 1.12], bend: [-.3, -1] }, legN: { ik: pedal(a), bend: [1, .2], foot: 100 }, legF: { ik: pedal(a + 180), bend: [1, .2], foot: 100 } },
    hold: 0, d: .13, l: i < 4 ? 'Empuja el pedal hacia delante y abajo' : 'Sube el pedal sin parar',
  };
});

export const CARDIO = [
  {
    id: 'saltar-comba', name: 'Saltar a la comba', type: 'cardio', primary: ['cardio', 'gemelos'], secondary: ['piernas', 'hombros'],
    equip: ['comba'], level: 0, mode: 'time', def: { sets: 4, secs: 60, rest: 30 },
    desc: 'Saltos pequeños y rápidos sobre las puntas mientras giras la comba con las muñecas. Sube el pulso, mejora la coordinación y fortalece los gemelos.',
    steps: ['De pie, codos pegados al cuerpo y manos a la altura de la cadera.', 'Gira la comba con las muñecas, no con los brazos.', 'Salta solo lo justo para que pase la cuerda, sobre la parte delantera del pie.', 'Mantén el ritmo constante y la mirada al frente.'],
    tips: ['Ajusta el largo: pisando el centro, los mangos deben llegar a las axilas.', 'Si fallas mucho, empieza con 30 s y descansa 30 s.'],
    mistakes: ['Saltar demasiado alto.', 'Girar con los hombros en lugar de con las muñecas.', 'Caer sobre los talones.'],
    breath: 'Respiración rítmica por la nariz y la boca.',
    anim: {
      hl: ['shin'], equip: { type: 'jumprope' }, frames: [
        { p: stand({ arms: [10, 55], legs: [2, 6, 100] }), hold: 0, d: .2, l: 'Muñecas que giran' },
        { p: { anchor: ['ankleN', 0, .13], torso: 0, arms: [10, 55], legs: [0, 0, 120] }, hold: 0, d: .2, l: 'Salto pequeño, sobre las puntas' },
      ],
    },
  },
  {
    id: 'saltos-tijera', name: 'Saltos de tijera', type: 'cardio', primary: ['cardio'], secondary: ['hombros', 'piernas', 'gemelos'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 3, secs: 40, rest: 20 },
    desc: 'Saltas abriendo piernas y brazos a la vez y vuelves a cerrar. El clásico «jumping jack» para calentar o para intervalos.',
    steps: ['De pie, pies juntos y brazos a los lados.', 'Salta abriendo los pies algo más que los hombros mientras subes los brazos por encima de la cabeza.', 'Salta de nuevo cerrando piernas y bajando los brazos.', 'Repite sin parar, aterrizando suave.'],
    tips: ['Sin saltos: abre una pierna cada vez dando un paso lateral.'],
    mistakes: ['Aterrizar con las rodillas bloqueadas.', 'Encoger los hombros al subir los brazos.'],
    breath: 'Respiración rítmica, sin bloquear.',
    anim: {
      hl: ['upper', 'thigh'], frames: [
        { p: stand({ arms: [4, 4], legs: [0, 4, 100] }), hold: 0, d: .3, l: 'Cierra piernas y baja brazos' },
        { p: { anchor: ['ankleN', 0, .08], torso: 0, arms: [176, 178], legN: [9, 4, 110], legF: [-9, -4, 110] }, hold: 0, d: .3, l: 'Abre piernas y sube brazos' },
      ],
    },
  },
  {
    id: 'talones-gluteo', name: 'Talones al glúteo', type: 'cardio', primary: ['cardio', 'isquios'], secondary: ['gemelos'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 3, secs: 30, rest: 30 },
    desc: 'Carrera en el sitio llevando los talones hacia los glúteos. Calienta los isquiotibiales y sube el pulso con poco impacto.',
    steps: ['De pie, tronco recto y brazos como al correr.', 'Lleva un talón hacia el glúteo doblando la rodilla.', 'Alterna rápido, apoyando sobre la parte delantera del pie.', 'Las rodillas apuntan al suelo, no hacia delante.'],
    tips: ['Más suave: hazlo caminando, una pierna cada vez.'],
    mistakes: ['Inclinar el tronco hacia delante.', 'Adelantar las rodillas.'],
    breath: 'Respiración rítmica.',
    anim: {
      hl: ['thigh', 'shin'], reps: 2, frames: [
        { p: { anchor: ['ankleF', 0, .05], torso: 3, legF: [0, 0], legN: [-6, -158, -100], armN: [-35, 50], armF: [40, 130] }, hold: 0, d: .26, l: 'Talón al glúteo' },
        { p: { anchor: ['ankleN', 0, .05], torso: 3, legN: [0, 0], legF: [-6, -158, -100], armF: [-35, 50], armN: [40, 130] }, hold: 0, d: .26, l: 'Alterna rápido' },
      ],
    },
  },
  {
    id: 'boxeo-sombra', name: 'Boxeo de sombra', type: 'cardio', primary: ['cardio', 'hombros'], secondary: ['core', 'triceps'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 3, secs: 60, rest: 30 },
    desc: 'Golpes rectos al aire con guardia y pies activos. Cardio sin impacto que trabaja hombros, brazos y core.',
    steps: ['Pies separados, uno algo adelantado, y rodillas flexionadas.', 'Guardia alta: puños a la altura de la cara y codos cerrados.', 'Lanza un directo girando el tronco y vuelve rápido a la guardia.', 'Alterna los dos brazos y muévete sobre las puntas.'],
    tips: ['No estires del todo el codo al golpear: frena con los músculos.', 'Sube la intensidad con series de 20 s a tope.'],
    mistakes: ['Bajar la guardia entre golpes.', 'Bloquear el codo al final del golpe.', 'Golpear solo con el brazo, sin girar la cadera.'],
    breath: 'Espira en cada golpe, con un soplido corto.',
    anim: {
      hl: ['upper', 'fore'], reps: 2, frames: [
        { p: { anchor: ['ankleN', .18, .05], torso: 8, legN: [14, -4], legF: [-14, -8], arms: [28, 160] }, hold: .05, d: .2, l: 'Guardia alta' },
        { p: { anchor: ['ankleN', .18, .05], torso: 12, legN: [14, -4], legF: [-14, -8], armN: [86, 88], armF: [28, 160] }, hold: .05, d: .25, l: 'Directo y vuelve a la guardia' },
        { p: { anchor: ['ankleN', .18, .05], torso: 8, legN: [14, -4], legF: [-14, -8], arms: [28, 160] }, hold: .05, d: .2, l: 'Guardia alta' },
        { p: { anchor: ['ankleN', .18, .05], torso: 14, legN: [14, -4], legF: [-14, -8], armF: [86, 88], armN: [28, 160] }, hold: .05, d: .25, l: 'Golpe con el otro brazo' },
      ],
    },
  },
  {
    id: 'saltos-rodillas-pecho', name: 'Saltos con rodillas al pecho', type: 'cardio', primary: ['cardio', 'piernas'], secondary: ['core', 'gluteos'],
    equip: ['corporal'], level: 2, mode: 'time', def: { sets: 3, secs: 20, rest: 40 },
    desc: 'Salto vertical explosivo recogiendo las rodillas hacia el pecho en el aire. Muy intenso: potencia de piernas y pulso por las nubes.',
    steps: ['De pie, pies a la anchura de la cadera.', 'Flexiona un poco las rodillas y lleva los brazos atrás.', 'Salta con fuerza y sube las rodillas hacia el pecho.', 'Estira las piernas antes de caer y aterriza suave, ya preparado para el siguiente.'],
    tips: ['Calidad antes que cantidad: para si pierdes altura.', 'Alternativa suave: rodillas altas.'],
    mistakes: ['Encorvar la espalda para «llegar» a las rodillas.', 'Aterrizar con las piernas rígidas.'],
    breath: 'Espira en cada salto.',
    anim: {
      hl: ['thigh', 'glute'], frames: [
        { p: { anchor: A0, torso: 28, legs: [62, -8], arms: [-40, -20] }, hold: .05, d: .25, l: 'Flexiona y lleva los brazos atrás' },
        { p: { anchor: ['hip', 0, 1.5], torso: 12, legs: [112, -8, 70], arms: [70, 110] }, hold: .05, d: .25, l: 'Rodillas al pecho en el aire' },
        { p: { anchor: ['ankleN', 0, .14], torso: 4, legs: [2, 0, 110], arms: [40, 80] }, hold: 0, d: .2, l: 'Estira las piernas antes de caer' },
        { p: { anchor: A0, torso: 24, legs: [55, -8], arms: [-20, 0] }, hold: .08, d: .25, l: 'Aterriza suave' },
      ],
    },
  },
  {
    id: 'sprawl', name: 'Sprawls', type: 'cardio', primary: ['cardio', 'core'], secondary: ['piernas', 'hombros'],
    equip: ['corporal'], level: 1, mode: 'time', def: { sets: 3, secs: 30, rest: 30 },
    desc: 'Como un burpee sin flexión ni salto: bajas, lanzas las piernas atrás con la cadera pegada al suelo y vuelves de pie. Muy usado en deportes de combate.',
    steps: ['De pie, baja y apoya las manos en el suelo.', 'Lanza los pies atrás y deja caer la cadera cerca del suelo.', 'Recoge los pies de un salto junto a las manos.', 'Ponte de pie y repite.'],
    tips: ['Más fácil: da los pasos atrás de uno en uno.'],
    mistakes: ['Hundir la zona lumbar con fuerza.', 'Quedarte con la cadera muy alta.'],
    breath: 'Espira al lanzar las piernas atrás.',
    anim: {
      hl: ['torso', 'thigh'], props: [MAT], frames: [
        { p: stand({ arms: [10, 30] }), hold: .05, d: .3, l: 'Baja y apoya las manos' },
        { p: { anchor: A0, torso: 75, legs: [95, -30], arms: { ik: [.38, .04], bend: [1, 0] } }, hold: 0, d: .25, l: 'Lanza los pies atrás' },
        { p: { anchor: ['handN', .38, .04], torso: 82, head: -25, legs: [-82, -82, 20], arms: [0, 0] }, hold: .12, d: .3, l: 'Cadera cerca del suelo' },
        { p: { anchor: A0, torso: 75, legs: [95, -30], arms: { ik: [.38, .04], bend: [1, 0] } }, hold: 0, d: .3, l: 'Recoge los pies y sube' },
      ],
    },
  },
  {
    id: 'cuerdas-batalla', name: 'Cuerdas de batalla', type: 'cardio', primary: ['cardio', 'hombros'], secondary: ['core', 'biceps', 'triceps', 'piernas'],
    equip: ['cuerdas'], level: 1, mode: 'time', def: { sets: 4, secs: 30, rest: 30 },
    desc: 'Ondas alternas con dos cuerdas pesadas ancladas delante de ti. Intervalos muy intensos para hombros, brazos y core sin impacto en las rodillas.',
    steps: ['Coge un extremo con cada mano y aléjate hasta que la cuerda quede casi tensa.', 'Media sentadilla, pecho arriba y espalda recta.', 'Sube y baja los brazos alternando rápido para crear ondas hasta el anclaje.', 'Mantén las piernas firmes: el movimiento sale de los hombros.'],
    tips: ['Ondas dobles (los dos brazos a la vez) para más potencia.', 'Si las ondas no llegan al anclaje, acércate un poco.'],
    mistakes: ['Ponerte de pie y estirar las piernas.', 'Encorvar la espalda.', 'Movimientos pequeños y lentos.'],
    breath: 'Respiración rápida y rítmica.',
    anim: {
      hl: ['upper', 'fore'], equip: { type: 'ropes' }, reps: 2, frames: [
        { p: { anchor: A0, torso: 22, legs: [50, -14], armN: [72, 96], armF: [30, 60] }, hold: 0, d: .22, l: 'Un brazo arriba, el otro abajo' },
        { p: { anchor: A0, torso: 22, legs: [50, -14], armF: [72, 96], armN: [30, 60] }, hold: 0, d: .22, l: 'Alterna rápido' },
      ],
    },
  },
  {
    id: 'remo-ergometro', name: 'Remo en máquina', type: 'cardio', primary: ['cardio', 'espalda'], secondary: ['piernas', 'gluteos', 'biceps'],
    equip: ['maquina'], level: 0, mode: 'time', def: { sets: 3, secs: 180, rest: 60 },
    desc: 'Cardio de cuerpo entero en el remo de gimnasio. Empujas con las piernas, abres el tronco y tiras con los brazos; vuelves en orden inverso.',
    steps: ['Pies atados en el reposapiés y espinillas casi verticales.', 'Empuja con las piernas con la espalda firme y los brazos estirados.', 'Cuando las piernas estén casi rectas, echa el tronco un poco atrás y tira del mango hasta las costillas.', 'Vuelve al revés: brazos, tronco y por último las rodillas.'],
    tips: ['La fuerza es un 60 % piernas, 20 % tronco y 20 % brazos.', 'Resistencia media (4-6): más no es mejor.'],
    mistakes: ['Tirar con los brazos antes de empujar con las piernas.', 'Encorvar la espalda al principio de la palada.', 'Volver con prisa: la vuelta dura el doble que el empuje.'],
    breath: 'Espira al empujar, inspira al volver.',
    anim: {
      hl: ['thigh', 'torso', 'upper'], props: [{ type: 'rower' }], frames: [
        { p: { root: [.12, .33], torso: 28, legs: { ik: [.62, .3], bend: [0, 1], foot: 70 }, arms: { ik: [.78, .62], bend: [0, -1] } }, hold: .1, d: .4, l: 'Empuja con las piernas' },
        { p: { root: [-.25, .33], torso: 2, legs: { ik: [.62, .3], bend: [0, 1], foot: 70 }, arms: { ik: [.22, .68], bend: [0, -1] } }, hold: 0, d: .25, l: 'Abre el tronco' },
        { p: { root: [-.27, .33], torso: -22, legs: { ik: [.62, .3], bend: [0, 1], foot: 70 }, arms: { ik: [-.3, .72], bend: [-1, -.2] } }, hold: .15, d: .45, l: 'Tira hasta las costillas' },
        { p: { root: [-.12, .33], torso: 12, legs: { ik: [.62, .3], bend: [0, 1], foot: 70 }, arms: { ik: [.4, .64], bend: [0, -1] } }, hold: 0, d: .5, l: 'Vuelve: brazos, tronco y rodillas' },
      ],
    },
  },
  {
    id: 'bici-estatica', name: 'Bici estática', type: 'cardio', primary: ['cardio', 'piernas'], secondary: ['gluteos', 'gemelos'],
    equip: ['maquina'], level: 0, mode: 'time', def: { sets: 3, secs: 180, rest: 60 },
    desc: 'Pedaleo sentado en la bici del gimnasio. Cardio de bajo impacto, ideal para calentar, para intervalos o para recuperar.',
    steps: ['Ajusta el sillín a la altura de la cadera: abajo, la rodilla queda casi estirada.', 'Manos en el manillar, hombros relajados y espalda recta.', 'Pedalea redondo: empuja hacia delante y abajo, y sube el pedal sin parar.', 'Sube la resistencia para los intervalos y bájala para recuperar.'],
    tips: ['Intervalos: 30 s fuerte, 60 s suave, 8 veces.'],
    mistakes: ['Sillín demasiado bajo (castiga la rodilla).', 'Balancear la cadera de lado a lado.', 'Apoyar todo el peso en los brazos.'],
    breath: 'Respiración rítmica, al compás del pedaleo.',
    anim: { hl: ['thigh', 'shin'], props: [{ type: 'bike', crank: CRANK, r: CR }], reps: 1, frames: bikeFrames },
  },
  {
    id: 'cinta-correr', name: 'Carrera en cinta', type: 'cardio', primary: ['cardio', 'piernas'], secondary: ['gemelos', 'gluteos'],
    equip: ['maquina'], level: 0, mode: 'time', def: { sets: 1, secs: 600, rest: 60 },
    desc: 'Correr o caminar rápido en la cinta del gimnasio. Puedes subir la inclinación para que cueste más sin ir más rápido.',
    steps: ['Empieza caminando y sube la velocidad poco a poco.', 'Corre en el centro de la banda, con el tronco recto y la mirada al frente.', 'Pisa debajo de la cadera con pasos cortos y rápidos.', 'Baja la velocidad unos minutos antes de parar.'],
    tips: ['Pon un 1 % de inclinación para que se parezca más a correr en la calle.', 'Caminar con inclinación (8-12 %) quema mucho con poco impacto.'],
    mistakes: ['Agarrarse a la barandilla mientras corres.', 'Pasos largos con el talón muy adelantado.', 'Bajar de golpe con la cinta en marcha.'],
    breath: 'Respiración rítmica: inspira 2-3 pasos y espira otros 2-3.',
    anim: {
      hl: ['thigh', 'shin'], props: [{ type: 'treadmill' }], reps: 2, frames: [
        { p: { anchor: ['ankleN', .02, .22], torso: 8, legN: [-8, -18], legF: [52, -42], armN: [42, 115], armF: [-35, 45] }, hold: 0, d: .24, l: 'Pisa debajo de la cadera' },
        { p: { anchor: ['ankleF', .02, .22], torso: 8, legF: [-8, -18], legN: [52, -42], armF: [42, 115], armN: [-35, 45] }, hold: 0, d: .24, l: 'Pasos cortos y rápidos' },
      ],
    },
  },
];
