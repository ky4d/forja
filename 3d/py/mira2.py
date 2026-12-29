import bpy, sys
bpy.ops.wm.open_mainfile(filepath=sys.argv[1], use_scripts=False, load_ui=False)
D = bpy.data
print('ARM', [(o.name, len(o.data.bones)) for o in D.objects if o.type == 'ARMATURE'], 'acc', [a.name for a in D.actions][:20], 'tipos', {t: sum(o.type == t for o in D.objects) for t in {o.type for o in D.objects}})
print('TEXTOS', [(t.name, len(t.as_string())) for t in D.texts][:12])
for t in D.texts:
    if 'licen' in t.name.lower() or 'read' in t.name.lower(): print(t.as_string()[:900])
c = D.collections.get('4: Muscular system')
if c:
    dg = bpy.context.evaluated_depsgraph_get()
    ms = [o for o in c.all_objects if o.type == 'MESH']
    print('musculos', len(ms), 'poligonos', sum(len(o.data.polygons) for o in ms), 'derecha', sum(o.name.endswith('.r') for o in ms), 'izq', sum(o.name.endswith('.l') for o in ms))
    def tr(k, d=0):
        print('  ' * d + k.name, sum(o.type == 'MESH' for o in k.objects)); [tr(x, d + 1) for x in k.children]
    tr(c)
    for o in sorted((o for o in ms if o.name.endswith('.l')), key=lambda o: -max(o.dimensions))[:400]: print(o.name[:-2], len(o.data.polygons), [m.type for m in o.modifiers], sep='|', end=' ; ')
