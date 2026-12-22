// Compartir rutinas propias por enlace: la rutina va dentro del propio enlace
// (#importar=…), comprimida si el navegador sabe, así que no hace falta servidor.
import { EX } from '../data/exercises.js';
import { CIRC } from '../data/routines.js';
import { normalizeSession, normalizeCircuit, saveSession, saveCircuit, newId } from './custom.js';

export const SITE = 'https://ky4d.github.io/forja/';
// Base del enlace: la web actual si es la publicada (o local, para probar); si no, la publicada
export function baseURL() {
  const here = location.origin + location.pathname;
  return /ky4d\.github\.io|localhost|127\.0\.0\.1/.test(location.host) ? here : SITE;
}

const itemOut = it => [it.ex, it.sets, it.reps != null ? it.reps : -it.secs, it.rest, it.pair ? 1 : 0, ...(it.tech ? [it.tech] : [])];
const circOut = c => ({ n: c.name, l: c.level, d: c.desc, i: c.items, w: c.work, r: c.rest, v: c.rounds, rr: c.roundRest });

// Rutina → objeto compacto
export function pack(kind, x) {
  if (kind === 'c') return { k: 'c', ...circOut(x) };
  return {
    k: 's', n: x.name, f: x.focus, l: x.level, d: x.desc,
    b: x.blocks.map(b => b.circuit
      ? (CIRC[b.circuit]?.custom ? { n: b.name, c: circOut(CIRC[b.circuit]) } : { n: b.name, cid: b.circuit })
      : { n: b.name, i: b.items.map(itemOut) }),
  };
}

const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }

export async function encode(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') {
    try { return 'z' + b64(await pipe(raw, new CompressionStream('deflate-raw'))); } catch { /* sin compresión */ }
  }
  return 'j' + b64(raw);
}
export async function decode(s) {
  let bytes = unb64(s.slice(1));
  if (s[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  else if (s[0] !== 'j') throw new Error('formato');
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function shareLink(kind, x) { return `${baseURL()}#importar=${await encode(pack(kind, x))}`; }

// Objeto compacto → rutina lista para guardar. Quita los ejercicios que esta versión no tenga.
const txt = (v, max) => String(v ?? '').slice(0, max);
const circIn = c => {
  const items = (c.i || []).filter(id => EX[id]);
  return { lost: (c.i || []).length - items.length, circ: normalizeCircuit({ id: newId('mc'), name: txt(c.n, 60), level: c.l, desc: txt(c.d, 240), items, work: c.w, rest: c.r, rounds: c.v, roundRest: c.rr }) };
};
export function unpack(o) {
  if (!o || (o.k !== 's' && o.k !== 'c')) throw new Error('formato');
  if (o.k === 'c') { const { circ, lost } = circIn(o); if (!circ.items.length) throw new Error('vacío'); return { kind: 'c', circ, circuits: [], lost }; }
  let lost = 0; const circuits = [];
  const blocks = (o.b || []).map(b => {
    if (b.c) { const r = circIn(b.c); lost += r.lost; if (!r.circ.items.length) return null; circuits.push(r.circ); return { name: txt(b.n, 40), circuit: r.circ.id, items: [] }; }
    if (b.cid) return CIRC[b.cid] && !CIRC[b.cid].custom ? { name: txt(b.n, 40), circuit: b.cid, items: [] } : null;
    const items = (b.i || []).filter(a => EX[a[0]]).map(([ex, sets, r, rest, pair, tech]) => ({ ex, sets, ...(tech ? { tech: String(tech) } : {}), ...(r >= 0 ? { reps: r } : { secs: -r }), rest, pair: !!pair }));
    lost += (b.i || []).length - items.length;
    return { name: txt(b.n, 40), items };
  }).filter(Boolean);
  return { kind: 's', session: { id: newId('ms'), name: txt(o.n, 60), focus: txt(o.f, 40), level: o.l, desc: txt(o.d, 240), blocks }, circuits, lost };
}

// Guarda lo importado en «Mis rutinas» (los circuitos propios que use, primero)
export function saveImported(r) {
  r.circuits.forEach(saveCircuit);
  if (r.kind === 'c') { saveCircuit(r.circ); return r.circ; }
  // normalizeSession comprueba los circuitos contra el catálogo, que ya incluye los recién guardados
  const s = normalizeSession(r.session);
  saveSession(s);
  return s;
}
