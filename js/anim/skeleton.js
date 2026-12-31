// Motor de animación 2D: esqueleto en vista lateral (mirando a la derecha).
// Unidades en metros, eje Y hacia arriba, suelo en y = 0.
//
// Convención de ángulos (grados):
//  - Extremidades: 0 = apunta hacia abajo, 90 = hacia delante, 180 = hacia arriba, -90 = hacia atrás.
//  - Tronco: 0 = vertical (hombros sobre la cadera), 90 = tumbado con la cabeza delante.
//
// Una pose se escribe así:
//  { root:[x,y], torso, head, arms|armN|armF, legs|legN|legF, anchor:[joint,x,y] }
//  Brazo: [hombro, codo] o { ik:[x,y], bend:[hx,hy] }   (IK = la mano va a ese punto)
//  Pierna: [cadera, rodilla, pie] o { ik:[x,y], bend:[hx,hy], foot }
//  anchor fija una articulación en un punto del mundo (p. ej. el tobillo en el suelo).
//  N = lado cercano, F = lado lejano (se dibuja más claro).

export const L = { torso: .55, neck: .09, head: .115, upper: .3, fore: .28, thigh: .45, shin: .45, foot: .15 };

const RAD = Math.PI / 180;
const limbDir = a => [Math.sin(a * RAD), -Math.cos(a * RAD)];
const torsoDir = t => [Math.sin(t * RAD), Math.cos(t * RAD)];
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const limbAng = (a, b) => Math.atan2(b[0] - a[0], -(b[1] - a[1])) / RAD;

function spec(s) {
  if (Array.isArray(s)) return { a: s[0], b: s[1], foot: s[2] ?? 90 };
  return { ...s, foot: s.foot ?? 90 };
}

// Cinemática directa: pose canónica -> puntos
export function fk(c) {
  const S = add(c.root, torsoDir(c.torso), L.torso);
  const hd = torsoDir(c.torso + c.head);
  const N = add(S, hd, L.neck);
  const H = add(N, hd, L.head);
  const arm = a => { const E = add(S, limbDir(a.sh), L.upper); return { E, W: add(E, limbDir(a.el), L.fore) }; };
  const leg = l => {
    const K = add(c.root, limbDir(l.hip), L.thigh);
    const A = add(K, limbDir(l.knee), L.shin);
    return { K, A, T: add(A, limbDir(l.foot), L.foot) };
  };
  return { R: c.root, S, N, H, aN: arm(c.armN), aF: arm(c.armF), lN: leg(c.legN), lF: leg(c.legF), torso: c.torso };
}

const JOINTS = {
  hip: p => p.R, shoulder: p => p.S, head: p => p.H,
  handN: p => p.aN.W, handF: p => p.aF.W, elbowN: p => p.aN.E, elbowF: p => p.aF.E,
  kneeN: p => p.lN.K, kneeF: p => p.lF.K, ankleN: p => p.lN.A, ankleF: p => p.lF.A,
  toeN: p => p.lN.T, toeF: p => p.lF.T,
};

// IK de dos segmentos: devuelve [articulación media, extremo]
function ik(S, T, a, b, hint) {
  const dx = T[0] - S[0], dy = T[1] - S[1];
  const d0 = Math.hypot(dx, dy) || 1e-4;
  const d = Math.min(Math.max(d0, Math.abs(a - b) + 1e-4), a + b - 1e-4);
  const ux = dx / d0, uy = dy / d0;
  const ca = (a * a + d * d - b * b) / (2 * a * d);
  const sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const c1 = [S[0] + a * (ux * ca - uy * sa), S[1] + a * (uy * ca + ux * sa)];
  const c2 = [S[0] + a * (ux * ca + uy * sa), S[1] + a * (uy * ca - ux * sa)];
  const m = [(S[0] + T[0]) / 2, (S[1] + T[1]) / 2];
  const dot = c => (c[0] - m[0]) * hint[0] + (c[1] - m[1]) * hint[1];
  const J = dot(c1) >= dot(c2) ? c1 : c2;
  const jx = T[0] - J[0], jy = T[1] - J[1], jl = Math.hypot(jx, jy) || 1;
  return [J, [J[0] + jx / jl * b, J[1] + jy / jl * b]];
}

