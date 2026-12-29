# Unión -> malla ligera + esqueleto + pesos (calor de Blender y ayudantes de media rotación y giro)
import sys, json, numpy as np, trimesh, fast_simplification, bpy
from mathutils import Vector
OBJ = int(sys.argv[1]) if len(sys.argv) > 1 else 28000
u = np.load('../out/union.npz'); m = trimesh.Trimesh(u['v'], u['f'], process=False)
m = trimesh.smoothing.filter_taubin(m, lamb=.5, nu=.53, iterations=8)
v, f = fast_simplification.simplify(np.asarray(m.vertices, 'f4'), np.asarray(m.faces, 'i4'), target_count=OBJ, agg=3)
lm = trimesh.Trimesh(v, f, process=True); lm = max(lm.split(only_watertight=False), key=lambda x: len(x.faces)); v, f = np.array(lm.vertices), np.asarray(lm.faces)
# triángulos más regulares: relajación tangencial y vuelta a la superficie original
import scipy.sparse as sp; from scipy.spatial import cKDTree
hv, hn = np.asarray(m.vertices), np.asarray(m.vertex_normals); kd = cKDTree(hv); e = lm.edges_unique; A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(v), len(v))).tocsr(); A = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
el = np.linalg.norm(v[e[:, 0]] - v[e[:, 1]], axis=1); fino = np.bincount(e.ravel(), np.repeat(el, 2), len(v)) / np.bincount(e.ravel(), minlength=len(v)) 
for _ in range(6):
    n = trimesh.Trimesh(v, f, process=False).vertex_normals; dl = A @ v - v; dl -= n * (dl * n).sum(1)[:, None]; w = v + .4 * dl; d_, i = kd.query(w, k=6); ok = (hn[i] * n[:, None]).sum(2) > .3; i = np.take_along_axis(i, np.argmax(ok, 1)[:, None], 1)[:, 0]; q = hv[i]; w = w + hn[i] * ((q - w) * hn[i]).sum(1)[:, None]; v = np.where(ok.any(1)[:, None], w, v)
lm = trimesh.Trimesh(v, f, process=False); print('pliegues>110', int((np.degrees(lm.face_adjacency_angles) > 110).sum()))
print('malla', len(v), len(f), 'cerrada', lm.is_watertight)
B = np.load('../out/huesos.npz'); b = {k: B[k] for k in B.files}
top = lambda p, d, w=.02: p[(p @ d) > (p @ d).max() - w].mean(0) # extremo en una dirección
X, Y, Z = np.eye(3)
def esfera(p): A = np.c_[2 * p, np.ones(len(p))]; s = np.linalg.lstsq(A, (p ** 2).sum(1), rcond=None)[0]; return s[:3]
fe = b['Femur.l']; q = fe[(fe[:, 2] > fe[:, 2].max() - .06)]; q = q[q[:, 0] < q[:, 0].min() + .03]; cadera = esfera(q)
hu = b['Humerus.l']; q = hu[hu[:, 2] > hu[:, 2].max() - .035]; q = q[q[:, 0] < np.median(q[:, 0])]; hombro = esfera(q)
rod = top(fe, -Z, .035); codo = top(hu, -Z, .018); tob = b['Talus.l'].mean(0) + [0, 0, .008]; mun = b['Lunate_bone.l'].mean(0)
bola = top(b['Third_metatarsal_bone.l'], -Y, .012); dir_m = b['Third_metacarpal_bone.l'].mean(0) - mun; dir_m /= np.linalg.norm(dir_m)
nud = top(b['Third_metacarpal_bone.l'], dir_m, .01)
fd = lambda a, c, s=1: top(b['%s_phalanx_of_%s_finger_of_hand.l' % (a, c)], s * dir_m, .006)
J = {'pelvis': [0, cadera[1], cadera[2] + .02], 'lumbar': b['Vertebra_L5'].mean(0) * [0, 1, 1] + [0, -.03, 0], 'torax': b['Vertebra_T12'].mean(0) * [0, 1, 1] + [0, -.03, 0], 'pecho': b['Vertebra_T7'].mean(0) * [0, 1, 1] + [0, -.03, 0], 'cuello': b['Vertebra_C7'].mean(0) * [0, 1, 1] + [0, -.03, 0], 'cabeza': b['Atlas_(C1)'].mean(0) * [0, 1, 1], 'coronilla': [0, b['Atlas_(C1)'].mean(0)[1], v[:, 2].max()],
 'clav': top(b['Clavicle.l'], -X, .015), 'hombro': hombro, 'codo': codo, 'muneca': mun, 'nudillo': nud, 'dedo2': fd('Proximal', 'third'), 'dedo3': fd('Middle', 'third'), 'punta': fd('Distal', 'third'),
 'pulgar1': top(b['Proximal_phalanx_of_first_finger_of_hand.l'], Z, .008), 'pulgar2': top(b['Distal_phalanx_of_first_finger_of_hand.l'], Z, .006), 'pulgar3': top(b['Distal_phalanx_of_first_finger_of_hand.l'], -Z, .006),
 'cadera': cadera, 'rodilla': rod, 'tobillo': tob, 'bola': bola, 'dedos': [bola[0], v[(v[:, 0] > 0)][:, 1].min(), .012]}
