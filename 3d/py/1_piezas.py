# Atlas -> piezas del lado izquierdo + línea media, con grupo muscular y tendón por cara
import bpy, re, sys, numpy as np
bpy.ops.wm.open_mainfile(filepath='../fuentes/za/Z-Anatomy/Startup.blend', use_scripts=False, load_ui=False)
D = bpy.data
GR = ['nada', 'pecho_sup', 'pecho', 'delt_ant', 'delt_lat', 'delt_post', 'trap_sup', 'trap_med', 'dorsal', 'manguito', 'biceps', 'triceps', 'antebrazo', 'recto', 'oblicuos', 'serrato', 'lumbares', 'gluteo', 'gluteo_med', 'cuadriceps', 'aductores', 'isquios', 'gemelos', 'soleo', 'tibial', 'flexor_cadera', 'cuello']
RX = [('pecho_sup', r'Clavicular head of pectoralis'), ('pecho', r'pectoralis (major|minor)|Pectoralis minor'), ('delt_ant', r'Clavicular part of deltoid'), ('delt_lat', r'Acromial part of deltoid'), ('delt_post', r'Scapular spinal part of deltoid'),
 ('trap_sup', r'Ascending part of trapezius|Levator scapulae'), ('trap_med', r'(Transverse|Descending) part of trapezius|Rhomboid'), ('dorsal', r'Latissimus|Teres major'), ('manguito', r'Infraspinatus|Teres minor|Supraspinatus|Subscapularis'),
 ('biceps', r'biceps brachii|Brachialis|Coracobrachialis'), ('triceps', r'triceps brachii|Anconeus'), ('antebrazo', r'carpi|Brachioradialis|pollicis|digitorum (super|prof)|Extensor digitorum$|Extensor digit|Palmaris|indicis|Pronator|pronator|Supinator|flexor digitorum superf'),
 ('recto', r'Rectus abdominis|Pyramidalis'), ('oblicuos', r'abdominal oblique|Transversus abdominis'), ('serrato', r'Serratus anterior'), ('lumbares', r'Longissimus thor|Iliocostalis (lumb|thor)|Spinalis thor|Multifidus (lum|thor)|Quadratus lumb|Serratus posterior|Semispinalis thor|Rotatores|umborum'),
 ('gluteo', r'Gluteus maximus'), ('gluteo_med', r'Gluteus (medius|minimus)|Tensor fasc|Piriformis|gemellus|Obturator|Quadratus femoris'), ('cuadriceps', r'Rectus femoris|Vastus'), ('aductores', r'Adductor (longus|brevis|magnus|minimus)|Adductor minimus|Gracilis|Pectineus'),
 ('isquios', r'biceps femoris|Semitend|Semimemb'), ('gemelos', r'gastrocnemius|Plantaris'), ('soleo', r'Soleus|hallucis longus$|Flexor digitorum longus|Tibialis posterior|Popliteus'), ('tibial', r'Tibialis anterior|Extensor (digitorum|hallucis) longus|Fibularis'),
 ('flexor_cadera', r'Sartorius|Iliacus|Psoas'), ('cuello', r'Sternocleido|Scalenus|Splenius|Semispinalis c|hyoid|Longissimus c|Longus c|Sternothy|colli|capitis')]
INF = dict(pecho_sup=6, pecho=7, delt_ant=6, delt_lat=7, delt_post=6, trap_sup=5, trap_med=3, dorsal=5, manguito=2, biceps=6, triceps=6, antebrazo=3, recto=3, oblicuos=1.5, serrato=2, lumbares=3, gluteo=6, gluteo_med=4, cuadriceps=6, aductores=3, isquios=5, gemelos=4, soleo=2.5, tibial=2, flexor_cadera=2, cuello=3)
bad = re.compile(r'fascia|bursa|sheath|retinacul|septum|aponeurosis|Platysma|arch|layer|anal|coccyg|Coccyg|Tendinous|Inguinal lig', re.I)
hair = re.compile(r'Hair|hair|Eyelash|Eyebrow|human body')
C = lambda n: [o for o in D.collections[n].all_objects if o.type == 'MESH' and o.data.polygons and not o.name.endswith('.r')]
from mathutils import Vector
def centro(o): p = [o.matrix_world @ Vector(c) for c in o.bound_box]; return sum(p, Vector()) / 8
P = []
for o in C('4: Muscular system'):
    n = o.name.replace('.l', '').strip()
    if n.endswith('.g'): continue
    if (bad.search(n) and n not in ('Calcaneal tendon', 'Tensor fasciae latae') and 'Tensor fasc' not in n) : continue
    z = centro(o).z
    BRA = ('biceps', 'triceps', 'antebrazo'); g = next((k for k, r in RX if re.search(r, n) and not (k in BRA and z < .65)), 'nada')
    if g == 'nada' and n not in ('Iliotibial tract', 'Calcaneal tendon') and (z > 1.45 or z < .12 or z < .86 and abs(centro(o).x) > .25): continue # cara, pies y manos: van con piel
    P.append((o, g, 'mus'))
