cd /home/user/forja3d/web; python3 - <<'P'
W='/home/user/forja3d/web/'; O='/home/user/forja3d/pagina/'
for n in ('ejercicios.js','material.js'): open(O+n,'w').write(open(W+n).read().replace("from 'three'","from './three.js'"))
s=open(W+'cuerpo.js').read().replace("from 'three'","from './three.js'").replace("export async function cargar(url) {\n  const buf = await (await fetch(url)).arrayBuffer(), n","export function cargar(buf) {\n  const n"); open(O+'cuerpo.js','w').write(s)
s=open(W+'piel.js').read().replace("from 'three'","from './three.js'")
s=s.replace("export async function material() {\n  const L = new T.TextureLoader(), [a, b] = await Promise.all([L.loadAsync('cuerpo.jpg'), L.loadAsync('musculos.png')]);\n","export function material(imgA, imgB) {\n  const a = new T.Texture(imgA), b = new T.Texture(imgB); a.needsUpdate = b.needsUpdate = true; a.minFilter = T.LinearMipmapLinearFilter;\n"); open(O+'piel.js','w').write(s)
P
cp cuerpo.bin agarre.js cuerpo.jpg musculos.png grupos.js ../pagina/
