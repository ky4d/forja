// Logros: nivel y experiencia, reto del mes, próximos logros y todas las medallas
// por categoría. También el bloque de celebración del final de cada entreno.
import { an, pop, calm, seen, whenSeen } from '../anim/motion.js';
import { CATS, ACH, evaluate, syncAchievements, markSeen, nextUp, tierName, medalOf, fmtValue, levelOf, TIERS } from '../logic/achievements.js';
import { esc, $$, parseISO } from '../util.js';

let cat = 'todos';

// Iconos de línea (24×24) para el centro de cada medalla
const ICONS = {
  bandera: '<path d="M7 21V4m0 1h10l-2 4 2 4H7"/>',
  calendario: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4m6-4v4"/>',
  llama: '<path d="M12 21c-4 0-6-2.6-6-6 0-3 2-5 3-7 .5 2 1.5 3 2.5 3C11 8 12 5 14 3c1 4 4 6 4 11 0 4-2.5 7-6 7z"/>',
  reloj: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 2.5h4"/>',
  estrella: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  trofeo: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.8M16 6h3.5c0 3-1.5 4.5-3.7 4.8M12 13v4m-4 3h8l-1-3H9z"/>',
  pesa: '<path d="M3 9v6m3-8v10m12-10v10m3-8v6M6 12h12"/>',
  rayo: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
  pila: '<rect x="4" y="15" width="16" height="4.5" rx="1"/><rect x="6" y="10" width="12" height="4.5" rx="1"/><rect x="8" y="5" width="8" height="4.5" rx="1"/>',
  barras: '<path d="M5 20V11m5 9V6m5 14v-7m5 7V3"/>',
  diana: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  bascula: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M8.5 9a5 5 0 0 1 7 0l-2.5 2.5"/>',
  brujula: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  cuerpo: '<circle cx="12" cy="4.5" r="2"/><path d="M5 9l7 1.5L19 9M12 10.5V15m0 0l-3 6m3-6l3 6"/>',
  lapiz: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5-11 11zM14 7l3.5 3.5"/>',
  escudo: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  camara: '<path d="M3.5 8.5h3.5l1.8-2.5h6.4l1.8 2.5h3.5v10.5h-17z"/><circle cx="12" cy="13.5" r="3.5"/>',
  regla: '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6.5 8v3.5M10 8v2.5M13.5 8v3.5M17 8v2.5"/>',
  secreto: '<path d="M9.2 9a2.9 2.9 0 1 1 3.9 2.7c-.7.3-1.1.9-1.1 1.6V14.5M12 18v.5"/>',
};

export function medal(a, tier, size = 64) {
  const m = medalOf(a, tier), locked = !tier, icon = locked && a.secret ? 'secreto' : a.icon;
  return `<svg class="medal m${m}${locked ? ' locked' : ''}" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <path class="rib" d="M20 2h10l4 14h-10zM44 2H34l-4 14h10z"/>
    <circle class="disc" cx="32" cy="38" r="23"/><circle class="ring" cx="32" cy="38" r="18.5"/>
    <g class="ico" transform="translate(20 26)">${ICONS[icon]}</g></svg>`;
}

