// «Hoy en casa»: cambia los ejercicios de la sesión por otros que puedas hacer con lo que tienes,
// elige el nivel que te toca, avisa de lo que hay que comprobar y prepara entrenos rápidos.
import { EX, EXERCISES } from '../data/exercises.js';
import { CIRC } from '../data/routines.js';
import { SLOTS } from './planner.js';
import { store } from './store.js';
import { isWeighted, e1rm } from './stats.js';
import { suggestKg } from './adapt.js';
import { applySwaps, swapItem } from './swap.js';
import { hurts, jumps, painZones } from './pain.js';
import { canHome, casa, configured, kitSet, maxKg, setCasa } from './kit.js';
import { iso, today } from '../util.js';

export const homeToday = () => casa().hoy === iso(today());
export const setHomeToday = on => setCasa({ hoy: on ? iso(today()) : null });
// Si el plan ya es para casa o sin material, no hace falta elegir
export const homeChoice = p => !!p.session && !(p.goal && store.get().goal?.equip !== 'gimnasio');

// --- Niveles: de más fácil a más difícil -----------------------------------
export const LADDERS = [
  ['flexiones-rodillas', 'flexiones-manos-alto', 'flexiones', 'flexiones-pies-alto', 'flexiones-mochila'],
  ['sentadilla', 'sentadilla-mochila', 'sentadilla-bulgara', 'sentadilla-silla'],
  ['puente-gluteos', 'puente-minibanda', 'puente-una-pierna', 'curl-femoral-toalla'],
  ['elevacion-talones', 'gemelo-escalon'],
  ['remo-goma', 'remo-mochila', 'remo-trx', 'remo-mesa', 'dominadas'],
  ['plancha', 'plancha-lateral', 'plancha-fitball', 'rueda-abdominal'],
  ['fondos-suelo', 'fondos-banco', 'flexiones-diamante'],
  ['press-goma', 'flexiones-pica'],
];
export const ladderOf = id => LADDERS.find(l => l.includes(id)) || null;
const daysWith = (id, n = 2) => {
  const out = [];
  for (const h of store.get().history) {
    const s = (h.log || []).filter(x => x.ex === id && !x.warm && !x.mini);
    if (s.length) out.push({ date: h.date, sets: s });
    if (out.length >= n) break;
  }
  return out;
};
const easy = s => s.secs != null ? s.secs >= 45 : s.reps >= Math.max(15, s.target || 0);
// Lo dominas: dos días seguidos con todas las series a 15 repeticiones (o 45 s) o más.
// Si lleva peso, además hace falta haber llegado al tope de lo que tienes
export function mastered(id) {
  const d = daysWith(id), top = isWeighted(id) ? maxKg(id) : 0;
  return d.length === 2 && d.every(x => x.sets.length >= 2 && x.sets.every(s => easy(s) && (!top || (s.kg || 0) >= top)));
}
const failed = id => { const d = daysWith(id); return d.length === 2 && d.every(x => { const t = x.sets.filter(s => s.target); return t.length && t.filter(s => s.reps < s.target).length * 2 >= t.length; }); };
// Siguiente escalón que puedes hacer, hacia arriba (1) o hacia abajo (-1)
export function step(id, dir, ok = x => canHome(x)) {
  const l = ladderOf(id); if (!l) return null;
  for (let i = l.indexOf(id) + dir; l[i]; i += dir) if (ok(l[i])) return l[i];
  return null;
}
export const chosen = id => { const l = ladderOf(id); return l ? casa().niv?.[l[0]] || null : null; };
export const choose = id => { const l = ladderOf(id); if (l) setCasa({ niv: { ...(casa().niv || {}), [l[0]]: chosen(id) === id ? null : id } }); };
// El escalón que te toca partiendo de uno: sube mientras lo domines y baja uno si el nuevo se te resiste
function levelFor(id, ok) {
  let cur = id, from = null;
  for (let n = 0; n < 5 && mastered(cur); n++) { const up = step(cur, 1, ok); if (!up) break; from = cur; cur = up; }
  if (from && failed(cur)) { const last = daysWith(cur)[0].date; if (daysWith(from).filter(d => d.date > last).length < 2) return { id: from, up: null }; }
  return { id: cur, up: from };
}

