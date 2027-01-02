// Cuenta: entrar con un código por correo y tener los datos en todos tus dispositivos. Es opcional.
import { esc, $ } from '../util.js';
import { hayCuentas, pideCodigo, entra, sesion } from '../cuenta/api.js';
import { estadoCuenta, recienDentro, elige, sincroniza, cierra, elimina } from '../cuenta/sync.js';
import { summary } from '../logic/backup.js';
import { store } from '../logic/store.js';
import { ICON } from './icons.js';
import { fold } from './fold.js';

let paso = 'correo', correo = '', msg = '', ocupado = false, espera = 0, pregunta = '', otraVez = false;

// «12 entrenamientos, 3 medidas y un plan de objetivo»
const resumen = d => {
  const s = summary(d), n = (v, uno, mas) => v ? [`${v} ${v === 1 ? uno : mas}`] : [];
  const l = [...n(s.workouts, 'entrenamiento', 'entrenamientos'), ...n(s.measures, 'medida', 'medidas'), ...n(s.custom, 'rutina propia', 'rutinas propias'), ...(s.goal ? ['un plan de objetivo'] : [])];
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] || 'solo ajustes';
};

const hace = t => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'ahora mismo';
  if (m < 60) return `hace ${m} min`;
  const d = new Date(t), hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `hoy a las ${hora}` : `el ${d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} a las ${hora}`;
};
// Resumen para la fila de «Yo»
export function lineaCuenta() {
  const e = estadoCuenta();
  if (e.fase === 'fuera') return 'Opcional: tus datos en todos tus dispositivos';
  if (e.fallo?.tipo === 'fuera') return 'Vuelve a entrar para seguir guardando';
  if (e.fase === 'elige') return 'Falta un paso para activarla';
  return e.pendiente ? 'Hay cambios por subir' : e.cuando ? `Todo guardado, ${hace(e.cuando)}` : e.correo;
}

const boton = (id, t, cls = 'primary') => `<button class="btn ${cls}" id="${id}" type="button"${ocupado ? ' disabled' : ''}>${t}</button>`;
const aviso = t => `<p class="cu-msg" role="status">${esc(t || '')}</p>`;

function entrada() {
  if (paso === 'codigo') return `<h1>Escribe el código</h1>
    <p class="cu-lead">Lo hemos enviado a <b>${esc(correo)}</b>. Si no lo ves, mira en el correo no deseado.</p>
    <form id="cu-f2" novalidate><label class="fl"><span>Código</span><input id="cu-cod" class="cu-cod" inputmode="numeric" autocomplete="one-time-code" maxlength="10" value=""${ocupado ? ' disabled' : ''}></label>
    ${aviso(msg)}<button class="btn primary"${ocupado ? ' disabled' : ''}>${ocupado ? 'Comprobando…' : 'Entrar'}</button></form>
    <div class="cu-dos"><button class="link" type="button" id="cu-otro">Cambiar el correo</button><button class="link" type="button" id="cu-re"></button></div>`;
  return `<h1>${otraVez ? 'Vuelve a entrar' : 'Tu cuenta'}</h1>
    <p class="cu-lead">${otraVez ? 'La sesión ha caducado. Tus datos siguen en este móvil.' : 'Tus entrenos en todos tus dispositivos, y a salvo si cambias de móvil.'}</p>
    <form id="cu-f1" novalidate><label class="fl"><span>Correo</span><input id="cu-mail" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" value="${esc(correo)}" placeholder="tu@correo.com"${ocupado ? ' disabled' : ''}></label>
    ${aviso(msg)}<button class="btn primary"${ocupado ? ' disabled' : ''}>${ocupado ? 'Enviando…' : 'Enviarme un código'}</button></form>
    <p class="cu-nota">Es opcional: sin cuenta, Kovat funciona igual y tus datos se quedan en este móvil. No hace falta contraseña.</p>`;
}