J = {k: np.array(x, float) for k, x in J.items()}; print({k: x.round(3).tolist() for k, x in J.items()})
BONES = [('pelvis', None, 'pelvis', 'lumbar'), ('lumbar', 'pelvis', 'lumbar', 'torax'), ('torax', 'lumbar', 'torax', 'pecho'), ('pecho', 'torax', 'pecho', 'cuello'), ('cuello', 'pecho', 'cuello', 'cabeza'), ('cabeza', 'cuello', 'cabeza', 'coronilla')]
LADO = [('clav', 'pecho', 'clav', 'hombro'), ('brazo', 'clav', 'hombro', 'codo'), ('ante', 'brazo', 'codo', 'muneca'), ('mano', 'ante', 'muneca', 'nudillo'), ('ded1', 'mano', 'nudillo', 'dedo2'), ('ded2', 'ded1', 'dedo2', 'dedo3'), ('ded3', 'ded2', 'dedo3', 'punta'), ('pul1', 'mano', 'pulgar1', 'pulgar2'), ('pul2', 'pul1', 'pulgar2', 'pulgar3'), ('muslo', 'pelvis', 'cadera', 'rodilla'), ('pierna', 'muslo', 'rodilla', 'tobillo'), ('pie', 'pierna', 'tobillo', 'bola'), ('punta', 'pie', 'bola', 'dedos')]
al = []
for s, k in (('L', 1), ('R', -1)):
    for n, p, a, c in LADO: al.append((n + s, p + s if p not in ('pecho', 'pelvis') else p, J[a] * [k, 1, 1], J[c] * [k, 1, 1]))
al = [(n, p, J[a], J[c]) for n, p, a, c in BONES] + al
# --- pesos por calor
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
arm = bpy.data.objects.new('A', bpy.data.armatures.new('A')); S.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, p, a, c in al:
    e = arm.data.edit_bones.new(n); e.head, e.tail = Vector(a), Vector(c); e.parent = arm.data.edit_bones.get(p) if p else None
bpy.ops.object.mode_set(mode='OBJECT')
me = bpy.data.meshes.new('M'); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new('M', me); S.collection.objects.link(ob)
for o in S.objects: o.select_set(True)
bpy.context.view_layer.objects.active = arm; print(bpy.ops.object.parent_set(type='ARMATURE_AUTO'))
names = [x[0] for x in al]; W = np.zeros((len(v), len(names)))
for i, vt in enumerate(me.vertices):
    for g in vt.groups:
        n = ob.vertex_groups[g.group].name
        if n in names: W[i, names.index(n)] = g.weight
print('sin peso', int((W.sum(1) < 1e-6).sum()), 'normales ok', lm.volume > 0)
np.savez('../out/hi.npz', v=np.asarray(m.vertices, 'f4'), f=np.asarray(m.faces, 'i4')); np.savez('../out/malla.npz', v=v.astype('f4'), f=f.astype('i4'), W=W.astype('f4'), names=np.array(names), J=json.dumps({k: x.tolist() for k, x in J.items()}), bones=json.dumps([(n, p, list(map(float, a)), list(map(float, c))) for n, p, a, c in al]))