// --- Seguridad: qué comprobar antes de empezar -----------------------------
const CHECK = {
  mesa: 'Comprueba la mesa: tira fuerte del borde antes de colgarte. No puede levantarse ni moverse, y las de cristal o plegables no valen.',
  silla: 'Pega la silla o el sofá a la pared, sin ruedas, y apóyate con fuerza para ver que no resbala.',
  escalon: 'Comprueba que el escalón no se mueve ni resbala y ten dónde agarrarte.',
  puerta: 'Cierra bien la puerta, mejor con llave, y da un tirón fuerte a la goma o a las cintas antes de empezar. Mira que no tengan cortes y avisa en casa para que nadie abra.',
  barra: 'Comprueba que la barra está bien fijada: cuélgate un momento con los pies en el suelo antes de subir.',
  fitball: 'Hincha bien la pelota y deja sitio libre alrededor.',
  toalla: 'Mira que el suelo resbale de forma suave y que no haya nada con lo que chocar.',
};
const checkOf = (id, home) => {
  const q = EX[id].equip;
  if (id === 'jalon-goma' || q.includes('trx')) return 'puerta';
  if (id === 'curl-femoral-toalla') return 'toalla';
  if (q.includes('mesa')) return 'mesa';
  if (q.includes('silla') || (home && q.includes('banco') && !kitSet().has('banco'))) return 'silla';
  if (q.includes('escalon')) return 'escalon';
  if (q.includes('fitball')) return 'fitball';
  return home && q.includes('dominadas') ? 'barra' : null;
};
export const safety = (ids, home = false) => [...new Set(ids.map(id => checkOf(id, home)).filter(Boolean))].map(k => CHECK[k]);

