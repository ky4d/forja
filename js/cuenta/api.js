// Conexión con el servidor de cuentas (Supabase): entrar con un código por correo y leer o guardar los datos.
// La clave es pública a propósito: lo que protege los datos son las reglas de la base de datos (supabase/migrations).
const URL_ = 'https://sediyestyyenbjgbffan.supabase.co', CLAVE = 'sb_publishable_vLOK_-WitqMeXjQ93FtI7w_matetGQ0';
const KEY = 'forja.cuenta';

// Cuentas cerradas hasta que funcione el correo que envía los códigos: entonces, poner true. En local se ven siempre, para probarlas.
const ABIERTAS = false;
// Dentro de Claude no se puede salir a internet: allí no hay cuentas
export const hayCuentas = (ABIERTAS || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && !/(^|\.)(claude|claudeusercontent|anthropic)\.(ai|com)$/.test(location.hostname) && location.protocol !== 'file:';

const lee = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
let mem; // por si el móvil no deja guardar
const guarda = s => { mem = s; try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch {} };
export const sesion = () => lee() || mem || null;

export class Fallo extends Error { constructor(tipo, texto) { super(texto); this.tipo = tipo; } }
const TEXTOS = {
  sin: 'No hay conexión. Inténtalo cuando tengas internet.',
  correo: 'Ese correo no parece válido. Revísalo.',
  permiso: 'Por ahora las cuentas están en pruebas y ese correo no está en la lista.',
  mucho: 'Has pedido demasiados códigos. Espera un poco y vuelve a intentarlo.',
  codigo: 'El código no es correcto o ha caducado.',
  fuera: 'La sesión ha caducado. Vuelve a entrar.',
  servidor: 'El servidor no responde. Inténtalo dentro de un rato.',
};
const falla = tipo => new Fallo(tipo, TEXTOS[tipo]);

async function pide(ruta, { method = 'GET', body, token, headers = {} } = {}) {
  let r;
  try {
    r = await fetch(URL_ + ruta, { method, cache: 'no-store', signal: AbortSignal.timeout?.(25000),
      headers: { apikey: CLAVE, ...(token ? { authorization: 'Bearer ' + token } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined });
  } catch { throw falla('sin'); }
  const t = await r.text().catch(() => ''); let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
  if (r.ok) return j;
  const cod = j?.error_code || j?.code || '';
  const e = r.status === 429 ? falla('mucho') : r.status >= 500 ? falla('servidor')
    : cod === 'email_address_not_authorized' ? falla('permiso') : cod === 'email_address_invalid' || cod === 'validation_failed' ? falla('correo')
    : cod === 'otp_expired' ? falla('codigo') : r.status === 401 ? falla('fuera') : falla('servidor');
  e.estado = r.status; e.codigo = cod; throw e;
}

const nueva = j => ({ token: j.access_token, refresco: j.refresh_token, caduca: Date.now() + (j.expires_in || 3600) * 1000, id: j.user.id, correo: j.user.email });

export const pideCodigo = correo => pide('/auth/v1/otp', { method: 'POST', body: { email: correo, create_user: true } });
export async function entra(correo, codigo) {
  const j = await pide('/auth/v1/verify', { method: 'POST', body: { type: 'email', email: correo, token: codigo } });
  if (!j?.access_token) throw falla('codigo');
  guarda(nueva(j)); return sesion();
}
export const olvida = () => guarda(null);
export async function sal() {
  const s = sesion(); guarda(null);
  if (s) try { await pide('/auth/v1/logout?scope=local', { method: 'POST', token: s.token }); } catch { /* sin conexión, basta con olvidarla aquí */ }
}

// Dos pestañas no pueden renovar a la vez: el código de renovación solo vale una vez
const enFila = f => navigator.locks?.request ? navigator.locks.request('forja-cuenta', f) : f();
const renueva = viejo => enFila(async () => {
  const s = sesion(); if (!s) throw falla('fuera');
  if (s.token !== viejo && s.caduca > Date.now() + 60000) return s.token; // ya lo ha hecho otra
  try { guarda(nueva(await pide('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresco } }))); }
  catch (e) { if (e.estado >= 400 && e.estado < 500 && e.estado !== 429) { guarda({ ...s, caducada: true }); throw falla('fuera'); } throw e; }
  return sesion().token;
});
async function conSesion(ruta, o) {
  const s = sesion(); if (!s || s.caducada) throw falla('fuera');
  const token = s.caduca > Date.now() + 60000 ? s.token : await renueva(s.token);
  try { return await pide(ruta, { ...o, token }); }
  catch (e) { if (e.estado !== 401) throw e; return pide(ruta, { ...o, token: await renueva(token) }); }
}

const TABLA = '/rest/v1/datos';
export const versionNube = async () => (await conSesion(TABLA + '?select=version'))?.[0]?.version ?? null;
export const bajaNube = async () => (await conSesion(TABLA + '?select=version,doc'))?.[0] || null;
// Sube los datos si nadie los ha cambiado desde esa versión. Devuelve la nueva, o null si hay que juntar antes
export async function subeNube(doc, version) {
  const o = { body: { doc }, headers: { prefer: 'return=representation' } };
  try {
    const r = version == null ? await conSesion(TABLA + '?select=version', { ...o, method: 'POST' })
      : await conSesion(`${TABLA}?version=eq.${version}&select=version`, { ...o, method: 'PATCH' });
    return r?.[0]?.version ?? null;
  } catch (e) {
    if (e.codigo === '23503') { guarda({ ...sesion(), caducada: true }); throw falla('fuera'); } // la cuenta se borró desde otro dispositivo
    if (e.estado === 409) return null; throw e;
  }
}
export const borraCuenta = () => conSesion('/rest/v1/rpc/borrar_cuenta', { method: 'POST', body: {} });
