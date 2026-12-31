// Mantiene iguales los datos de este dispositivo y los de la cuenta. El móvil manda: todo se guarda aquí
// primero y se sube cuando hay conexión, así que en el gimnasio sin cobertura no cambia nada.
import { store } from '../logic/store.js';
import { hayCuentas, sesion, sal, olvida, versionNube, bajaNube, subeNube, borraCuenta, Fallo } from './api.js';
import { mezcla, limpio, deAqui, igual, conDatos, VACIO } from './mezcla.js';

// Lo último que hubo en común con la cuenta: { id, version, doc, cuando }
const DB = 'forja-cuenta', OS = 'base';
let dbp = null, comun = null, leida = false;
const db = () => dbp ??= new Promise((ok, ko) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(OS); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ko(r.error);
}).catch(e => { dbp = null; throw e; });
const tx = async (modo, f) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction(OS, modo), r = f(t.objectStore(OS)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ko(t.error); }); };
async function base() {
  if (!leida) { try { comun = await tx('readonly', s => s.get('comun')) || null; } catch {} leida = true; }
  const s = sesion(); return comun && s && comun.id === s.id ? comun : null;
}
async function ponBase(version, doc) {
  comun = doc ? { id: sesion()?.id, version, doc, cuando: Date.now() } : null; leida = true;
  try { await tx('readwrite', s => comun ? s.put(comun, 'comun') : s.delete('comun')); } catch { /* sin base se junta igual, solo que un borrado podría volver */ }
}

// Estado para la pantalla: fuera · elige (primera vez aquí) · dentro
let E = { fase: 'fuera', yendo: false, fallo: null, pendiente: false }, libre = () => true, alCambiar = () => {};
const pon = p => { E = { ...E, ...p }; document.dispatchEvent(new Event('forja:cuenta')); };
export const estadoCuenta = () => ({ ...E, correo: sesion()?.correo || '', cuando: comun?.cuando || null });
export const conCuenta = () => hayCuentas && E.fase === 'dentro' && !E.fallo;

let aplicando = false, reloj = 0, cola = null;
function aplica(doc) {
  aplicando = true;
  try { store.replace({ ...doc, ...deAqui(store.get()) }); } finally { aplicando = false; }
  alCambiar();
}
// Señal, junto a los datos, de que son los de esta cuenta (si se pierden, se pierde también)
function marca(id = sesion()?.id) { if (store.get().enCuenta === id) return; aplicando = true; try { store.set({ enCuenta: id }); } finally { aplicando = false; } }
const luego = ms => { clearTimeout(reloj); reloj = setTimeout(() => sincroniza(), ms); };

async function vuelta() {
  let b = await base();
  if (!b) { await primera(); return; }
  if (store.get().enCuenta !== b.id) b = { ...b, version: -1, doc: null }; // el móvil perdió sus datos: no es que se hayan borrado
  for (let i = 0; i < 6; i++) {
    const v = await versionNube();
    if (v == null) { // la fila ya no está: se vuelve a crear con lo de aquí
      const doc = limpio(store.get()), n = await subeNube(doc, null);
      if (n != null) { marca(); await ponBase(n, doc); return; } continue;
    }
    if (v !== b.version) {
      const r = await bajaNube(); if (!r) continue;
      const aqui = limpio(store.get()), junto = mezcla(b.doc, aqui, r.doc, b.doc ? 'local' : 'nube');
      if (!igual(junto, aqui)) {
        if (!libre()) { pon({ pendiente: true }); luego(20000); return; } // a mitad de un entreno no se toca nada
        aplica(junto);
      }
      marca(); await ponBase(r.version, r.doc); b = comun;
    }
    const doc = limpio(store.get());
    if (igual(doc, b.doc)) { await ponBase(b.version, b.doc); pon({ pendiente: false }); return; }
    const n = await subeNube(doc, b.version);
    if (n != null) { await ponBase(n, doc); b = comun; if (igual(limpio(store.get()), doc)) { pon({ pendiente: false }); return; } }
  }
  throw new Fallo('servidor', 'No se ha podido juntar todo. Inténtalo dentro de un rato.');
}

