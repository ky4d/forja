// Logros: se calculan a partir del historial y de los datos guardados, así que
// también cuentan los entrenamientos anteriores a esta función. Cada logro tiene
// hasta tres grados (bronce, plata y oro); una vez conseguido, no se pierde
// (store.ach guarda el mejor grado y la fecha en que se consiguió).
import { EX, EXERCISES } from '../data/exercises.js';
import { store } from './store.js';
import { daysOf, planStart, planEnd, plannedBetween } from './planner.js';
import { adherence } from './adapt.js';
import { series } from './profile.js';
import { e1rm, isWeighted } from './stats.js';
import { pausedWeek } from './pause.js';
import { iso, parseISO, today, addDays, mondayOf, dayIndex } from '../util.js';

export const CATS = [
  { id: 'constancia', name: 'Constancia' },
  { id: 'fuerza', name: 'Fuerza' },
  { id: 'volumen', name: 'Volumen' },
  { id: 'objetivo', name: 'Objetivo' },
  { id: 'exploracion', name: 'Exploración' },
  { id: 'cuerpo', name: 'Cuerpo' },
  { id: 'secreto', name: 'Secretos' },
];
export const TIERS = ['Bronce', 'Plata', 'Oro'];
const XP_TIER = [50, 100, 200], XP_SINGLE = 100, XP_SECRET = 150;
export const XP_SESSION = 20, XP_SET = 1;

const nf = n => Math.round(n * 10) / 10;
const fmtN = n => nf(n).toLocaleString('es-ES');
const kgT = n => n >= 1000 ? fmtN(n / 1000) + ' t' : fmtN(n) + ' kg';
const LEGS = new Set(['piernas', 'gluteos', 'isquios', 'gemelos']);
const monthKey = d => d.slice(0, 7);

// --- Datos derivados, calculados una sola vez --------------------------------
function context(st = store.get(), now = today()) {
  const hist = [...(st.history || [])].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const sets = hist.flatMap(h => (h.log || []).filter(s => EX[s.ex]).map(s => ({ ...s, date: h.date })));
  const dates = [...new Set(hist.map(h => h.date))];
  const perWeek = {}, perMonth = {};
  for (const d of dates) { const w = iso(mondayOf(parseISO(d))); perWeek[w] = (perWeek[w] || 0) + 1; }
  for (const d of dates) perMonth[monthKey(d)] = (perMonth[monthKey(d)] || 0) + 1;

  // Récords: cada vez que una sesión mejora la mejor marca anterior de un ejercicio
  const best = {}, top = {};
  let prs = 0;
  for (const h of hist) {
    const day = {};
    for (const s of h.log || []) {
      if (!EX[s.ex]) continue;
      const v = isWeighted(s.ex) ? (s.kg && s.reps ? e1rm(s.kg, s.reps) : null) : s.secs ?? s.reps ?? null;
      if (v != null) day[s.ex] = Math.max(day[s.ex] ?? -Infinity, v);
      if (s.reps) top['reps:' + s.ex] = Math.max(top['reps:' + s.ex] || 0, s.reps);
      if (s.secs) top['secs:' + s.ex] = Math.max(top['secs:' + s.ex] || 0, s.secs);
    }
    for (const [id, v] of Object.entries(day)) {
      if (best[id] != null && v > best[id] + 1e-9) prs++;
      best[id] = Math.max(best[id] ?? -Infinity, v);
    }
  }
  const sessVol = hist.map(h => (h.log || []).reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0));
  let gap = 0;
  for (let i = 1; i < dates.length; i++) gap = Math.max(gap, Math.round((parseISO(dates[i]) - parseISO(dates[i - 1])) / 864e5));

  return {
    st, now, hist, sets, dates, perWeek, perMonth, best, top, prs, gap,
    volume: sessVol.reduce((a, b) => a + b, 0), maxSessVol: Math.max(0, ...sessVol),
    reps: sets.reduce((t, s) => t + (s.reps || 0), 0),
    secs: hist.reduce((t, h) => t + (h.secs || 0), 0),
    nsets: hist.reduce((t, h) => t + (h.sets || 0), 0),
    exs: new Set(sets.map(s => s.ex)),
    days: st.goal ? daysOf(st.goal) : 3,
  };
}

