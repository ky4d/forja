import bpy, sys, collections
bpy.ops.wm.open_mainfile(filepath=sys.argv[1], use_scripts=False, load_ui=False)
D = bpy.data
print('objetos', len(D.objects), collections.Counter(o.type for o in D.objects), 'acciones', len(D.actions))
def tree(c, d=0):
    n = sum(o.type == 'MESH' for o in c.all_objects)
    if d < 3 and n: print('  ' * d + c.name, n)
    for k in c.children: tree(k, d + 1)
for s in D.scenes: print('ESCENA', s.name); tree(s.collection)
