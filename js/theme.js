// Apariencia: oscura (la del diseño), clara o la del sistema.
// El script del <head> ya aplica la elección guardada antes de pintar, para que no parpadee.
import { store } from './logic/store.js';

export const THEMES = [['dark', 'Oscuro'], ['light', 'Claro'], ['sistema', 'Automático']];
const root = document.documentElement;
const host = window.__forjaHostTheme ?? null; // tema que puso quien muestra la página (p. ej. Claude)
const sysDark = matchMedia('(prefers-color-scheme: dark)');

// Sin elegir nada (o con el «auto» de versiones anteriores), oscuro
export const themePref = () => (['light', 'sistema'].includes(store.get().theme) ? store.get().theme : 'dark');

// Tema que se ve ahora mismo
export function effectiveTheme() {
  const p = themePref();
  if (p !== 'sistema') return p;
  const t = root.getAttribute('data-theme');
  return t === 'light' || t === 'dark' ? t : sysDark.matches ? 'dark' : 'light';
}

export function applyTheme(pref = themePref()) {
  if (pref === 'light' || pref === 'dark') root.setAttribute('data-theme', pref);
  else if (host) root.setAttribute('data-theme', host);
  else root.removeAttribute('data-theme');
  root.classList.toggle('theme-light', pref === 'light');
  root.classList.toggle('theme-dark', pref === 'dark');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', effectiveTheme() === 'dark' ? '#0b0b0d' : '#f4f2ef');
  const btn = document.getElementById('themebtn');
  if (btn) {
    const dark = effectiveTheme() === 'dark';
    btn.setAttribute('aria-label', dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    btn.title = btn.getAttribute('aria-label');
    btn.dataset.mode = dark ? 'dark' : 'light';
  }
}

export function setTheme(pref) { store.set({ theme: pref }); applyTheme(pref); }

export function initTheme() {
  applyTheme();
  document.getElementById('themebtn')?.addEventListener('click', () => {
    setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark');
    document.dispatchEvent(new CustomEvent('forja:theme'));
  });
  sysDark.addEventListener?.('change', () => applyTheme());
}
