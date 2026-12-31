// Buscador general: encuentra ejercicios, sesiones y planes, entrenos hechos y apartados de la app.
// No distingue tildes ni mayúsculas y, si nada coincide, prueba con palabras parecidas.
import { EX, EXERCISES } from '../data/exercises.js';
import { MUSCLES, EQUIP, TYPES } from '../data/catalog.js';
import { SESSIONS, CIRCUITS, WEEKLY, MONTHLY } from '../data/routines.js';
import { buildSteps, totalSecs, circuitSession, exercisesOf } from './workout.js';
import { allFormats, KINDS as FMT } from './formats.js';
import { store } from './store.js';
import { TERMS } from './glossary.js';
import { fmtMin, iso, parseISO, today, addDays } from '../util.js';

// Quita tildes y mayúsculas letra a letra: el texto conserva su longitud (hace falta para resaltar)
export const plain = s => [...String(s ?? '')].map(c => (c.normalize('NFD')[0] || c).toLowerCase()[0]).join('');
const EMPTY = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'con', 'para', 'por', 'y', 'a', 'un', 'una', 'mi', 'mis', 'al', 'me', 'que', 'como', 'quiero', 'ver', 'hacer']);
const words = t => t.split(/[^\p{L}\p{N}\/.,]+/u).map(w => w.replace(/^[.,/]+|[.,/]+$/g, '')).filter(Boolean);
export function tokens(q) {
  const w = words(plain(q)), useful = w.filter(x => !EMPTY.has(x));
  return useful.length ? useful : w;
}
// Singular aproximado, para que «sentadillas» encuentre «sentadilla» y «flexión», «flexiones»
const stem = w => w.length > 5 && w.endsWith('es') && /[nrlds]es$/.test(w) ? w.slice(0, -2) : w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w;
const isNum = t => /^\d/.test(t);

// ¿Empieza alguna palabra del texto así? 3: la primera, 2: otra. Dentro de una palabra no cuenta
// («press» no debe encontrar «express»)
function where(text, tok) {
  if (isNum(tok)) return words(text).includes(tok) ? 2 : 0; // «15» no debe encontrar «150»
  const t = stem(tok);
  if (text.startsWith(t)) return 3;
  for (let i = text.indexOf(t); i >= 0; i = text.indexOf(t, i + 1)) if (!/[\p{L}\p{N}]/u.test(text[i - 1])) return 2;
  return 0;
}
// Filtro sencillo para las listas (Biblioteca, Historial): todas las palabras tienen que estar
export const matches = (q, text) => { const p = plain(text); return tokens(q).every(t => where(p, t)); };

// Distancia de edición hasta 1 (o 2 en palabras largas), contando letras cambiadas de sitio
function close(a, b) {
  const max = a.length > 7 ? 2 : 1;
  if (a.length < 4 || Math.abs(a.length - b.length) > max) return false;
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
    }
    p2 = p; p = c;
  }
  return p[b.length] <= max;
}

// Puntos de un resultado: el nombre pesa más que las palabras clave, y estas más que el contenido
function score(it, toks) {
  let s = 0;
  for (const t of toks) {
    const n = where(it.pname, t), k = n ? 0 : where(it.pkw, t), x = n || k ? 0 : where(it.ptext, t);
    if (!n && !k && !x) return 0;
    s += n ? n * 10 : k ? 6 + k * 2 : 1 + x;
  }
  if (it.pname === toks.join(' ')) s += 30;
  return s / toks.length + (it.boost || 0);
}
const near = (it, toks) => toks.every(t => isNum(t) ? where(it.pname + ' ' + it.pkw, t) : where(it.pname + ' ' + it.pkw, t) || words(it.pname + ' ' + it.pkw).some(w => close(stem(t), stem(w))));

// ---------- Qué se puede encontrar ----------