// Pose escrita -> pose canónica (solo ángulos + raíz)
export function resolve(p) {
  const torso = p.torso ?? 0, head = p.head ?? 0;
  const armN = spec(p.armN ?? p.arms ?? [0, 0]);
  const armF = spec(p.armF ?? p.arms ?? p.armN ?? [0, 0]);
  const legN = spec(p.legN ?? p.legs ?? [0, 0]);
  const legF = spec(p.legF ?? p.legs ?? p.legN ?? [0, 0]);
  const arm = s => s.ik ? { sh: 0, el: 0 } : { sh: s.a, el: s.b };
  const leg = s => s.ik ? { hip: 0, knee: 0, foot: s.foot } : { hip: s.a, knee: s.b, foot: s.foot };
  const c = { root: p.root ? [...p.root] : [0, .95], torso, head, armN: arm(armN), armF: arm(armF), legN: leg(legN), legF: leg(legF) };

  if (p.anchor) {
    const [j, x, y] = p.anchor;
    const P = JOINTS[j](fk(c));
    c.root = [c.root[0] + x - P[0], c.root[1] + y - P[1]];
  }
  const S = add(c.root, torsoDir(torso), L.torso);
  const armIK = s => { const [E, W] = ik(S, s.ik, L.upper, L.fore, s.bend ?? [0, -1]); return { sh: limbAng(S, E), el: limbAng(E, W) }; };
  const legIK = s => { const [K, A] = ik(c.root, s.ik, L.thigh, L.shin, s.bend ?? [1, 0]); return { hip: limbAng(c.root, K), knee: limbAng(K, A), foot: s.foot }; };
  if (armN.ik) c.armN = armIK(armN);
  if (armF.ik) c.armF = armIK(armF);
  if (legN.ik) c.legN = legIK(legN);
  if (legF.ik) c.legF = legIK(legF);
  return c;
}

const la = (a, b, k) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;
function lerpPose(a, b, k) {
  const arm = (x, y) => ({ sh: la(x.sh, y.sh, k), el: la(x.el, y.el, k) });
  const leg = (x, y) => ({ hip: la(x.hip, y.hip, k), knee: la(x.knee, y.knee, k), foot: la(x.foot, y.foot, k) });
  return {
    root: [a.root[0] + (b.root[0] - a.root[0]) * k, a.root[1] + (b.root[1] - a.root[1]) * k],
    torso: la(a.torso, b.torso, k), head: la(a.head, b.head, k),
    armN: arm(a.armN, b.armN), armF: arm(a.armF, b.armF), legN: leg(a.legN, b.legN), legF: leg(a.legF, b.legF),
  };
}
const ease = k => .5 - .5 * Math.cos(Math.PI * k);

function equipPoint(eq, P) {
  if (!eq) return null;
  if (eq.at === 'back') {
    const t = P.torso * RAD;
    return [P.S[0] - Math.cos(t) * .07 - Math.sin(t) * .04, P.S[1] + Math.sin(t) * .07 - Math.cos(t) * .04];
  }
  return P.aN.W;
}

