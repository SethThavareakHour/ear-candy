// Shared runtime toolkit for every world. Units in every scene: millimetres, Y up.
import { sizes } from '../js/sizes.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export { THREE };
const { MathUtils: M } = THREE;
export const TAU = Math.PI * 2;
export const clamp = M.clamp, lerp = M.lerp;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const remap = (v, a, b, c, d) => c + (d - c) * clamp((v - a) / (b - a), 0, 1);
/** Frame-rate independent approach. k ~ 3 lazy, 8 brisk. */
export const damp = (cur, to, k, dt) => lerp(cur, to, 1 - Math.exp(-k * dt));
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), out: (t) => 1 - (1 - t) ** 4, in: (t) => t * t * t,
  back: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1)),
};
/** Keyframes over progress: track([[0, a], [.4, b], [1, c]]) => (p) => value. Numbers or equal-length arrays. */
export const track = (keys, fn = ease.sine) => (p) => {
  let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const [a, va] = keys[i], [b, vb] = keys[Math.min(i + 1, keys.length - 1)], t = fn(clamp((p - a) / Math.max(b - a, 1e-6), 0, 1));
  return Array.isArray(va) ? va.map((v, k) => lerp(v, vb[k], t)) : lerp(va, vb, t);
};
/** Seeded random, so every load looks the same. */
export const seeded = (s = 1) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ───────── GLSL snippets: snoise(vec2|vec3), fbm(vec3), hash, curl(vec3)
export const NOISE = /* glsl */`
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 hash33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec4 _pm(vec4 x){return mod(((x*34.)+10.)*x,289.);}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);vec3 i=floor(v+dot(v,C.yyy)),x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz),l=1.-g;
vec3 i1=min(g.xyz,l.zxy),i2=max(g.xyz,l.zxy),x1=x0-i1+C.xxx,x2=x0-i2+C.yyy,x3=x0-.5;i=mod(i,289.);
vec4 p=_pm(_pm(_pm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
vec4 j=p-49.*floor(p*(1./49.)),x_=floor(j*(1./7.)),y_=floor(j-7.*x_),x=x_*(2./7.)+.5/7.-1.,y=y_*(2./7.)+.5/7.-1.,h=1.-abs(x)-abs(y);
vec4 b0=vec4(x.xy,y.xy),b1=vec4(x.zw,y.zw),s0=floor(b0)*2.+1.,s1=floor(b1)*2.+1.,sh=-step(h,vec4(0.));
vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy,a1=b1.xzyw+s1.xzyw*sh.zzww;vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);
vec4 n=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));p0*=n.x;p1*=n.y;p2*=n.z;p3*=n.w;
vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;return 105.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
float snoise(vec2 v){return snoise(vec3(v,.5));}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*snoise(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 curl(vec3 p){const float e=.1;vec3 dx=vec3(e,0,0),dy=vec3(0,e,0),dz=vec3(0,0,e);
#define _P(q) vec3(snoise(q),snoise(q+31.4),snoise(q+71.7))
vec3 a=_P(p+dx)-_P(p-dx),b=_P(p+dy)-_P(p-dy),c=_P(p+dz)-_P(p-dz);return vec3(b.z-c.y,c.x-a.z,a.y-b.x)/(2.*e);}
`;
/** In a fragment patch: N = bump(N, vViewPosition, height_in_mm) for procedural relief (use inside \`normal\`). */
export const BUMP = /* glsl */`
vec3 bump(vec3 N, vec3 vp, float h){vec3 dx=dFdx(vp),dy=dFdy(vp);vec3 a=cross(dy,N),b=cross(N,dx);float d=dot(dx,a);
vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*N-g);}
`;

/**
 * Add GLSL to a built-in material without losing PBR lighting. Available in every slot:
 *   varying vec3 vLocal   position on the part in mm (model space, before animation)
 *   varying vec3 vWorld   world position
 * slots: head (functions, both stages), vertex (edit \`transformed\`), color (edit diffuseColor),
 *        rough (edit roughnessFactor / metalnessFactor), normal (edit \`normal\`), emissive (edit totalEmissiveRadiance),
 *        final (edit gl_FragColor before fog; linear HDR)
 */