// Como se llaman en el gimnasio algunos ejercicios
const ALIAS = {
  'press-banca': 'banca bench press pecho plano', 'sentadilla-barra': 'squat back squat', sentadilla: 'squat air squat', flexiones: 'push up lagartijas', dominadas: 'pull up chin up',
  'peso-muerto': 'deadlift', 'elevacion-talones': 'gemelos pantorrillas calf raise', plancha: 'plank isometrico', crunch: 'abdominales encogimientos', burpees: 'burpi', 'saltar-comba': 'cuerda', 'jalon-pecho': 'polea alta dorsales lat pulldown',
  'elevaciones-laterales': 'vuelos laterales deltoides lateral raise', 'fondos-paralelas': 'dips', zancada: 'lunge lunges estocadas desplantes', 'zancada-mancuernas': 'lunge lunges estocadas desplantes', 'gemelos-maquina': 'pantorrillas calf raise', contractora: 'pec deck peck deck aperturas mariposa fly',
  'remo-mochila': 'casa espalda libros', 'remo-goma': 'casa banda elastica', 'jalon-goma': 'casa banda elastica puerta dominada', 'aperturas-goma': 'casa banda elastica band pull apart postura', 'remo-mesa': 'casa remo invertido dominada australiana', 'remo-trx': 'casa suspension cintas',
  'curl-mochila': 'casa libros', 'curl-goma': 'casa banda elastica', 'curl-toalla': 'casa', 'flexiones-pies-alto': 'casa declinadas push up sofa', 'flexiones-manos-alto': 'casa inclinadas push up sofa', 'flexiones-mochila': 'casa lastradas push up', 'press-goma': 'casa banda elastica militar',
  'laterales-garrafas': 'casa agua vuelos', 'sentadilla-mochila': 'casa squat libros', 'sentadilla-silla': 'casa pistol squat una pierna', 'curl-femoral-toalla': 'casa slider deslizante', 'paso-lateral-banda': 'casa abductores monster walk', 'puente-minibanda': 'casa glute bridge abductores',
  'gemelo-escalon': 'casa escalera pantorrilla', 'plancha-lateral': 'casa side plank oblicuos', 'rueda-abdominal': 'casa ab wheel', 'plancha-fitball': 'casa pelota suiza', 'paseo-garrafas': 'casa farmer walk granjero agarre',
};
const MUSCLE_ALIAS = { piernas: 'pierna cuadriceps muslo', gluteos: 'culo gluteo pierna', isquios: 'femoral isquios pierna', gemelos: 'pantorrilla pierna', espalda: 'dorsal dorsales', lumbares: 'espalda baja', hombros: 'deltoides', biceps: 'brazo brazos', triceps: 'brazo brazos', core: 'abdominales abdomen abs barriga', cardio: 'cardio resistencia' };

