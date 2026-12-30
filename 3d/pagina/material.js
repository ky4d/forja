import * as T from './three.js';
const M = (c, r = .5, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), cil = (r, l, mat, seg = 40) => { const x = new T.Mesh(new T.CylinderGeometry(r, r, l, seg), mat); x.rotation.z = Math.PI / 2; return x; };
export function materiales() {
  const acero = M(0xb9bec8, .32, .75), goma = M(0x23262d, .7), rojo = M(0xe8401c, .55), discoG = goma.clone(), discoR = rojo.clone(), piel = M(0x2b2f38, .75), tubo = M(0x6b7280, .45, .5), g = {};
  discoG.transparent = discoR.transparent = true;
  const barra = new T.Group(); barra.add(cil(.014, 1.32, acero, 20)); for (const k of [1, -1]) { const e = cil(.025, .4, acero, 24); e.position.x = k * .86; barra.add(e); const c = cil(.036, .02, acero, 24); c.position.x = k * .665; barra.add(c); [[.225, .045, discoG, .7], [.225, .012, discoR, .7285], [.165, .034, discoG, .752]].forEach(([r, l, m, x]) => { const d = new T.Mesh(new T.LatheGeometry([[.026, -l / 2], [r - .012, -l / 2], [r, -l / 2 + .01], [r, l / 2 - .01], [r - .012, l / 2], [.026, l / 2]].map(p => new T.Vector2(...p)), 56), m); d.rotation.z = Math.PI / 2; d.position.x = k * x; barra.add(d); }); }
  g.barra = barra; g.barra.userData.discos = [discoG, discoR]; g.barra.userData.viste = (n, claro) => { goma.color.set(n && !claro ? 0x4b505c : 0x23262d); piel.color.set(n && !claro ? 0x3a3f4b : 0x2b2f38); discoR.color.set(n ? (claro ? 0x4a4f5a : 0x6a707e) : 0xe8401c); discoG.color.set(n ? (claro ? 0x1b1d22 : 0x30343d) : 0x23262d); };
  const banco = new T.Group(), caja = (x, y, z, w, h, d, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); banco.add(b); return b; }; caja(0, .395, -.03, .29, .075, 1.25, piel); caja(0, .345, -.03, .24, .03, 1.18, tubo); for (const z of [.42, -.5]) { caja(0, .18, z, .05, .32, .05, tubo); caja(0, .02, z, .46, .04, .06, tubo); } g.banco = banco;
  // barra fija y paralelas: tubos con sus postes y pies
  const poste = (G, x, z, h) => { const b = new T.Mesh(new T.CylinderGeometry(.024, .024, h, 20), tubo); b.position.set(x, h / 2, z); G.add(b); }, pata = (G, x, z, w, d) => { const b = new T.Mesh(new T.BoxGeometry(w, .035, d), tubo); b.position.set(x, .0175, z); G.add(b); };
  g.fija = new T.Group(); const bf = cil(.0145, 1.24, acero, 24); bf.position.y = 2.16; g.fija.add(bf); for (const k of [1, -1]) { poste(g.fija, k * .62, 0, 2.2); pata(g.fija, k * .62, 0, .07, .8); }
  g.paralelas = new T.Group(); for (const k of [1, -1]) { const b = new T.Mesh(new T.CylinderGeometry(.019, .019, .84, 24), acero); b.rotation.x = Math.PI / 2; b.position.set(k * .275, 1.12, 0); g.paralelas.add(b); for (const z of [.4, -.4]) poste(g.paralelas, k * .275, z, 1.13); pata(g.paralelas, k * .275, 0, .07, .95); }
  for (const s of ['L', 'R']) { const p = new T.Group(); p.add(cil(.015, .13, acero, 20)); for (const k of [1, -1]) { const d = cil(.052, .06, goma, 6); d.position.x = k * .085; p.add(d); } g['pesa' + s] = p; }
  return g;
}
export const USA = { barra: ['barra'], banco: ['barra', 'banco'], mancuernas: ['pesaL', 'pesaR'], fija: ['fija'], paralelas: ['paralelas'], nada: [] };
