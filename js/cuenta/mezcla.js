// Junta los datos de dos dispositivos a partir de la última versión que tuvieron en común.
// Lo que solo cambió en un lado se respeta; lo que cambió en los dos se junta elemento a elemento.
import { DEFAULTS } from '../logic/store.js';

// Cosas de este dispositivo, que no se suben: lo que está a medias, las fotos y cómo se ve aquí
const AQUI = ['photos', 'free', 'gym', 'lastBackup', 'searches', 'figure', 'enCuenta'];
export const limpio = st => JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(st).filter(([k]) => !AQUI.includes(k)))).replaceAll('\\u0000', ''));
export const deAqui = st => Object.fromEntries(AQUI.filter(k => k in st).map(k => [k, st[k]]));
export const VACIO = limpio(DEFAULTS);

const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
// La base de datos no guarda el orden de las claves: se compara sin tenerlo en cuenta
export function igual(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => igual(x, b[i]));
  if (!obj(a) || !obj(b)) return false;
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every(x => Object.hasOwn(b, x) && igual(a[x], b[x]));
}

// Se deciden enteras: mezclar dos planes o dos semanas daría una que nadie ha elegido
const ENTERO = new Set(['goal', 'myWeek', 'moves', 'plates']);
// Qué distingue a un elemento de otro en cada lista
const CLAVE = {
  history: e => [e.date, e.id, e.name, e.secs].join('|'), bodyWeight: e => e.date, measures: e => e.date,
  tests: e => [e.date, e.id, e.var].join('|'), pauses: e => e.from,
};
const claveDe = (raiz, e) => obj(e) ? String((CLAVE[raiz] || (x => x.id ?? x.ex ?? x.date ?? JSON.stringify(x)))(e)) : 'v:' + JSON.stringify(e);
const porClave = (raiz, l) => {
  const m = new Map(), n = {};
  for (const e of l) { const k = claveDe(raiz, e); n[k] = (n[k] || 0) + 1; m.set(n[k] > 1 ? `${k}#${n[k]}` : k, e); }
  return m;
};
const ORDEN = { history: (a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0, pauses: (a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0 };

const NADA = undefined;
function junta(b, l, r, raiz, prefiere, hondo) {
  if (igual(l, r) || igual(r, b)) return l;
  if (igual(l, b)) return r;
  if (l === NADA || r === NADA) return l === NADA ? r : l; // borrado en un lado y cambiado en el otro: se conserva
  const entero = !hondo && ENTERO.has(raiz);
  if (!entero && Array.isArray(l) && Array.isArray(r)) {
    const [mb, ml, mr] = [Array.isArray(b) ? b : [], l, r].map(x => porClave(raiz, x)), out = [];
    for (const k of new Set([...mr.keys(), ...ml.keys()])) {
      const v = junta(mb.get(k), ml.get(k), mr.get(k), raiz, prefiere, true);
      if (v !== NADA) out.push(v);
    }
    return ORDEN[raiz] ? out.sort(ORDEN[raiz]) : out;
  }
  // Dentro de una lista cada elemento va entero, para no mezclar dos versiones del mismo entreno
  if (!entero && obj(l) && obj(r) && !(hondo && raiz in CLAVE && raiz !== 'measures')) return juntaObj(obj(b) ? b : {}, l, r, raiz, prefiere);
  return prefiere === 'nube' ? r : l;
}
function juntaObj(b, l, r, raiz, prefiere) {
  const out = {};
  for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
    const v = junta(b[k], l[k], r[k], raiz ?? k, prefiere, raiz != null);
    if (v !== NADA) out[k] = v;
  }
  return out;
}
// base: lo último que hubo en común (sin él, los valores de fábrica). prefiere: quién gana si no se puede juntar
export const mezcla = (base, local, nube, prefiere = 'local') => juntaObj(base || VACIO, local, nube, null, prefiere);

export const conDatos = d => !igual({ ...VACIO, ...d, theme: 0, sound: 0, home: 0, ach: 0, achLevel: 0 }, { ...VACIO, theme: 0, sound: 0, home: 0, ach: 0, achLevel: 0 });
