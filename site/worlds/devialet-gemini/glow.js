// A quiet halo round the very brightest whites, and a grain of dither so the long dark gradients never show steps. Three small draws.
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export function glow({ THREE }, strength = 0.075) {
  const rt = (mips) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
  const A = rt(true), B = rt(false), quad = new FullScreenQuad(), V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mk = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: V, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const pick = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
    vec3 g(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(6.)); return c * smoothstep(1., 1.3, max(c.r, max(c.g, c.b))); } void main(){ gl_FragColor = vec4((g(vec2(-1.,-1.)) + g(vec2(1.,-1.)) + g(vec2(-1.,1.)) + g(vec2(1.,1.))) * .25, 1.); }`);
  const mix = mk({ t: { value: A.texture } }, `varying vec2 vUv; uniform sampler2D t;
    vec3 soft(float l){ vec2 s = vec2(textureSize(t, int(l))), p = vUv * s - .5, i = floor(p), f = p - i, f2 = f * f, f3 = f2 * f; vec2 w0 = (1. - 3. * f + 3. * f2 - f3) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3, a = w0 + w1, b = w2 + w3; vec2 u = (i - .5 + w1 / a) / s, v = (i + 1.5 + w3 / b) / s;
      return (textureLod(t, u, l).rgb * a.x + textureLod(t, vec2(v.x, u.y), l).rgb * b.x) * a.y + (textureLod(t, vec2(u.x, v.y), l).rgb * a.x + textureLod(t, v, l).rgb * b.x) * b.y; }
    void main(){ gl_FragColor = vec4(soft(1.) * .8 + soft(2.) + soft(3.) + soft(4.) + soft(5.), 1.); }`);
  const last = mk({ t: { value: null }, b: { value: B.texture }, k: { value: strength } }, `varying vec2 vUv; uniform sampler2D t, b; uniform float k;
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * k; vec2 g = gl_FragCoord.xy; vec3 n = vec3(h(g), h(g + 71.), h(g + 143.)) + vec3(h(g + 211.), h(g + 307.), h(g + 401.)) - 1.; // triangular noise, one display step wide
      gl_FragColor = vec4(max(c + n * (2.2 * pow(max(c, vec3(1e-5)), vec3(.55)) + .06) / 255., 0.), 1.); }`);
  const pass = new Pass(), draw = (r, m, to) => { quad.material = m; r.setRenderTarget(to); quad.render(r); };
  pass.materials = [pick, mix, last]; pass.glow = last.uniforms.k;
  pass.setSize = (w, h) => { const W = Math.max(8, Math.round(w / 4)), H = Math.max(8, Math.round(h / 4)); A.setSize(W, H); B.setSize(W, H); pick.uniforms.px.value.set(1 / w, 1 / h); };
  pass.render = (r, write, read) => { pick.uniforms.t.value = last.uniforms.t.value = read.texture; draw(r, pick, A); draw(r, mix, B); draw(r, last, write); };
  pass.dispose = () => { A.dispose(); B.dispose(); pass.materials.forEach((m) => m.dispose()); };
  return pass;
}
