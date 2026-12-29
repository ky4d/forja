import bpy, collections
bpy.ops.wm.open_mainfile(filepath='../fuentes/za/Z-Anatomy/Startup.blend', use_scripts=False, load_ui=False)
D = bpy.data
from mathutils import Vector
def box(o): p = [o.matrix_world @ Vector(c) for c in o.bound_box]; return [round((min(q[i] for q in p) + max(q[i] for q in p)) / 2, 2) for i in range(3)]
C = lambda n: [o for o in D.collections[n].all_objects if o.type == 'MESH' and o.data.polygons]
print('@REG', [(o.name[:-2], box(o)[2]) for o in C('9: Regions of human body') if o.name.endswith('.l') or '.' not in o.name[-3:]])
print('@SK', [o.name for o in C('1: Skeletal system') if o.name.endswith('.l') or '.' not in o.name[-3:]])
