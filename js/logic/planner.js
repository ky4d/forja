// Planificador por objetivos: a partir de objetivo, plazo, nivel, días y material
// genera el plan completo (sesiones, descansos, fases y progresión semana a semana).
// El plan no se guarda: se vuelve a generar igual a partir de los parámetros.
import { EX } from '../data/exercises.js';
import { isWeighted } from './stats.js';
import { store } from './store.js';
import { configured, kitSet, kitKey } from './kit.js';
import { srcOf } from './moves.js';
import { pausedOn, shiftAt, shiftTotal, toPlan } from './pause.js';
import { addDays, dayIndex, iso, mondayOf, parseISO } from '../util.js';

export const GOALS = [
  { id: 'grasa', name: 'Perder grasa', short: 'Perder grasa', minWeeks: 8, days: [3, 4, 5],
    desc: 'Fuerza para conservar el músculo y circuitos para gastar más energía.',
    keys: ['Entrena fuerza aunque tu meta sea adelgazar: ayuda a que lo que pierdas sea grasa y no músculo.', 'Los circuitos y el HIIT suman gasto, pero el resultado depende sobre todo de la alimentación: un déficit moderado y sostenible.', 'Pésate 1 o 2 veces por semana a la misma hora y mira la tendencia, no el dato de un día.'] },
  { id: 'musculo', name: 'Ganar músculo', short: 'Ganar músculo', minWeeks: 12, days: [3, 4, 5],
    desc: 'Series de 8 a 12 repeticiones cerca del fallo y más volumen semana a semana.',
    keys: ['Termina cada serie con 1 o 2 repeticiones en reserva: cerca del fallo, pero con buena técnica.', 'Sube el peso cuando completes todas las series y repeticiones con margen.', 'Come suficiente proteína y algo más de energía de la que gastas; duerme 7–9 horas.'] },
  { id: 'fuerza', name: 'Ganar fuerza', short: 'Ganar fuerza', minWeeks: 8, days: [3, 4, 4],
    desc: 'Ejercicios básicos pesados con pocas repeticiones y descansos largos.',
    keys: ['Los ejercicios principales siempre son los mismos para poder medir el progreso.', 'Descansa lo que pide el plan (2–3 min): con poco descanso no se entrena fuerza.', 'Anota el peso de cada serie: la app te propone el último que usaste.'] },
  { id: 'resistencia', name: 'Mejorar la resistencia', short: 'Resistencia', minWeeks: 6, days: [3, 4, 5],
    desc: 'Circuitos e intervalos para aguantar más y recuperarte antes entre esfuerzos.',
    keys: ['En los intervalos busca un esfuerzo alto pero repetible en todas las vueltas.', 'Si una sesión se te queda corta, añade una vuelta antes de subir la intensidad.', 'Notarás el progreso en que te cuesta menos el mismo circuito.'] },
  { id: 'salud', name: 'Salud y movilidad', short: 'Salud', minWeeks: 4, days: [3, 3, 4],
    desc: 'Fuerza general, core y movilidad para sentirte mejor y moverte sin molestias.',
    keys: ['La constancia importa más que la intensidad: mejor 3 sesiones moderadas que 1 durísima.', 'Las sesiones de movilidad son tan importantes como las de fuerza.', 'Si algo duele (no confundir con el esfuerzo), para y sustitúyelo por otro ejercicio.'] },
];
export const GOAL = Object.fromEntries(GOALS.map(g => [g.id, g]));
export const MAX_GOALS = 2;