export function patch(mat, { uniforms = {}, head = '', vertex = '', color = '', rough = '', normal = '', emissive = '', final = '' }) {
  mat.userData.uniforms = uniforms;
  const key = [head, vertex, color, rough, normal, emissive, final].join('§');
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    const ins = (src, tag, code) => src.replace(`#include <${tag}>`, `#include <${tag}>\n${code}`);
    s.vertexShader = 'varying vec3 vLocal; varying vec3 vWorld;\n' + head + '\n' + ins(ins(s.vertexShader, 'begin_vertex', 'vLocal = position;\n' + vertex),
      'project_vertex', `{ vec4 _w = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          _w = instanceMatrix * _w;
        #endif
        vWorld = (modelMatrix * _w).xyz; }`);
    let f = s.fragmentShader;
    f = ins(f, 'color_fragment', color); f = ins(f, 'metalnessmap_fragment', rough); f = ins(f, 'normal_fragment_maps', normal);
    f = ins(f, 'emissivemap_fragment', emissive); f = f.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${final}`);
    s.fragmentShader = 'varying vec3 vLocal; varying vec3 vWorld;\n' + head + '\n' + f;
  };
  mat.needsUpdate = true;
  return mat;
}

// ───────── models
const gltf = new GLTFLoader(), raw = new Map(), got = new Map(), detail = matchMedia('(max-width: 600px), (max-height: 600px)').matches ? 'mid/' : ''; // phones get the medium model
const modelUrl = (name) => new URL(`../models/${name}.${MODEL}`, import.meta.url).href;
/** Phones fetch only the world that was picked, so that nothing competes with it. */
export const eager = !detail;
/** How much of a world's model has arrived, 0..1 (0 while unknown). */
export const loadShare = (slug) => (got.get(modelUrl(detail + slug)) || 0) / sizes[detail + slug];
const MODEL = 'glb'; // tools/pack.mjs turns this into 'js': the same model as text, which every viewer of the published page may load
const openModel = async (url) => { if (MODEL === 'glb') return gltf.loadAsync(url, (e) => got.set(url, e.loaded)); const t = atob((await import(url)).default), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return gltf.parseAsync(b.buffer, ''); };
const fetchModel = (url) => { if (!raw.has(url)) raw.set(url, openModel(url).catch((e) => { raw.delete(url); throw e; })); return raw.get(url); };
const floats = (a) => { const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) o[i * a.itemSize + k] = a.getComponent(i, k); return new THREE.BufferAttribute(o, a.itemSize); };

/**
 * Load a baked model in millimetres. Returns { root, parts, groups, mats, part(name), group(path) }.
 * Part geometry is in group space (mm), so vLocal in shaders matches the forge coordinates (minus the group pivot).
 */
export async function loadModel(slug, { lite = false } = {}) {
  const url = modelUrl((lite ? 'lite/' : detail) + slug.trim());
  const src = (await fetchModel(url)).scene.children[0], root = src.clone(true), parts = {}, groups = {}, mats = {};
  root.scale.setScalar(1);
  root.traverse((o) => {
    if (o.isMesh) {
      const g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index.clone());
      for (const k in o.geometry.attributes) g.setAttribute(k, floats(o.geometry.attributes[k]));
      o.updateMatrix(); g.applyMatrix4(o.matrix); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix();
      o.geometry = g; o.castShadow = o.receiveShadow = true; o.name = o.name || 'part';
      const m = o.material.name; mats[m] ??= o.material.clone(); o.material = mats[m]; parts[o.name] = o;
    } else if (o !== root) groups[o.name] = o;
  });
  root.updateMatrixWorld(true);
  // GLTFLoader strips "/" from node names; index groups by both spellings
  const part = (n) => parts[n] ?? parts[THREE.PropertyBinding.sanitizeNodeName(n)] ?? (() => { throw new Error(`no part "${n}" in ${slug}; have: ${Object.keys(parts)}`); })();
  const group = (n) => groups[n] ?? groups[THREE.PropertyBinding.sanitizeNodeName(n)] ?? (() => { throw new Error(`no group "${n}" in ${slug}; have: ${Object.keys(groups)}`); })();
  return { slug, root, parts, groups, mats, part, group };
}
/** The other ear: a mirrored clone sharing geometry and materials. */
export const mirrored = (obj) => { const c = obj.clone(true), g = new THREE.Group(); g.add(c); g.scale.x = -1; return g; };

// ───────── light: a photographic studio built from soft cards, baked to an environment map
/**
 * studio(renderer, { top, mid, low, cards: [{ pos, size, color, power, soft, look }] , size }) => env texture.
 * top/mid/low: gradient colours (hex or [hex, power]). Cards are what you SEE reflected in metal: give them shape and dark gaps.
 */
export function studio(renderer, { top = '#ffffff', mid = '#8a8f98', low = '#20242a', cards = [], size = 256, blur = 0 }) {
  const sc = new THREE.Scene(), col = (c) => (Array.isArray(c) ? new THREE.Color(c[0]).multiplyScalar(c[1]) : new THREE.Color(c));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: col(top) }, b: { value: col(mid) }, c: { value: col(low) } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 d; uniform vec3 a, b, c; void main(){ float y = normalize(d).y; gl_FragColor = vec4(y > 0. ? mix(b, a, smoothstep(0., .9, y)) : mix(b, c, smoothstep(0., .7, -y)), 1.); }',
  }));
  sc.add(dome);
  for (const { pos = [0, 10, 0], size: s = [6, 6], color = '#ffffff', power = 6, soft = 0.25, look = [0, 0, 0], round = 0.2 } of cards) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s[0], s[1]), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
      uniforms: { c: { value: new THREE.Color(color).multiplyScalar(power) }, s: { value: soft }, r: { value: round }, k: { value: new THREE.Vector2(s[0], s[1]).divideScalar(Math.min(...s)) } },
      vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float s, r; uniform vec2 k; void main(){ vec2 q = abs(u) * k - k + r; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; gl_FragColor = vec4(c, smoothstep(0., -max(s, .01), d)); }',
    }));
    m.position.set(...pos); m.lookAt(...look); sc.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(sc, blur, 0.1, 100, { size });
  g.dispose(); sc.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  rt.texture.userData.target = rt;
  return rt.texture;
}

// ───────── small helpers
/** Canvas-drawn texture: paint(ctx, w, h). */
export function drawn(w, h, paint, { srgb = true, repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
let _dot; export const dot = () => (_dot ??= drawn(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
/** Soft elliptical contact shadow lying in XZ. */
export function contact(rx, rz, color = '#000', opacity = 0.35) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, o: { value: opacity } },
    vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float o; void main(){ float d = 1. - smoothstep(0., 1., length(u)); gl_FragColor = vec4(c, d * d * o); }' }));
  m.renderOrder = -1; return m;
}
/** Free everything a scene holds. */
export function disposeScene(scene) {
  const seen = new Set(), kill = (x) => { if (x && !seen.has(x)) { seen.add(x); x.dispose?.(); } };
  scene.traverse((o) => {
    kill(o.geometry); o.isLight && o.shadow?.map && kill(o.shadow.map); o.isInstancedMesh && o.dispose();
    for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture && m[k] !== _dot) kill(m[k]); for (const k in m.uniforms || {}) { const v = m.uniforms[k].value; if (v?.isTexture && v !== _dot) kill(v); } kill(m); }
    o.getRenderTarget && kill(o.getRenderTarget());
  });
  if (scene.environment) { scene.environment.userData.target?.dispose(); kill(scene.environment); }
}