// Prepara la animación: resuelve poses, calcula duración y encuadre
export function compile(anim) {
  const frames = anim.frames.map(f => ({ pose: resolve(f.p), hold: f.hold ?? 0, d: f.d ?? 1, l: f.l ?? '' }));
  let total = 0;
  for (const f of frames) { f.t0 = total; total += f.hold + f.d; }
  const clip = { frames, total, props: anim.props || [], equip: anim.equip || null, hl: new Set(anim.hl || []), repsPerCycle: anim.reps ?? 1 };
  const b = { x0: Infinity, x1: -Infinity, y0: 0, y1: -Infinity };
  const grow = (p, r = 0) => { b.x0 = Math.min(b.x0, p[0] - r); b.x1 = Math.max(b.x1, p[0] + r); b.y0 = Math.min(b.y0, p[1] - r); b.y1 = Math.max(b.y1, p[1] + r); };
  for (let i = 0; i <= 40; i++) {
    const P = fk(sample(clip, total * i / 40).pose);
    [P.R, P.S, P.aN.E, P.aN.W, P.aF.E, P.aF.W, P.lN.K, P.lN.A, P.lN.T, P.lF.K, P.lF.A, P.lF.T].forEach(p => grow(p, .06));
    grow(P.H, L.head + .03);
    const e = equipPoint(clip.equip, P);
    if (e) grow(e, (clip.equip.r ?? .08) + (clip.equip.type === 'kettlebell' ? .12 : 0));
    for (const pr of clip.props) if (pr.type === 'line' && pr.at) { const o = JOINTS[pr.at](P); grow(add(o, pr.a), pr.w ?? .05); grow(add(o, pr.b), pr.w ?? .05); }
    if (clip.equip?.type === 'jumprope') { grow([P.aN.W[0] + .3, 0]); grow([P.aN.W[0], P.H[1] + .2]); }
  }
  if (clip.equip?.type === 'ropes') grow([ROPE_END[0] + .05, ROPE_END[1]]);
  for (const pr of clip.props) {
    if (pr.type === 'bench' || pr.type === 'mat' || pr.type === 'box' || pr.type === 'wall') { grow([pr.x0, pr.h ?? 0]); grow([pr.x1, 0]); }
    if (pr.type === 'bar') { grow([pr.x + .12, pr.y + .05]); grow([pr.x - .75, pr.y]); }
    if (pr.type === 'line' && !pr.at) { grow(pr.a, pr.w ?? .05); grow(pr.b, pr.w ?? .05); }
    if (pr.type === 'cable') { if (pr.px != null) grow([pr.px, pr.y]); grow([pr.x - .05, 0]); grow([pr.x + .05, Math.max(pr.y, pr.top ?? pr.y) + .06]); }
    if (pr.type === 'rower') { grow([-.75, 0]); grow([1.12, .64]); }
    if (pr.type === 'bike') { grow([-.3, 0]); grow([.85, 1.2]); }
    if (pr.type === 'ball') { grow([pr.x + pr.r, 0]); }
    if (pr.type === 'treadmill') { grow([-.8, 0]); grow([1.08, 1.3]); }
  }
  clip.bbox = b;
  return clip;
}

export function sample(clip, t) {
  const fr = clip.frames, n = fr.length;
  t = ((t % clip.total) + clip.total) % clip.total;
  let i = n - 1;
  while (i > 0 && fr[i].t0 > t) i--;
  const f = fr[i], g = fr[(i + 1) % n], u = t - f.t0;
  if (u < f.hold || n === 1) return { pose: f.pose, label: f.l, i };
  return { pose: lerpPose(f.pose, g.pose, ease(Math.min(1, (u - f.hold) / f.d))), label: f.l, i };
}

// Dónde están atadas las cuerdas de batalla (delante del deportista)
const ROPE_END = [1.75, .1], A_POST = [1.73, 1.83];