function bestStreak(perWeek) {
  const ws = Object.keys(perWeek).sort();
  if (!ws.length) return 0;
  let best = 0, run = 0;
  for (let w = parseISO(ws[0]); w <= today(); w = addDays(w, 7)) { run = perWeek[iso(w)] ? run + 1 : pausedWeek(w) ? run : 0; best = Math.max(best, run); }
  return best;
}

// --- Reto del mes ------------------------------------------------------------
// Cambia cada mes y se ajusta a los días que entrenas por semana.
const CHALLENGES = [
  { id: 'dias', name: t => `Entrena ${t} días este mes`, target: c => c.days * 4, unit: 'días', of: m => m.dates.size },
  { id: 'minutos', name: t => `Suma ${t} minutos de entrenamiento`, target: c => c.days * 4 * 40, unit: 'min', of: m => Math.round(m.secs / 60) },
  { id: 'series', name: t => `Completa ${t} series`, target: c => c.days * 4 * 14, unit: 'series', of: m => m.sets },
  { id: 'variedad', name: t => `Haz ${t} ejercicios distintos`, target: () => 12, unit: 'ejercicios', of: m => m.exs.size },
  { id: 'semanas', name: t => `Entrena 3 días o más en ${t} semanas`, target: () => 3, unit: 'semanas', of: m => m.strongWeeks },
  { id: 'piernas', name: t => `Haz ${t} series de piernas y glúteos`, target: c => c.days * 4 * 4, unit: 'series', of: m => m.legs },
];
function monthData(c, key) {
  const hs = c.hist.filter(h => monthKey(h.date) === key);
  const m = { dates: new Set(hs.map(h => h.date)), secs: 0, sets: 0, exs: new Set(), legs: 0, strongWeeks: 0 };
  const wk = {};
  for (const h of hs) {
    m.secs += h.secs || 0; m.sets += h.sets || 0;
    for (const s of h.log || []) {
      if (!EX[s.ex]) continue;
      m.exs.add(s.ex);
      if (EX[s.ex].primary.some(p => LEGS.has(p))) m.legs++;
    }
  }
  for (const d of m.dates) { const w = iso(mondayOf(parseISO(d))); wk[w] = (wk[w] || 0) + 1; }
  m.strongWeeks = Object.values(wk).filter(n => n >= 3).length;
  return m;
}
const challengeFor = key => { const [y, mo] = key.split('-').map(Number); return CHALLENGES[(y * 12 + mo) % CHALLENGES.length]; };
export function monthChallenge(key = iso(today()).slice(0, 7), c = context()) {
  const ch = challengeFor(key), target = ch.target(c), value = ch.of(monthData(c, key));
  const [y, mo] = key.split('-').map(Number), end = new Date(y, mo, 0);
  return { key, id: ch.id, name: ch.name(target), unit: ch.unit, target, value: Math.min(value, target), done: value >= target, daysLeft: Math.max(0, Math.round((end - today()) / 864e5)) };
}
function pastChallenges(c) {
  if (!c.dates.length) return [];
  const out = [], cur = iso(c.now).slice(0, 7);
  let [y, m] = c.dates[0].slice(0, 7).split('-').map(Number);
  for (let k = c.dates[0].slice(0, 7); k <= cur; m === 12 ? (y++, m = 1) : m++, k = `${y}-${String(m).padStart(2, '0')}`) out.push(monthChallenge(k, c));
  return out;
}