function eleccion(e) {
  if (!e.caso) return `<h1>Un momento</h1><p class="cu-lead">${e.fallo ? '' : 'Mirando qué hay en tu cuenta…'}</p>${aviso(e.fallo?.message)}${e.fallo ? boton('cu-ya', 'Reintentar') + boton('cu-sal', 'Salir', '') : ''}`;
  const aqui = resumen(store.get());
  if (e.caso === 'nueva') return `<h1>Guarda tus datos</h1>
    <p class="cu-lead">Vamos a guardar en tu cuenta lo que hay en este móvil: ${esc(aqui)}.</p>
    <p>Incluye tu perfil, tu peso, tus medidas y las molestias que marques. Son datos de salud: solo se usan para enseñártelos a ti en tus dispositivos. Se guardan en servidores de la Unión Europea y puedes borrarlos cuando quieras.</p>
    <p class="cu-nota">Las fotos de progreso no se suben: se quedan en este móvil.</p>
    <label class="cu-ok"><input type="checkbox" id="cu-si"><span>Acepto que Kovat guarde estos datos, incluidos los de salud, en mi cuenta.</span></label>
    ${aviso(e.fallo?.message || msg)}${boton('cu-subir', e.yendo ? 'Guardando…' : 'Aceptar y guardar')}${boton('cu-sal', 'Ahora no', '')}`;
  return `<h1>Hay datos en los dos sitios</h1>
    <dl class="cu-par"><div><dt>En tu cuenta</dt><dd>${esc(resumen(e.nube.doc))}</dd></div><div><dt>En este móvil</dt><dd>${esc(aqui)}</dd></div></dl>
    <p>Al juntarlos se conservan los entrenos y las medidas de los dos. Si el plan o los ajustes son distintos, se quedan los de tu cuenta.</p>
    ${pregunta === 'nube' ? `<div class="bkconfirm" role="alert"><p>Se borrará lo que solo está en este móvil (${esc(aqui)}).</p><div class="actions">${boton('cu-nube2', 'Usar los de mi cuenta')}${boton('cu-no', 'Cancelar', '')}</div></div>`
      : `${aviso(e.fallo?.message)}${boton('cu-junta', e.yendo ? 'Juntando…' : 'Juntar los dos')}${boton('cu-nube', 'Usar solo los de mi cuenta', '')}${boton('cu-sal', 'Ahora no', '')}`}`;
}

function dentro(e) {
  const mal = e.fallo, sin = mal?.tipo === 'sin';
  return `<h1>Tu cuenta</h1><p class="cu-lead">${esc(e.correo)}</p>
    <div class="cu-estado${mal && !sin ? ' mal' : ''}" role="status"><strong>${e.yendo ? 'Sincronizando…' : mal ? (sin ? 'Sin conexión' : 'No se ha podido sincronizar') : e.pendiente ? 'Hay cambios por subir' : 'Todo guardado'}</strong>
      <span>${e.yendo ? 'Un momento' : mal && !sin ? esc(mal.message) : sin ? 'Lo nuevo se guarda aquí y se subirá solo cuando haya internet.' : e.cuando ? `Última vez ${hace(e.cuando)}` : ''}</span></div>
    <button class="btn" id="cu-ya" type="button"${e.yendo ? ' disabled' : ''}>Sincronizar ahora</button>
    <div class="folds">
      ${fold('cu-que', { icon: ICON.shield, title: 'Qué se guarda', sub: 'Todo menos las fotos', body: '<p>Tus entrenos, planes, rutinas, medidas, molestias, notas y ajustes. Las fotos de progreso y el entreno que tengas a medias se quedan en este móvil.</p><p>Se guardan en servidores de la Unión Europea y solo tú puedes verlos desde la app.</p>' })}
      ${fold('cu-cerrar', { icon: ICON.back, title: 'Cerrar sesión', sub: 'En este dispositivo', body: `<p>Tus datos seguirán en tu cuenta. Si el dispositivo no es tuyo, bórralos también de aquí. Las fotos de progreso no se borran.</p>${aviso(msg)}<div class="actions">${boton('cu-sal', 'Cerrar sesión', '')}${boton('cu-limpia', 'Cerrar y borrar de aquí', '')}</div>` })}
      ${fold('cu-borrar', { icon: ICON.x, title: 'Borrar mi cuenta', sub: 'Y todo lo que hay guardado en ella', body: `<p>Se borran la cuenta y sus datos del servidor, y no se pueden recuperar. Lo que hay en este móvil se queda.</p>${pregunta === 'borrar' ? `<div class="bkconfirm" role="alert"><p><strong>¿Borrar la cuenta ${esc(e.correo)}?</strong></p><div class="actions">${boton('cu-borra2', 'Borrar para siempre')}${boton('cu-no', 'Cancelar', '')}</div></div>` : boton('cu-borra', 'Borrar mi cuenta', '')}${aviso(msg)}` })}
    </div>`;
}

