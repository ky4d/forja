// Figura 3D en vivo. Hay una sola escena para toda la app: el último lienzo que la pide se la queda
// y, al cerrarse, vuelve al anterior (p. ej. la ficha abierta encima del entreno).
import * as T from './three.js';
import { cargar, Cuerpo } from './cuerpo.js';
import { EJ as FUERZA } from './ejercicios.js';
import { MOVILIDAD } from './movilidad.js';
import { CARDIO } from './cardio.js';
import { materiales, USA } from './material.js';
import { material } from './piel.js';
import { GRUPOS } from './grupos.js';

const NOMBRE = { pecho_sup: 'Pectoral superior', pecho: 'Pectoral', delt_ant: 'Deltoides anterior', delt_lat: 'Deltoides lateral', delt_post: 'Deltoides posterior', trap_sup: 'Trapecio superior', trap_med: 'Trapecio medio e inferior', dorsal: 'Dorsal ancho', manguito: 'Manguito rotador', biceps: 'Bíceps y braquial', triceps: 'Tríceps', antebrazo: 'Antebrazo', recto: 'Recto abdominal', oblicuos: 'Oblicuos', serrato: 'Serrato anterior', lumbares: 'Lumbares', gluteo: 'Glúteo mayor', gluteo_med: 'Glúteo medio', cuadriceps: 'Cuádriceps', aductores: 'Aductores', isquios: 'Isquiotibiales', gemelos: 'Gemelos', soleo: 'Sóleo', tibial: 'Tibial y peroneos', flexor_cadera: 'Flexores de cadera', cuello: 'Cuello' };
const EJ = { ...FUERZA, ...MOVILIDAD, ...CARDIO };
const RAD = Math.PI / 180;
const base = new URL('.', import.meta.url).href;
const baja = async u => { const r = await fetch(base + u); if (!r.ok) throw Error(u); return r; };
const foto = async u => { const b = URL.createObjectURL(await (await baja(u)).blob()); try { return await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = b; }); } finally { setTimeout(() => URL.revokeObjectURL(b), 1000); } };