// Objetivos combinados: el más orientado a fuerza marca la estructura (principal)
// y el otro ajusta el plan (secundario).
const RANK = ['fuerza', 'musculo', 'salud', 'grasa', 'resistencia'];
const CONDITIONING = ['grasa', 'resistencia'];
export const goalsOf = p => [...new Set(p.goals?.length ? p.goals : [p.goal])].filter(g => GOAL[g]).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b)).slice(0, MAX_GOALS);
const COMBOS = {
  'musculo+grasa': { name: 'Recomposición corporal', desc: 'Ganar músculo y perder grasa a la vez: entrenamiento de hipertrofia con finishers para gastar más. Funciona mejor si empiezas o vuelves a entrenar.' },
  'fuerza+musculo': { name: 'Fuerza y músculo', desc: 'Básicos pesados a pocas repeticiones y accesorios de 12 repeticiones para ganar volumen.' },
  'fuerza+grasa': { name: 'Fuerza y definición', desc: 'Mantienes los básicos pesados mientras pierdes grasa con finishers y algo de HIIT.' },
  'musculo+resistencia': { name: 'Músculo y resistencia', desc: 'Hipertrofia como base y circuitos cortos para mejorar el fondo.' },
  'fuerza+resistencia': { name: 'Fuerza y resistencia', desc: 'Fuerza en los básicos y circuitos para aguantar más.' },
  'grasa+resistencia': { name: 'Definición y resistencia', desc: 'Circuitos, HIIT y fuerza para quemar más y aguantar más.' },
  'salud+grasa': { name: 'Salud y perder grasa', desc: 'Fuerza general y movilidad, con finishers e intervalos para gastar más.' },
  'salud+resistencia': { name: 'Salud y resistencia', desc: 'Fuerza general, movilidad y circuitos para ganar fondo.' },
  'musculo+salud': { name: 'Músculo y movilidad', desc: 'Hipertrofia con una sesión de movilidad para moverte mejor.' },
  'fuerza+salud': { name: 'Fuerza y movilidad', desc: 'Básicos de fuerza con trabajo de movilidad para cuidar las articulaciones.' },
};
// Datos del objetivo (simple o combinado) para mostrar
export function goalInfo(p) {
  const ids = goalsOf(p), [a, b] = ids, A = GOAL[a];
  if (!b) return { ids, primary: a, secondary: null, name: A.name, short: A.short, desc: A.desc, minWeeks: A.minWeeks, keys: A.keys };
  const B = GOAL[b], c = COMBOS[a + '+' + b] || { name: `${A.short} y ${B.short.toLowerCase()}`, desc: `${A.desc} ${B.desc}` };
  return { ids, primary: a, secondary: b, name: c.name, short: c.name, desc: c.desc, minWeeks: Math.max(A.minWeeks, B.minWeeks), keys: [...A.keys.slice(0, 2), ...B.keys.slice(0, 2)] };
}
export const WEEK_OPTIONS = [4, 8, 12, 16, 20, 24];
export const EQUIP_SETS = {
  gimnasio: { name: 'Gimnasio', desc: 'Barras, mancuernas, banco, kettlebell, barra de dominadas, paralelas, cajón, poleas, máquinas, comba y cuerdas de batalla.', set: ['corporal', 'barra', 'mancuernas', 'banco', 'dominadas', 'kettlebell', 'esterilla', 'cajon', 'polea', 'maquina', 'paralelas', 'comba', 'cuerdas'] },
  // Con «Mi material» rellenado, el plan de casa usa lo que tienes de verdad
  casa: { name: 'En casa con material', desc: 'Mancuernas, banco, kettlebell, esterilla y comba, o lo que marques en «Mi material de casa».', get set() { return configured() ? [...kitSet()] : ['corporal', 'mancuernas', 'banco', 'kettlebell', 'esterilla', 'comba']; } },
  nada: { name: 'Sin material', desc: 'Solo tu cuerpo y una esterilla.', set: ['corporal', 'esterilla'] },
};

// Patrones de movimiento: ejercicios candidatos por orden de preferencia
export const SLOTS = {
  squat: ['sentadilla-barra', 'sentadilla-goblet', 'sentadilla-mochila', 'sentadilla-bulgara', 'sentadilla', 'sentadilla-silla'],
  hinge: ['peso-muerto', 'peso-muerto-rumano', 'kettlebell-swing', 'curl-femoral-toalla', 'puente-una-pierna', 'puente-gluteos'],
  glute: ['hip-thrust', 'puente-minibanda', 'paso-lateral-banda', 'puente-una-pierna', 'patada-gluteo', 'puente-gluteos'],
  lunge: ['sentadilla-bulgara', 'zancada'],
  hpush: ['press-banca', 'press-banca-mancuernas', 'flexiones-mochila', 'flexiones', 'flexiones-pies-alto', 'flexiones-manos-alto', 'flexiones-rodillas'],
  hpull: ['remo-barra', 'remo-mancuerna', 'remo-invertido', 'remo-mochila', 'remo-trx', 'remo-goma', 'remo-mesa', 'aperturas-goma', 'elevaciones-y', 'superman'],
  vpull: ['dominadas', 'jalon-goma', 'remo-invertido', 'remo-mancuerna', 'remo-trx', 'remo-mesa', 'remo-mochila', 'remo-goma', 'elevaciones-y', 'superman'],
  vpush: ['press-militar', 'press-goma', 'laterales-garrafas', 'flexiones-pica', 'flexiones', 'flexiones-rodillas'],
  tri: ['extension-triceps', 'fondos-banco', 'flexiones-diamante', 'fondos-suelo', 'flexiones-rodillas'],
  bi: ['curl-biceps', 'curl-mochila', 'curl-goma', 'curl-toalla', 'remo-mancuerna', 'remo-invertido', 'elevaciones-y', 'superman'],
  calves: ['elevacion-talones', 'gemelo-escalon'],
  core: ['plancha', 'dead-bug', 'crunch', 'hollow', 'bird-dog', 'toques-hombro', 'elevacion-piernas', 'mountain-climbers', 'superman', 'plancha-lateral', 'paseo-garrafas', 'plancha-fitball', 'rueda-abdominal'],
  cardio: ['burpees', 'sentadilla-salto', 'mountain-climbers', 'zancada-salto', 'rodillas-altas', 'saltos-cajon', 'kettlebell-swing', 'toques-hombro',
    'saltar-comba', 'saltos-tijera', 'boxeo-sombra', 'talones-gluteo', 'cuerdas-batalla', 'sprawl', 'saltos-rodillas-pecho'],
};

