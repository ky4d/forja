// Biblioteca de ejercicios. Cada uno lleva su ficha técnica y su animación 2D.
// Formato de las poses: ver js/anim/skeleton.js
//
// mode: 'reps' (repeticiones) o 'time' (segundos)
// def:  prescripción por defecto { sets, reps | secs, rest }
// anim.frames: [{ p: pose, hold: s quieto, d: s de transición a la siguiente, l: indicación }]
// anim.hl: segmentos resaltados (thigh, shin, upper, fore, torso, glute)
// anim.reps: repeticiones que cuenta cada ciclo completo (por defecto 1)

const A0 = ['ankleN', 0, .05];
const stand = (x = {}) => ({ anchor: A0, torso: 0, arms: [4, 4], legs: [0, 0], ...x });
const MAT = { type: 'mat', x0: -.95, x1: 1.05 };

import { MORE } from './exercises-more.js';
import { BODY } from './exercises-body.js';
import { STRETCH } from './exercises-stretch.js';
import { GYM } from './exercises-gym.js';
import { CARDIO } from './exercises-cardio.js';
import { HOME } from './exercises-home.js';

const BASE = [
  {
    id: 'sentadilla', name: 'Sentadilla', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['core'],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'El patrón básico de pierna: flexionas cadera y rodillas a la vez para bajar y subir con el tronco firme.',
    steps: ['Pies a la anchura de los hombros, puntas un poco hacia fuera.', 'Lleva la cadera atrás y abajo, como si te sentaras.', 'Baja hasta que los muslos queden paralelos al suelo con el pecho alto.', 'Empuja el suelo con todo el pie hasta extender cadera y rodillas.'],
    tips: ['Las rodillas siguen la línea de las puntas de los pies.', 'Estira los brazos al frente para equilibrarte.'],
    mistakes: ['Levantar los talones.', 'Rodillas que se cierran hacia dentro.', 'Redondear la zona lumbar abajo.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['thigh', 'glute'], frames: [
        { p: stand({ arms: [10, 10] }), hold: .3, d: 1.2, l: 'Baja: cadera atrás, pecho alto' },
        { p: { anchor: A0, torso: 38, arms: [90, 90], legs: [85, -25] }, hold: .2, d: .9, l: 'Sube empujando el suelo' },
      ],
    },
  },
  {
    id: 'sentadilla-barra', name: 'Sentadilla con barra', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['lumbares', 'core'],
    equip: ['barra'], level: 1, mode: 'reps', def: { sets: 4, reps: 8, rest: 120 },
    desc: 'La sentadilla con la barra apoyada sobre los trapecios. El ejercicio rey para la fuerza de piernas.',
    steps: ['Coloca la barra sobre los trapecios, no sobre el cuello, y agárrala firme.', 'Saca la barra del soporte y da dos pasos atrás.', 'Toma aire, bloquea el abdomen y baja con la cadera atrás.', 'Al llegar al paralelo, sube empujando con todo el pie manteniendo la barra sobre el medio pie.'],
    tips: ['Codos debajo de la barra para mantener el pecho alto.', 'Mira a un punto fijo un poco por delante en el suelo.'],
    mistakes: ['Que la barra se vaya hacia delante.', 'Subir antes la cadera que el pecho.', 'Perder la tensión abdominal abajo.'],
    breath: 'Coge aire arriba, aguántalo al bajar y suéltalo al superar el punto difícil.',
    anim: {
      hl: ['thigh', 'glute'], equip: { type: 'barbell', at: 'back', r: .2 }, frames: [
        { p: { anchor: A0, torso: 2, arms: [-30, 150], legs: [0, 0] }, hold: .4, d: 1.4, l: 'Baja controlando, rodillas afuera' },
        { p: { anchor: A0, torso: 42, arms: [12, 192], legs: [88, -27] }, hold: .2, d: 1.1, l: 'Sube con fuerza, pecho alto' },
      ],
    },
  },
  {
    id: 'sentadilla-salto', name: 'Sentadilla con salto', type: 'cardio', primary: ['piernas', 'gluteos'], secondary: ['gemelos', 'cardio'],
    equip: ['corporal'], level: 1, mode: 'time', def: { sets: 3, secs: 30, rest: 30 },
    desc: 'Sentadilla explosiva que termina en salto. Potencia de piernas y mucho pulso.',
    steps: ['Desde de pie, baja rápido a media sentadilla llevando los brazos atrás.', 'Salta lo más alto que puedas lanzando los brazos arriba.', 'Aterriza sobre la parte delantera del pie y flexiona para amortiguar.', 'Encadena el siguiente salto sin pausa.'],
    tips: ['Aterriza en silencio: es señal de buena amortiguación.'],
    mistakes: ['Caer con las piernas rígidas.', 'Rodillas hacia dentro al aterrizar.'],
    breath: 'Espira en el salto, inspira al bajar.',
    anim: {
      hl: ['thigh', 'glute'], frames: [
        { p: stand({ arms: [0, 0] }), hold: .05, d: .45, l: 'Carga: baja rápido' },
        { p: { anchor: A0, torso: 35, arms: [-40, -30], legs: [80, -25] }, hold: 0, d: .32, l: 'Explota hacia arriba' },
        { p: { anchor: ['ankleN', 0, .38], torso: -3, arms: [165, 170], legs: [2, 6, 20] }, hold: .05, d: .32, l: 'Aterriza suave' },
        { p: { anchor: A0, torso: 22, arms: [40, 40], legs: [45, -15] }, hold: .05, d: .4, l: 'Amortigua y vuelve a cargar' },
      ],
    },
  },
  {
    id: 'zancada', name: 'Zancada', type: 'fuerza', primary: ['piernas', 'gluteos'], secondary: ['isquios', 'core'],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 60 },
    desc: 'Trabajo de pierna a una pierna: mejora la fuerza, el equilibrio y corrige diferencias entre lados.',
    steps: ['Da un paso largo hacia delante con una pierna.', 'Baja recto hasta que la rodilla trasera casi toque el suelo.', 'La rodilla delantera queda encima del tobillo.', 'Empuja con el talón delantero para subir. Alterna piernas en cada serie.'],
    tips: ['Tronco vertical: piensa en bajar, no en ir hacia delante.'],
    mistakes: ['Paso demasiado corto, la rodilla delantera pasa mucho la punta.', 'Perder el equilibrio por pisar en una línea.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['thigh', 'glute'], frames: [
        { p: { anchor: ['ankleN', .3, .05], torso: 0, arms: [8, 8], legN: [35, -5], legF: { ik: [-.58, .16], bend: [.3, -1], foot: 0 } }, hold: .2, d: 1.1, l: 'Baja la rodilla de atrás hacia el suelo' },
        { p: { anchor: ['ankleN', .3, .05], torso: 2, arms: [8, 8], legN: [80, -10], legF: { ik: [-.58, .16], bend: [.3, -1], foot: 0 } }, hold: .2, d: 1, l: 'Empuja con el talón de delante' },
      ],
    },
  },
  {
    id: 'peso-muerto', name: 'Peso muerto', type: 'fuerza', primary: ['isquios', 'gluteos', 'lumbares'], secondary: ['espalda', 'piernas'],
    equip: ['barra'], level: 1, mode: 'reps', def: { sets: 4, reps: 6, rest: 150 },
    desc: 'Levantar la barra del suelo con una bisagra de cadera. Trabaja toda la cadena posterior.',
    steps: ['Pies bajo la barra, que queda sobre el medio pie.', 'Agarra la barra justo fuera de las piernas, espalda neutra y pecho orgulloso.', 'Empuja el suelo con las piernas manteniendo la barra pegada al cuerpo.', 'Termina de pie con glúteos apretados, sin echarte hacia atrás.'],
    tips: ['Piensa en "empujar el suelo", no en "tirar de la barra".', 'Hombros ligeramente por delante de la barra al inicio.'],
    mistakes: ['Redondear la espalda.', 'Separar la barra del cuerpo.', 'Hiperextender la zona lumbar arriba.'],
    breath: 'Aire y abdomen bloqueado antes de cada repetición.',
    anim: {
      hl: ['thigh', 'glute', 'torso'], equip: { type: 'barbell', at: 'hand', r: .22 }, frames: [
        { p: { anchor: A0, torso: 65, legs: [80, -12], arms: { ik: [.1, .26], bend: [-1, 0] } }, hold: .4, d: 1.1, l: 'Empuja el suelo, barra pegada' },
        { p: { anchor: A0, torso: 0, legs: [0, 0], arms: { ik: [.06, .9], bend: [-1, 0] } }, hold: .4, d: 1.3, l: 'Baja con la cadera atrás' },
      ],
    },
  },
  {
    id: 'puente-gluteos', name: 'Puente de glúteos', type: 'fuerza', primary: ['gluteos'], secondary: ['isquios', 'core'],
    equip: ['esterilla'], level: 0, mode: 'reps', def: { sets: 3, reps: 15, rest: 45 },
    desc: 'Tumbado boca arriba, elevas la cadera apretando glúteos. Ideal para activar y proteger la zona lumbar.',
    steps: ['Túmbate boca arriba con las rodillas flexionadas y los pies apoyados.', 'Brazos a los lados, palmas en el suelo.', 'Empuja con los talones y eleva la cadera hasta alinear rodillas, cadera y hombros.', 'Aprieta glúteos un segundo arriba y baja despacio.'],
    tips: ['Pies a una distancia en la que casi rozas los talones con los dedos.'],
    mistakes: ['Arquear la zona lumbar en lugar de usar los glúteos.', 'Empujar con las puntas de los pies.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['glute', 'thigh'], props: [MAT], frames: [
        { p: { anchor: ['shoulder', .55, .12], torso: 90, arms: [-90, -90], legs: { ik: [-.3, .06], bend: [0, 1], foot: -90 } }, hold: .2, d: .8, l: 'Eleva la cadera con los talones' },
        { p: { anchor: ['shoulder', .55, .12], torso: 112, arms: [-90, -90], legs: { ik: [-.3, .06], bend: [0, 1], foot: -90 } }, hold: .7, d: 1, l: 'Aprieta y baja despacio' },
      ],
    },
  },
  {
    id: 'flexiones', name: 'Flexiones', type: 'fuerza', primary: ['pecho', 'triceps'], secondary: ['hombros', 'core'],
    equip: ['corporal'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 60 },
    desc: 'Empuje horizontal con tu propio peso. El cuerpo se mueve en bloque, como una tabla.',
    steps: ['Manos bajo los hombros, algo más abiertas que su anchura.', 'Cuerpo recto de la cabeza a los talones, abdomen y glúteos activos.', 'Baja el pecho hacia el suelo con los codos a unos 45° del cuerpo.', 'Empuja el suelo hasta estirar los brazos.'],
    tips: ['Si no llegas, apoya las rodillas o las manos en un banco.'],
    mistakes: ['Cadera hundida o demasiado alta.', 'Codos abiertos en cruz.', 'Bajar solo la cabeza.'],
    breath: 'Inspira al bajar, espira al empujar.',
    anim: {
      hl: ['upper', 'torso'], frames: [
        { p: { anchor: ['toeN', -.75, 0], torso: 70.2, legs: [-70.2, -70.2, 30], arms: { ik: [.55, .04], bend: [-.6, 1] } }, hold: .2, d: 1, l: 'Baja en bloque, codos a 45°' },
        { p: { anchor: ['toeN', -.75, 0], torso: 84, legs: [-84, -84, 30], arms: { ik: [.55, .04], bend: [-.6, 1] } }, hold: .15, d: .8, l: 'Empuja el suelo y sube' },
      ],
    },
  },
  {
    id: 'press-banca', name: 'Press de banca', type: 'fuerza', primary: ['pecho', 'triceps'], secondary: ['hombros'],
    equip: ['barra', 'banco'], level: 1, mode: 'reps', def: { sets: 4, reps: 8, rest: 120 },
    desc: 'Tumbado en banco, bajas la barra al pecho y la empujas hacia arriba. Básico de fuerza de empuje.',
    steps: ['Túmbate con los ojos bajo la barra y los pies firmes en el suelo.', 'Junta las escápulas y saca ligeramente el pecho.', 'Baja la barra controlando hasta la parte baja del pecho.', 'Empuja hacia arriba y un poco hacia atrás hasta estirar los brazos.'],
    tips: ['Usa siempre un compañero o topes de seguridad con cargas altas.', 'Muñecas rectas, la barra sobre el talón de la mano.'],
    mistakes: ['Rebotar la barra en el pecho.', 'Levantar la cadera del banco.', 'Codos totalmente abiertos a 90°.'],
    breath: 'Inspira al bajar, espira al empujar.',
    anim: {
      hl: ['upper', 'torso'], equip: { type: 'barbell', at: 'hand', r: .2 }, props: [{ type: 'bench', x0: -.25, x1: .8, h: .42 }], frames: [
        { p: { root: [0, .48], torso: 90, legs: [-88, 8, -90], arms: { ik: [.55, 1.06], bend: [-1, 0] } }, hold: .2, d: 1.2, l: 'Baja la barra al pecho' },
        { p: { root: [0, .48], torso: 90, legs: [-88, 8, -90], arms: { ik: [.52, .7], bend: [-1, -.3] } }, hold: .15, d: .9, l: 'Empuja hacia arriba' },
      ],
    },
  },
  {
    id: 'fondos-banco', name: 'Fondos en banco', type: 'fuerza', primary: ['triceps'], secondary: ['pecho', 'hombros'],
    equip: ['banco'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Con las manos en un banco detrás de ti, bajas y subes el cuerpo flexionando los codos.',
    steps: ['Siéntate en el borde del banco con las manos al lado de la cadera.', 'Adelanta la cadera fuera del banco, pies apoyados y rodillas flexionadas.', 'Baja flexionando los codos hacia atrás hasta unos 90°.', 'Empuja con las palmas hasta estirar los brazos.'],
    tips: ['Cuanto más estiradas las piernas, más difícil.'],
    mistakes: ['Bajar demasiado y forzar el hombro.', 'Abrir los codos hacia fuera.'],
    breath: 'Inspira al bajar, espira al subir.',
    anim: {
      hl: ['upper', 'fore'], props: [{ type: 'bench', x0: -.62, x1: -.03, h: .45 }], frames: [
        { p: { anchor: ['handN', -.05, .45], torso: -6, arms: [0, 0], legs: { ik: [.7, .05], bend: [0, 1] } }, hold: .2, d: 1, l: 'Baja con los codos hacia atrás' },
        { p: { anchor: ['handN', -.05, .45], torso: 5, arms: [-75, 0], legs: { ik: [.7, .05], bend: [0, 1] } }, hold: .15, d: .9, l: 'Empuja hasta estirar' },
      ],
    },
  },
  {
    id: 'press-militar', name: 'Press militar con mancuernas', type: 'fuerza', primary: ['hombros', 'triceps'], secondary: ['core'],
    equip: ['mancuernas'], level: 0, mode: 'reps', def: { sets: 3, reps: 10, rest: 75 },
    desc: 'Empujar las mancuernas desde los hombros hasta encima de la cabeza estando de pie.',
    steps: ['De pie, mancuernas a la altura de los hombros con las palmas al frente.', 'Aprieta abdomen y glúteos para no arquear la espalda.', 'Empuja hacia arriba hasta estirar los brazos sobre la cabeza.', 'Baja controlando hasta los hombros.'],
    tips: ['Las mancuernas terminan encima de las orejas, no por delante.'],
    mistakes: ['Arquear la zona lumbar.', 'Usar impulso de piernas.'],
    breath: 'Espira al empujar, inspira al bajar.',
    anim: {
      hl: ['upper'], equip: { type: 'dumbbell' }, frames: [
        { p: stand({ arms: { ik: [.13, 1.5], bend: [.4, -1] } }), hold: .2, d: 1, l: 'Empuja arriba' },
        { p: stand({ arms: { ik: [.03, 2.07], bend: [.4, -1] } }), hold: .2, d: 1.2, l: 'Baja controlando a los hombros' },
      ],
    },
  },
  {
    id: 'remo-barra', name: 'Remo con barra', type: 'fuerza', primary: ['espalda'], secondary: ['biceps', 'lumbares'],
    equip: ['barra'], level: 1, mode: 'reps', def: { sets: 4, reps: 10, rest: 90 },
    desc: 'Inclinado hacia delante, tiras de la barra hacia el abdomen juntando las escápulas.',
    steps: ['De pie con la barra, flexiona un poco las rodillas.', 'Inclina el tronco unos 45° con la espalda neutra.', 'Tira de la barra hacia la parte baja del abdomen llevando los codos atrás.', 'Baja controlando hasta estirar los brazos.'],
    tips: ['Imagina que quieres meter los codos en los bolsillos traseros.'],
    mistakes: ['Incorporarse en cada repetición.', 'Redondear la espalda.', 'Tirar solo con los brazos.'],
    breath: 'Espira al tirar, inspira al bajar.',
    anim: {
      hl: ['torso', 'upper'], equip: { type: 'barbell', at: 'hand', r: .2 }, frames: [
        { p: { anchor: A0, torso: 60, legs: [20, -10], arms: { ik: [.4, .62], bend: [-1, 0] } }, hold: .15, d: .8, l: 'Tira de los codos atrás' },
        { p: { anchor: A0, torso: 60, legs: [20, -10], arms: { ik: [.2, .93], bend: [-.5, 1] } }, hold: .3, d: 1.1, l: 'Baja controlando' },
      ],
    },
  },
  {
    id: 'dominadas', name: 'Dominadas', type: 'fuerza', primary: ['espalda', 'biceps'], secondary: ['core', 'hombros'],
    equip: ['dominadas'], level: 2, mode: 'reps', def: { sets: 4, reps: 6, rest: 120 },
    desc: 'Colgado de una barra, subes hasta pasar la barbilla por encima. Fuerza de tracción vertical.',
    steps: ['Agarra la barra con las palmas al frente, algo más abiertas que los hombros.', 'Cuelga con los brazos estirados y el abdomen activo.', 'Tira de los codos hacia abajo y atrás hasta pasar la barbilla sobre la barra.', 'Baja controlando hasta estirar los brazos del todo.'],
    tips: ['Empieza con banda elástica o con negativas (solo la bajada) si aún no sale ninguna.'],
    mistakes: ['Balancearse para subir.', 'Media repetición: no estirar los brazos abajo.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['torso', 'upper'], props: [{ type: 'bar', x: 0, y: 2.35 }], frames: [
        { p: { anchor: ['handN', 0, 2.35], torso: 0, arms: [178, 178], legs: [5, -30] }, hold: .3, d: 1.1, l: 'Tira de los codos hacia abajo' },
        { p: { anchor: ['handN', 0, 2.35], torso: -12, arms: [30, 170], legs: [12, -25] }, hold: .3, d: 1.3, l: 'Baja controlando' },
      ],
    },
  },
  {
    id: 'curl-biceps', name: 'Curl de bíceps', type: 'fuerza', primary: ['biceps'], secondary: [],
    equip: ['mancuernas'], level: 0, mode: 'reps', def: { sets: 3, reps: 12, rest: 60 },
    desc: 'Flexión de codos con mancuernas manteniendo los brazos pegados al cuerpo.',
    steps: ['De pie, mancuernas a los lados con las palmas al frente.', 'Codos pegados al tronco.', 'Sube las mancuernas flexionando solo los codos.', 'Baja despacio hasta estirar casi del todo.'],
    tips: ['La bajada lenta (2-3 s) es la que más trabaja.'],
    mistakes: ['Balancear el cuerpo.', 'Adelantar los codos al subir.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['upper'], equip: { type: 'dumbbell' }, frames: [
        { p: stand({ arms: [0, 0] }), hold: .15, d: .9, l: 'Sube flexionando el codo' },
        { p: stand({ arms: [6, 145] }), hold: .25, d: 1.3, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'plancha', name: 'Plancha', type: 'core', primary: ['core'], secondary: ['hombros', 'gluteos'],
    equip: ['esterilla'], level: 0, mode: 'time', def: { sets: 3, secs: 30, rest: 30 },
    desc: 'Mantener el cuerpo recto apoyado en antebrazos y puntas de los pies. Estabilidad pura.',
    steps: ['Apoya los antebrazos con los codos bajo los hombros.', 'Estira las piernas y apóyate en las puntas de los pies.', 'Aprieta abdomen y glúteos: el cuerpo forma una línea recta.', 'Mantén la posición respirando con normalidad.'],
    tips: ['Empuja el suelo con los antebrazos para no hundirte entre los hombros.'],
    mistakes: ['Cadera caída.', 'Glúteos demasiado altos.', 'Contener la respiración.'],
    breath: 'Respiración corta y constante, sin soltar el abdomen.',
    anim: {
      hl: ['torso'], props: [MAT], frames: [
        { p: { anchor: ['toeN', -.75, 0], torso: 81.7, legs: [-81.7, -81.7, 30], arms: [0, 90] }, hold: 0, d: 2, l: 'Línea recta de cabeza a talones' },
        { p: { anchor: ['toeN', -.75, 0], torso: 83, legs: [-83, -83, 30], arms: [0, 90] }, hold: 0, d: 2, l: 'Respira sin perder la posición' },
      ],
    },
  },
  {
    id: 'crunch', name: 'Crunch abdominal', type: 'core', primary: ['core'], secondary: [],
    equip: ['esterilla'], level: 0, mode: 'reps', def: { sets: 3, reps: 15, rest: 45 },
    desc: 'Encogimiento corto del tronco despegando solo los hombros del suelo.',
    steps: ['Túmbate boca arriba con las rodillas flexionadas.', 'Brazos estirados hacia las rodillas.', 'Despega los hombros del suelo acercando las costillas a la cadera.', 'Baja despacio sin apoyar del todo la cabeza.'],
    tips: ['Es un movimiento corto: no hace falta sentarse.'],
    mistakes: ['Tirar del cuello con las manos.', 'Hacerlo rápido con impulso.'],
    breath: 'Espira al subir, inspira al bajar.',
    anim: {
      hl: ['torso'], props: [MAT], frames: [
        { p: { anchor: ['hip', 0, .1], torso: 90, arms: [-90, -90], legs: { ik: [-.32, .06], bend: [0, 1], foot: -90 } }, hold: .1, d: .8, l: 'Despega los hombros' },
        { p: { anchor: ['hip', 0, .1], torso: 62, arms: [-72, -72], legs: { ik: [-.32, .06], bend: [0, 1], foot: -90 } }, hold: .3, d: .9, l: 'Baja despacio' },
      ],
    },
  },
  {
    id: 'mountain-climbers', name: 'Escaladores', type: 'core', primary: ['core'], secondary: ['hombros', 'cardio'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 3, secs: 30, rest: 30 },
    desc: 'En posición de flexión, llevas las rodillas al pecho de forma alterna y rápida.',
    steps: ['Colócate en plancha alta con las manos bajo los hombros.', 'Lleva una rodilla hacia el pecho.', 'Cámbiala por la otra con un pequeño salto.', 'Mantén la cadera baja y estable todo el tiempo.'],
    tips: ['Empieza lento y acelera cuando la técnica sea limpia.'],
    mistakes: ['Subir la cadera.', 'Hombros por detrás de las manos.'],
    breath: 'Respira rítmicamente con el cambio de piernas.',
    anim: {
      hl: ['torso', 'thigh'], reps: 2, frames: [
        { p: { anchor: ['handN', .55, .04], torso: 70, arms: [0, 0], legN: [-70, -70, 30], legF: [55, -95, 10] }, hold: .02, d: .26, l: 'Rodilla al pecho, alterna' },
        { p: { anchor: ['handN', .55, .04], torso: 70, arms: [0, 0], legN: [55, -95, 10], legF: [-70, -70, 30] }, hold: .02, d: .26, l: 'Cadera baja y estable' },
      ],
    },
  },
  {
    id: 'burpees', name: 'Burpees', type: 'cardio', primary: ['cardio', 'piernas'], secondary: ['pecho', 'core'],
    equip: ['corporal'], level: 1, mode: 'time', def: { sets: 3, secs: 30, rest: 45 },
    desc: 'Sentadilla, plancha y salto encadenados. Ejercicio completo de alta intensidad.',
    steps: ['De pie, baja y apoya las manos en el suelo.', 'Salta con los pies atrás hasta quedar en plancha.', 'Recoge los pies de un salto junto a las manos.', 'Salta arriba con los brazos estirados.'],
    tips: ['Versión suave: da los pasos atrás en lugar de saltar.'],
    mistakes: ['Cadera hundida en la plancha.', 'Aterrizar con las piernas rígidas.'],
    breath: 'Espira en el salto final.',
    anim: {
      hl: ['thigh', 'torso'], frames: [
        { p: stand({ arms: [0, 0] }), hold: .08, d: .38, l: 'Baja y apoya las manos' },
        { p: { anchor: A0, torso: 75, legs: [95, -30], arms: { ik: [.38, .04], bend: [1, 0] } }, hold: 0, d: .3, l: 'Salta atrás a plancha' },
        { p: { anchor: ['handN', .38, .04], torso: 70, legs: [-70, -70, 30], arms: [0, 0] }, hold: .12, d: .3, l: 'Recoge los pies' },
        { p: { anchor: A0, torso: 75, legs: [95, -30], arms: { ik: [.38, .04], bend: [1, 0] } }, hold: 0, d: .45, l: 'Salta arriba' },
        { p: { anchor: ['ankleN', 0, .32], torso: -2, arms: [172, 172], legs: [0, 5, 20] }, hold: .05, d: .34, l: 'Aterriza suave' },
        { p: { anchor: A0, torso: 22, arms: [40, 40], legs: [45, -15] }, hold: .03, d: .35, l: 'Ponte de pie' },
      ],
    },
  },
  {
    id: 'rodillas-altas', name: 'Rodillas altas', type: 'cardio', primary: ['cardio'], secondary: ['piernas', 'core'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 3, secs: 30, rest: 30 },
    desc: 'Carrera en el sitio subiendo las rodillas a la altura de la cadera.',
    steps: ['De pie, tronco recto.', 'Sube una rodilla hasta la altura de la cadera.', 'Alterna rápido apoyando sobre la parte delantera del pie.', 'Acompaña con los brazos como al correr.'],
    tips: ['Ideal para calentar: empieza al 50 % y sube el ritmo.'],
    mistakes: ['Echar el tronco hacia atrás.', 'Apoyar los talones con fuerza.'],
    breath: 'Respiración rítmica, sin bloquear.',
    anim: {
      hl: ['thigh'], reps: 2, frames: [
        { p: { anchor: ['ankleF', 0, .05], torso: 4, legN: [90, 0, 100], legF: [0, 0], armN: [-35, 50], armF: [40, 130] }, hold: 0, d: .28, l: 'Rodilla a la altura de la cadera' },
        { p: { anchor: ['ankleN', 0, .05], torso: 4, legN: [0, 0], legF: [90, 0, 100], armN: [40, 130], armF: [-35, 50] }, hold: 0, d: .28, l: 'Alterna rápido' },
      ],
    },
  },
  {
    id: 'kettlebell-swing', name: 'Swing con kettlebell', type: 'cardio', primary: ['gluteos', 'isquios'], secondary: ['lumbares', 'hombros', 'cardio'],
    equip: ['kettlebell'], level: 1, mode: 'reps', def: { sets: 3, reps: 15, rest: 60 },
    desc: 'Balanceo de la pesa impulsado por una extensión explosiva de cadera.',
    steps: ['Pies algo más abiertos que la cadera, pesa delante.', 'Bisagra de cadera y lleva la pesa entre las piernas.', 'Extiende la cadera con fuerza: la pesa sube sola hasta el pecho.', 'Déjala caer y vuelve a la bisagra sin frenar.'],
    tips: ['Los brazos solo guían: la fuerza sale de la cadera.'],
    mistakes: ['Hacer una sentadilla en vez de bisagra.', 'Subir la pesa con los hombros.'],
    breath: 'Espira fuerte arriba.',
    anim: {
      hl: ['glute', 'thigh', 'torso'], equip: { type: 'kettlebell', at: 'hand' }, frames: [
        { p: { anchor: A0, torso: 62, legs: [35, -15], arms: [-35, -35] }, hold: .05, d: .55, l: 'Cadera adelante, explosivo' },
        { p: { anchor: A0, torso: -4, legs: [0, 0], arms: [92, 92] }, hold: .1, d: .6, l: 'Deja caer y bisagra' },
      ],
    },
  },
  {
    id: 'estiramiento-isquios', name: 'Estiramiento de isquiotibiales', type: 'movilidad', primary: ['isquios'], secondary: ['lumbares'],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 2, secs: 30, rest: 15 },
    desc: 'Flexión del tronco hacia delante con las piernas casi estiradas para estirar la parte posterior.',
    steps: ['De pie, pies a la anchura de la cadera.', 'Lleva la cadera atrás y deja caer el tronco hacia delante.', 'Rodillas ligeramente flexionadas, brazos colgando.', 'Mantén y respira, sin rebotes.'],
    tips: ['Busca tensión agradable, nunca dolor.'],
    mistakes: ['Rebotar.', 'Bloquear las rodillas en hiperextensión.'],
    breath: 'Respiración lenta; en cada espiración relaja un poco más.',
    anim: {
      hl: ['thigh'], frames: [
        { p: stand({ arms: [0, 0] }), hold: .5, d: 1.6, l: 'Bisagra de cadera' },
        { p: { anchor: A0, torso: 128, head: 10, arms: [8, 8], legs: [6, 6] }, hold: 3, d: 1.6, l: 'Mantén y respira, sin rebotes' },
      ],
    },
  },
  {
    id: 'estiramiento-cuadriceps', name: 'Estiramiento de cuádriceps', type: 'movilidad', primary: ['piernas'], secondary: [],
    equip: ['corporal'], level: 0, mode: 'time', def: { sets: 2, secs: 30, rest: 10 },
    desc: 'De pie sobre una pierna, llevas el talón de la otra hacia el glúteo.',
    steps: ['De pie, apóyate en una pared si lo necesitas.', 'Flexiona una rodilla y agarra el tobillo por detrás.', 'Acerca el talón al glúteo con las rodillas juntas.', 'Mantén 30 s y cambia de pierna.'],
    tips: ['Mete un poco la cadera hacia delante para notarlo más.'],
    mistakes: ['Separar la rodilla hacia fuera.', 'Arquear la espalda.'],
    breath: 'Respiración lenta y profunda.',
    anim: {
      hl: ['thigh'], frames: [
        { p: { anchor: ['ankleF', 0, .05], torso: 0, legF: [0, 0], legN: [0, 0], armN: [0, 0], armF: [0, 0] }, hold: .4, d: 1.2, l: 'Agarra el tobillo por detrás' },
        { p: { anchor: ['ankleF', 0, .05], torso: 2, legF: [0, 0], legN: [10, -155, -100], armN: { ik: [-.12, .9], bend: [-1, -.2] }, armF: [80, 80] }, hold: 3, d: 1.2, l: 'Talón al glúteo, rodillas juntas' },
      ],
    },
  },
];

export const EXERCISES = [...BASE, ...MORE, ...BODY, ...STRETCH, ...GYM, ...CARDIO, ...HOME];

export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
