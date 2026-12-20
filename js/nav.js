// Navegación por hash (#inicio, #ejercicios...). Evita dependencias circulares entre vistas.
let render = () => {};
export const setRender = f => { render = f; };
export function navigate(name) {
  if (location.hash.slice(1) === name) render();
  else location.hash = name;
}
