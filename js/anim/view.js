// Vista de animación sobre <canvas>. Un único bucle requestAnimationFrame
// anima todas las vistas visibles; las que salen del DOM se liberan solas.
import { compile, sample, drawScene } from './skeleton.js';
import { EX } from '../data/exercises.js';
import { phasesOf, retime, phaseAt } from '../logic/tempo.js';
import { quiere3D, clave3D, recorrido, imagen3D } from '../tresd/mapa.js';
import { pide, deja, dibuja3D, falla3D } from '../tresd/figura.js';

const clips = new Map();
export function clipOf(ex) {
  if (!clips.has(ex.id)) clips.set(ex.id, compile(ex.anim || EX.plancha.anim)); // el cuerpo de pie no se mueve: cualquier recorrido le vale
  return clips.get(ex.id);
}
// Segundos que dura una repetición guiada
export const secPerRep = ex => { const c = clipOf(ex); return c.total / c.repsPerCycle; };

// Colores del tema, leídos de las variables CSS
const KEYS = { panel: '--panel', fig: '--fig', far: '--fig-far', hl: '--red', hlFar: '--red-soft', plate: '--plate', hub: '--hub', floor: '--line', prop: '--prop', mat: '--mat', shadow: '--shadow' };
let theme = null;
function themePalette() {
  if (theme) return theme;
  const probe = document.createElement('i');
  probe.style.display = 'none';
  document.body.append(probe);
  theme = {};
  for (const [k, v] of Object.entries(KEYS)) { probe.style.color = `var(${v})`; theme[k] = getComputedStyle(probe).color; }
  probe.remove();
  const [a, b, c] = theme.panel.match(/[\d.]+/g).map(Number); theme.light = (a + b + c) / 3 > (a <= 1 && b <= 1 && c <= 1 ? .5 : 128);
  return theme;
}
const resetTheme = () => { theme = null; for (const v of views) v.draw(); };
new MutationObserver(resetTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', resetTheme);

// Imágenes fijas de la figura 3D, para las listas y mientras se carga la de verdad
const stills = new Map();
const themeTone = () => themePalette().light ? 'claro' : 'oscuro';
function still(id, tone = themeTone()) {
  const src = imagen3D(id, tone); let x = stills.get(src);
  if (!x) {
    x = { img: new Image(), ok: false, bad: false }; stills.set(src, x);
    x.img.onload = () => { x.ok = true; for (const v of views) if (v.ex.id === id) v.draw(); };
    x.img.onerror = () => { x.bad = true; for (const v of views) if (v.ex.id === id) v.draw(); };
    x.img.src = src;
  }
  return x;
}
function drawStill(ctx, W, H, img, gap) {
  const top = (gap?.top || 0) + H * .05, h = H - top - (gap?.bottom || 0) - H * .05, w = W * .92, k = Math.min(w / img.width, h / img.height);
  ctx.clearRect(0, 0, W, H); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (W - img.width * k) / 2, top + (h - img.height * k) / 2, img.width * k, img.height * k);
}

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const views = new Set();
let raf = 0, last = 0;
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000);
  last = now;
  for (const v of views) {
    if (!v.c.isConnected) { v.destroy(); continue; }
    if (v.visible) v.step(dt);
  }
  raf = views.size ? requestAnimationFrame(tick) : 0;
}
function ensureLoop() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target.__av; if (v) { v.visible = e.isIntersecting; if (v.visible) v.draw(); } }));
const ro = new ResizeObserver(es => es.forEach(e => e.target.__av?.resize()));

// Sitio que ocupan los textos que van encima del dibujo, en píxeles de pantalla.
// phase: etiqueta de la fase (cuenta la más larga del ejercicio); under: lo que va pegado abajo
export const roomFor = (phase, under) => ex => {
  let top = 0, bottom = 0;
  if (phase) {
    const m = phase.cloneNode(); m.removeAttribute('id'); m.removeAttribute('aria-live'); m.setAttribute('aria-hidden', 'true');
    m.style.cssText = 'display:inline-block;visibility:hidden';
    phase.parentElement.append(m);
    for (const l of new Set(ex.anim.frames.map(f => f.l).filter(Boolean))) { m.textContent = l; top = Math.max(top, m.offsetTop + m.offsetHeight + 4); }
    m.remove();
  }
  if (under && under.offsetHeight) bottom = under.parentElement.clientHeight - under.offsetTop + 9;
  return { top, bottom };
};

