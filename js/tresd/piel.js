// Material del cuerpo: normal + sombra en una textura, músculo por texel en otra. El rojo sale de la tabla «activo»
import * as T from './three.js'; import { GRUPOS } from './grupos.js';
export function material(imgA, imgB) {
  const a = new T.Texture(imgA), b = new T.Texture(imgB); a.needsUpdate = b.needsUpdate = true; a.minFilter = T.LinearMipmapLinearFilter;
  a.flipY = b.flipY = false; a.anisotropy = 4; b.magFilter = b.minFilter = T.NearestFilter; b.generateMipmaps = false;
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .56, metalness: 0, normalMap: a }), u = m.userData.u = { uId: { value: b }, uAct: { value: new Float32Array(32) }, uTam: { value: b.image.width }, uBlanco: { value: 0 }, uFuerza: { value: 1 }, uCor: { value: [0, 0, 0] }, uAlto: { value: [0, 0] }, uMedio: { value: [0, 0] }, uNuevo: { value: 1 }, uClaro: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aCor; attribute vec3 aCorN; attribute vec4 aAlto; attribute vec3 aAltoN; uniform float uAlto[2]; attribute vec4 aMedio; attribute vec3 aMedioN; uniform float uMedio[2]; uniform float uCor[3]; varying float vCara; varying float vAx;
float pesoM(){ return aMedio.w < .5 ? 0. : aMedio.w < 1.5 ? uMedio[0] : uMedio[1]; }
float pesoA(){ return aAlto.w < .5 ? 0. : aAlto.w < 1.5 ? uAlto[0] : uAlto[1]; }
float peso(){ return aCor.w < .5 ? 0. : aCor.w < 1.5 ? uCor[0] : aCor.w < 2.5 ? uCor[1] : uCor[2]; }`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
objectNormal = normalize(objectNormal + aCorN * peso() + aAltoN * pesoA() + aMedioN * pesoM());`).replace('#include <begin_vertex>', `#include <begin_vertex>
transformed += aCor.xyz * peso() + aAlto.xyz * pesoA() + aMedio.xyz * pesoM(); vAx = aCor.w > .5 && aCor.w < 2.5 ? smoothstep(.002, .016, length(aCor.xyz)) * peso() : 0.; vAx = max(vAx, smoothstep(.002, .03, length(aAlto.xyz)) * pesoA() + smoothstep(.002, .03, length(aMedio.xyz)) * pesoM()); vCara = uCor[2] * smoothstep(1.5, 1.53, position.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vCara; varying float vAx; uniform sampler2D uId; uniform float uAct[32]; uniform float uTam; uniform float uFuerza; uniform float uNuevo; uniform float uClaro; uniform float uBlanco; float gActivo = 0.; float gSombra = 1.;
vec3 tono(vec2 st){ int i = int(texture2D(uId, st).r * 255. + .5); int g = i & 31; float ten = (i & 32) != 0 ? 1. : 0.; float otro = (i & 64) != 0 || g == 0 ? 1. : 0.; return vec3(uAct[g] * (1. - ten * .82), ten, otro); }`)
    .replace('#include <map_fragment>', `vec2 q = vNormalMapUv * uTam - .5, f = fract(q), e = (floor(q) + .5) / uTam; float d = 1. / uTam;
vec3 c = mix(mix(tono(e), tono(e + vec2(d, 0.)), f.x), mix(tono(e + vec2(0., d)), tono(e + vec2(d, d)), f.x), f.y);
float sombra = texture2D(normalMap, vNormalMapUv).b; sombra = mix(sombra, 1., vAx * .85); sombra *= sombra * sombra;
vec3 base = mix(vec3(.47, .485, .52), vec3(.66, .67, .69), c.y * .8); base = mix(base, vec3(.56, .57, .6), c.z);
vec3 flojo = vec3(.80, .33, .25), fuerte = vec3(.78, .035, .02); float k = c.x; vec3 rojo = mix(flojo, fuerte, smoothstep(.42, .95, k));
diffuseColor.rgb = mix(base, rojo, smoothstep(.04, .3, k)) * mix(vec3(.30, .26, .30), vec3(1.), sombra);
if (uNuevo > .5) { // grafito y degradado de Forja: naranja arriba, rojo en medio, carmín abajo
  float cl = uClaro; vec3 g0 = mix(vec3(.078, .084, .1), vec3(.15, .158, .18), cl); base = mix(g0, g0 * 1.75, c.y * .8); base = mix(base, g0 * 1.3, c.z);
  float h = normalize(vNormal).y * .5 + .5; vec3 deg = h > .55 ? mix(vec3(.9, .045, .008), vec3(1., .15, .012), (h - .55) / .45) : mix(vec3(.72, .014, .05), vec3(.9, .045, .008), h / .55);
  vec3 ayuda = mix(vec3(.40, .125, .045), vec3(.50, .17, .07), cl); float pr = smoothstep(.55, .9, k); vec3 act = mix(ayuda * (.78 + .3 * uFuerza), deg * (.42 + .3 * uFuerza), pr);
  float si = smoothstep(.04, .3, k); diffuseColor.rgb = mix(base, act, si) * mix(vec3(.16, .15, .18), vec3(1.), sombra); gActivo = si * (.12 + .88 * pr) * uFuerza * sombra; gSombra = sombra;
  if (uBlanco > .5) { // sobre la tarjeta roja: escayola blanca y músculos que trabajan en negro
    vec3 y0 = mix(vec3(.80, .77, .76), vec3(.92, .90, .89), c.y * .8); diffuseColor.rgb = mix(y0, mix(vec3(.20, .17, .18), vec3(.012, .013, .018), pr), si) * mix(vec3(.42, .24, .24), vec3(1.), sombra); gActivo = 0.; } }`)
    .replace('#include <emissivemap_fragment>', `if (uNuevo > .5) { float fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.2); totalEmissiveRadiance += diffuseColor.rgb * gActivo * mix(.42, .26, uClaro) + mix(vec3(.30, .34, .42), vec3(.10, .11, .13), uClaro) * (1. - uBlanco * .6) * fr * gSombra; }`)
    .replace('#include <normal_fragment_maps>', `vec3 mapN; mapN.xy = texture2D(normalMap, vNormalMapUv).xy * 2. - 1.; mapN.xy *= 1. - max(vAx * .6, vCara * .85); mapN.z = sqrt(max(.02, 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);`);
  };
  m.activa = mus => { u.uAct.value.fill(0); for (const [n, x] of Object.entries(mus)) u.uAct.value[GRUPOS.indexOf(n)] = x; };
  return m;
}
