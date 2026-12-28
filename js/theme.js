// Apariencia: automática (la del sistema), clara u oscura.
// El script del <head> ya aplica la elección guardada antes de pintar, para que no parpadee.
import { store } from './logic/store.js';

export const THEMES = [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']];
const root = document.documentElement;
const host = window.__forjaHostTheme ?? null; // tema que puso quien muestra la página (p. ej. Claude)
const sysDark = matchMedia('(prefers-color-scheme: dark)');

export const themePref = () => (['light', 'dark'].includes(store.get().theme) ? store.get().theme : 'auto');

// Tema que se ve ahora mismo
export function effectiveTheme() {
  const p = themePref();
  if (p !== 'auto') return p;
  const t = root.getAttribute('data-theme');
  return t === 'light' || t === 'dark' ? t : sysDark.matches ? 'dark' : 'light';
}

export function applyTheme(pref = themePref()) {
  if (pref === 'light' || pref === 'dark') root.setAttribute('data-theme', pref);
  else if (host) root.setAttribute('data-theme', host);
  else root.removeAttribute('data-theme');
  root.classList.toggle('theme-light', pref === 'light');
  root.classList.toggle('theme-dark', pref === 'dark');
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
