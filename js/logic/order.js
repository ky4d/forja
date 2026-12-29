// Cambiar el orden de los ejercicios durante el entreno guiado (la máquina está ocupada).
// Cada paso lleva u = «bloque.grupo.serie» (o «bloque» si es un circuito): el orden elegido es
// la lista de esas unidades. Lo que ya has hecho no se mueve y no se pierde ninguna serie.
const groupOf = u => u.split('.').slice(0, 2).join('.');
const unitsOf = steps => [...new Set(steps.map(s => s.u))];
// Unidades que van antes de donde estás: si la serie de ahora no ha empezado, todavía se puede mover
function split(steps, idx) {
  const units = unitsOf(steps), at = units.indexOf(steps[idx].u), fresh = steps.findIndex(s => s.u === steps[idx].u) === idx;
  return { before: units.slice(0, at + (fresh ? 0 : 1)), after: units.slice(at + (fresh ? 0 : 1)) };
}
// { now: lo que toca ahora, list: lo que puedes adelantar } con grupos { key, exs, left, rounds }
export function pending(steps, idx) {
  if (steps[idx].fix || steps[idx].round) return null;
  const { after } = split(steps, idx), g = new Map();
  for (const u of after) {
    const st = steps.filter(s => s.u === u && s.kind === 'work' && !s.mini); if (!st.length || st[0].fix) continue;
    const k = groupOf(u), x = g.get(k) || { key: k, exs: [], left: 0, rounds: !!st[0].round };
    st.forEach(s => x.exs.includes(s.ex) || x.exs.push(s.ex));
    x.left += st[0].round ? st[0].of : 1; g.set(k, x);
  }
  const l = [...g.values()], first = after.map(groupOf)[0], now = l.find(x => x.key === first);
  return now && l.length > 1 ? { now, list: l.filter(x => x !== now) } : null;
}
// Nuevo orden con un grupo justo ahora
export function doNow(steps, idx, key) {
  const { before, after } = split(steps, idx), mine = u => groupOf(u) === key;
  return [...before, ...after.filter(mine), ...after.filter(u => !mine(u))];
}
// Nuevo orden con lo que toca ahora al final (antes de estirar)
export function doLast(steps, idx) {
  const { before, after } = split(steps, idx), key = groupOf(after[0]), mine = u => groupOf(u) === key;
  const fix = u => steps.find(s => s.u === u).fix, rest = after.filter(u => !mine(u));
  return [...before, ...rest.filter(u => !fix(u)), ...after.filter(mine), ...rest.filter(fix)];
}
export function applyOrder(steps, order) {
  if (!order?.length) return steps;
  const rank = new Map(order.map((u, i) => [u, i]));
  return steps.map((s, i) => [s, rank.get(s.u) ?? order.length, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
}
