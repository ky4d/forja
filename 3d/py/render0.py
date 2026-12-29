# Render de prueba del atlas (vistas de frente, espalda y tres cuartos), sin fascias ni bursas
import bpy, math, re, sys
bpy.ops.wm.open_mainfile(filepath='../fuentes/za/Z-Anatomy/Startup.blend', use_scripts=False, load_ui=False)
D = bpy.data
MUS = set(D.collections['4: Muscular system'].all_objects); SK = set(D.collections['1: Skeletal system'].all_objects)
bad = re.compile(r'fascia|bursa|sheath|retinacul|septum|ligament|aponeurosis|Platysma|arch|layer', re.I)
keep = [o for o in D.objects if o.type == 'MESH' and o.data.polygons and ((o in MUS and (not bad.search(o.name) or 'alcaneal tendon' in o.name)) or o in SK)]
sc = D.scenes.new('r'); bpy.context.window.scene = sc if bpy.context.window else sc
xs = [(o.matrix_world @ v.co) for o in keep[:400] for v in list(o.data.vertices)[::50]]
print('@bbox', [round(min(p[i] for p in xs), 2) for i in range(3)], [round(max(p[i] for p in xs), 2) for i in range(3)], len(keep))
