// Apartados plegados: una fila con icono, nombre y resumen que se abre al tocarla.
// Los que abres se quedan abiertos mientras no cierres la app.
const open = new Set();
document.addEventListener('toggle', e => {
  if (e.target.matches?.('details.fold')) open[e.target.open ? 'add' : 'delete'](e.target.id);
}, true);

const inner = ({ icon, title, sub }) => `<span class="ic">${icon}</span><span class="tx"><strong>${title}</strong>${sub ? `<span>${sub}</span>` : ''}</span><span class="chev" aria-hidden="true">›</span>`;

// title y sub llegan ya escapados
export const fold = (id, o) => `<details class="fold${o.cls ? ' ' + o.cls : ''}" id="${id}"${open.has(id) ? ' open' : ''}><summary>${inner(o)}</summary><div class="foldb">${o.body}</div></details>`;
// Fila con el mismo aspecto que lleva a otra pantalla
export const linkRow = (href, o) => `<a class="lrow${o.cls ? ' ' + o.cls : ''}" href="#${href}">${inner(o)}</a>`;
