# Malla + pesos (+ UV si ya hay) -> cuerpo.bin compacto. Ejes de three.js: Y arriba, +Z al frente
import numpy as np, json, os, struct
d = np.load('../out/malla.npz'); p = np.load('../out/pesos.npz'); v, f = d['v'], d['f']; o, w = p['o'], p['w']; uv = np.zeros((len(v), 2)); 
if os.path.exists('../out/uv.npz'):
    q = np.load('../out/uv.npz'); vm = q['vm']; f = q['f']; uv = q['uv']; v, o, w = v[vm], o[vm], w[vm]
c = lambda x: np.stack([x[..., 0], x[..., 2], -x[..., 1]], -1); P = c(v)
import trimesh
nr = c(np.load('../out/uv.npz')['n']) if os.path.exists('../out/uv.npz') else trimesh.Trimesh(P, f, process=False).vertex_normals
lo, hi = P.min(0), P.max(0); ps = np.round((P - lo) / (hi - lo) * 65535).astype('<u2'); assert len(v) < 65536
J = {k: c(np.array(x)).round(5).tolist() for k, x in {**json.loads(str(d['J'])), **json.load(open('../out/dedos.json'))}.items()}
k = np.load('../out/correc.npz'); vm_ = np.load('../out/uv.npz')['vm']; ID = k['ID'][vm_]; ci = np.nonzero(ID)[0]; cd = k['dl'][vm_][ci]; esc = float(np.abs(cd).max()); cn = k['dn'][vm_][ci]
HI = k['HI'][vm_]; di = np.nonzero(HI)[0]; dd = k['hl'][vm_][di]; esc2 = float(np.abs(dd).max()); dn_ = k['hn'][vm_][di]
MI = k['MI'][vm_]; ei = np.nonzero(MI)[0]; ed = k['ml'][vm_][ei]; esc3 = float(np.abs(ed).max()); en_ = k['mn'][vm_][ei]
h = json.dumps(dict(nm=len(ei), esc3=esc3, nc=len(ci), esc=esc, nh=len(di), esc2=esc2, nv=len(v), ni=f.size, lo=lo.tolist(), hi=hi.tolist(), huesos=list(map(str, p['nn'])), J=J), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
pad = lambda b: b + b'\0' * (-len(b) % 4)
B = struct.pack('<I', len(h)) + h + pad(ps.tobytes()) + pad(np.round(nr * 127).astype('i1').tobytes()) + pad(np.round(uv * 65535).astype('<u2').tobytes()) + o.tobytes() + w.tobytes() + pad(f.astype('<u2').tobytes()) + pad(ci.astype('<u2').tobytes()) + pad(np.round(cd / esc * 32767).astype('<i2').tobytes()) + pad(np.round(cn.clip(-2, 2) * 63).astype('i1').tobytes()) + pad(ID[ci].tobytes()) + pad(ei.astype('<u2').tobytes()) + pad(np.round(ed / esc3 * 32767).astype('<i2').tobytes()) + pad(np.round(en_.clip(-2, 2) * 63).astype('i1').tobytes()) + pad(MI[ei].tobytes()) + pad(di.astype('<u2').tobytes()) + pad(np.round(dd / esc2 * 32767).astype('<i2').tobytes()) + pad(np.round(dn_.clip(-2, 2) * 63).astype('i1').tobytes()) + pad(HI[di].tobytes())
open('../web/cuerpo.bin', 'wb').write(B); print('cuerpo.bin', len(B) // 1024, 'KB')
if os.path.exists('../out/tex.npz'):
    from PIL import Image
    t = np.load('../out/tex.npz'); Image.fromarray(t['im']).save('../web/cuerpo.jpg', quality=86, subsampling=0, optimize=True, progressive=True); Image.fromarray(t['I'][::2, ::2]).save('../web/musculos.png', optimize=True)
    g = np.load('../out/piezas.npz')['grupos']; open('../web/grupos.js', 'w').write('export const GRUPOS = ' + json.dumps(list(map(str, g))) + ';\n'); print('cuerpo.jpg', os.path.getsize('../web/cuerpo.jpg') // 1024, 'KB; musculos.png', os.path.getsize('../web/musculos.png') // 1024, 'KB')