export class AnimationView {
  constructor(canvas, ex, opts = {}) {
    this.c = canvas; canvas.__av = this;
    this.ctx = canvas.getContext('2d');
    this.speed = opts.speed ?? 1;
    this.playing = opts.autoplay ?? !reducedMotion;
    this.palette = opts.palette || null;
    this.onRep = opts.onRep; this.onLabel = opts.onLabel; this.onTick = opts.onTick;
    this.room = opts.room; this.gap = null; this.crop = !!opts.crop; // crop: la barra puede salirse por los lados, para ver la figura más grande
    this.visible = true;
    this.tone = opts.tone; this.primero = !!opts.first; // tono fijo de la figura 3D (si no, el del tema) y si va por delante de las demás
    this.live = !!opts.live; this.toca = !!opts.touch; // figura 3D en movimiento, y si se puede girar con el dedo
    this.tempo = opts.tempo || '';
    Object.assign(this, opts.mas); // tinta, enfoque… de la figura 3D (ver tresd/figura.js)
    this.set(ex, opts.at);
    views.add(this); io.observe(canvas); ro.observe(canvas);
    ensureLoop();
  }
  set(ex, at = 0) {
    this.ex = ex; this.d3 = (!this.palette || !!this.tone) && quiere3D() && !!clave3D(ex.id);
    if (this.live) { if (this.d3) pide(this); else deja(this); this.c.parentElement?.classList.toggle('for3d', this.d3); }
    this.phases = phasesOf(ex, this.tempo); this.clip = retime(clipOf(ex), this.phases);
    this.t = at * this.clip.total; this.reps = 0; this.label = null;
    this.resize();
  }
  // Ritmo de las repeticiones ('3-1-1'…; '' = el de la animación). phase: en qué fase va
  setTempo(id) { if ((this.tempo || '') === id) return; this.tempo = id; const r = this.reps; this.set(this.ex); this.reps = r; }
  get phase() { return this.phases ? phaseAt(this.phases, this.t) : null; }
  restart() { this.t = 0; this.reps = 0; this.draw(); }
  // Posición dentro del ciclo (0–1) y salto a un punto concreto o a la fase anterior/siguiente
  get pos() { return this.t / this.clip.total; }
  seek(frac) { this.t = Math.max(0, Math.min(.9999, frac)) * this.clip.total; this.draw(); }
  stepPhase(dir) {
    const fr = this.clip.frames, eps = .02;
    let i = fr.findIndex((f, k) => this.t >= f.t0 - eps && (k === fr.length - 1 || this.t < fr[k + 1].t0 - eps));
    if (i < 0) i = 0;
    const cur = fr[i];
    const j = dir > 0 ? (i + 1) % fr.length : (this.t > cur.t0 + eps ? i : (i - 1 + fr.length) % fr.length);
    this.t = fr[j].t0 + 1e-6; this.draw();
  }
  resize() {
    const r = this.c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.blank = false; }
    if (this.room) { const g = r.height ? this.room(this.ex) : null; this.gap = g && { top: g.top * dpr, bottom: g.bottom * dpr }; }
    this.draw();
  }
  step(dt) {
    if (this.d3 && !this.live && !still(this.ex.id, this.tone).bad) return; // imagen fija: nada que animar
    if (!this.playing) { if (this.d3 && this.live) this.scene(sample(this.clip, this.t), dt); return; }
    this.t += dt * this.speed;
    if (this.t >= this.clip.total) {
      const n = Math.floor(this.t / this.clip.total);
      this.t -= n * this.clip.total;
      this.reps += n * this.clip.repsPerCycle;
      this.onRep?.(this.reps);
    }
    this.draw(dt);
  }
  draw(dt = 0) {
    const s = sample(this.clip, this.t);
    if (s.label !== this.label) { this.label = s.label; this.onLabel?.(s.label); }
    this.scene(s, dt);
    this.onTick?.(this.t / this.clip.total);
  }
  // La figura: en 3D si se puede; si no, la imagen fija mientras carga o el muñeco de siempre
  scene(s, dt) {
    const { ctx, c } = this;
    if (this.d3) {
      if (this.live && dibuja3D(this, recorrido(this.ex.id, this.clip, this.t, this.reps), this.tone || themeTone(), dt)) { if (!this.blank) { ctx.clearRect(0, 0, c.width, c.height); this.blank = true; } return; }
      this.blank = false;
      const x = still(this.ex.id, this.tone);
      if (this.ex.id === 'cuerpo' && (x.bad || falla3D())) { this.sin3d?.(); ctx.clearRect(0, 0, c.width, c.height); return; }
      if (!x.bad && !(this.live && falla3D())) { if (x.ok) drawStill(ctx, c.width, c.height, x.img, this.gap); else ctx.clearRect(0, 0, c.width, c.height); return; }
    }
    drawScene(ctx, c.width, c.height, this.clip, s.pose, this.palette || themePalette(), this.gap);
  }
  redraw3d() { this.draw(); }
  destroy() { deja(this); views.delete(this); io.unobserve(this.c); ro.unobserve(this.c); }
}
