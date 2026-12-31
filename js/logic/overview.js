// Todos los ejercicios del entreno guiado, con lo que llevas hecho de cada uno. Sale de la lista
// de pasos (ver workout.js), así que respeta los cambios de ejercicio, de peso y de orden.
const groupOf = u => u.split('.').slice(0, 2).join('.');
// Nombre fijo de una serie aunque cambies el orden o el ejercicio: unidad + puesto dentro de ella
export function markOf(steps, idx) {
  let k = 0;
  for (let i = 0; i < idx; i++) if (steps[i].u === steps[idx].u && steps[i].kind === 'work') k++;
  return `${steps[idx].u}#${k}`;
}
// marks: series apuntadas (markOf). Sin marks (entreno de una versión anterior) cuenta todo lo pasado
export function overview(steps, idx = 0, marks = null, started = true) {
  const items = [], by = new Map(), ord = {}, at = started ? steps.findIndex((s, i) => i >= idx && s.kind === 'work' && !s.mini) : -1;
  // En una parte de una serie especial, lo de ahora es su serie principal
  const now = started && steps[idx].mini ? steps.slice(0, idx).findLastIndex(s => s.kind === 'work' && !s.mini) : at;
  steps.forEach((s, i) => {
    if (s.kind !== 'work') return;
    const k = (ord[s.u] ??= 0), mark = `${s.u}#${k}`; ord[s.u]++;
    if (s.mini) return;
    const group = groupOf(s.u), key = `${group}|${s.round ? k % (s.per ?? 1e9) : s.superset?.k ?? 0}|${s.ex}`;
    let x = by.get(key);
    if (!x) { x = { key, group, ex: s.ex, block: s.block, mode: s.mode, reps: s.reps, secs: s.secs, round: !!s.round, superset: s.superset?.label || '', tech: '', painFrom: s.painFrom, homeFrom: s.homeFrom, up: s.up, slow: !!s.slow, of: 0, done: 0, past: 0, now: false }; by.set(key, x); items.push(x); }
    x.of++; if (s.tech) x.tech = s.tech;
    if (i < idx) x.past++;
    if (marks ? marks.includes(mark) : i < idx) x.done++;
    if (i === now) x.now = true;
  });
  return items.map(x => ({ ...x, state: x.now ? 'now' : x.done >= x.of ? 'done' : x.past >= x.of ? 'skip' : 'todo' }));
}
