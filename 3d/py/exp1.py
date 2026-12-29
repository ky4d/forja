import bpy, re, collections
bpy.ops.wm.open_mainfile(filepath='../fuentes/za/Z-Anatomy/Startup.blend', use_scripts=False, load_ui=False)
D = bpy.data
C = lambda n: [o for o in D.collections[n].all_objects if o.type == 'MESH' and o.data.polygons]
MUS, SK, REG = C('4: Muscular system'), C('1: Skeletal system'), C('9: Regions of human body')
print('@reg', len(REG), [(o.name, len(o.data.polygons)) for o in sorted(REG, key=lambda o: -len(o.data.polygons))[:60]])
for n in ['Clavicular part of deltoid muscle.l', 'Rectus femoris muscle.l', 'Rectus abdominis muscle.l', 'Iliotibial tract.l', 'External abdominal oblique muscle.l', 'Gluteus maximus muscle.l', 'Latissimus dorsi muscle.l', 'Calcaneal tendon.l','Fascia lata.l','Epicranial aponeurosis.l']:
    o = D.objects[n]; c = collections.Counter(p.material_index for p in o.data.polygons); print('@mat', n, [(s.material and s.material.name, c[i]) for i, s in enumerate(o.material_slots)], [a.name for a in o.data.color_attributes], len(o.data.uv_layers), 'esc', [round(x, 3) for x in o.matrix_world.to_scale()], 'usuarios', o.data.users)
def grupo(name, objs, mat):
    vs = fs = None
    import numpy as np
    V, F, base = [], [], 0
    for o in objs:
        me = o.data; me.calc_loop_triangles()
        co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        M = np.array(o.matrix_world); co = co @ M[:3, :3].T + M[:3, 3]
        t = np.empty(len(me.loop_triangles) * 3, 'i'); me.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3)
        if np.linalg.det(M[:3, :3]) < 0: t = t[:, ::-1]
        V.append(co); F.append(t + base); base += len(co)
    np.savez('../out/%s.npz' % name, v=np.concatenate(V), f=np.concatenate(F).astype('i4')); print('@', name, len(objs), base)
bad = re.compile(r'fascia|bursa|sheath|retinacul|septum|ligament|aponeurosis|Platysma|arch|layer', re.I)
grupo('mus', [o for o in MUS if not bad.search(o.name)], 0); grupo('sk', SK, 0); grupo('reg', REG, 0)