// Prescripción por objetivo y papel del ejercicio en la sesión
const RX = {
  fuerza: { main: { sets: 4, reps: 5, rest: 150 }, acc: { sets: 3, reps: 8, rest: 90 }, core: { sets: 3, reps: 10, secs: 30, rest: 45 } },
  musculo: { main: { sets: 4, reps: 8, rest: 90 }, acc: { sets: 3, reps: 12, rest: 60 }, core: { sets: 3, reps: 12, secs: 40, rest: 45 } },
  grasa: { main: { sets: 3, reps: 12, rest: 60 }, acc: { sets: 3, reps: 15, rest: 45 }, core: { sets: 3, reps: 15, secs: 40, rest: 30 } },
  resistencia: { main: { sets: 3, reps: 15, rest: 45 }, acc: { sets: 2, reps: 15, rest: 45 }, core: { sets: 3, reps: 15, secs: 45, rest: 30 } },
  salud: { main: { sets: 3, reps: 10, rest: 75 }, acc: { sets: 2, reps: 12, rest: 60 }, core: { sets: 2, reps: 10, secs: 30, rest: 45 } },
};

// Plantillas de sesión: bloques con [patrón, papel]
const T = {
  fbA: { name: 'Cuerpo completo A', focus: 'Todo el cuerpo', main: [['squat', 'main'], ['hpush', 'main'], ['hinge', 'main'], ['hpull', 'main']], acc: [['core', 'core'], ['core', 'core']] },
  fbB: { name: 'Cuerpo completo B', focus: 'Todo el cuerpo', main: [['hinge', 'main'], ['vpush', 'main'], ['lunge', 'main'], ['vpull', 'main']], acc: [['glute', 'acc'], ['core', 'core']] },
  fbC: { name: 'Cuerpo completo C', focus: 'Todo el cuerpo', main: [['lunge', 'main'], ['hpush', 'main'], ['glute', 'main'], ['hpull', 'main']], acc: [['tri', 'acc'], ['bi', 'acc'], ['core', 'core']] },
  torsoA: { name: 'Torso A', focus: 'Pecho, espalda y brazos', main: [['hpush', 'main'], ['hpull', 'main'], ['vpush', 'main'], ['vpull', 'main']], acc: [['bi', 'acc'], ['tri', 'acc'], ['core', 'core']] },
  torsoB: { name: 'Torso B', focus: 'Espalda, pecho y brazos', main: [['vpull', 'main'], ['hpush', 'main'], ['hpull', 'main'], ['vpush', 'main']], acc: [['tri', 'acc'], ['bi', 'acc'], ['core', 'core']] },
  piernaA: { name: 'Pierna A', focus: 'Cuádriceps y glúteos', main: [['squat', 'main'], ['hinge', 'main']], acc: [['lunge', 'acc'], ['glute', 'acc'], ['calves', 'acc'], ['core', 'core']] },
  piernaB: { name: 'Pierna B', focus: 'Glúteos e isquiotibiales', main: [['hinge', 'main'], ['squat', 'main']], acc: [['glute', 'acc'], ['lunge', 'acc'], ['calves', 'acc'], ['core', 'core']] },
  empuje: { name: 'Empuje', focus: 'Pecho, hombros y tríceps', main: [['hpush', 'main'], ['vpush', 'main']], acc: [['tri', 'acc'], ['tri', 'acc'], ['core', 'core']] },
  tiron: { name: 'Tirón', focus: 'Espalda y bíceps', main: [['vpull', 'main'], ['hpull', 'main']], acc: [['bi', 'acc'], ['hpull', 'acc'], ['core', 'core']] },
  hiit: { name: 'HIIT', focus: 'Intervalos de alta intensidad', circuit: 'hiit' },
  metcon: { name: 'Circuito de fuerza-resistencia', focus: 'Todo el cuerpo por tiempo', circuit: 'metcon' },
  coreCardio: { name: 'Core y cardio', focus: 'Abdomen, lumbares y pulso', main: [['core', 'core'], ['core', 'core'], ['core', 'core']], circuit: 'cardio' },
  movilidad: { name: 'Movilidad', focus: 'Movilidad y core suave', fixed: 'movilidad' },
  recuperacion: { name: 'Recuperación activa', focus: 'Opcional · suave, para recuperar', fixed: 'recuperacion' },
};
const withFinisher = k => ({ ...T[k], name: T[k].name + ' + finisher', finisher: true });

