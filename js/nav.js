// Navegación por hash (#inicio, #ejercicios...). Evita dependencias circulares entre vistas.
let render = () => {}, target = null;
export const setRender = f => { render = f; };
export function navigate(name) {
  if (location.hash.slice(1) === name) render();
  else location.hash = name;
}
// Cambia de pantalla en el mismo toque: el iPhone solo abre el teclado si se enfoca el campo sin esperar
export function navigateNow(name) {
  if (location.hash.slice(1) !== name) history.pushState(null, '', '#' + name);
  render();
}
// Abre una pantalla y va a un punto de ella: un selector, o «h:Título» para buscar un título
export function jump(name, at) { target = at || null; navigate(name); }
export const aim = at => { target = at; }; // desde la propia pantalla, antes de landing()
export function landing(app) {
  const at = target; target = null;
  if (!at) return;
  const hit = at.startsWith('h:') ? [...app.querySelectorAll('h1,h2,h3')].find(h => h.textContent.trim() === at.slice(2)) : app.querySelector(at);
  if (!hit) return;
  for (let d = hit.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; // si está plegado, se abre
  const box = hit.matches('details') ? hit : hit.closest('.panel,.card2,article') || hit;
  const top = document.querySelector('header.top').getBoundingClientRect().height + 12;
  scrollTo(0, Math.max(0, box.getBoundingClientRect().top + scrollY - top));
  box.classList.add('landed');
  setTimeout(() => box.classList.remove('landed'), 1800);
}
