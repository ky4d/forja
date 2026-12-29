import bpy, sys
bpy.ops.wm.open_mainfile(filepath='../fuentes/zb/Z-Biomechanics/Startup.blend', use_scripts=False, load_ui=False)
D = bpy.data
for o in D.objects:
    if o.type == 'ARMATURE': print('@ARM', o.name, len(o.data.bones), [b.name for b in o.data.bones][:140])
ms = [o for o in D.objects if o.type == 'MESH']
print('@mallas', len(ms), 'con grupos', sum(len(o.vertex_groups) > 0 for o in ms), 'con armature', sum(any(m.type == 'ARMATURE' for m in o.modifiers) for o in ms))
for n in ['Rectus femoris muscle.l', 'Gluteus maximus muscle.l', 'Latissimus dorsi muscle.l', 'Femur.l']:
    o = D.objects.get(n); print('@', n, o and [(g.name) for g in o.vertex_groups][:8], o and [m.type for m in o.modifiers], o and o.parent and (o.parent.name, o.parent_type, o.parent_bone))
print('@acciones', [a.name for a in D.actions])