// Qué sesiones van en cada día de entrenamiento según objetivo y días por semana.
// Cada opción es una lista de semanas que se alternan.
const SPLITS = {
  fuerza: { 2: [['fbA', 'fbB']], 3: [['fbA', 'fbB', 'fbA'], ['fbB', 'fbA', 'fbB']], 4: [['torsoA', 'piernaA', 'torsoB', 'piernaB']], 5: [['torsoA', 'piernaA', 'torsoB', 'piernaB', 'fbC']], 6: [['torsoA', 'piernaA', 'torsoB', 'piernaB', 'torsoA', 'piernaB']] },
  musculo: { 2: [['fbA', 'fbB']], 3: [['fbA', 'fbB', 'fbC']], 4: [['torsoA', 'piernaA', 'torsoB', 'piernaB']], 5: [['empuje', 'tiron', 'piernaA', 'torsoB', 'piernaB']], 6: [['empuje', 'tiron', 'piernaA', 'empuje', 'tiron', 'piernaB']] },
  grasa: { 2: [['fbA+', 'fbB+']], 3: [['fbA+', 'hiit', 'fbB+']], 4: [['fbA+', 'hiit', 'fbB+', 'coreCardio']], 5: [['fbA+', 'hiit', 'fbB+', 'coreCardio', 'metcon']], 6: [['fbA+', 'hiit', 'fbB+', 'coreCardio', 'metcon', 'hiit']] },
  resistencia: { 2: [['metcon', 'hiit']], 3: [['metcon', 'hiit', 'fbA']], 4: [['metcon', 'hiit', 'fbA', 'coreCardio']], 5: [['metcon', 'hiit', 'fbA', 'coreCardio', 'metcon']], 6: [['metcon', 'hiit', 'fbA', 'coreCardio', 'metcon', 'hiit']] },
  salud: { 2: [['fbA', 'movilidad']], 3: [['fbA', 'movilidad', 'fbB']], 4: [['fbA', 'movilidad', 'fbB', 'coreCardio']], 5: [['fbA', 'movilidad', 'fbB', 'coreCardio', 'movilidad']], 6: [['fbA', 'movilidad', 'fbB', 'coreCardio', 'fbC', 'movilidad']] },
};
// Días de la semana (0 = lunes) en que se entrena
const DAYMAP = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

export const autoDays = (goals, level) => Math.max(...[].concat(goals).map(g => GOAL[g].days[level]));
export const daysOf = p => p.days || autoDays(goalsOf(p), p.level);
const gkey = p => goalsOf(p).join('_');

// --- Personalización por edad, sexo, altura y peso -------------------------
// Se guardan en el plan al crearlo (p.age, p.sex, p.height, p.bodyKg) para que
// el plan no cambie solo al actualizar el perfil.
const JUMPS = new Set(['burpees', 'sentadilla-salto', 'zancada-salto', 'saltos-cajon', 'saltar-comba', 'saltos-tijera', 'saltos-rodillas-pecho', 'sprawl']);
export function personal(p) {
  const age = +p.age || null, height = +p.height || null, kg = +p.bodyKg || +p.currentKg || null;
  const bmi = height && kg ? kg / (height / 100) ** 2 : null;
  const senior = age >= 60, lowImpact = senior || bmi >= 30, restMul = age >= 50 ? 1.25 : 1, youth = !!age && age < 16;
  const notes = [];
  if (senior) notes.push(`Por tu edad (${age} años): circuitos sin saltos, intervalos más suaves y descansos más largos entre series.`);
  else if (age >= 50) notes.push(`Por tu edad (${age} años): descansos un 25 % más largos para recuperar mejor entre series.`);
  if (bmi >= 30 && !senior) notes.push(`Con tu peso y tu altura (IMC ${nf(bmi)}): sin saltos para cuidar rodillas y tobillos; el cardio es de bajo impacto.`);
  if (youth) notes.push('Por ser menor de 16 años: series de 8 repeticiones o más, sin cargas máximas. Entrena con la supervisión de un adulto o un profesional.');
  if (age && age < 50 && !youth && !(bmi >= 30)) notes.push(`Con tus datos (${age} años${bmi ? `, IMC ${nf(bmi)}` : ''}) no hace falta ningún ajuste especial: el plan va a tu nivel.`);
  return { age, sex: p.sex || '', height, kg, bmi, lowImpact, senior, restMul, youth, notes };
}
const persKey = p => { const x = personal(p); return `${x.lowImpact ? 'b' : ''}${x.restMul > 1 ? 'r' : ''}${x.youth ? 'j' : ''}`; };