// --- Objetivo ------------------------------------------------------------------
function planWeeks(c) {
  return c._pw ??= planWeeksOf(c);
}
function planWeeksOf(c) {
  const p = c.st.goal;
  if (!p?.start) return { perfect: 0, finished: 0 };
  const s = mondayOf(planStart(p)), end = planEnd(p);
  let perfect = 0;
  for (let from = s; from <= end; from = addDays(from, 7)) {
    const to = addDays(from, 6);
    if (to >= c.now) break;
    const a = adherence(p, c.hist, from, to);
    if (a.planned && a.hit >= a.planned) perfect++;
  }
  const finished = end < c.now && (adherence(p, c.hist, planStart(p), end).pct ?? 0) >= .75 ? 1 : 0;
  return { perfect, finished };
}
function kgProgress(c) {
  const p = c.st.goal;
  if (!p?.targetKg || !p?.currentKg || p.targetKg === p.currentKg) return 0;
  const after = series('peso', c.st).filter(b => b.date >= (p.created || p.start));
  if (!after.length) return 0;
  const bestKg = p.targetKg < p.currentKg ? Math.min(...after.map(b => b.v)) : Math.max(...after.map(b => b.v));
  return Math.max(0, Math.min(100, Math.round((bestKg - p.currentKg) / (p.targetKg - p.currentKg) * 100)));
}

// --- Cuerpo --------------------------------------------------------------------
function measureDays(st) {
  const d = new Set((st.bodyWeight || []).map(b => b.date));
  for (const list of Object.values(st.measures || {})) for (const e of list) d.add(e.date);
  return d.size;
}
function change(st, id, dir) {
  const s = series(id, st);
  if (s.length < 2) return 0;
  const first = s[0].v, rest = s.slice(1).map(e => e.v);
  return Math.max(0, nf(dir < 0 ? first - Math.min(...rest) : Math.max(...rest) - first));
}

// --- Catálogo de logros ----------------------------------------------------------
// tiers: valores para bronce, plata y oro (uno solo = logro único).
// hint: pista que se ve mientras un logro secreto está bloqueado.
const lift = (id, name, tiers) => ({ id: '1rm-' + id, cat: 'fuerza', icon: 'pesa', name, tiers, unit: 'kg',
  desc: t => `${EX[id].name}: llega a ${t} kg de 1RM estimado`, value: c => Math.round(c.best[id] || 0), fmt: v => fmtN(v) + ' kg' });
const repsIn = (id, name, tiers) => ({ id: 'reps-' + id, cat: 'fuerza', icon: 'rayo', name, tiers,
  desc: t => `${t} ${EX[id].name.toLowerCase()} seguidas en una serie`, value: c => c.top['reps:' + id] || 0, fmt: v => v + ' reps' });

