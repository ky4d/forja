import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer'; await S.ready;
const b = fs.readFileSync('../out/hi.bin'), h = new Uint32Array(b.buffer, b.byteOffset, 2), v = new Float32Array(b.buffer.slice(b.byteOffset + 8, b.byteOffset + 8 + h[0] * 12)), f = new Uint32Array(b.buffer.slice(b.byteOffset + 8 + h[0] * 12, b.byteOffset + 8 + h[0] * 12 + h[1] * 12));
const [r, e] = S.simplify(f, v, 3, +process.argv[2] * 3, 1, []); console.log('meshopt', r.length / 3, e); fs.writeFileSync('../out/lo.bin', Buffer.from(r.buffer, r.byteOffset, r.byteLength));