// --- Construcción de sesiones ---------------------------------------------
function ctxOf(p) { return { avail: new Set(EQUIP_SETS[p.equip].set), level: p.level, lowImpact: personal(p).lowImpact }; }
const usable = (id, ctx) => EX[id] && EX[id].equip.every(e => ctx.avail.has(e)) && EX[id].level <= ctx.level + 1 && !(ctx.lowImpact && JUMPS.has(id));

function pick(slot, ctx, used, variant) {
  const c = SLOTS[slot].filter(id => usable(id, ctx) && !used.has(id))
    .sort((a, b) => (EX[a].level > ctx.level) - (EX[b].level > ctx.level));
  if (!c.length) return null;
  const id = c[variant % Math.min(2, c.length)];
  used.add(id);
  return EX[id];
}

function prescribe(ex, role, p) {
  const [a, b] = goalsOf(p), r = RX[role === 'main' ? a : b || a][role], me = personal(p);
  const sets = r.sets + (role === 'main' && p.level === 2 ? 1 : 0);
  const rest = Math.round(r.rest * me.restMul / 5) * 5;
  if (ex.mode === 'time') return { ex: ex.id, sets, secs: r.secs ?? ex.def.secs, rest };
  let reps = isWeighted(ex.id) ? r.reps : Math.max(r.reps, ex.def.reps);
  if (me.youth) reps = Math.max(reps, 8);
  return { ex: ex.id, sets, reps, rest };
}

function circuitDef(kind, p, used, variant) {
  const ctx = ctxOf(p), lvl = p.level;
  const take = (slots) => slots.map((s, i) => pick(s, ctx, used, variant + i)).filter(Boolean).map(e => e.id);
  const timing = {
    hiit: goalsOf(p).includes('resistencia') ? { work: 45, rest: 15, rounds: 4 } : { work: 40, rest: 20, rounds: 4 },
    metcon: { work: 40, rest: 20, rounds: 3 },
    cardio: { work: 30, rest: 30, rounds: 3 },
    finisher: { work: 30, rest: 15, rounds: 3 },
  }[kind];
  if (lvl === 0 || personal(p).senior) { timing.work = Math.min(timing.work, 30); timing.rest = Math.max(timing.rest, 30); timing.rounds = Math.min(timing.rounds, 3); }
  const items = take({
    hiit: ['cardio', 'cardio', 'core', 'cardio', 'squat'],
    metcon: ['squat', 'hpush', 'hinge', 'hpull', 'cardio', 'core'],
    cardio: ['cardio', 'cardio', 'cardio'],
    finisher: ['cardio', 'cardio', 'core'],
  }[kind]);
  const names = { hiit: 'HIIT', metcon: 'Fuerza-resistencia', cardio: 'Cardio', finisher: 'Finisher' };
  return { id: `${kind}-${gkey(p)}${persKey(p)}-${variant}`, name: names[kind], level: lvl, desc: '', items, roundRest: 60, ...timing };
}

const WARM = { name: 'Calentamiento', warm: true, items: [{ ex: 'circulos-brazos', sets: 1, secs: 30, rest: 10 }, { ex: 'rodillas-altas', sets: 1, secs: 45, rest: 15 }, { ex: 'sentadilla', sets: 1, reps: 10, rest: 30 }] };
const COOL = { name: 'Vuelta a la calma', items: [{ ex: 'estiramiento-isquios', sets: 1, secs: 30, rest: 10 }, { ex: 'estiramiento-flexores', sets: 1, secs: 30, rest: 10 }, { ex: 'postura-nino', sets: 1, secs: 40, rest: 0 }] };
const FIXED = {
  movilidad: [{ name: 'Movilidad', items: [
    { ex: 'circulos-brazos', sets: 2, secs: 40, rest: 10 }, { ex: 'bird-dog', sets: 3, reps: 8, rest: 20 }, { ex: 'puente-gluteos', sets: 3, reps: 12, rest: 30 },
    { ex: 'dead-bug', sets: 3, reps: 8, rest: 20 }, { ex: 'superman', sets: 2, reps: 10, rest: 20 }, { ex: 'plancha', sets: 2, secs: 30, rest: 30 },
    { ex: 'estiramiento-flexores', sets: 2, secs: 40, rest: 10 }, { ex: 'estiramiento-isquios', sets: 2, secs: 40, rest: 10 },
    { ex: 'estiramiento-cuadriceps', sets: 2, secs: 40, rest: 10 }, { ex: 'postura-nino', sets: 2, secs: 60, rest: 0 },
  ] }],
  recuperacion: [{ name: 'Recuperación', items: [
    { ex: 'circulos-brazos', sets: 2, secs: 40, rest: 10 }, { ex: 'rodillas-altas', sets: 2, secs: 40, rest: 20 }, { ex: 'bird-dog', sets: 3, reps: 8, rest: 15 },
    { ex: 'puente-gluteos', sets: 2, reps: 12, rest: 20 }, { ex: 'estiramiento-flexores', sets: 3, secs: 40, rest: 10 },
    { ex: 'estiramiento-isquios', sets: 3, secs: 40, rest: 10 }, { ex: 'estiramiento-cuadriceps', sets: 2, secs: 40, rest: 10 }, { ex: 'postura-nino', sets: 2, secs: 60, rest: 0 },
  ] }],
};