export async function crear({ alCaer, alVolver }) {
  const [bin, ia, ib] = await Promise.all([baja('cuerpo.bin').then(r => r.arrayBuffer()), foto('cuerpo.jpg'), foto('musculos.png')]);
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const el = r.domElement; el.className = 'fig3d'; el.setAttribute('role', 'img');
  // La rueda del ratón desplaza la página; para acercar con ella hay que pulsar Ctrl (o pellizcar en el panel táctil)
  el.addEventListener('wheel', e => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  const S = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 30), K = cargar(bin), mt = material(ia, ib, K.huesos.length), C = new Cuerpo(K, mt), eq = materiales();
  C.mesh.castShadow = true; C.mesh.customDepthMaterial = mt.sombra; mt.userData.u.uDq.value = C.dq; mt.userData.u.uFormas.value = K.formas; S.add(C.mesh); mt.roughness = .46;
  const mapa = Object.assign(document.createElement('canvas'), { width: ib.width, height: ib.height }).getContext('2d', { willReadFrequently: true }); mapa.drawImage(ib, 0, 0);
  const hemi = new T.HemisphereLight(0xffffff, 0x8d93a3, 1.15), luz = new T.DirectionalLight(0xfff6ee, 2.7), rel = new T.DirectionalLight(0xc9d8ff, .7), con = new T.DirectionalLight(0xffffff, 1.5);
  S.add(hemi, luz, luz.target, rel, con);
  luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); Object.assign(luz.shadow.camera, { left: -1.4, right: 1.4, top: 1.6, bottom: -1.2, near: .5, far: 8 }); luz.shadow.bias = -.0005; luz.shadow.radius = 5;
  const suelo = new T.Mesh(new T.CircleGeometry(3, 48), new T.ShadowMaterial({ opacity: .28 })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; S.add(suelo);
  for (const g of Object.values(eq)) { g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.visible = false; S.add(g); }
  const orb = new T.OrbitControls(cam, el);
  Object.assign(orb, { enablePan: false, enableDamping: true, dampingFactor: .1, minDistance: .8, maxDistance: 9, maxPolarAngle: Math.PI * .56, rotateSpeed: .8 });
  el.style.touchAction = 'pan-y'; // arrastrar de lado gira la figura; arriba y abajo desplaza la página

  let ej = null, clave = '', W = 0, H = 0, hueco = { top: 0, bottom: 0, corta: false }, viaje = null, sucio = 0, girado = false, fuerza = 1, ultimo = null, tono = null, alTocar = null;
  const libre = () => Math.max(.45, (H - hueco.top - hueco.bottom - 14) / H);
  const lejos = () => { // que quepa entera, dejando sitio a los textos
    const [h, w] = ej.cuadro, k = Math.tan(cam.fov * RAD / 2) * 2;
    return Math.max(h * 1.02 / (k * libre()), w * (hueco.corta && ej.material === 'barra' ? .84 : 1.06) / (k * cam.aspect));
  };
  const punto = (az, elv, d) => new T.Vector3(Math.sin(az) * Math.cos(elv), Math.sin(elv), Math.cos(az) * Math.cos(elv)).multiplyScalar(d).add(orb.target);
  const ir = (g, elv, ya) => {
    const o = cam.position.clone().sub(orb.target), a0 = Math.atan2(o.x, o.z), e0 = Math.asin(o.y / (o.length() || 1));
    let da = (g * RAD - a0) % (2 * Math.PI); if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    viaje = { t: ya ? 1 : 0, a0, da, e0, e1: elv * RAD, d0: o.length(), d1: lejos() };
  };
  const encuadra = () => { cam.aspect = W / H; cam.setViewOffset(W, H, 0, (hueco.bottom - hueco.top) / 2, W, H); cam.updateProjectionMatrix(); };
  orb.addEventListener('change', () => { sucio = Math.max(sucio, 2); });
  orb.addEventListener('start', () => { girado = true; viaje = null; });

  // Tocar un músculo dice cuál es
  const ray = new T.Raycaster(); let p0 = null;
  el.addEventListener('pointerdown', e => { p0 = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; });
  el.addEventListener('pointerup', e => {
    if (!alTocar || !ej || !p0 || Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 7 || performance.now() - p0[2] > 450) return;
    const q = el.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2), cam);
    C.mesh.computeBoundingSphere(); C.mesh.computeBoundingBox();
    const h = ray.intersectObject(C.mesh)[0]; if (!h) return alTocar(null);
    const g = GRUPOS[mapa.getImageData(Math.floor(h.uv.x * ib.width), Math.floor(h.uv.y * ib.height), 1, 1).data[0] & 31], x = ej.musculos[g] || 0;
    alTocar(NOMBRE[g] ? { nombre: NOMBRE[g], papel: ej.estira ? (x >= .9 ? 'Es el que más se estira' : x ? 'También se estira' : 'Aquí no se estira') : x >= .9 ? 'Músculo principal' : x ? 'Ayuda en este ejercicio' : 'Apenas trabaja aquí' } : null);
  });

  // El móvil puede cerrar el 3D para ahorrar memoria (sobre todo al cambiar de aplicación)
  let corte = 0;
  const vigila = () => { clearTimeout(corte); if (r.getContext().isContextLost() && !document.hidden) corte = setTimeout(() => { if (r.getContext().isContextLost()) alCaer(); }, 1500); };
  el.addEventListener('webglcontextlost', vigila);
  el.addEventListener('webglcontextrestored', () => { clearTimeout(corte); sucio = 4; alVolver(); });
  document.addEventListener('visibilitychange', () => { vigila(); sucio = 4; });

  const pinta = (q, dt) => {
    // Intensidad del músculo: la de la fase del 3D que va en el mismo sentido
    const A = Math.abs(q.a), B = Math.abs(q.b), j = ej.fases.findIndex(([, v], i) => Math.abs(v) === B && Math.abs(ej.fases.at(i - 1)[1]) === A);
    const meta = q.quieto ? (q.i % 2 ? .78 : 1) : j < 0 ? 1 : ej.fuerza[j];
    fuerza += (meta - fuerza) * (dt ? Math.min(1, dt * (q.quieto ? 2.2 : 7)) : 1);
    C.posar(ej.pose(q.t, C)); ej.coloca(eq, C);
    const u = mt.userData.u; u.uForma.value.set(C.forma[0]); u.uForma.value.set(C.forma[1], 6); u.uFuerza.value = fuerza;
    const o = cam.position.clone().sub(orb.target).setY(0).normalize(), d = new T.Vector3(o.z, 0, -o.x);
    luz.position.copy(orb.target).addScaledVector(o, 1.9).addScaledVector(d, -1.7).setY(3.6); luz.target.position.copy(orb.target);
    rel.position.copy(o).addScaledVector(d, 1.6).setY(.5); con.position.copy(o).multiplyScalar(-1.5).addScaledVector(d, .9).setY(1.4);
    // De lado, los discos de la barra se vuelven translúcidos para no tapar la figura
    const lado = Math.min(1, Math.max(0, (Math.abs(o.x) - .86) / .1)); for (const m of eq.barra.userData.discos) { m.opacity = 1 - lado * .82; m.depthWrite = lado < .3; }
    r.render(S, cam);
  };

  return {
    el, r, EJ,
    // Para hacer las imágenes fijas: una postura suelta, sin sombra en el suelo
    posa(k, t, tema, lado) { suelo.visible = false; this.pon(k, k); this.viste(tema); this.mide(lado, lado); girado = false; ir(ej.camara[0], ej.camara[1], true); viaje.d1 *= 1.32; this.dibuja({ t, a: 0, b: 1, i: 0 }); this.dibuja({ t: t + 1e-4, a: 0, b: 1, i: 0 }); return el.toDataURL('image/png'); },
    vivo: () => !r.getContext().isContextLost(),
    // Cambia de ejercicio. Si ya se ha girado la figura, la siguiente empieza en su vista normal
    pon(k, nombre, tocar) {
      alTocar = tocar || null; el.setAttribute('aria-label', 'Figura 3D: ' + nombre); el.style.pointerEvents = tocar ? '' : 'none';
      if (k === clave) return;
      clave = k; ej = EJ[k]; ultimo = null; girado = false;
      const usa = USA[ej.material]; for (const [n, g] of Object.entries(eq)) g.visible = usa.includes(n); eq.esterilla.position.set(0, 0, 0); eq.pared.rotation.y = 0; eq.kettleAsa.quaternion.identity();
      mt.activa(ej.musculos); eq.barra.userData.discosA(ej.discos || 1);
      const c = ej.camara; orb.target.set(0, c[3], ej.centroZ || 0); cam.position.copy(punto(c[0] * RAD, c[1] * RAD, 3)); viaje = null;
      if (W) ir(c[0], c[1], true); sucio = 4;
    },
    // Tamaño del lienzo y sitio que ocupan los textos de encima, en píxeles de pantalla
    mide(w, h, gap) {
      gap = { top: 0, bottom: 0, corta: false, ...gap };
      if (w === W && h === H && gap.top === hueco.top && gap.bottom === hueco.bottom && gap.corta === hueco.corta) return;
      if (w !== W || h !== H) r.setSize(w, h, false);
      W = w; H = h; hueco = { ...gap }; encuadra();
      if (ej && !girado) ir(ej.camara[0], ej.camara[1], true); sucio = 4;
    },
    despierta() { sucio = 4; }, // redibujar aunque nada haya cambiado (lienzo recién puesto)
    // t: 'claro' u 'oscuro' según el tema, o 'blanco' para ir sobre el rojo de Forja
    viste(t) {
      if (t === tono) return; tono = t;
      const claro = t !== 'oscuro', u = mt.userData.u; u.uBlanco.value = t === 'blanco' ? 1 : 0; u.uNuevo.value = 1; u.uClaro.value = claro ? 1 : 0; eq.barra.userData.viste(true, claro);
      [hemi.intensity, luz.intensity, rel.intensity, con.intensity] = t === 'blanco' ? [1.15, 2.5, .5, 1.2] : claro ? [.95, 4.1, .55, 3.4] : [.6, 4.3, .5, 5.2]; sucio = 4;
    },
    mira(g) { girado = true; ir(g, 8); if (matchMedia('(prefers-reduced-motion: reduce)').matches) viaje.t = 1; },
    angulo() { const o = cam.position.clone().sub(orb.target); return viaje ? (viaje.a0 + viaje.da) / RAD : Math.atan2(o.x, o.z) / RAD; },
    // Un fotograma. Solo dibuja si algo ha cambiado: en pausa no gasta
    dibuja(q, dt = 0) {
      if (!W || !ej || r.getContext().isContextLost()) return false;
      if (viaje) {
        viaje.t = Math.min(1, viaje.t + dt / .6); const u = viaje.t, s = u * u * (3 - 2 * u);
        cam.position.copy(punto(viaje.a0 + viaje.da * s, viaje.e0 + (viaje.e1 - viaje.e0) * s, viaje.d0 + (viaje.d1 - viaje.d0) * s)); if (u >= 1) viaje = null; sucio = 2;
      }
      orb.update();
      if (!ultimo || Math.abs(ultimo.t - q.t) > 1e-5 || ultimo.i !== q.i || (q.quieto && dt)) sucio = Math.max(sucio, 1);
      if (sucio <= 0) return true;
      sucio--; ultimo = q; pinta(q, dt); return true;
    },
  };
}