for o in C('1: Skeletal system'):
    if re.search(r'Sinus|cells|Malleus|Incus|Stapes|cartilage$|Hyoid', o.name): continue
    P.append((o, 'nada', 'hueso'))
MANO = re.compile(r'wrist|foveola|Palm|of hand|Dorsum of hand|Nail plate(?! \(foot)|Perionyx(?! \(foot)')
PIE = re.compile(r'alleol|ankle|of foot|Sole|Hallucial|Metatarsal|Heel|\(foot\)|Dorsum of foot')
CAB = re.compile(r'neck|Carotid|Muscular tri|Sternocl|supraclav')
for o in C('9: Regions of human body'):
    n = o.name; z = centro(o).z
    if hair.search(n): continue
    if MANO.search(n) or PIE.search(n) or (z > 1.48 and not CAB.search(n)): P.append((o, 'nada', 'piel'))
for n in ['Patellar ligament.l']:
    if n in D.objects: P.append((D.objects[n], 'nada', 'hueso'))
V, F, G, T, K, I, base = [], [], [], [], [], [], 0; nombres = []
for i, (o, g, k) in enumerate(P):
    me = o.data; me.calc_loop_triangles(); nv = len(me.vertices); nt = len(me.loop_triangles)
    co = np.empty(nv * 3, 'f'); me.vertices.foreach_get('co', co); M = np.array(o.matrix_world); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    t = np.empty(nt * 3, 'i'); me.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3)
    if np.linalg.det(M[:3, :3]) < 0: t = t[:, ::-1]
    mi = np.empty(nt, 'i'); me.loop_triangles.foreach_get('material_index', mi)
    ten = np.array([bool(s.material and 'endon' in s.material.name) for s in o.material_slots] or [False])[np.clip(mi, 0, max(0, len(o.material_slots) - 1))]
    if k == 'mus': # más volumen en el vientre del músculo, nada en el tendón
        import trimesh
        tm = trimesh.Trimesh(co, t, process=False); vn = tm.vertex_normals
        s = np.zeros(nv); s[t[~ten].ravel()] = 1
        co = co + vn * (s * INF.get(g, 1) * 1e-3)[:, None]
    if k == 'piel' and (MANO.search(o.name) or PIE.search(o.name)): # el borde de la piel se mete hacia dentro para no hacer escalón
        import trimesh
        vn = trimesh.Trimesh(co, t, process=False).vertex_normals; z = co[:, 2]
        r = np.clip((z - .062) / .05, 0, 1) if z.mean() < .3 else np.clip((z - .815) / .05, 0, 1)
        co = co - vn * (r * r * .0075)[:, None]
    keepv = np.abs(co[:, 0]) < .55
    t = t[keepv[t].all(1)] if not keepv.all() else t
    if len(t) != nt: print('@fuera', o.name); ten = ten[:len(t)]; nt = len(t)
    V.append(co); F.append(t + base); base += nv; G.append(np.full(nt, GR.index(g), 'u1')); T.append(ten); K.append(np.full(nt, ['mus', 'hueso', 'piel'].index(k), 'u1')); I.append(np.full(nt, i, 'i4')); nombres.append(o.name)
np.savez('../out/piezas.npz', v=np.concatenate(V).astype('f4'), f=np.concatenate(F).astype('i4'), g=np.concatenate(G), t=np.concatenate(T), k=np.concatenate(K), i=np.concatenate(I), nombres=np.array(nombres), grupos=np.array(GR))
print('@piezas', len(P), base, 'sin grupo', [o.name for o, g, k in P if g == 'nada' and k == 'mus'])
# articulaciones: puntos de los huesos
J = {}
for n in ['Femur.l', 'Tibia.l', 'Talus.l', 'Humerus.l', 'Ulna.l', 'Radius.l', 'Scapula.l', 'Clavicle.l', 'Hip bone.l', 'Lunate bone.l', 'Third metacarpal bone.l', 'Third metatarsal bone.l', 'Skull', 'Atlas (C1)', 'Vertebra C7', 'Vertebra T1', 'Vertebra T7', 'Vertebra T12', 'Vertebra L3', 'Vertebra L5', 'Proximal phalanx of third finger of foot.l'] + ['%s phalanx of %s finger of hand.l' % (a, b) for b in ['first', 'second', 'third', 'fourth', 'fifth'] for a in ['Proximal', 'Middle', 'Distal']]:
    o = D.objects.get(n)
    if o: J[n] = np.array([o.matrix_world @ v.co for v in o.data.vertices])
np.savez('../out/huesos.npz', **{k.replace(' ', '_'): v for k, v in J.items()})