const cache = new Map();
// Sesión generada para una plantilla y un bloque (el bloque cambia los accesorios)
export function sessionFor(p, key, block) {
  const ck = JSON.stringify([gkey(p), persKey(p), p.level, p.equip, p.equip === 'casa' ? kitKey() : '', key, block]);
  if (cache.has(ck)) return cache.get(ck);
  const tpl = key.endsWith('+') ? withFinisher(key.slice(0, -1)) : T[key];
  const ctx = ctxOf(p), used = new Set();
  const id = `obj-${gkey(p)}${persKey(p) ? '-' + persKey(p) : ''}-${p.equip}-${p.level}-${key.replace('+', 'f')}-${block % 2}`;
  let blocks;
  if (tpl.fixed) blocks = FIXED[tpl.fixed];
  else {
    blocks = [WARM];
    // Los ejercicios principales no cambian (para medir el progreso); los accesorios rotan por bloque
    if (tpl.main) {
      const items = tpl.main.map(([s, role]) => { const ex = pick(s, ctx, used, role === 'main' ? 0 : block); return ex && prescribe(ex, role, p); }).filter(Boolean);
      if (items.length) blocks.push({ name: tpl.circuit ? 'Core' : 'Principal', items });
    }
    if (tpl.acc) {
      const items = tpl.acc.map(([s, role]) => { const ex = pick(s, ctx, used, block); return ex && prescribe(ex, role, p); }).filter(Boolean);
      if (items.length) blocks.push({ name: 'Accesorios', items });
    }
    if (tpl.circuit) { const def = circuitDef(tpl.circuit, p, used, block); blocks.push({ name: 'Circuito', circuit: def.id, def }); }
    // Con poco material algunas plantillas se quedan cortas: se completan con un finisher
    const strength = blocks.slice(1).reduce((n, b) => n + (b.items ? b.items.filter(i => EX[i.ex].type === 'fuerza').length : 0), 0);
    if (tpl.finisher || (tpl.main && !tpl.circuit && strength < 4)) { const def = circuitDef('finisher', p, used, block + 1); blocks.push({ name: 'Finisher', circuit: def.id, def }); }
    blocks.push(COOL);
  }
  const s = { id, name: tpl.name, short: tpl.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(), focus: tpl.focus, level: p.level, desc: '', blocks, generated: true, optional: key === 'recuperacion' };
  cache.set(ck, s);
  return s;
}

// --- Fases y progresión ---------------------------------------------------
export function weekPhase(p, w) {
  const blk = Math.floor(w / 4), pos = w % 4, last = w === p.weeks - 1;
  const heavy = goalsOf(p)[0] === 'fuerza';
  const bonus = blk >= 2 && !heavy && pos < 3 ? 1 : 0;
  const repsBlk = heavy ? Math.max(.8, 1 - .1 * blk) : 1;
  if (last) return { kind: 'final', name: 'Semana final', sets: 0, reps: repsBlk, block: blk, note: 'Comprueba tu progreso: intenta superar tus mejores marcas y anota tu peso.' };
  const P = [
    blk === 0 ? { kind: 'adapt', name: 'Adaptación', sets: -1, reps: 1, note: 'Pesos cómodos y técnica perfecta. Deja 3 o 4 repeticiones en reserva.' }
      : { kind: 'base', name: 'Base', sets: 0, reps: 1, note: 'Empieza el bloque con un poco más de peso que el anterior.' },
    { kind: 'dev', name: 'Desarrollo', sets: 0, reps: 1, note: 'Si completaste todo la semana pasada, sube un poco el peso.' },
    { kind: 'prog', name: 'Progresión', sets: 1, reps: heavy ? .85 : 1, note: heavy ? 'Menos repeticiones y más peso: la semana más exigente del bloque.' : 'Una serie más en cada ejercicio: la semana más exigente del bloque.' },
    { kind: 'deload', name: 'Descarga', sets: -1, reps: .8, note: 'Semana suave para recuperar: menos series y menos peso. No te la saltes.' },
  ][pos];
  return { ...P, sets: P.sets + bonus, reps: Math.round(P.reps * repsBlk * 100) / 100, block: blk };
}