export const ACHIEVEMENTS = [
  // Constancia
  { id: 'primer-paso', cat: 'constancia', icon: 'bandera', name: 'Primer paso', tiers: [1], desc: () => 'Completa tu primer entrenamiento', value: c => c.hist.length },
  { id: 'sesiones', cat: 'constancia', icon: 'calendario', name: 'Sin faltar', tiers: [10, 50, 150], desc: t => `Completa ${t} entrenamientos`, value: c => c.hist.length },
  { id: 'racha', cat: 'constancia', icon: 'llama', name: 'Racha', tiers: [4, 12, 26], desc: t => `Entrena ${t} semanas seguidas`, value: c => bestStreak(c.perWeek), fmt: v => v + ' sem.' },
  { id: 'semanas-fuertes', cat: 'constancia', icon: 'calendario', name: 'Semanas completas', tiers: [4, 12, 30], desc: t => `Entrena 3 días o más en ${t} semanas`, value: c => Object.values(c.perWeek).filter(n => n >= 3).length, fmt: v => v + ' sem.' },
  { id: 'meses', cat: 'constancia', icon: 'llama', name: 'Mes de hierro', tiers: [1, 3, 6], desc: t => t === 1 ? 'Entrena 12 días o más en un mismo mes' : `Entrena 12 días o más en ${t} meses distintos`, value: c => Object.values(c.perMonth).filter(n => n >= 12).length, fmt: v => v + (v === 1 ? ' mes' : ' meses') },
  { id: 'horas', cat: 'constancia', icon: 'reloj', name: 'Horas de vuelo', tiers: [10, 50, 150], desc: t => `Acumula ${t} horas entrenando`, value: c => Math.floor(c.secs / 3600), fmt: v => v + ' h' },
  { id: 'retos', cat: 'constancia', icon: 'estrella', name: 'Retos superados', tiers: [1, 6, 12], desc: t => t === 1 ? 'Supera un reto del mes' : `Supera ${t} retos del mes`, value: c => pastChallenges(c).filter(m => m.done).length },
  // Fuerza
  { id: 'records', cat: 'fuerza', icon: 'trofeo', name: 'Rompe-récords', tiers: [5, 25, 75], desc: t => `Bate ${t} récords personales`, value: c => c.prs },
  lift('press-banca', 'Club de la banca', [60, 80, 100]),
  lift('sentadilla-barra', 'Piernas de acero', [80, 110, 140]),
  lift('peso-muerto', 'Del suelo', [100, 140, 180]),
  repsIn('dominadas', 'Por encima de la barra', [5, 10, 15]),
  repsIn('flexiones', 'Brazos de muelle', [20, 35, 50]),
  { id: 'plancha', cat: 'fuerza', icon: 'reloj', name: 'Tabla', tiers: [60, 120, 180], desc: t => `Aguanta ${t} s de plancha seguidos`, value: c => c.top['secs:plancha'] || 0, fmt: v => v + ' s' },
  // Volumen
  { id: 'tonelaje', cat: 'volumen', icon: 'pila', name: 'Toneladas', tiers: [10000, 100000, 500000], desc: t => `Levanta ${kgT(t)} en total`, value: c => Math.round(c.volume), fmt: kgT },
  { id: 'sesion-pesada', cat: 'volumen', icon: 'pila', name: 'Día pesado', tiers: [2000, 5000, 8000], desc: t => `Levanta ${kgT(t)} en una sola sesión`, value: c => Math.round(c.maxSessVol), fmt: kgT },
  { id: 'series', cat: 'volumen', icon: 'barras', name: 'Serie tras serie', tiers: [100, 500, 2000], desc: t => `Completa ${fmtN(t)} series`, value: c => c.nsets },
  { id: 'reps', cat: 'volumen', icon: 'barras', name: 'Repeticiones', tiers: [1000, 10000, 50000], desc: t => `Suma ${fmtN(t)} repeticiones`, value: c => c.reps, fmt: fmtN },
  // Objetivo
  { id: 'plan', cat: 'objetivo', icon: 'diana', name: 'Con rumbo', tiers: [1], desc: () => 'Crea tu plan en Mi objetivo', value: c => c.st.goal ? 1 : 0 },
  { id: 'semana-plan', cat: 'objetivo', icon: 'diana', name: 'Semana redonda', tiers: [1, 4, 8], desc: t => t === 1 ? 'Cumple todas las sesiones de una semana de tu plan' : `Cumple todas las sesiones de ${t} semanas de tu plan`, value: c => planWeeks(c).perfect, fmt: v => v + ' sem.' },
  { id: 'peso-meta', cat: 'objetivo', icon: 'bascula', name: 'Rumbo a tu peso', tiers: [25, 50, 100], desc: t => t === 100 ? 'Llega a tu peso objetivo' : `Recorre el ${t} % del camino a tu peso objetivo`, value: kgProgress, fmt: v => v + ' %' },
  { id: 'plan-cumplido', cat: 'objetivo', icon: 'trofeo', name: 'Misión cumplida', tiers: [1], desc: () => 'Termina tu plan habiendo hecho al menos 3 de cada 4 sesiones', value: c => planWeeks(c).finished },
  // Exploración
  { id: 'ejercicios', cat: 'exploracion', icon: 'brujula', name: 'Curiosidad', tiers: [10, 25, 45], desc: t => `Prueba ${t} ejercicios distintos (hay ${EXERCISES.length})`, value: c => c.exs.size },
  { id: 'musculos', cat: 'exploracion', icon: 'cuerpo', name: 'De pies a cabeza', tiers: [6, 9, 12], desc: t => `Trabaja ${t} grupos musculares distintos`, value: c => new Set([...c.exs].flatMap(id => EX[id].primary)).size },
  { id: 'tipos', cat: 'exploracion', icon: 'brujula', name: 'Todoterreno', tiers: [2, 3, 4], desc: t => t === 4 ? 'Haz fuerza, cardio, core y movilidad' : `Haz ejercicios de ${t} tipos distintos`, value: c => new Set([...c.exs].map(id => EX[id].type)).size },
  { id: 'circuitos', cat: 'exploracion', icon: 'rayo', name: 'Circuitero', tiers: [1, 3, 5], desc: t => t === 1 ? 'Completa un circuito' : `Completa ${t} circuitos distintos`, value: c => new Set(c.hist.filter(h => h.id?.startsWith('circuito:')).map(h => h.id)).size },
  { id: 'libre', cat: 'exploracion', icon: 'lapiz', name: 'A mi aire', tiers: [1, 10, 30], desc: t => t === 1 ? 'Termina un entreno libre' : `Termina ${t} entrenos libres`, value: c => c.hist.filter(h => h.id === 'libre').length },
  { id: 'creador', cat: 'exploracion', icon: 'lapiz', name: 'Diseñador', tiers: [1, 3, 6], desc: t => t === 1 ? 'Crea tu propia sesión o circuito' : `Crea ${t} sesiones o circuitos propios`, value: c => (c.st.mySessions?.length || 0) + (c.st.myCircuits?.length || 0) },
  { id: 'copia', cat: 'exploracion', icon: 'escudo', name: 'A salvo', tiers: [1], desc: () => 'Guarda una copia de seguridad de tus datos', value: c => c.st.lastBackup ? 1 : 0 },
  // Cuerpo
  { id: 'bitacora', cat: 'cuerpo', icon: 'regla', name: 'Bitácora', tiers: [1, 10, 30], desc: t => t === 1 ? 'Anota tu peso o tus medidas' : `Anota tus medidas en ${t} días distintos`, value: c => measureDays(c.st), fmt: v => v + (v === 1 ? ' día' : ' días') },
  { id: 'cintura', cat: 'cuerpo', icon: 'regla', name: 'Cintura de avispa', tiers: [2, 5, 10], desc: t => `Reduce ${t} cm de cintura desde tu primera medida`, value: c => change(c.st, 'cintura', -1), fmt: v => fmtN(v) + ' cm' },
  { id: 'masa', cat: 'cuerpo', icon: 'cuerpo', name: 'Construyendo', tiers: [1, 2, 4], desc: t => `Gana ${t} kg de masa muscular desde tu primera medida`, value: c => change(c.st, 'musculo', 1), fmt: v => fmtN(v) + ' kg' },
  { id: 'fotos', cat: 'cuerpo', icon: 'camara', name: 'Antes y después', tiers: [1, 5, 12], desc: t => t === 1 ? 'Hazte una foto de progreso' : `Hazte fotos de progreso en ${t} días distintos`, value: c => new Set((c.st.photos || []).map(p => p.date)).size, fmt: v => v + (v === 1 ? ' día' : ' días') },
  { id: 'brazo', cat: 'cuerpo', icon: 'pesa', name: 'Manga corta', tiers: [1, 2, 3], desc: t => `Gana ${t} cm de brazo desde tu primera medida`, value: c => change(c.st, 'brazo', 1), fmt: v => fmtN(v) + ' cm' },
  // Secretos
  { id: 'doblete', cat: 'secreto', secret: true, icon: 'rayo', name: 'Doblete', tiers: [1], hint: 'Un día, dos veces…', desc: () => 'Completa dos entrenamientos el mismo día', value: c => c.hist.length - c.dates.length > 0 ? 1 : 0 },
  { id: 'regreso', cat: 'secreto', secret: true, icon: 'bandera', name: 'Vuelta a la carga', tiers: [1], hint: 'Todo el mundo para alguna vez. Lo importante es…', desc: () => 'Vuelve a entrenar tras 3 semanas o más sin hacerlo', value: c => c.gap >= 21 ? 1 : 0 },
  { id: 'maraton', cat: 'secreto', secret: true, icon: 'reloj', name: 'Maratón', tiers: [1], hint: 'Hoy no hay prisa.', desc: () => 'Entrena 90 minutos o más en una sola sesión', value: c => c.hist.some(h => h.secs >= 5400) ? 1 : 0 },
  { id: 'semana-hierro', cat: 'secreto', secret: true, icon: 'llama', name: 'Semana de hierro', tiers: [1], hint: 'De lunes a domingo.', desc: () => 'Entrena los 7 días de una misma semana', value: c => Object.values(c.perWeek).some(n => n >= 7) ? 1 : 0 },
  { id: 'a-tope', cat: 'secreto', secret: true, icon: 'llama', name: 'A tope', tiers: [1], hint: 'Cuando te preguntan cómo te ha ido…', desc: () => 'Valora 5 sesiones como «Muy duro»', value: c => c.hist.filter(h => h.rpe === 3).length >= 5 ? 1 : 0 },
  { id: 'ano-nuevo', cat: 'secreto', secret: true, icon: 'estrella', name: 'Año nuevo, yo nuevo', tiers: [1], hint: 'Hay fechas que invitan a empezar.', desc: () => 'Entrena un 1 de enero', value: c => c.dates.some(d => d.endsWith('-01-01')) ? 1 : 0 },
  { id: 'finde', cat: 'secreto', secret: true, icon: 'calendario', name: 'Ni el fin de semana', tiers: [1], hint: 'Sábado y domingo también cuentan.', desc: () => 'Entrena sábado y domingo del mismo fin de semana', value: c => c.dates.some(d => dayIndex(parseISO(d)) === 5 && c.dates.includes(iso(addDays(parseISO(d), 1)))) ? 1 : 0 },
  { id: 'a-medida', cat: 'secreto', secret: true, icon: 'lapiz', name: 'A medida', tiers: [1], hint: 'No todos los ejercicios son para todo el mundo.', desc: () => 'Cambia un ejercicio para siempre por otro que te va mejor', value: c => Object.keys(c.st.swaps || {}).length ? 1 : 0 },
  { id: 'aniversario', cat: 'secreto', secret: true, icon: 'trofeo', name: 'Un año forjando', tiers: [1], hint: 'Vuelve dentro de un tiempo.', desc: () => 'Sigue entrenando un año después de tu primer entrenamiento', value: c => c.dates.length && c.dates[0] <= iso(addDays(c.now, -365)) && c.dates.at(-1) >= iso(addDays(c.now, -30)) ? 1 : 0 },
];
export const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));

