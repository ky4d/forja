// Material del cuerpo: normal + sombra en una textura, músculo por texel en otra. El rojo sale de la tabla «activo»
import * as T from './three.js'; import { GRUPOS } from './grupos.js';
export function material(imgA, imgB) {
  const a = new T.Texture(imgA), b = new T.Texture(imgB); a.needsUpdate = b.needsUpdate = true; a.minFilter = T.LinearMipmapLinearFilter;
  a.flipY = b.flipY = false; a.anisotropy = 4; b.magFilter = b.minFilter = T.NearestFilter; b.generateMipmaps = false;
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .56, metalness: 0, normalMap: a }), u = m.userData.u = { uId: { value: b }, uAct: { value: new Float32Array(32) }, uTam: { value: b.image.width }, uFuerza: { value: 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uId; uniform float uAct[32]; uniform float uTam; uniform float uFuerza;
vec3 tono(vec2 st){ int i = int(texture2D(uId, st).r * 255. + .5); int g = i & 31; float ten = (i & 32) != 0 ? 1. : 0.; float otro = (i & 64) != 0 || g == 0 ? 1. : 0.; return vec3(uAct[g] * (1. - ten * .82), ten, otro); }`)
    .replace('#include <map_fragment>', `vec2 q = vNormalMapUv * uTam - .5, f = fract(q), e = (floor(q) + .5) / uTam; float d = 1. / uTam;
vec3 c = mix(mix(tono(e), tono(e + vec2(d, 0.)), f.x), mix(tono(e + vec2(0., d)), tono(e + vec2(d, d)), f.x), f.y);
float sombra = texture2D(normalMap, vNormalMapUv).b; sombra = mix(1., sombra, 1.); sombra *= sombra * sombra;
vec3 base = mix(vec3(.47, .485, .52), vec3(.66, .67, .69), c.y * .8); base = mix(base, vec3(.56, .57, .6), c.z);
vec3 flojo = vec3(.80, .33, .25), fuerte = vec3(.78, .035, .02); float k = c.x * uFuerza; vec3 rojo = mix(flojo, fuerte, smoothstep(.42, .95, k));
diffuseColor.rgb = mix(base, rojo, smoothstep(.04, .3, k)) * mix(vec3(.30, .26, .30), vec3(1.), sombra);`)
    .replace('#include <normal_fragment_maps>', `vec3 mapN; mapN.xy = texture2D(normalMap, vNormalMapUv).xy * 2. - 1.; mapN.z = sqrt(max(.02, 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);`);
  };
  m.activa = mus => { u.uAct.value.fill(0); for (const [n, x] of Object.entries(mus)) u.uAct.value[GRUPOS.indexOf(n)] = x; };
  return m;
}