// Sesiones de la semana según el objetivo principal, ajustadas por el secundario
const STRENGTH_T = new Set(['fbA', 'fbB', 'fbC', 'torsoA', 'torsoB', 'piernaA', 'piernaB', 'empuje', 'tiron']);
function splitFor(p, days, w) {
  const [a, b] = goalsOf(p), opts = SPLITS[a][days], list = [...opts[w % opts.length]];
  if (!b) return list;
  const str = list.map((k, i) => STRENGTH_T.has(k) ? i : -1).filter(i => i >= 0);
  const other = list.map((k, i) => STRENGTH_T.has(k) ? -1 : i).filter(i => i >= 0);
  // Día que se puede cambiar: el último que no es de fuerza, o el último de fuerza si hay 4 o más
  const swap = other.length ? other.at(-1) : str.length >= 4 ? str.at(-1) : -1;
  if (CONDITIONING.includes(b)) {
    if (days >= 5 && !CONDITIONING.includes(a) && swap >= 0) list[swap] = b === 'grasa' ? 'hiit' : 'metcon';
    list.forEach((k, i) => { if (STRENGTH_T.has(k)) list[i] = k + '+'; });
  }
  if (b === 'salud' && days >= 4 && swap >= 0) list[swap] = 'movilidad';
  return list;
}

// Si el plan se cambió a mitad (días, nivel), las semanas anteriores usan los valores de entonces
export function paramsForWeek(p, w) {
  if (!p.segments?.length) return p;
  const mon = iso(addDays(mondayOf(planStart(p)), w * 7));
  const seg = p.segments.find(s => mon < s.until);
  return seg ? { ...p, ...seg.params, segments: null } : p;
}

// Plan de una semana: 7 entradas { key, session|null, optional }
export function weekPlan(p, w) {
  p = paramsForWeek(p, w);
  const days = daysOf(p), map = DAYMAP[days], list = splitFor(p, days, w), blk = Math.floor(w / 4);
  const out = [...Array(7)].map(() => null);
  map.forEach((d, i) => { out[d] = sessionFor(p, list[i], blk); });
  // Un día libre como recuperación activa opcional (sábado si está libre), domingo siempre descanso
  if (days <= 5 && goalsOf(p)[0] !== 'salud') {
    const d = out[5] ? [2, 3, 4].find(x => !out[x]) : 5;
    if (d != null) out[d] = sessionFor(p, 'recuperacion', blk);
  }
  return out;
}

export const planStart = p => parseISO(p.start);
// Las pausas (vacaciones, enfermedad) alargan el plan activo
export const planEnd = p => {
  const end = addDays(mondayOf(planStart(p)), p.weeks * 7 - 1);
  return active(p) ? addDays(end, shiftTotal(planStart(p), end)) : end;
};
// Semana del plan en la que cae un día (en pausa, la semana en que paró)
export const planWeek = (p, date) => Math.floor(Math.round(((active(p) ? toPlan(date, planStart(p)) : date) - mondayOf(planStart(p))) / 864e5) / 7);

// ¿Qué toca un día? null si el día está fuera del plan
// En el plan activo cuentan los cambios de día de «Organiza tu semana»
const active = p => p === store.get().goal;
export function planDay(p, date) {
  const s = planStart(p), m = mondayOf(s);
  if (active(p)) {
    if (pausedOn(date)) return null;
    date = addDays(srcOf(date), -shiftAt(date, s));
  }
  const w = Math.floor(Math.round((date - m) / 864e5) / 7);
  if (date < s || w < 0 || w >= p.weeks) return null;
  const session = weekPlan(p, w)[dayIndex(date)];
  return { session, mod: weekPhase(p, w), week: w, optional: !!session?.optional };
}

// Todas las sesiones planificadas (no opcionales) entre dos fechas, incluidas
export function plannedBetween(p, from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const r = planDay(p, d);
    if (r?.session && !r.optional) out.push({ date: iso(d), session: r.session });
  }
  return out;
}

