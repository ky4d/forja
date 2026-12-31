// Imágenes fijas de la figura 3D para las listas (img/figuras). Repetir si cambia el modelo o una postura:
//   python3 -m http.server 8790     y en otra ventana     node tools/figuras.js /tmp/figuras 1/3   (2/3, 3/3)
//   python3 tools/figuras.py /tmp/figuras
// Necesita Playwright con Chromium y, para el segundo paso, Pillow.
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const out = process.argv[2], [k, n] = (process.argv[3] || '1/1').split('/').map(Number), solo = process.argv[4]?.split(','); // 4.º: solo estos ejercicios, separados por comas
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 800, height: 800 } });
  await p.goto('http://localhost:8790/manifest.webmanifest');
  await p.goto('http://localhost:8790/tools/vacio.html');
  const ids = await p.evaluate(async () => { const m = await import('/js/tresd/mapa.js'), s = await import('/js/tresd/escena.js'); window.m = m; window.e = await s.crear({ alCaer() {}, alVolver() {} }); document.body.append(e.el); return m.TODOS_3D; });
  for (const id of ids.filter((id, i) => solo ? solo.includes(id) : i % n === k - 1)) for (const tema of ['claro', 'oscuro', 'blanco']) {
    const d = await p.evaluate(([id, c]) => { const T = { 'peso-muerto': .25, 'press-banca': .6, 'press-banca-mancuernas': .6, 'press-militar': .5, 'circulos-brazos': .66, gusano: .7, 'sentadilla-salto': .5, burpees: 2, 'rodillas-altas': 1, 'talones-gluteo': 1, 'zancada-salto': 1, 'saltos-tijera': 1, 'boxeo-sombra': 1, 'saltos-rodillas-pecho': 1, sprawl: 2, 'saltos-cajon': 2, 'kettlebell-swing': 1, 'saltar-comba': .5, 'cuerdas-batalla': .25, 'remo-ergometro': 1.5, 'bici-estatica': .2, 'cinta-correr': .36 }; return e.posa(m.clave3D(id), T[id] ?? (e.EJ[m.clave3D(id)].estira || id === 'balanceo-piernas' ? 1 : .85), c, 800); }, [id, tema]);
    fs.mkdirSync(`${out}/${tema}`, { recursive: true }); fs.writeFileSync(`${out}/${tema}/${id}.png`, Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
})();
