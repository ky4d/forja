import numpy as np, trimesh, fast_simplification as fs, subprocess, time
u=np.load('../out/union.npz'); m=trimesh.Trimesh(u['v'],u['f'],process=False); m=trimesh.smoothing.filter_taubin(m,lamb=.5,nu=.53,iterations=8)
v,f=np.asarray(m.vertices,'f4'),np.asarray(m.faces,'u4'); np.savez('../out/suave.npz',v=v,f=f)
open('../out/hi.bin','wb').write(np.array([len(v),len(f)],'<u4').tobytes()+v.tobytes()+f.tobytes())
from scipy.spatial import cKDTree
def nota(n,V,F):
    l=trimesh.Trimesh(V,F,process=True); a=np.degrees(l.face_adjacency_angles); d=cKDTree(np.r_[l.vertices,l.triangles_center]).query(v[::50])[0]; print(n,len(l.faces),'cerrada',l.is_watertight,'partes',l.body_count,'pliegues>70',int((a>70).sum()),'>110',int((a>110).sum()),'dist p99 mm',round(np.percentile(d,99)*1000,2),flush=True)
for ag in (7,3,1): t=time.time(); V,F=fs.simplify(v,f.astype('i4'),target_count=28000,agg=ag); nota('fast agg%d %.1fs'%(ag,time.time()-t),V,F)
print(subprocess.run(['node','simplifica.mjs','28000'],cwd='../web',capture_output=True,text=True)); F=np.fromfile('../out/lo.bin','<u4').reshape(-1,3); k,i=np.unique(F,return_inverse=True); nota('meshopt',v[k],i.reshape(-1,3))
