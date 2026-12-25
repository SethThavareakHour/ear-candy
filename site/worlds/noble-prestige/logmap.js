// The cut face of the log, drawn once. Everything about the timber that never changes (plies, fibres, knots, rays)
// goes into one map with its own mip levels, so far rings melt together instead of shimmering, and a frame costs a tenth.
//   r blue veneer   g its dye and fibre (already times r)   b grey veneer and fibre   a amber knots
import { WOOD, PITCH } from './wood.js';
import { RINGS, ringUniforms } from './rings.js';
import { grain } from './grain.js';
export const SPAN = 164; // millimetres across the map

export async function logMap({ THREE, renderer: r }, size, pause) {
  const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: { ...ringUniforms(THREE), npGrain: { value: grain(THREE) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: WOOD + RINGS + /* glsl */`varying vec2 vP; void main(){ vec2 p = vP * ${(SPAN / 2).toFixed(1)}; float R, k = lgCount(p, R) + lgWander(p), a = atan(p.y, p.x), aa = ${(SPAN / size / PITCH).toFixed(5)} * .7;
      float id = floor(k), seed = npH(id + 3.1), lot = npH(id + 21.7), w = .285 + .20 * (seed - .5), mid = w * .5 + .06 + .09 * npH(id * 1.7), arc = a * max(floor(R / 6.) * 6., 3.), w3 = k * 1.57;
      float hb = gn(vec3(arc * .38, k * 4.5, w3 * 5. + id)) * .5 + gn(vec3(arc * .8, k * 11.7, w3 * 13.)) * .5, hg = gn(vec3(R * .8, arc * 5., w3 * 2. + id + 40.)) * .5 + gn(vec3(R * 1.6, arc * 13., w3 * 5. + 9.)) * .5;
      float tone = clamp(.5 + .42 * gn(vec3(arc * .06, k * .45, id * 4.)) + .34 * gn(vec3(arc * .11, k * 1.7, id * 4. + 7.)), 0., 1.);
      float c = abs(fract(fract(k) + .022 * hg + .02 * hb - mid + .5) - .5) - w * .5;
      float blue = 1. - smoothstep(-.014 - aa, .022 + aa, c), heart = smoothstep(.03, .17 + .10 * npH(id + 8.), c + .05 * hg) * (1. - blue);
      float ray = sin(a * 61. + 2. * sin(a * 23. + R * .02) + 1.5 * sin(a * 9.)), pith = 1. - .85 * smoothstep(2.1, 1.2, R);
      vec2 q = vec2(R * .30, arc * .30 + id * 3.7), qi = floor(q), qf = fract(q) - .5; float r0 = npH(dot(qi, vec2(17.3, 41.7)) + id * 5.), knot = r0 > .968 ? 1. - smoothstep(.03, .15, length((qf + .4 * (vec2(npH(r0 * 7.), npH(r0 * 13.)) - .5)) * vec2(.55, 1.5)) + .05 * hg) : 0.;
      gl_FragColor = vec4(blue, blue * clamp(.12 + .70 * tone + .60 * hb, 0., 1.) * (.42 + .58 * lot), heart * clamp(.55 + .50 * hg, 0., 1.) * (.77 + .23 * smoothstep(.6, 1., ray)) * (1. - knot), heart * knot) * vec4(pith); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), sc = new THREE.Scene(), cam = new THREE.Camera(), T = 4, s = size / T; quad.frustumCulled = false; sc.add(quad);
  r.initRenderTarget(rt); rt.scissorTest = true;
  for (let i = 0; i < T * T; i++) { rt.texture.generateMipmaps = i === T * T - 1; rt.scissor.set((i % T) * s, Math.floor(i / T) * s, s, s); const was = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(rt); r.render(sc, cam); r.setRenderTarget(was); r.autoClear = ac; if (i % 4 === 3) await pause(); }
  mat.dispose(); quad.geometry.dispose(); return rt;
}
