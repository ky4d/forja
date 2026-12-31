// Material del cuerpo: normal + sombra en una textura, músculo por texel en otra. El rojo sale de la tabla «activo»
import * as T from './three.js'; import { GRUPOS } from './grupos.js';
export function material(imgA, imgB, huesos) {
  const a = new T.Texture(imgA), b = new T.Texture(imgB); a.needsUpdate = b.needsUpdate = true; a.minFilter = T.LinearMipmapLinearFilter;
  a.flipY = b.flipY = false; a.anisotropy = 4; b.magFilter = b.minFilter = T.NearestFilter; b.generateMipmaps = false;
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .56, metalness: 0, normalMap: a }), u = m.userData.u = { uId: { value: b }, uAct: { value: new Float32Array(32) }, uTam: { value: b.image.width }, uBlanco: { value: 0 }, uFuerza: { value: 1 }, uDq: { value: null }, uCara: { value: 1 }, uFormas: { value: null }, uForma: { value: new Float32Array(14) }, uNuevo: { value: 1 }, uClaro: { value: 0 }, uMapa: { value: 0 }, uFallo: { value: 0 }, uZonas: { value: new Float32Array(16).fill(.01) } };
  // Forma de la piel: correcciones esculpidas y mezcla de huesos. La usa también la sombra, para que coincidan
  const forma = v => v.replace('#include <common>', `#include <common>
#define HUESOS ${huesos}
attribute vec4 aCor; attribute vec3 aCorN; attribute float aForma; uniform sampler2D uFormas; uniform float uForma[14]; uniform float uCara; varying float vCara; varying float vAx; varying vec3 vRep;
attribute float aDoble; uniform vec4 uDq[HUESOS * 2]; vec4 dqR; vec4 dqT; vec3 fP; vec3 fN; float fS;
void formas(){ fP = vec3(0.); fN = vec3(0.); fS = 0.; if (aForma == 0.) return; int i = int(abs(aForma) + .5), l = aForma > 0. ? 0 : 7, c = (i % 16) * 12, f = i / 16;
for (int k = 0; k < 6; k++) { float w = uForma[l + k]; vec4 a = texelFetch(uFormas, ivec2(c + k * 2, f), 0); fP += w * a.xyz; fN += w * texelFetch(uFormas, ivec2(c + k * 2 + 1, f), 0).xyz; fS = a.w; } fS *= uForma[l + 6]; }
vec3 gira(vec4 q, vec3 p){ return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
void suma(float i, float w){ int k = int(i + .5) * 2; dqR += w * uDq[k]; dqT += w * uDq[k + 1]; }`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
formas(); objectNormal = normalize(objectNormal + aCorN * uCara + fN);
dqR = vec4(0.); dqT = vec4(0.); suma(skinIndex.x, skinWeight.x); suma(skinIndex.y, skinWeight.y); suma(skinIndex.z, skinWeight.z); suma(skinIndex.w, skinWeight.w); float dqL = 1. / length(dqR); dqR *= dqL; dqT *= dqL;`)
    .replace('#include <skinnormal_vertex>', `vec3 nDoble = gira(dqR, objectNormal);
#include <skinnormal_vertex>
objectNormal = mix(objectNormal, nDoble, aDoble);`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed += aCor.xyz * uCara + fP; vAx = fS; vRep = position; vCara = uCara * smoothstep(1.5, 1.53, position.y);`)
    .replace('#include <skinning_vertex>', `vec3 pDoble = gira(dqR, transformed) + 2. * (dqR.w * dqT.xyz - dqT.w * dqR.xyz + cross(dqR.xyz, dqT.xyz));
#include <skinning_vertex>
transformed = mix(transformed, pDoble, aDoble);`);
  m.sombra = new T.MeshBasicMaterial(); m.sombra.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = forma(s.vertexShader); };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = forma(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vCara; varying float vAx; varying vec3 vRep; uniform float uMapa; uniform float uFallo; uniform vec4 uZonas[4]; uniform sampler2D uId; uniform float uAct[32]; uniform float uTam; uniform float uFuerza; uniform float uNuevo; uniform float uClaro; uniform float uBlanco; float gActivo = 0.; float gSombra = 1.;
vec3 tono(vec2 st){ int i = int(texture2D(uId, st).r * 255. + .5); int g = i & 31; float ten = (i & 32) != 0 ? 1. : 0.; float otro = (i & 64) != 0 || g == 0 ? 1. : 0.; return vec3(uAct[g] * (1. - ten * .82), ten, otro); }`)
    .replace('#include <map_fragment>', `vec2 q = vNormalMapUv * uTam - .5, f = fract(q), e = (floor(q) + .5) / uTam; float d = 1. / uTam;
vec3 c = mix(mix(tono(e), tono(e + vec2(d, 0.)), f.x), mix(tono(e + vec2(0., d)), tono(e + vec2(d, d)), f.x), f.y);
float sombra = texture2D(normalMap, vNormalMapUv).b; sombra = mix(sombra, 1., vAx * .85); sombra *= sombra * sombra;
vec3 base = mix(vec3(.47, .485, .52), vec3(.66, .67, .69), c.y * .8); base = mix(base, vec3(.56, .57, .6), c.z);
vec3 flojo = vec3(.80, .33, .25), fuerte = vec3(.78, .035, .02); float k = c.x; vec3 rojo = mix(flojo, fuerte, smoothstep(.42, .95, k));
diffuseColor.rgb = mix(base, rojo, smoothstep(.04, .3, k)) * mix(vec3(.30, .26, .30), vec3(1.), sombra);
if (uNuevo > .5) { // grafito y degradado de Kovat: naranja arriba, rojo en medio, carmín abajo
  float cl = uClaro; vec3 g0 = mix(vec3(.078, .084, .1), vec3(.15, .158, .18), cl); base = mix(g0, g0 * 1.75, c.y * .8); base = mix(base, g0 * 1.3, c.z);
  float h = normalize(vNormal).y * .5 + .5; vec3 deg = h > .55 ? mix(vec3(.9, .045, .008), vec3(1., .15, .012), (h - .55) / .45) : mix(vec3(.72, .014, .05), vec3(.9, .045, .008), h / .55);
  vec3 ayuda = mix(vec3(.40, .125, .045), vec3(.50, .17, .07), cl); float pr = smoothstep(.55, .9, k); vec3 act = mix(ayuda * (.78 + .3 * uFuerza), deg * (.42 + .3 * uFuerza), pr);
  float si = smoothstep(.04, .3, k); if (uMapa > .5) { // mapa del cuerpo: cuatro niveles, de poco a mucho
    vec3 r1 = mix(vec3(.17, .05, .036), vec3(.80, .40, .30), cl), r2 = mix(vec3(.36, .062, .032), vec3(.82, .24, .13), cl), r3 = mix(vec3(.62, .07, .02), vec3(.84, .12, .04), cl), r4 = mix(vec3(1., .11, .012), vec3(.80, .03, .006), cl);
    act = k < .5 ? mix(r1, r2, clamp(k * 4. - 1., 0., 1.)) : k < .75 ? mix(r2, r3, k * 4. - 2.) : mix(r3, r4, clamp(k * 4. - 3., 0., 1.)); si = smoothstep(.06, .2, k); pr = k * k * .7; }
  // Error a la vista: los músculos se apagan y se enciende la zona que falla
  if (uFallo > 0.) { float zo = 0.; vec3 rp = vec3(abs(vRep.x), vRep.yz); for (int i = 0; i < 4; i++) zo = max(zo, 1. - smoothstep(uZonas[i].w * .55, uZonas[i].w, distance(rp, uZonas[i].xyz))); act = mix(act, deg * 1.05, uFallo); si = mix(si, zo, uFallo); pr = mix(pr, 1., uFallo); }
  diffuseColor.rgb = mix(base, act, si) * mix(vec3(.16, .15, .18), vec3(1.), sombra); gActivo = si * (.12 + .88 * pr) * uFuerza * sombra; gSombra = sombra;
  if (uBlanco > .5) { // sobre la tarjeta roja: escayola blanca y músculos que trabajan en negro
    vec3 y0 = mix(vec3(.80, .77, .76), vec3(.92, .90, .89), c.y * .8); diffuseColor.rgb = mix(y0, mix(vec3(.20, .17, .18), vec3(.012, .013, .018), pr), si) * mix(vec3(.42, .24, .24), vec3(1.), sombra); gActivo = 0.; } }`)
    .replace('#include <emissivemap_fragment>', `if (uNuevo > .5) { float fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.2); totalEmissiveRadiance += diffuseColor.rgb * gActivo * mix(.42, .26, uClaro) + mix(vec3(.30, .34, .42), vec3(.10, .11, .13), uClaro) * (1. - uBlanco * .6) * fr * gSombra; }`)
    .replace('#include <normal_fragment_maps>', `vec3 mapN; mapN.xy = texture2D(normalMap, vNormalMapUv).xy * 2. - 1.; mapN.xy *= 1. - max(vAx * .3, vCara * .85); mapN.z = sqrt(max(.02, 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);`);
  };
  m.activa = mus => { u.uAct.value.fill(0); for (const [n, x] of Object.entries(mus)) u.uAct.value[GRUPOS.indexOf(n)] = x; };
  return m;
}