// Apartados y ajustes: ruta, y si hace falta, el punto de la página al que ir (selector o título)
export const SECTIONS = [
  ['Entrenar', [
    ['entrenar', 'Entrenar', 'La sesión de hoy y todas las formas de entrenar', 'play', 'empezar entreno rutina hoy'],
    ['libre', 'Entreno libre', 'Apunta series, reps y kilos a tu aire', 'dumbbell', 'registro anotar series por mi cuenta'],
    ['cardio', 'Cardio', 'Tiempo, distancia y ritmo', 'heart', 'correr carrera bici remo nadar caminar eliptica patinar senderismo kilometros cronometro cinta'],
    ['intervalos', 'Cardio por intervalos', '6 × 400 m, 8 × 1 min… con pitidos', 'timer', 'series carrera correr hiit cambios de ritmo cinta bici remo fartlek'],
    ['casa', 'En casa', 'Entrenos rápidos y sesiones con lo que tengas', 'bolt', 'casa hogar sin gimnasio rapido 10 20 30 minutos sin saltos vecinos'],
    ['casa', 'Mi material de casa', 'Qué tienes y cuánto pesa', 'dumbbell', 'mancuernas gomas mochila garrafas silla equipo peso', '#c-mat'],
    ['formatos', 'Formatos', 'EMOM, AMRAP y Tabata con récord', 'bolt', 'emom amrap tabata contra el reloj crossfit'],
    ['descanso', 'Temporizador de descanso', 'Cuenta atrás con aviso', 'timer', 'cronometro pausa sonido pitido segundos'],
    ['discos', 'Calculadora de discos', 'Qué poner en cada lado de la barra', 'disc', 'pesas placas barra kilos cargar mi gimnasio'],
    ['entrenar', 'Modo gimnasio', 'Pantalla oscura y botones grandes', 'moon', 'pantalla encendida ajuste', '.gympick'],
    ['tests', 'Tests de forma', 'Flexiones, plancha y sentadillas cada 4 semanas', 'gauge', 'prueba medir maximas'],
  ]],
  ['Planificar', [
    ['objetivo', 'Mi objetivo', 'Tu plan personal, con días de descanso y fases', 'target', 'plan perder grasa adelgazar ganar musculo fuerza meta calorias dieta alimentacion'],
    ['semana', 'Organiza tu semana', 'Cambia sesiones de día', 'cal', 'mover sesion calendario dias'],
    ['pausa', 'Pausa', 'Parar unos días sin perder la racha ni el plan', 'pause', 'vacaciones viaje enfermo enfermedad lesion descanso parar gripe'],
    ['sesiones', 'Sesiones diarias', 'Entrenamientos completos de un día', 'list', 'rutinas rutina entrenamientos'],
    ['circuitos', 'Circuitos', 'Ejercicios encadenados por tiempo', 'circuit', 'rutinas hiit vueltas'],
    ['semanal', 'Plan semanal', 'Qué sesión toca cada día', 'cal', 'rutina semana plan'],
    ['mensual', 'Programa mensual', 'Cuatro semanas con progresión', 'cal', 'rutina mes plan'],
    ['crear', 'Crear una rutina', 'Tus propias sesiones y circuitos, y compartirlos', 'plus', 'nueva editar compartir qr enlace biserie superserie personalizada'],
    ['ejercicios', 'Biblioteca de ejercicios', 'Todos los ejercicios, por tipo, músculo y material', 'grid', 'lista animaciones favoritos'],
  ]],
  ['Progreso', [
    ['progreso', 'Progreso', 'Gráficas, constancia y récords', 'trend', 'evolucion estadisticas graficas resumen racha'],
    ['historial', 'Historial', 'Todos tus entrenos: corregir, borrar o añadir', 'list', 'entrenos pasados editar corregir borrar anteriores'],
    ['comparar', 'Comparar dos entrenos', 'Serie a serie: qué ha subido y qué ha bajado', 'swap', 'diferencia mejor peor mes pasado'],
    ['historial=nuevo', 'Añadir un entreno que ya hice', 'Apunta uno que hiciste sin el móvil', 'plus', 'olvidado registrar a mano pasado'],
    ['metas', 'Metas', 'Un peso o unas repeticiones para una fecha', 'target', 'objetivo ejercicio 100 kg marca'],
    ['series', 'Series de la semana', 'Cuántas te faltan por músculo', 'layers', 'volumen musculos completar'],
    ['ano', 'Tu año en Forja', 'El resumen de todo el año', 'star', 'anual wrapped resumen'],
    ['resumen', 'Resumen del mes', 'Días, kilos y récords del mes', 'cal', 'mensual reto'],
    ['logros', 'Logros', 'Medallas, nivel y reto del mes', 'star', 'medallas trofeos premios experiencia'],
    ['progreso', 'Récords personales', 'Tu mejor marca en cada ejercicio', 'trend', 'rm 1rm maximo marcas mejores pr', '#pr-rec'],
    ['progreso', 'Mapa del cuerpo', 'Qué músculos has trabajado y cuáles descansan', 'user', 'musculos recuperacion silueta', '#pr-mapa'],
    ['progreso', 'Estancamientos', 'Ejercicios en los que no avanzas', 'gauge', 'atascado no subo', '#estanc'],
  ]],
  ['Yo y ajustes', [
    ['perfil', 'Datos personales', 'Nombre, nacimiento, altura y sexo', 'user', 'perfil edad altura nombre ajustes', '#pf-datos'],
    ['perfil', 'Registrar medidas', 'Peso, grasa, músculo y perímetros', 'scale', 'peso corporal grasa masa muscular cintura perimetro bascula', '#pf-medidas'],
    ['fotos', 'Fotos de progreso', 'Compara el antes y el después', 'image', 'foto camara antes despues'],
    ['molestias', 'Molestias', 'Evita los ejercicios que cargan una zona', 'alert', 'dolor lesion hombro rodilla espalda lumbar codo muneca tobillo cadera duele'],
    ['inicio', 'Proteína y agua', 'Lo que llevas hoy', 'heart', 'comida beber nutricion hidratacion dieta', '#intake'],
    ['perfil', 'Apariencia', 'Modo claro, oscuro o automático', 'moon', 'modo oscuro claro tema color noche ajustes', '#pf-aspecto'],
    ['perfil', 'Copia de seguridad', 'Guarda o restaura todos tus datos', 'shield', 'exportar importar backup guardar restaurar datos cambiar movil ajustes', '#copia'],
    ['glosario', 'Glosario', 'Qué significan RPE, 1RM, descarga…', 'list', 'diccionario palabras significado que es ayuda dudas terminos'],
    ['perfil', 'Ejercicios cambiados', 'Los que sustituiste para siempre', 'swap', 'sustituir alternativa deshacer', '#pf-cambiados'],
    ['perfil', 'Qué ves en Hoy', 'Elige qué tarjetas se quedan siempre abiertas', 'sliders', 'inicio personalizar ocultar mostrar esconder tarjetas avisos simplificar ajustes', '#pf-hoy'],
  ]],
];