// --- Expectativas realistas -----------------------------------------------
const nf = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
export function advice(p) {
  const g = goalInfo(p), ids = g.ids, out = [];
  if (p.weeks < g.minWeeks) out.push({ warn: true, text: `En ${p.weeks} semanas notarás mejoras, pero para cambios claros en «${g.short.toLowerCase()}» se suelen necesitar al menos ${g.minWeeks}.` });
  const lose = ids.includes('grasa'), gain = ids.includes('musculo'), recomp = lose && gain;
  if (recomp) out.push({ text: 'En una recomposición el peso suele cambiar poco aunque el cuerpo sí cambie. Mide también la cintura y el % de grasa en «Mi perfil» para ver el progreso real.' });
  const cur = +p.currentKg, tgt = +p.targetKg, h = +p.height;
  if (tgt > 0 && h > 0) {
    const tb = tgt / (h / 100) ** 2, minKg = 18.5 * (h / 100) ** 2;
    if (tb < 18.5) out.push({ warn: true, text: `Con ${nf(h)} cm, pesar ${nf(tgt)} kg es un IMC de ${nf(tb)}: por debajo de lo saludable (18,5). Para tu altura, un peso sano empieza en unos ${nf(Math.ceil(minKg))} kg.` });
  }
  if (!(cur > 0 && tgt > 0) || !(lose || gain)) return out;
  if (tgt < cur && lose) {
    const perWeek = (cur - tgt) / p.weeks, pct = perWeek / cur * 100;
    const need = WEEK_OPTIONS.find(w => (cur - tgt) / w / cur * 100 <= 1);
    out.push(pct > 1
      ? { warn: true, text: `Perder ${nf(cur - tgt)} kg en ${p.weeks} semanas son ${nf(perWeek)} kg por semana (${nf(pct)} % de tu peso). Es muy rápido: un ritmo sostenible suele estar entre el 0,5 y el 1 % por semana.${need ? ` Con ${need} semanas sería más realista.` : ' Plantéalo como dos objetivos seguidos.'}` }
      : { text: `Ritmo previsto: ${nf(perWeek)} kg por semana (${nf(pct)} % de tu peso). Es un ritmo realista y sostenible.` });
  } else if (tgt > cur && gain) {
    const me = personal(p), perMonth = (tgt - cur) / p.weeks * 4.33, max = [1, .7, .4][p.level] * (recomp ? .5 : 1) * (me.sex === 'mujer' ? .5 : 1) * (me.age >= 40 ? .75 : 1);
    out.push(perMonth > max
      ? { warn: true, text: `Ganar ${nf(tgt - cur)} kg en ${p.weeks} semanas son ${nf(perMonth)} kg al mes. ${recomp ? 'Si además quieres perder grasa' : `A tu nivel${me.sex === 'mujer' ? ', siendo mujer' : ''}${me.age >= 40 ? ` y con ${me.age} años` : ''}`}, más de ${nf(max)} kg al mes suele ser sobre todo grasa. Considera un objetivo de ${nf(cur + max * p.weeks / 4.33)} kg.` }
      : { text: `Ritmo previsto: ${nf(perMonth)} kg al mes. Es un ritmo razonable para ganar músculo con poca grasa.` });
  } else if (tgt !== cur && !recomp) {
    out.push({ warn: true, text: lose ? 'Para perder grasa, el peso objetivo debería ser menor que el actual.' : 'Para ganar músculo, el peso objetivo debería ser mayor que el actual.' });
  }
  return out;
}

// --- Alimentación orientativa ---------------------------------------------
// Gasto en reposo con Mifflin-St Jeor, multiplicado por la actividad según los días
// de entrenamiento y ajustado al objetivo. Es una estimación de partida.
export function nutrition(p) {
  const me = personal(p);
  if (!me.age || !me.height || !me.kg || me.youth) return null;
  const r50 = n => Math.round(n / 50) * 50;
  const bmr = 10 * me.kg + 6.25 * me.height - 5 * me.age + (me.sex === 'hombre' ? 5 : me.sex === 'mujer' ? -161 : -78);
  const d = daysOf(p), act = d <= 3 ? 1.375 : d <= 5 ? 1.55 : 1.725;
  const ids = goalsOf(p), lose = ids.includes('grasa'), gain = ids.includes('musculo');
  const adj = lose && gain ? -.1 : lose ? -.2 : gain ? .1 : ids.includes('fuerza') ? .05 : 0;
  const extra = +p.kcalAdj || 0, maint = r50(bmr * act), kcal = Math.max(r50(bmr * act * (1 + adj) + extra), r50(bmr));
  const perKg = lose || gain || ids.includes('fuerza') ? 1.8 : 1.4;
  const refKg = me.bmi > 30 ? 27 * (me.height / 100) ** 2 : me.kg; // con IMC alto, proteína sobre un peso de referencia
  const why = lose && gain ? 'un 10 % menos que tu gasto: perder grasa sin frenar el músculo'
    : lose ? 'un 20 % menos que tu gasto: un déficit moderado y sostenible'
    : gain ? 'un 10 % más que tu gasto: un superávit pequeño para ganar músculo con poca grasa'
    : adj > 0 ? 'un 5 % más que tu gasto para rendir en los entrenamientos' : 'lo mismo que gastas';
  return { bmr: r50(bmr), maint, kcal, adj, extra, why, protein: Math.round(refKg * perKg / 5) * 5, perKg, sexKnown: !!me.sex };
}
