import numpy as np, sys
for n in sys.argv[1:]:
    d = np.load(f'../out/{n}.npz'); v = d['v'].astype('<f4'); f = d['f'].astype('<u4')
    c = d['c'].astype('<f4') if 'c' in d else np.zeros((0, 3), '<f4')
    with open(f'../out/{n}.bin', 'wb') as h: h.write(np.array([len(v), len(f), len(c)], '<u4').tobytes()); h.write(v.tobytes()); h.write(f.tobytes()); h.write(c.tobytes())
