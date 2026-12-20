// Fotos de progreso. Las imágenes se guardan comprimidas en IndexedDB (solo en este
// dispositivo, nunca se suben a ningún sitio); la lista con fecha y postura va en
// store.photos para poder usarla sin esperar (logros, resúmenes, copia).
import { store } from './store.js';
import { newId } from './custom.js';

const DB = 'forja-fotos', OS = 'fotos', MAX = 1400, QUALITY = .82;
export const POSES = [
  { id: 'frente', name: 'De frente' },
  { id: 'perfil', name: 'De perfil' },
  { id: 'espalda', name: 'De espalda' },
];
export const POSE = Object.fromEntries(POSES.map(p => [p.id, p]));

let dbp = null;
function db() {
  return dbp ??= new Promise((ok, ko) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(OS);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
      r.onblocked = () => ko(new Error('blocked'));
    } catch (e) { ko(e); }
  }).catch(e => { dbp = null; throw e; });
}
const tx = async (mode, fn) => {
  const d = await db();
  return new Promise((ok, ko) => {
    const t = d.transaction(OS, mode), r = fn(t.objectStore(OS));
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => ko(t.error);
  });
};

export async function photosAvailable() {
  try { await db(); return true; } catch { return false; }
}

// Reduce la foto a 1400 px por el lado largo y la pasa a JPEG
export async function compress(file) {
  let src, w, h;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); w = src.width; h = src.height; }
  catch {
    src = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('No se ha podido leer la imagen.')); i.src = URL.createObjectURL(file); });
    w = src.naturalWidth; h = src.naturalHeight;
  }
  const k = Math.min(1, MAX / Math.max(w, h)), cw = Math.round(w * k), ch = Math.round(h * k);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  c.getContext('2d').drawImage(src, 0, 0, cw, ch);
  src.close?.();
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', QUALITY));
  if (!blob) throw new Error('No se ha podido procesar la imagen.');
  return { blob, w: cw, h: ch };
}

const sortMeta = l => [...l].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.added || 0) - (a.added || 0));
export const photoList = () => sortMeta(store.get().photos || []);

export async function addPhoto(file, date, pose) {
  const { blob, w, h } = await compress(file);
  const meta = { id: newId('foto'), date, pose, w, h, size: blob.size, added: Date.now() };
  await tx('readwrite', s => s.put(blob, meta.id));
  store.set({ photos: [...(store.get().photos || []), meta] });
  return meta;
}
export const getBlob = id => tx('readonly', s => s.get(id));
export async function deletePhoto(id) {
  await tx('readwrite', s => s.delete(id));
  store.set({ photos: (store.get().photos || []).filter(p => p.id !== id) });
}
export async function setPose(id, pose) {
  store.set({ photos: (store.get().photos || []).map(p => p.id === id ? { ...p, pose } : p) });
}

// URLs de las imágenes, reutilizables mientras la pantalla está abierta
const urls = new Map();
export function urlOf(id) {
  if (!urls.has(id)) urls.set(id, getBlob(id).then(b => b ? URL.createObjectURL(b) : null).catch(() => null));
  return urls.get(id);
}
export function releaseUrls() { for (const p of urls.values()) p.then(u => u && URL.revokeObjectURL(u)); urls.clear(); }

// --- Copia de seguridad ---------------------------------------------------------
const toB64 = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => ko(r.error); r.readAsDataURL(blob); });
const fromB64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); };

export const photosBytes = () => (store.get().photos || []).reduce((t, p) => t + (p.size || 0), 0);
export async function exportPhotos() {
  const out = [];
  for (const p of store.get().photos || []) { const b = await getBlob(p.id); if (b) out.push({ id: p.id, b64: await toB64(b) }); }
  return out;
}
// Sustituye todas las fotos por las de una copia
export async function importPhotos(list) {
  await tx('readwrite', s => s.clear());
  releaseUrls();
  for (const p of list || []) if (p?.id && p.b64) await tx('readwrite', s => s.put(fromB64(p.b64), p.id));
}
// Quita de la lista las fotos cuya imagen ya no existe (por ejemplo, tras restaurar sin fotos)
export async function prunePhotos() {
  const list = store.get().photos || [];
  if (!list.length) return;
  try {
    const keys = new Set(await tx('readonly', s => s.getAllKeys()));
    const keep = list.filter(p => keys.has(p.id));
    if (keep.length !== list.length) store.set({ photos: keep });
  } catch { /* sin acceso a las fotos: no se toca nada */ }
}