// Primera vez con esta cuenta en este dispositivo
async function primera() {
  const r = await bajaNube(), aqui = limpio(store.get());
  if (!r) return pon({ fase: 'elige', caso: 'nueva' });
  if (conDatos(aqui) && !igual(aqui, r.doc)) { pon({ fase: 'elige', caso: 'dos', nube: r }); return; }
  if (!libre()) { luego(20000); return; }
  aplica({ ...VACIO, ...r.doc }); marca(); await ponBase(r.version, r.doc); pon({ fase: 'dentro', nube: null });
}
// modo: 'subir' (cuenta nueva), 'juntar' o 'nube' (solo lo de la cuenta)
export async function elige(modo) {
  const nube = E.nube; pon({ yendo: true, fallo: null });
  try {
    if (modo === 'subir') {
      const doc = limpio(store.get()), n = await subeNube(doc, null);
      if (n == null) { pon({ yendo: false }); return sincroniza(); } // otro dispositivo la ha creado antes
      marca(); await ponBase(n, doc);
    } else {
      aplica(modo === 'nube' ? { ...VACIO, ...nube.doc } : mezcla(null, limpio(store.get()), nube.doc, 'nube'));
      marca(); await ponBase(nube.version, nube.doc);
    }
    pon({ fase: 'dentro', caso: null, nube: null, yendo: false });
    await sincroniza();
  } catch (e) { pon({ yendo: false, fallo: e }); }
}

export function sincroniza() {
  if (!hayCuentas || !sesion()) return Promise.resolve();
  if (cola) return cola;
  clearTimeout(reloj);
  cola = (async () => {
    pon({ yendo: true });
    try { await vuelta(); pon({ yendo: false, fallo: null }); }
    catch (e) { if (!(e instanceof Fallo)) console.warn('Cuenta:', e); pon({ yendo: false, fallo: e, pendiente: true }); }
  })().finally(() => { cola = null; });
  return cola;
}
// Tras escribir el código
export async function recienDentro() { await base(); if (comun && comun.id !== sesion().id) await ponBase(); pon({ fase: comun ? 'dentro' : 'elige', caso: null, fallo: null }); await sincroniza(); }

const limpiaTodo = async () => { clearTimeout(reloj); await cola?.catch(() => {}); clearTimeout(reloj); await ponBase(); marca(null); };
// Cierra la sesión. Con borrar, quita los datos de este dispositivo, pero solo si ya están a salvo en la cuenta
export async function cierra(borrar) {
  if (borrar) {
    await cola?.catch(() => {}); await sincroniza();
    const b = await base(); if (E.fallo || !b || !igual(limpio(store.get()), b.doc)) return false;
  }
  await limpiaTodo(); await sal();
  if (borrar) aplica({ ...VACIO });
  pon({ fase: 'fuera', caso: null, nube: null, fallo: null, pendiente: false }); return true;
}
export async function elimina() {
  await borraCuenta(); await limpiaTodo(); olvida();
  pon({ fase: 'fuera', caso: null, nube: null, fallo: null, pendiente: false });
}

export function arrancaCuenta(o) {
  if (!hayCuentas) return;
  libre = o.libre; alCambiar = o.alCambiar;
  store.alGuardar(() => { if (!aplicando && sesion() && E.fase === 'dentro') { if (!E.pendiente) pon({ pendiente: true }); luego(4000); } });
  addEventListener('online', () => sincroniza());
  document.addEventListener('visibilitychange', () => { if (!document.hidden || E.pendiente) sincroniza(); });
  if (!sesion()) return;
  base().then(b => { E.fase = b ? 'dentro' : 'elige'; if (sesion().caducada) pon({ fallo: new Fallo('fuera', 'La sesión ha caducado. Vuelve a entrar.') }); else sincroniza(); });
}