// Dibujo. room: alto que ocupan los textos de encima (top) y de abajo (bottom); la figura solo
// se mueve o se encoge si chocaría con ellos
export function drawScene(ctx, W, H, clip, pose, pal, room) {
  const b = clip.bbox, pad = .14;
  const bw = b.x1 - b.x0 + pad * 2, bh = b.y1 - b.y0 + pad * 2;
  // Sin sitio de verdad (lienzo oculto o a medio abrir), se dibuja como si no hubiera textos
  const fits = room && H - room.top - room.bottom > H * .3, top = fits ? room.top : 0, bottom = fits ? room.bottom : 0;
  const sc = Math.min(W / bw, H / bh, top || bottom ? (H - top - bottom) / (b.y1 - b.y0) : Infinity);
  const ox = W / 2 - (b.x0 + b.x1) / 2 * sc;
  let oy = H / 2 + (b.y0 + b.y1) / 2 * sc;
  if (top) oy = Math.max(oy, top + b.y1 * sc);
  if (bottom) oy = Math.min(oy, H - bottom + b.y0 * sc);
  const X = p => [ox + p[0] * sc, oy - p[1] * sc];
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const P = fk(pose);
  const line = (a, c, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w * sc; ctx.beginPath(); ctx.moveTo(...X(a)); ctx.lineTo(...X(c)); ctx.stroke(); };
  const dot = (p, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(...X(p), r * sc, 0, Math.PI * 2); ctx.fill(); };
  const rect = (x0, y0, x1, y1, col) => { ctx.fillStyle = col; const [a, c] = [X([x0, y1]), X([x1, y0])]; ctx.fillRect(a[0], a[1], c[0] - a[0], c[1] - a[1]); };

  // Suelo y sombra
  ctx.strokeStyle = pal.floor; ctx.lineWidth = Math.max(1, .012 * sc);
  ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.stroke();
  ctx.fillStyle = pal.shadow; ctx.beginPath();
  ctx.ellipse(X([P.R[0], 0])[0], oy, .45 * sc, .035 * sc, 0, 0, Math.PI * 2); ctx.fill();

  // Accesorios
  for (const pr of clip.props) {
    if (pr.type === 'mat') rect(pr.x0, 0, pr.x1, .025, pal.mat);
    if (pr.type === 'box' || pr.type === 'wall') rect(pr.x0, 0, pr.x1, pr.h, pal.prop);
    if (pr.type === 'ball') dot([pr.x, pr.r], pr.r, pal.prop);
    if (pr.type === 'bench') {
      rect(pr.x0, pr.h - .07, pr.x1, pr.h, pal.prop);
      rect(pr.x0 + .06, 0, pr.x0 + .1, pr.h - .07, pal.prop);
      rect(pr.x1 - .1, 0, pr.x1 - .06, pr.h - .07, pal.prop);
    }
    if (pr.type === 'bar') {
      line([pr.x - .72, 0], [pr.x - .72, pr.y], .05, pal.prop);
      line([pr.x - .72, pr.y], [pr.x + .08, pr.y], .035, pal.prop);
    }
    if (pr.type === 'line') {
      // Con 'at', a y b son relativos a una articulación (p. ej. la plataforma de la prensa sigue a los pies)
      const o = pr.at ? JOINTS[pr.at](P) : [0, 0];
      line(add(o, pr.a), add(o, pr.b), pr.w ?? .05, pal.prop);
    }
    if (pr.type === 'rower') {
      // Remo de máquina: raíl, asiento que sigue a la cadera, reposapiés, volante y cadena hasta las manos
      rect(-.72, .17, .78, .22, pal.prop);
      rect(-.7, 0, -.64, .17, pal.prop); rect(.62, 0, .7, .17, pal.prop);
      rect(P.R[0] - .14, .23, P.R[0] + .12, .29, pal.prop);
      line([.6, .2], [.7, .46], .05, pal.prop);
      rect(.78, 0, 1.08, .3, pal.prop);
      dot([.93, .44], .19, pal.prop); dot([.93, .44], .08, pal.plate);
      ctx.strokeStyle = pal.plate; ctx.lineWidth = Math.max(1, .012 * sc);
      ctx.beginPath(); ctx.moveTo(...X([.82, .5])); ctx.lineTo(...X(P.aN.W)); ctx.stroke();
    }
    if (pr.type === 'bike') {
      // Bici estática: base, tija, manillar, volante y bielas que siguen a los tobillos
      const C = pr.crank;
      rect(-.28, 0, .82, .05, pal.prop);
      line([-.05, .05], [.18, .62], .06, pal.prop);
      line([.02, .89], [.2, .36], .06, pal.prop);
      rect(-.13, .88, .14, .93, pal.prop);
      line([.2, .36], [.62, .42], .055, pal.prop);
      line([.62, .42], [.6, 1.1], .05, pal.prop);
      line([.56, 1.12], [.72, 1.12], .045, pal.prop);
      dot([.64, .3], .17, pal.prop); dot([.64, .3], .06, pal.plate);
      ctx.strokeStyle = pal.plate; ctx.lineWidth = Math.max(1, .01 * sc);
      ctx.beginPath(); ctx.arc(...X(C), pr.r * sc, 0, Math.PI * 2); ctx.stroke();
      line(C, P.lF.A, .025, pal.plate); line(C, P.lN.A, .025, pal.plate);
      dot(C, .03, pal.hub);
    }
    if (pr.type === 'treadmill') {
      // Cinta de correr: banda, base, columna con la consola y la barandilla
      rect(-.78, 0, 1.0, .1, pal.prop);
      rect(-.75, .1, .95, .17, pal.plate);
      line([.95, .14], [.86, 1.18], .06, pal.prop);
      rect(.72, 1.16, 1.06, 1.28, pal.prop);
      line([.82, 1.08], [.38, 1.05], .04, pal.prop);
    }
    if (pr.type === 'cable') {
      // Columna de polea con la pila de placas y el cable hasta la mano (o el tobillo)
      const top = Math.max(pr.y, pr.top ?? pr.y);
      rect(pr.x - .05, 0, pr.x + .05, top + .04, pal.prop);
      for (let k = 0; k < 6; k++) rect(pr.x - .035, .12 + k * .07, pr.x + .035, .17 + k * .07, pal.plate);
      const end = pr.to === 'ankle' ? P.lN.A : P.aN.W, px = pr.px ?? pr.x + (end[0] > pr.x ? .07 : -.07);
      if (pr.px != null) line([pr.x, top + .02], [pr.px, top + .02], .04, pal.prop); // brazo superior hasta la polea
      dot([px, pr.y], .045, pal.plate);
      ctx.strokeStyle = pal.plate; ctx.lineWidth = Math.max(1, .012 * sc);
      ctx.beginPath(); ctx.moveTo(...X([px, pr.y])); ctx.lineTo(...X(end)); ctx.stroke();
    }
  }

  const hl = clip.hl;
  const col = (seg, far) => hl.has(seg) ? (far ? pal.hlFar : pal.hl) : (far ? pal.far : pal.fig);
  const leg = (l, far) => { line(P.R, l.K, .085, col('thigh', far)); line(l.K, l.A, .07, col('shin', far)); line(l.A, l.T, .05, far ? pal.far : pal.fig); };
  const arm = (a, far) => { line(P.S, a.E, .068, col('upper', far)); line(a.E, a.W, .058, col('fore', far)); dot(a.W, .038, far ? pal.far : pal.fig); };
  const eq = clip.equip, E = equipPoint(eq, P);
  const dumbbell = (p, far) => { dot(p, .07, far ? pal.far : pal.plate); dot(p, .028, far ? pal.fig : pal.hub); };

  leg(P.lF, true);
  arm(P.aF, true);
  if (eq?.type === 'dumbbell') dumbbell(P.aF.W, true);
  line(P.R, P.S, .13, col('torso', false));
  if (hl.has('glute')) dot(P.R, .085, pal.hl);
  line(P.S, P.N, .06, pal.fig);
  dot(P.H, L.head, pal.fig);
  if (eq?.type === 'barbell') {
    const r = eq.r ?? .2;
    dot(E, r, pal.plate); dot(E, r * .55, pal.hub); dot(E, r * .4, pal.plate); dot(E, .03, pal.hub);
  }
  leg(P.lN, false);
  arm(P.aN, false);
  if (eq?.type === 'dumbbell') dumbbell(P.aN.W, false);
  if (eq?.type === 'jumprope') {
    // La comba girando: un óvalo fino y algo transparente (efecto de movimiento)
    const top = P.H[1] + .17, bot = -.01, rx = .15, W0 = P.aN.W;
    ctx.save(); ctx.globalAlpha = .55; ctx.strokeStyle = pal.plate; ctx.lineWidth = Math.max(1, .016 * sc);
    ctx.beginPath(); ctx.ellipse(...X([W0[0] + rx, (top + bot) / 2]), rx * sc, (top - bot) / 2 * sc, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (eq?.type === 'ropes') {
    // Cuerdas de batalla: de cada mano al anclaje, con una onda que sigue a la mano
    ctx.strokeStyle = pal.plate; ctx.lineCap = 'round';
    for (const [w, far] of [[P.aF.W, true], [P.aN.W, false]]) {
      const k = (w[1] - .85) * 1.6, A = ROPE_END;
      ctx.globalAlpha = far ? .5 : 1; ctx.lineWidth = .035 * sc;
      ctx.beginPath(); ctx.moveTo(...X(w));
      ctx.bezierCurveTo(...X([w[0] + .35, w[1] + k * .6]), ...X([w[0] + .75, A[1] + .1 - k * .5]), ...X([(w[0] + A[0]) / 2 + .25, A[1] + .12 + k * .25]));
      ctx.quadraticCurveTo(...X([A[0] - .2, A[1] + .05 - k * .15]), ...X(A));
      ctx.stroke();
    }
    ctx.globalAlpha = 1; rect(A_POST[0], 0, A_POST[1], .2, pal.prop);
  }
  if (eq?.type === 'kettlebell') {
    const c = [E[0], E[1] - .13];
    ctx.strokeStyle = pal.plate; ctx.lineWidth = .03 * sc;
    ctx.beginPath(); ctx.arc(...X([E[0], E[1] - .06]), .06 * sc, Math.PI, 0); ctx.stroke();
    dot(c, .1, pal.plate); dot([c[0] + .03, c[1] + .03], .025, pal.hub);
  }
}
