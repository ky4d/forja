cd /home/user/forja3d/web; python3 - <<'P'
W='/home/user/forja3d/web/'; O='/home/user/forja3d/pagina/'
for n in ('ejercicios.js','material.js'): open(O+n,'w').write(open(W+n).read().replace("from 'three'","from './three.js'"))
s=open(W+'cuerpo.js').read().replace("from 'three'","from './three.js'").replace("export async function cargar(url) {\n  const buf = await (await fetch(url)).arrayBuffer(), n","export function cargar(buf) {\n  const n"); open(O+'cuerpo.js','w').write(s)
P
cp cuerpo.bin cuerpo.jpg musculos.png grupos.js ../pagina/