const xpOf = (a, tier) => a.tiers.length === 1 ? (a.secret ? XP_SECRET : XP_SINGLE) : XP_TIER.slice(0, tier).reduce((s, x) => s + x, 0);
export const tierName = (a, t) => a.tiers.length === 1 ? 'Conseguido' : TIERS[t - 1];
// Grado visual de la medalla (1 bronce, 2 plata, 3 oro); los logros únicos son de oro
export const medalOf = (a, t) => !t ? 0 : a.tiers.length === 1 ? 3 : t;

// --- Niveles -------------------------------------------------------------------
// Para pasar del nivel n al n+1 hacen falta 100·n puntos de experiencia.
const TITLES = [[1, 'Novato'], [3, 'Aprendiz'], [5, 'Constante'], [8, 'Atleta'], [11, 'Veterano'], [15, 'Élite'], [20, 'Leyenda']];
const xpFor = n => 50 * n * (n - 1);
export function levelOf(xp) {
  const n = Math.max(1, Math.floor((1 + Math.sqrt(1 + 8 * xp / 100)) / 2));
  return { n, title: TITLES.filter(([l]) => n >= l).at(-1)[1], xp, from: xpFor(n), to: xpFor(n + 1) };
}

// --- Evaluación ------------------------------------------------------------------
export function evaluate(st = store.get(), now = today()) {
  const c = context(st, now), saved = st.ach || {};
  const list = ACHIEVEMENTS.map(a => {
    const value = a.value(c) || 0;
    const reached = a.tiers.filter(t => value >= t).length;
    const tier = Math.max(reached, saved[a.id]?.t || 0);
    const next = a.tiers[tier] ?? null;
    const prev = tier ? a.tiers[tier - 1] : 0;
    return { a, value, tier, next, max: tier >= a.tiers.length, date: saved[a.id]?.d || null, seen: !!saved[a.id]?.seen,
      progress: next == null ? 1 : Math.max(0, Math.min(1, (value - (a.tiers.length > 1 ? prev : 0)) / (next - (a.tiers.length > 1 ? prev : 0)))) };
  });
  const xp = c.hist.length * XP_SESSION + c.nsets * XP_SET + list.reduce((s, r) => s + (r.tier ? xpOf(r.a, r.tier) : 0), 0);
  return { list, xp, level: levelOf(xp), challenge: monthChallenge(undefined, c), past: pastChallenges(c), ctx: c };
}