// --- Cambiar la sesión -----------------------------------------------------
const slotsOf = id => Object.keys(SLOTS).filter(k => SLOTS[k].includes(id));
const userLevel = () => store.get().goal?.level ?? 1;
const NOISY = id => jumps(id) || id === 'saltos-cajon';
function best(id, used, { quiet = false } = {}) {
  const ex = EX[id], have = kitSet(), lvl = userLevel(), zones = painZones(), mine = slotsOf(id), weighted = isWeighted(id);
  const ok = e => e.id !== id && !used.has(e.id) && canHome(e.id, have) && !hurts(e.id, zones) && !(quiet && NOISY(e.id));
  const score = e => {
    const same = slotsOf(e.id).some(s => mine.includes(s)), prim = e.primary.filter(m => ex.primary.includes(m)).length;
    if (e.type === 'movilidad' || (e.type === 'cardio') !== (ex.type === 'cardio') || !(same || prim) || !prim && ex.type === 'fuerza') return -1;
    // Dentro del mismo movimiento manda el orden de preferencia del planificador
    const pos = same ? Math.min(...mine.filter(s => SLOTS[s].includes(e.id)).map(s => SLOTS[s].indexOf(e.id))) : 0;
    return (same ? 5 - pos * .2 : 0) + prim * 3 + (e.primary[0] === ex.primary[0] ? 4 : 0) + (e.type === ex.type ? 3 : 0) + (weighted && isWeighted(e.id) ? 2 : 0) + (e.mode === ex.mode ? 1 : 0) - Math.max(0, e.level - lvl) * 3 - Math.abs(e.level - ex.level) * .5;
  };
  return EXERCISES.filter(ok).map(e => ({ id: e.id, s: score(e) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s)[0]?.id || null;
}
// El ejercicio de casa para uno de la sesión: { id, up } (up: el escalón anterior, si has subido de nivel)
function forHome(id, used, opts) {
  const have = kitSet(), zones = painZones(), ok = x => canHome(x, have) && !used.has(x) && !hurts(x, zones);
  const base = ok(id) ? id : best(id, used, opts);
  if (!base) return null;
  const pref = chosen(base), start = pref && ok(pref) ? pref : base;
  return levelFor(start, ok);
}

// Con menos peso del que mueves en el gimnasio: más repeticiones para que cueste lo mismo
function adapt(it, id, kg0) {
  const ex = EX[id], out = { ...it, slow: false };
  if (ex.mode !== 'reps') return out;
  const base = out.reps || ex.def.reps;
  if (isWeighted(id)) {
    const want = suggestKg(store.get().history, id, true).kg, top = maxKg(id), kg = top ? Math.min(want, top) : want;
    kg0[id] = kg;
    if (id === it.ex) { // mismo ejercicio que en el gimnasio: se comparan los kilos
      const gym = suggestKg(store.get().history, id).kg;
      if (kg > 0 && kg < gym * .95) { const need = 30 * (e1rm(gym, base) / kg - 1); out.reps = Math.min(25, Math.max(base, Math.round(need))); out.slow = need > 20; }
    } else if (it.from || id !== it.ex) { out.reps = Math.max(base, ex.def.reps); out.slow = !!top && kg >= top; }
    return out;
  }
  // Sin peso: parte de lo recomendado y sube un par cada vez que lo completas, hasta 20
  const last = daysWith(id, 1)[0]?.sets.filter(s => s.reps && s.target);
  let reps = Math.max(base, ex.def.reps);
  if (last?.length) { const t = Math.max(...last.map(s => s.target)); reps = last.every(s => s.reps >= s.target) ? t + 2 : last.filter(s => s.reps < s.target).length * 2 >= last.length ? t - 2 : t; }
  out.reps = Math.min(20, Math.max(5, reps));
  out.slow = out.reps >= 18 && !step(id, 1);
  return out;
}

// { session, changes: [{ from, to, up }], gone: [ids] }. La sesión conserva su id: cuenta igual en tu plan
export function homeSession(session) {
  session = applySwaps(session);
  const used = new Set(), changes = [], gone = [], kg0 = { ...(session.kg0 || {}) };
  // Los que ya se pueden hacer en casa se quedan donde están: ningún otro ocupa su sitio
  const keep = new Set(session.blocks.filter(b => !b.circuit && !b.warm).flatMap(b => b.items.map(it => it.ex)).filter(id => canHome(id)));
  const blocks = session.blocks.map(b => {
    if (b.warm || b.cool) return b;
    if (b.circuit) {
      const c = b.def || CIRC[b.circuit]; if (!c) return b;
      const mine = new Set(), items = [];
      for (const id of c.items) {
        const to = EX[id].type === 'movilidad' ? { id } : forHome(id, mine, { quiet: !NOISY(id) });
        if (!to) { gone.push(id); continue; }
        mine.add(to.id); items.push(to.id); if (isWeighted(to.id)) adapt({ ex: id, reps: 12 }, to.id, kg0);
        if (to.id !== id) changes.push({ from: id, to: to.id, up: to.up });
      }
      return { ...b, def: { ...c, items, from: c.from || c.items } };
    }
    const items = b.items.map(it => {
      if (EX[it.ex].type === 'movilidad') return it;
      const to = forHome(it.ex, new Set([...used, ...[...keep].filter(x => x !== it.ex)]), { quiet: true });
      if (!to) { gone.push(it.ex); return null; }
      used.add(to.id);
      if (to.id !== it.ex) changes.push({ from: it.ex, to: to.id, up: to.up });
      const x = adapt(it, to.id, kg0), y = swapItem(x, to.id);
      return { ...y, from: undefined, ...(to.id !== it.ex ? { homeFrom: it.ex, ...(to.up ? { up: to.up } : {}) } : {}) };
    }).filter(Boolean);
    return { ...b, items };
  }).filter(b => b.circuit ? (b.def || CIRC[b.circuit])?.items.length : b.items.length);
  return { session: { ...session, blocks, kg0, home: true }, changes, gone };
}

// --- Entrenos rápidos ------------------------------------------------------
export const QUICK = {
  10: { work: 45, rest: 20, rounds: 2, slots: ['squat', 'hpush', 'hpull', 'core'] },
  20: { work: 40, rest: 20, rounds: 3, slots: ['squat', 'hpush', 'hinge', 'hpull', 'core'] },
  30: { work: 45, rest: 25, rounds: 3, slots: ['squat', 'hpush', 'hinge', 'vpull', 'vpush', 'core', 'cardio'] },
};
// En un circuito cuentan los segundos: fuera lo que hay que montar o hacer muy despacio
const FIDDLY = new Set(['jalon-goma', 'curl-toalla', 'curl-femoral-toalla', 'peso-muerto', 'dominadas']);
// seed cambia la combinación; quiet: sin saltos
export function quickSession(mins, quiet, seed = 0) {
  const q = QUICK[mins], used = new Set(), have = kitSet(), zones = painZones(), lvl = userLevel(), kg0 = {}, items = [];
  q.slots.forEach((s, i) => {
    const c = SLOTS[s].filter(id => canHome(id, have) && !used.has(id) && !FIDDLY.has(id) && EX[id].level <= lvl && !hurts(id, zones) && !(quiet && NOISY(id)));
    if (!c.length) return;
    const l = levelFor(c[(seed + i) % Math.min(/pull/.test(s) ? 2 : 4, c.length)], x => canHome(x, have) && !used.has(x) && !FIDDLY.has(x) && !hurts(x, zones));
    used.add(l.id); items.push(l.id); if (isWeighted(l.id)) adapt({ ex: '', reps: 12 }, l.id, kg0);
  });
  const def = { id: `casa-${mins}`, name: 'Vueltas', level: lvl, desc: '', items, work: q.work, rest: q.rest, rounds: q.rounds, roundRest: 60 };
  const warm = { name: 'Calentamiento', warm: true, fixed: true, items: [{ ex: 'circulos-brazos', sets: 1, secs: 30, rest: 5 }, ...(mins > 10 ? [{ ex: 'balanceo-piernas', sets: 1, secs: 30, rest: 5 }, { ex: 'gusano', sets: 1, reps: 4, rest: 15 }] : [])] };
  const cool = { name: 'Vuelta a la calma', cool: true, items: [{ ex: 'estiramiento-isquios', sets: 1, secs: 30, rest: 5 }, { ex: 'postura-nino', sets: 1, secs: 30, rest: 0 }] };
  return { id: `casa-rapido-${mins}`, name: `En casa, ${mins} min`, focus: quiet ? 'Todo el cuerpo, sin saltos' : 'Todo el cuerpo', desc: '', blocks: [warm, { name: 'Circuito', circuit: def.id, def }, ...(mins > 10 ? [cool] : [])], kg0, home: true, fitted: mins };
}
export { configured };
