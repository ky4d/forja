// Material de casa: gomas, mochila, garrafas, muebles y accesorios pequeños.
import * as T from './three.js';
const V = (x, y, z) => new T.Vector3(x, y, z), M = (c, r = .6, m = 0, x = {}) => Object.assign(new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), x);
// Caja con los bordes redondeados
const blando = (w, h, d, r, n = 10) => { const g = new T.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, q = g.attributes.normal, a = [w / 2 - r, h / 2 - r, d / 2 - r], f = (v, l) => Math.min(l, Math.max(-l, v)); for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), c = V(f(v.x, a[0]), f(v.y, a[1]), f(v.z, a[2])), u = v.sub(c).normalize(); q.setXYZ(i, u.x, u.y, u.z); c.addScaledVector(u, r); p.setXYZ(i, c.x, c.y, c.z); } return g; };
const pon = (G, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); G.add(o); return o; };
// Punto de una línea quebrada, de 0 a 1 según su longitud
export const sigue = P => { const l = P.slice(1).map((p, i) => p.distanceTo(P[i])), L = l.reduce((a, b) => a + b, 0) || 1; return u => { let s = u * L, i = 0; while (i < l.length - 1 && s > l[i]) s -= l[i++]; return P[i].clone().lerp(P[i + 1], Math.min(1, s / (l[i] || 1))); }; };
// Banda plana de n tramos: traza(f, ancho) la dobla por los puntos f(0…1); ancho puede cambiar por el camino
const banda = (G, n, m) => {
  const g = new T.BufferGeometry(), pos = new T.BufferAttribute(new Float32Array((n + 1) * 6), 3), ix = []; g.setAttribute('position', pos); for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
  const o = pon(G, g, m); o.frustumCulled = false; m.side = 2;
  o.userData.traza = (f, w) => { for (let i = 0; i <= n; i++) { const u = i / n, p = f(u), a = typeof w === 'function' ? w(u) : w; pos.setXYZ(i * 2, p.x + a.x, p.y + a.y, p.z + a.z); pos.setXYZ(i * 2 + 1, p.x - a.x, p.y - a.y, p.z - a.z); } pos.needsUpdate = true; g.computeVertexNormals(); }; return o;
};