export function render(app) {
  let reloj = 0, vivo = true;
  const foco = s => setTimeout(() => $(s, app)?.focus({ preventScroll: true }), 0);
  const haz = async f => { ocupado = true; msg = ''; pinta(); try { await f(); } catch (e) { msg = e.message || 'Algo ha fallado. Inténtalo otra vez.'; } ocupado = false; if (vivo) pinta(); };
  const envia = () => haz(async () => { await pideCodigo(correo); paso = 'codigo'; espera = Date.now() + 60000; foco('#cu-cod'); });
  const cuenta = () => { // segundos que faltan para poder pedir otro
    const b = $('#cu-re', app); clearTimeout(reloj); if (!b) return;
    const s = Math.ceil((espera - Date.now()) / 1000); b.disabled = s > 0; b.textContent = s > 0 ? `Pedir otro en ${s} s` : 'Pedir otro código';
    if (s > 0) reloj = setTimeout(cuenta, 1000);
  };
  const comprueba = () => {
    const c = $('#cu-cod', app).value.replace(/\D/g, ''); if (c.length < 6) { msg = 'Escribe el código entero.'; pinta(); foco('#cu-cod'); return; }
    haz(async () => { try { await entra(correo, c); } catch (e) { foco('#cu-cod'); throw e; } paso = 'correo'; otraVez = false; await recienDentro(); });
  };

  function pinta() {
    if (!vivo) return;
    const e = estadoCuenta(), caducada = e.fallo?.tipo === 'fuera' && e.fase !== 'fuera';
    if (caducada && !otraVez) { otraVez = true; correo ||= e.correo; }
    const y = scrollY;
    app.innerHTML = `<section class="wrap pad cuenta">${!hayCuentas ? '<h1>Tu cuenta</h1><p class="cu-lead">Las cuentas todavía no están disponibles aquí. Tus entrenos se guardan en este dispositivo.</p>'
      : e.fase === 'fuera' || caducada ? entrada() : e.fase === 'elige' ? eleccion(e) : dentro(e)}</section>`;
    scrollTo(0, y);
    const al = (s, f) => { const b = $(s, app); if (b) b.onclick = f; };
    const f1 = $('#cu-f1', app), f2 = $('#cu-f2', app);
    if (f1) f1.onsubmit = ev => { ev.preventDefault(); correo = $('#cu-mail', app).value.trim(); if (!/^\S+@\S+\.\S+$/.test(correo)) { msg = 'Escribe un correo válido.'; pinta(); foco('#cu-mail'); return; } envia(); };
    if (f2) { f2.onsubmit = ev => { ev.preventDefault(); comprueba(); }; cuenta(); }
    al('#cu-otro', () => { paso = 'correo'; msg = ''; pinta(); foco('#cu-mail'); });
    al('#cu-re', envia);
    al('#cu-subir', () => { if (!$('#cu-si', app).checked) { $('.cu-msg', app).textContent = 'Marca la casilla para continuar.'; $('#cu-si', app).focus(); return; } elige('subir'); });
    al('#cu-junta', () => elige('juntar'));
    al('#cu-nube', () => { pregunta = 'nube'; pinta(); });
    al('#cu-nube2', () => { pregunta = ''; elige('nube'); });
    al('#cu-no', () => { pregunta = ''; pinta(); });
    al('#cu-ya', () => sincroniza());
    al('#cu-sal', () => haz(() => cierra(false)));
    al('#cu-limpia', () => haz(async () => { if (!await cierra(true)) msg = 'Hay cambios sin subir. Conéctate a internet y vuelve a intentarlo, o cierra la sesión sin borrar.'; }));
    al('#cu-borra', () => { pregunta = 'borrar'; pinta(); });
    al('#cu-borra2', () => { pregunta = ''; haz(elimina); });
  }
  // Mientras se escribe o se marca algo no se repinta por debajo
  const cambio = () => { if (ocupado || app.contains(document.activeElement) && document.activeElement.matches('input')) return; pinta(); };
  document.addEventListener('forja:cuenta', cambio);
  pinta(); if (sesion() && estadoCuenta().fase === 'dentro') sincroniza();
  return () => { vivo = false; clearTimeout(reloj); msg = ''; pregunta = ''; document.removeEventListener('forja:cuenta', cambio); };
}