const dlong = d => parseISO(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const pctBar = (p, label) => `<div class="abar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}" aria-label="${esc(label)}"><i style="width:${Math.round(p * 100)}%"></i></div>`;

// Aro de nivel, con la parte que llevas del siguiente
const part = L => (L.xp - L.from) / (L.to - L.from) * 100;
export const levelRing = L => `<div class="lvring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${part(L).toFixed(1)} 100"/></svg><b>${L.n}</b></div>`;

// El aro se llena desde la experiencia de antes; si has subido de nivel, da la vuelta y cambia el número
export function playLevel(ring, xp0, xp1, delay = 0) {
  if (!ring || calm() || !(xp1 > xp0)) return;
  const a = levelOf(xp0), b = levelOf(xp1), fg = ring.querySelector('.fg'), n = ring.querySelector('b'), dash = v => ({ strokeDasharray: `${v} 100` });
  const up = b.n > a.n; if (up) n.textContent = a.n;
  const one = an(fg, [dash(part(a)), dash(up ? 100 : part(b))], 700, { delay, easing: up ? 'ease-in' : undefined, fill: 'both' });
  const end = () => { one?.cancel(); if (!up) return; n.textContent = b.n; pop(n); an(fg, [dash(0), dash(part(b))], 450); };
  if (one) one.onfinish = end; else end();
}

// Lo que suma el entreno que acabas de terminar
export const levelGainHTML = (xp0, xp1) => { const L = levelOf(xp1); return xp1 > xp0 ? `<a class="lvgain" href="#logros">${levelRing(L)}<span><strong>Nivel ${L.n} · ${esc(L.title)}</strong><span>+${(xp1 - xp0).toLocaleString('es-ES')} puntos de experiencia hoy</span></span></a>` : ''; };

function card(r) {
  const { a, tier, value, next, max } = r;
  const hidden = a.secret && !tier;
  const fresh = tier && !r.seen;
  const target = next ?? a.tiers.at(-1);
  const steps = a.tiers.length > 1 ? `<div class="atiers" aria-label="Grados">${a.tiers.map((t, i) => `<span class="t${i + 1}${tier > i ? ' on' : ''}" title="${TIERS[i]}: ${esc(fmtValue(a, t))}">${TIERS[i]}</span>`).join('')}</div>` : '';
  return `<article class="ach${tier ? ' got' : ''}${fresh ? ' fresh' : ''}${hidden ? ' secret' : ''}">
    ${medal(a, tier)}
    <div class="abody">
      <h3>${hidden ? 'Logro secreto' : esc(a.name)}${fresh ? ' <span class="anew">Nuevo</span>' : ''}</h3>
      <p class="adesc">${hidden ? `Pista: ${esc(a.hint)}` : esc(max ? a.desc(a.tiers.at(-1)) : a.desc(target))}</p>
      ${steps}
      ${hidden ? '' : max ? `<p class="adone">${a.tiers.length > 1 ? 'Oro conseguido' : 'Conseguido'}${r.date ? ` el ${esc(dlong(r.date))}` : ''} · ${esc(fmtValue(a, value))}</p>`
        : a.tiers.length === 1 ? '<p class="aval">Pendiente</p>'
        : `${pctBar(r.progress, a.name)}<p class="aval"><b>${esc(fmtValue(a, value))}</b> de ${esc(fmtValue(a, target))}${tier ? ` · ya tienes ${esc(tierName(a, tier).toLowerCase())}` : ''}</p>`}
    </div></article>`;
}

export function render(app) {
  syncAchievements();
  draw(app);
  // La primera vez se llena entero; después, solo lo ganado desde la última visita
  const xp = evaluate().xp, was = seen('xp', xp);
  playLevel($$('.alevel .lvring', app)[0], was ?? levelOf(xp).from, xp, 250);
  $$('.ach.fresh .medal', app).forEach((m, i) => whenSeen(m, [an(m, [{ transform: 'perspective(300px) rotateY(-360deg)' }, { transform: 'perspective(300px) rotateY(0)' }], 900, { delay: 150 + Math.min(i, 5) * 90 })]));
  markSeen();
  return () => { cat = 'todos'; };
}

function draw(app) {
  const ev = evaluate(), L = ev.level, ch = ev.challenge;
  const got = ev.list.filter(r => r.tier), tiersGot = ev.list.reduce((s, r) => s + r.tier, 0), tiersAll = ev.list.reduce((s, r) => s + r.a.tiers.length, 0);
  const up = nextUp(ev);
  const shown = ev.list.filter(r => cat === 'todos' || r.a.cat === cat);
  const doneMonths = ev.past.filter(m => m.done).length;
  const lp = part(L) / 100;

  app.innerHTML = `<section class="wrap pad achpage">
    <h1>Logros</h1>
    <p class="lead">Cada entrenamiento suma experiencia y te acerca a nuevas medallas. Cuentan también los entrenamientos que ya tenías guardados.</p>

    <div class="alevel">
      ${levelRing(L)}
      <div class="lvtext">
        <span class="ctype">Nivel ${L.n}</span>
        <h2>${esc(L.title)}</h2>
        <p>${L.xp.toLocaleString('es-ES')} puntos de experiencia · te faltan <b>${(L.to - L.xp).toLocaleString('es-ES')}</b> para el nivel ${L.n + 1}</p>
        ${pctBar(lp, 'Progreso hasta el siguiente nivel')}
        <p class="small muted">Cada entrenamiento da 20 puntos, cada serie 1, y cada medalla entre 50 y 200.</p>
      </div>
      <div class="lvstats"><div><b>${got.length}</b><span>de ${ev.list.length} logros</span></div><div><b>${tiersGot}</b><span>de ${tiersAll} medallas</span></div><div><b>${doneMonths}</b><span>${doneMonths === 1 ? 'reto superado' : 'retos superados'}</span></div></div>
    </div>

    <div class="two">
      <div class="panel achall${ch.done ? ' done' : ''}">
        <span class="ctype">Reto de ${esc(parseISO(ch.key + '-01').toLocaleDateString('es-ES', { month: 'long' }))}</span>
        <h3>${esc(ch.name)}</h3>
        ${pctBar(ch.value / ch.target, 'Progreso del reto')}
        <p>${ch.done ? '<b>¡Reto superado!</b> El mes que viene habrá otro.' : `<b>${ch.value}</b> de ${ch.target} ${esc(ch.unit)} · ${ch.daysLeft ? `quedan ${ch.daysLeft} ${ch.daysLeft === 1 ? 'día' : 'días'}` : 'último día'}`}</p>
        ${ev.past.length > 1 ? `<div class="amonths" aria-label="Retos de meses anteriores">${ev.past.slice(-12, -1).map(m => `<span class="${m.done ? 'ok' : ''}" title="${esc(parseISO(m.key + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}: ${esc(m.name)} (${m.done ? 'superado' : `${m.value} de ${m.target}`})">${esc(parseISO(m.key + '-01').toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''))}</span>`).join('')}</div>` : ''}
      </div>
      <div class="panel">
        <span class="ctype">A punto de caer</span>
        ${up.length ? `<div class="aup">${up.map(r => `<div>${medal(r.a, r.tier + 1, 40)}<div><strong>${esc(r.a.name)}</strong><span>${esc(fmtValue(r.a, r.value))} de ${esc(fmtValue(r.a, r.next))}</span>${pctBar(r.progress, r.a.name)}</div></div>`).join('')}</div>`
          : '<p>Completa tu primer entrenamiento y aquí verás los logros que tienes más cerca.</p>'}
      </div>
    </div>

    <div class="sechead"><h2>Medallas</h2></div>
    <div class="chips scroll" role="group" aria-label="Categoría">${[{ id: 'todos', name: 'Todos' }, ...CATS].map(c => {
      const rs = ev.list.filter(r => c.id === 'todos' || r.a.cat === c.id);
      return `<button data-cat="${c.id}" class="${c.id === cat ? 'on' : ''}" aria-pressed="${c.id === cat}">${esc(c.name)} <small>${rs.filter(r => r.tier).length}/${rs.length}</small></button>`;
    }).join('')}</div>
    <div class="agrid">${shown.map(card).join('')}</div>
  </section>`;

  $$('[data-cat]', app).forEach(b => b.onclick = () => { cat = b.dataset.cat; draw(app); });
}

// Bloque para el resumen de un entreno: medallas conseguidas y subida de nivel.
export function celebrateHTML(res) {
  if (!res || (!res.gained.length && !res.levelUp)) return '';
  const g = res.gained.filter(x => ACH[x.id]).map(x => ({ a: ACH[x.id], tier: x.tier }));
  return `<div class="acele" role="status">
    <div class="confetti" aria-hidden="true">${[...Array(18)].map((_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
    <strong>${res.levelUp ? `¡Subes al nivel ${res.levelUp}: ${esc(res.level.title)}!` : g.length === 1 ? '¡Logro conseguido!' : `¡${g.length} logros conseguidos!`}</strong>
    ${g.length ? `<div class="acelist">${g.slice(0, 6).map(r => `<div>${medal(r.a, r.tier, 48)}<span><b>${esc(r.a.name)}</b>${esc(r.a.tiers.length > 1 ? tierName(r.a, r.tier) : r.a.desc(r.a.tiers[0]))}</span></div>`).join('')}</div>
      ${g.length > 6 ? `<span>Y ${g.length - 6} más.</span>` : ''}` : ''}
    <a class="link" href="#logros">Ver mis logros ›</a>
  </div>`;
}