export function objetos(g, { cil, cj, entre, soga }) {
  const elas = M(0xff6a33, .55), negro = M(0x2b2f38, .7), acero = M(0xb9bec8, .35, .7), mad = M(0xb98a5a, .65), osc = M(0x8f6840, .75), tela = M(0x55617a, .9), lona = M(0x3f4d6b, .85), lona2 = M(0x5a6a8d, .85), cinta = M(0x222731, .8), rizo = M(0xe9e4da, .95);
  // Goma larga con dos asas: un tramo por mano y otro que los une
  { const G = g.goma = new T.Group(), u = G.userData; for (const s of ['L', 'R']) { u[s] = soga(G, 16, .0065, elas); const a = u['asa' + s] = new T.Group(); a.add(cil(.0165, .115, negro, 20)); for (const k of [1, -1]) entre(a, V(k * .057, 0, 0), V(k * .012, 0, .075), .005, negro); G.add(a); } u.une = soga(G, 14, .0065, elas); }
  { const G = g.mini = new T.Group(); G.userData.aro = banda(G, 48, M(0xff6a33, .6)).userData.traza; }
  // Puerta: una sola cara, así desde atrás no tapa la figura
  { const G = g.puerta = new T.Group(), c = new T.BufferGeometry(), q = (w, h, z) => [-w, 0, z, w, 0, z, w, h, z, -w, h, z]; c.setAttribute('position', new T.BufferAttribute(new Float32Array(q(.41, 2.04, 0)), 3)); c.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); c.setIndex([0, 1, 2, 0, 2, 3]); pon(G, c, M(0x9aa2b2, .8)).receiveShadow = true; const m = M(0x6f7788, .8); for (const k of [1, -1]) cj(G, k * .445, 1.04, -.005, .07, 2.08, .03, m); cj(G, 0, 2.08, -.005, .96, .08, .03, m); entre(G, V(.34, 1, .0), V(.34, 1, .05), .011, acero); entre(G, V(.34, 1, .05), V(.24, 1, .05), .011, acero); G.userData.tope = cj(G, 0, 2.035, .018, .06, .035, .03, negro); }
  // Mochila: el asa de cada lado queda en y = 0 cuando se lleva en las manos
  { const G = g.mochila = new T.Group(), u = G.userData; const b = u.bolsa = new T.Group(); pon(b, blando(.29, .42, .17, .06), lona); pon(b, blando(.225, .2, .07, .03), lona2, 0, -.075, -.085); cj(b, 0, .055, -.0865, .2, .008, .006, cinta); G.add(b); u.asas = ['L', 'R'].map(() => banda(G, 28, M(0x222731, .85)).userData.traza); u.mango = banda(G, 10, M(0x222731, .85)).userData.traza; }
  // Garrafa de agua: el asa, en el origen
  for (const s of ['L', 'R']) { const G = g['garrafa' + s] = new T.Group(), P = (a, n = 36) => new T.LatheGeometry(a.map(p => new T.Vector2(...p)), n); pon(G, P([[0, -.345], [.072, -.345], [.083, -.332], [.083, -.27], [.079, -.262], [.083, -.254], [.083, -.2], [.079, -.192], [.083, -.184], [.083, -.142], [.07, -.108], [.032, -.078], [.022, -.07], [.022, -.052], [0, -.052]]), M(0x8cc6ee, .18, 0, { transparent: true, opacity: .62 })); pon(G, P([[0, -.066], [.026, -.066], [.026, -.04], [0, -.04]], 24), M(0x2f7fd0, .5)); const a = M(0x2f7fd0, .5); entre(G, V(-.05, 0, 0), V(.05, 0, 0), .0145, a); for (const k of [1, -1]) entre(G, V(k * .05, .001, 0), V(k * .024, -.068, 0), .008, a); }
  { const G = g.silla = new T.Group(); cj(G, 0, .43, 0, .42, .04, .42, mad); for (const x of [.18, -.18]) { cj(G, x, .205, .18, .036, .41, .036, osc); cj(G, x, .44, -.19, .036, .88, .036, osc); } for (const y of [.6, .72, .85]) cj(G, 0, y, -.19, .35, .06, .018, mad); cj(G, 0, .2, -.19, .33, .03, .02, osc); }
  { const G = g.sofa = new T.Group(); pon(G, blando(1.05, .2, .58, .045), tela, 0, .33, 0); pon(G, blando(1.05, .17, .56, .02), M(0x47526a, .9), 0, .145, 0); for (const x of [.46, -.46]) for (const z of [.22, -.22]) cj(G, x, .03, z, .05, .06, .05, osc); }
  // Mesa: el borde que se agarra, en z = 0
  { const G = g.mesa = new T.Group(); G.userData.tabla = pon(G, blando(1.25, .032, .78, .012, 12), mad, 0, 0, .385); G.userData.patas = [1, -1].flatMap(k => [.1, .68].map(z => [cj(G, k * .56, 0, z, .055, 1, .055, osc), k])); }
  { const G = g.escalon = new T.Group(); cj(G, 0, .075, .17, .56, .15, .3, mad); cj(G, 0, .141, .032, .57, .018, .03, osc); }
  { const G = g.toalla = new T.Group(); pon(G, blando(.36, .022, .24, .01), rizo, 0, .011, 0).receiveShadow = true; }
  { const G = g.toallaL = new T.Group(); G.userData.traza = banda(G, 40, M(0xe9e4da, .95)).userData.traza; }
  { const G = g.rueda = new T.Group(); G.add(cil(.09, .04, negro, 44), cil(.092, .018, elas, 44), cil(.05, .046, acero, 30), cil(.0125, .37, acero, 18)); for (const k of [1, -1]) { const m = cil(.0155, .115, negro, 20); m.position.x = k * .127; G.add(m); } }
  { const G = g.fitball = new T.Group(), n = 40; pon(G, new T.LatheGeometry(Array.from({ length: n + 1 }, (_, i) => new T.Vector2(Math.max(0, Math.sin(Math.PI * i / n)) * .3, -Math.cos(Math.PI * i / n) * .3)), 60), M(0x6d7fa6, .45)); for (const y of [-.12, -.04, .04, .12]) { const o = new T.Mesh(new T.LatheGeometry([[0, 0], [.004, .002], [.004, -.002]].map(([x, h]) => new T.Vector2(Math.sqrt(.09 - y * y) + x, y + h)), 60), M(0x5a6a8d, .5)); G.add(o); } }
  { const G = g.trx = new T.Group(), u = G.userData; for (const s of ['L', 'R']) { u[s] = banda(G, 2, M(0x222731, .8)).userData.traza; const a = u['asa' + s] = new T.Group(); a.add(cil(.0165, .12, negro, 20)); for (const k of [1, -1]) entre(a, V(k * .06, 0, 0), V(0, 0, .12), .0055, M(0xff6a33, .6)); G.add(a); } }
  // Marcas en el suelo para que se note que se avanza
  { const G = g.camino = new T.Group(); G.userData.rayas = Array.from({ length: 5 }, () => { const o = cj(G, 0, .001, 0, .62, .002, .03, M(0x8b93a5, .9, 0, { transparent: true })); return o; }); }
}
export const USA_CASA = { goma: ['goma'], gomaPuerta: ['goma', 'puerta'], gomaEst: ['goma', 'esterilla'], mochila: ['mochila'], garrafas: ['garrafaL', 'garrafaR'], paseo: ['garrafaL', 'garrafaR', 'camino'], sillaToalla: ['silla', 'toallaL'], silla: ['silla'], sofa: ['sofa'], mesa: ['mesa'], escalon: ['escalon', 'pared'], toalla: ['toalla'], mini: ['mini'], miniEst: ['mini', 'esterilla'], rueda: ['rueda', 'esterilla'], fitball: ['fitball'], trx: ['trx', 'puerta'] };