const make = (o, name, kw = '', text = '') => ({ ...o, name, pname: plain(name), pkw: plain(kw), ptext: plain(text) });
const names = ids => ids.map(id => EX[id]?.name || '').join(' · ');
const typeName = id => TYPES.find(t => t.id === id)?.name || '';
const kg = n => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });

// Un solo formateador para todos: crear uno por entreno tarda mucho con historiales largos
const LONG = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
// Entreno del historial: se encuentra por nombre, por ejercicio y por fecha («martes», «diciembre», «15/12»)
function pastItem(h, i, t0, y0) {
  const d = parseISO(h.date);
  const ids = [...new Set((h.log || []).map(s => s.ex))].filter(id => EX[id]);
  const when = `${LONG.format(d)} ${d.getDate()}/${d.getMonth() + 1} ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}${h.date === t0 ? ' hoy' : h.date === y0 ? ' ayer' : ''}`;
  return make({ kind: 'past', i, h, ids }, h.name, when + (h.cardio ? ' cardio' : '') + (h.note ? ' nota' : ''), `${names(ids)} ${h.note || ''}`);
}

export function buildIndex() {
  const st = store.get(), t0 = iso(today()), y0 = iso(addDays(today(), -1)), out = { sec: [], ex: [], ses: [], past: [], term: TERMS.map(t => make({ kind: 'term', id: t.id, sub: t.short }, t.name, t.alias, t.short)) };
  for (const [group, list] of SECTIONS) for (const [route, name, sub, icon, kw, at] of list) out.sec.push(make({ kind: 'sec', group, route, sub, icon, at }, name, kw, sub));
  for (const e of EXERCISES) {
    const note = st.notes?.[e.id]?.text || '';
    out.ex.push(make({ kind: 'ex', id: e.id, note, sub: `${typeName(e.type)} · ${e.primary.map(m => MUSCLES[m]).join(', ')}` }, e.name,
      [ALIAS[e.id], typeName(e.type), ...e.primary.map(m => `${MUSCLES[m]} ${MUSCLE_ALIAS[m] || ''}`), ...e.equip.map(x => EQUIP[x]), e.equip.includes('corporal') ? 'sin material en casa' : ''].join(' '),
      `${e.secondary.map(m => MUSCLES[m]).join(' ')} ${note}`));
  }
  const mins = s => fmtMin(totalSecs(buildSteps(s)));
  for (const s of SESSIONS) { const ids = exercisesOf(s); out.ses.push(make({ kind: 'ses', what: 'Sesión', route: 'sesiones', at: `[data-start="${s.id}"]`, icon: 'dumbbell', ids, meta: `${s.focus} · ${mins(s)}` }, s.name, `sesion rutina ${s.focus} ${s.custom ? 'mia propia' : ''}`, names(ids))); }
  for (const c of CIRCUITS) out.ses.push(make({ kind: 'ses', what: 'Circuito', route: 'circuitos', at: `[data-start="${c.id}"]`, icon: 'circuit', ids: c.items, meta: `${c.rounds} vueltas · ${mins(circuitSession(c))}` }, c.name, `circuito rutina ${c.custom ? 'mio propio' : ''}`, names(c.items)));
  for (const f of allFormats()) out.ses.push(make({ kind: 'ses', what: FMT[f.kind].name, route: 'formatos', at: `[data-start="${f.id}"]`, icon: 'bolt', ids: f.items.map(i => i.ex), meta: `${f.kind === 'tabata' ? 4 : f.mins} min` }, f.name, `formato ${FMT[f.kind].name} ${FMT[f.kind].full}`, names(f.items.map(i => i.ex))));
  for (const w of WEEKLY) out.ses.push(make({ kind: 'ses', what: 'Plan semanal', route: 'semanal', week: w.id, icon: 'cal', ids: [], meta: `${w.days.filter(Boolean).length} sesiones` }, w.name, 'plan semanal semana rutina', w.desc));
  for (const m of MONTHLY) out.ses.push(make({ kind: 'ses', what: 'Programa mensual', route: 'mensual', month: m.id, icon: 'cal', ids: [], meta: '4 semanas' }, m.name, 'programa mensual mes rutina', m.desc));
  out.past = st.history.map((h, i) => pastItem(h, i, t0, y0));
  return out;
}