// Guarda los grados nuevos y devuelve lo conseguido desde la última vez.
// La primera vez, los logros que ya estaban conseguidos se fechan en el mes en que
// se consiguieron (repasando el historial mes a mes), no en el día de hoy.
const UNDATED = new Set(['plan', 'semana-plan', 'peso-meta', 'plan-cumplido', 'creador', 'copia', 'a-medida']);
function backdate(st, ev) {
  const dates = (st.history || []).map(h => h.date).sort(), out = {};
  if (!dates.length) return out;
  const cur = iso(today()).slice(0, 7);
  for (let k = dates[0].slice(0, 7); k < cur;) {
    const [y, m] = k.split('-').map(Number), end = new Date(y, m, 0), cut = iso(end);
    const upTo = l => (l || []).filter(e => e.date <= cut);
    const sub = { ...st, ach: {}, history: st.history.filter(h => h.date <= cut), bodyWeight: upTo(st.bodyWeight),
      measures: Object.fromEntries(Object.entries(st.measures || {}).map(([id, l]) => [id, upTo(l)])) };
    const lastDay = dates.filter(d => d <= cut).at(-1);
    for (const r of evaluate(sub, end).list) {
      const final = ev.list.find(x => x.a.id === r.a.id).tier;
      if (!out[r.a.id] && final && r.tier >= final && !UNDATED.has(r.a.id) && lastDay) out[r.a.id] = lastDay;
    }
    k = keyOfMonth(y, m + 1);
  }
  return out;
}
const keyOfMonth = (y, m) => m > 12 ? `${y + 1}-01` : `${y}-${String(m).padStart(2, '0')}`;