// Devuelve los resultados por grupos, del que mejor coincide al que menos, y si son aproximados
export function search(index, q) {
  const toks = tokens(q); if (!toks.length) return null;
  const run = f => Object.entries(index).map(([id, list]) => {
    const hits = list.map((it, i) => ({ it, i, s: f(it, id) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s || a.i - b.i);
    return { id, hits: hits.map(x => x.it), top: hits[0]?.s || 0 };
  }).filter(g => g.hits.length).sort((a, b) => b.top - a.top);
  // Los entrenos hechos van siempre del más reciente al más antiguo
  let groups = run((it, id) => { const s = score(it, toks); return id === 'past' && s ? 5 : s; }), fuzzy = false;
  if (!groups.length) { fuzzy = true; groups = run((it, id) => id !== 'past' && near(it, toks) ? 1 : 0); }
  return { groups, toks, fuzzy, total: groups.reduce((n, g) => n + g.hits.length, 0) };
}

// Por qué ha salido: el ejercicio de una sesión o de un entreno que coincide con lo buscado
export function reason(it, toks) {
  if (it.kind === 'ex') return it.note && toks.every(t => !where(it.pname, t) && !where(it.pkw, t) && where(plain(it.note), t)) ? `Tu nota: ${it.note}` : '';
  if (it.kind === 'past' && it.h.note && toks.every(t => !where(it.pname, t)) && toks.some(t => where(plain(it.h.note), t) && !it.ids.some(x => where(plain(EX[x].name), t)))) return `«${it.h.note}»`;
  if (!it.ids?.length || toks.every(t => where(it.pname, t))) return '';
  const id = it.ids.find(x => toks.some(t => !isNum(t) && !where(it.pname, t) && !where(it.pkw, t) && where(plain(EX[x].name), t)));
  if (!id) return '';
  if (it.kind !== 'past') return `Incluye ${EX[id].name}`;
  const sets = it.h.log.filter(s => s.ex === id), top = Math.max(0, ...sets.map(s => s.kg || 0)), n = sets.filter(s => !s.mini).length;
  return `${EX[id].name}: ${n} ${n === 1 ? 'serie' : 'series'}${top ? `, hasta ${kg(top)} kg` : ''}`;
}

// Trozos del nombre que coinciden, para resaltarlos: [[texto, coincide], …]
export function parts(name, toks) {
  const p = plain(name), on = new Array(p.length).fill(false);
  for (const tok of toks) {
    const t = isNum(tok) ? tok : stem(tok);
    for (let i = p.indexOf(t); i >= 0; i = p.indexOf(t, i + 1)) if (!/[\p{L}\p{N}]/u.test(p[i - 1] || ' ')) { on.fill(true, i, i + (p.startsWith(tok, i) ? tok.length : t.length)); break; }
  }
  const out = [];
  [...name].forEach((c, i) => { const l = out.at(-1); if (l && l[1] === on[i]) l[0] += c; else out.push([c, on[i]]); });
  return out;
}

// ---------- Búsquedas recientes ----------
export const recent = () => store.get().searches || [];
export function remember(q) {
  q = q.trim(); if (q.length < 2) return;
  store.set({ searches: [q, ...recent().filter(x => plain(x) !== plain(q))].slice(0, 6) });
}
export const forget = () => store.set({ searches: [] });