export function syncAchievements() {
  const st = store.get(), before = st.ach || {}, ev = evaluate(st), ach = { ...before }, gained = [];
  const past = st.ach ? {} : backdate(st, ev);
  for (const r of ev.list) {
    const old = before[r.a.id]?.t || 0;
    if (r.tier > old) { ach[r.a.id] = { t: r.tier, d: past[r.a.id] || iso(today()), seen: false }; gained.push({ id: r.a.id, tier: r.tier }); }
  }
  const lvlBefore = st.achLevel || 0;
  if (gained.length || lvlBefore !== ev.level.n) store.set({ ach, achLevel: ev.level.n });
  if (gained.length) notify();
  return { gained, level: { n: ev.level.n, title: ev.level.title }, levelUp: lvlBefore && ev.level.n > lvlBefore ? ev.level.n : 0 };
}

export function markSeen() {
  const ach = { ...(store.get().ach || {}) };
  let changed = false;
  for (const k in ach) if (!ach[k].seen) { ach[k] = { ...ach[k], seen: true }; changed = true; }
  if (changed) { store.set({ ach }); notify(); }
}
const notify = () => { try { document.dispatchEvent(new CustomEvent('forja:ach')); } catch { /* fuera del navegador */ } };
export const unseenCount = () => Object.values(store.get().ach || {}).filter(x => !x.seen).length;

// Los más cerca de conseguir su siguiente grado
export function nextUp(ev, n = 3) {
  return ev.list.filter(r => !r.max && !r.a.secret && r.progress > 0).sort((x, y) => y.progress - x.progress).slice(0, n);
}
export const fmtValue = (a, v) => a.fmt ? a.fmt(v) : fmtN(v);
