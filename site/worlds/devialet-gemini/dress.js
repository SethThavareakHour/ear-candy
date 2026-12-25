// Surfaces of the Gemini II Opéra de Paris: warm matte white, satin champagne gold, woven steel. Works under any light.
const WEAVE = /* glsl */`
varying vec3 vTu, vTv;
// plain weave turned 45 degrees. returns height (mm), wire coverage, and the slope of the surface in (u, v)
vec4 weave(vec2 p, float pitch, float r){
  vec2 q = vec2(p.x + p.y, p.y - p.x) * .70710678 / pitch, c = floor(q), f = (fract(q) - .5) * pitch;
  float par = mod(c.x + c.y, 2.) * 2. - 1., A = r * .62, k = 3.14159265 / pitch;
  vec2 wave = cos(f * k) * par * A;                         // each wire rises over one neighbour and dives under the next
  float a = r * r - f.y * f.y, b = r * r - f.x * f.x;        // a: wire running along u, b: along v
  float ha = a > 0. ? sqrt(a) + wave.x : -1., hb = b > 0. ? sqrt(b) - wave.y : -1.;
  bool top = ha > hb; float h = max(ha, hb); if (h < -.9) return vec4(-r, 0., 0., 0.);
  vec2 s = top ? vec2(-sin(f.x * k) * par * A * k, -f.y / sqrt(max(a, 1e-6))) : vec2(-f.x / sqrt(max(b, 1e-6)), sin(f.y * k) * par * A * k);
  s = clamp(s, -3., 3.); return vec4(h, 1., vec2(s.x - s.y, s.x + s.y) * .70710678);
}`;

// Optional footlight (foot: { value: Vector4(direction to the light, strength) }): exact soft shadows of the raised disc and the lip, worked out on the gold itself.
const FOOT = /* glsl */`
varying vec3 vFoot; uniform vec4 uFoot;
float footShade(vec3 p, vec3 L){ if (L.z < .02) return 0.; L /= L.z;
  float t = max(8.53 - p.z, 0.), a = length(p.xy + L.xy * t - vec2(0., -3.5)) - 6.28, w = .03 + .085 * t; float s = p.y < -3.5 && a < 0. ? 0. : smoothstep(-w, w, a);
  t = max(8. - p.z, 0.); vec2 q = p.xy + L.xy * t; a = 6.38 - length(vec2(q.x, q.y - clamp(q.y, -3.5, 3.5))); w = .02 + .085 * t; return s * smoothstep(-w, w, a); }`;
const FOOTV = 'vFoot = transpose(mat3(modelMatrix)) * uFoot.xyz;';
const footLit = (tint, k) => `if (uFoot.w > .001) { float sh = footShade(vLocal, normalize(vFoot)); vec3 Lv = normalize((viewMatrix * vec4(uFoot.xyz, 0.)).xyz), Hv = normalize(Lv + normalize(vViewPosition)); float nh = max(dot(normal, Hv), 0.), nl = max(dot(normal, Lv), 0.);
  gl_FragColor.rgb *= mix(1., mix(.30, 1., sh), min(uFoot.w, 1.)); gl_FragColor.rgb += ${tint} * (pow(nh, 7.) * .55 + pow(nh, 40.) * .5 + nl * .22) * sh * uFoot.w * ${k}; }`;

export function dress(model, kit, { lite = false, foot } = {}) {
  const { THREE, patch, NOISE } = kit, BUMP = `\n#ifndef attribute\n${kit.BUMP}\n#endif\n`, /* derivatives exist only in the fragment stage */ { mats, parts } = model, hex = (m, c) => m.color.set(c);
  const has = (n, f) => { if (mats[n]) f(mats[n]); };

  has('shell', (m) => { hex(m, '#eeedeb'); m.roughness = 0.5; });
  has('casewhite', (m) => { hex(m, '#ebeae8'); m.roughness = 0.5; });
  // the terraces: shade settles in the foot of every step, on the riser and on the tread before it
  const steps = (h, y) => [[0.54, 4.24], [1.48, 6.49], [2.96, 8.52], [4.79, 10.12]].map(([i, f]) => `o *= 1. - .46 * exp(-pow(length(s - vec2(${(13.62 - i).toFixed(3)}, ${y(f).toFixed(3)})) / .62, 1.2));`).join(' ');
  for (const [n, pz, y] of [['case-lidskin', -12.75, (h) => -0.14 + h], ['case-baseskin', 0, (h) => 9.48 - (h < 4.21 ? h * 0.56 : 2.35 + (h - 4.2) * (7.13 / 7.11))]]) if (parts[n]) parts[n].material = patch(mats.casewhite.clone(), /* the lid's notch shares the lid's skin */ { color: `{ vec2 s = vec2(length(vec2(vLocal.x - clamp(vLocal.x, -19.05, 19.05), vLocal.z + ${pz.toFixed(2)})), vLocal.y); float o = 1.; ${steps(0, y)} ${n === 'case-lidskin' ? 'if (vLocal.y < 1.9 && s.x < 13.6) o *= mix(.66, 1., smoothstep(12.1, 13.55, s.x)) * mix(1., .8, smoothstep(.6, 1.7, vLocal.y) * smoothstep(13.3, 12.6, s.x));' : ''} diffuseColor.rgb *= mix(vec3(o * .97, o * .985, o), vec3(1.), o); }` });
  if (parts['case-recess']) parts['case-recess'].material = parts['case-lidskin'].material;
  has('deckwhite', (m) => { hex(m, '#e9e8e6'); m.roughness = 0.36; });
  has('disc', (m) => { hex(m, '#f3f3f3'); m.roughness = 0.33; });

  // satin gold bowl: a breath of orange peel, and the shade that gathers under the raised disc and inside the lip
  has('gold', (m) => { hex(m, '#e0cea4'); m.metalness = 1; m.roughness = 0.27; m.envMapIntensity = 1.15;
    patch(m, { uniforms: foot ? { uFoot: foot } : {}, vertex: foot ? FOOTV : '', final: foot ? footLit('vec3(.98,.82,.55) * shade(vLocal)', '1.45') : '', head: (foot ? FOOT : '') + NOISE + BUMP + `float shade(vec3 p){ float d = length(p.xy - vec2(0., -3.5)) - 6.3, s = 6.345 - length(vec2(p.x, p.y - clamp(p.y, -3.5, 3.5)));
      return mix(.34, 1., smoothstep(-.2, 1.9, d)) * mix(.72, 1., smoothstep(0., .9, s + .15)); }`,
      color: 'diffuseColor.rgb *= shade(vLocal); diffuseColor.rgb *= mix(vec3(1., .92, .82), vec3(1.), shade(vLocal));',
      normal: lite ? '' : `{ float px = length(fwidth(vLocal.xy)); normal = bump(normal, vViewPosition, .0011 * snoise(vLocal.xy * 3.4) * (1. - smoothstep(.06, .16, px))); }` }); });
  has('bead', (m) => { hex(m, '#ead9ae'); m.metalness = 1; m.roughness = 0.13; m.envMapIntensity = 1.2; });

  // woven steel: one material, two windows (face and lower end), each with its own directions
  if (mats.steel) {
    const make = (uv, tu, tv, seed, f = false) => { const m = mats.steel.clone(); m.name = 'steel-' + seed; m.metalness = 1; m.roughness = 0.32; m.color.set('#b9b3aa'); m.envMapIntensity = 1.5;
      return patch(m, { uniforms: f ? { uFoot: foot } : {}, final: f ? footLit('vec3(.72,.70,.68) * mix(W.y, .35, far)', '1.1') : '', head: (f ? FOOT : '') + NOISE + WEAVE, vertex: (f ? FOOTV : '') + `vTu = normalize(normalMatrix * vec3(${tu})); vTv = normalize(normalMatrix * vec3(${tv}));`,
        color: `vec2 wp = ${uv}; float px = length(fwidth(wp)) * .7; vec4 W = weave(wp, .25, .058); float far = smoothstep(.07, .2, px);
          vec3 wire = diffuseColor.rgb * mix(.45, 1., smoothstep(-.03, .08, W.x)); diffuseColor.rgb = mix(mix(vec3(.004), wire, W.y), diffuseColor.rgb * .34, far);`,
        rough: 'metalnessFactor = mix(W.y, 1., far); roughnessFactor = mix(mix(.95, roughnessFactor, W.y), .5, far);',
        normal: 'normal = normalize(normal - (vTu * W.z + vTv * W.w) * W.y * (1. - far) * .75);' }); };
    if (parts.mesh) parts.mesh.material = make('vLocal.xy', '1.,0.,0.', '0.,1.,0.', 'face', !!foot);
    if (parts.voicemesh) parts.voicemesh.material = make('vLocal.xz', '1.,0.,0.', '0.,0.,1.', 'voice');
    if (parts.mesh || parts.voicemesh) { mats.steel.dispose(); delete mats.steel; }
  }

  // case band: horizontal brushing that follows the oval
  has('band', (m) => { hex(m, '#e3d4b1'); m.metalness = 1; m.roughness = 0.34; m.envMapIntensity = 1.15;
    patch(m, { head: NOISE + BUMP + `
#ifndef attribute
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash21(i), hash21(i + vec2(1., 0.)), f.x), mix(hash21(i + vec2(0., 1.)), hash21(i + 1.), f.x), f.y) * 2. - 1.; } float along(vec3 p){ float a = p.x - clamp(p.x, -19.05, 19.05); return abs(a) < 1e-4 ? p.x : sign(p.x) * (19.05 + 13.2 * asin(clamp(abs(a) / 13.55, 0., 1.))); }
      float brush(vec3 p){ float s = along(p); float px = fwidth(p.y); return vn(vec2(s * .022, p.y * 4.3)) * .13 + vn(vec2(s * .05 + 3., p.y * 9.7)) * .38 * (1. - smoothstep(.06, .16, px)) + vn(vec2(s * .7 + 7., p.y * 31.)) * .45 * (1. - smoothstep(.012, .04, px)); }
#endif
`,
      color: 'float Bz = brush(vLocal); diffuseColor.rgb *= 1. + .085 * Bz;', rough: 'roughnessFactor += .08 * Bz;',
      normal: lite ? '' : 'normal = bump(normal, vViewPosition, Bz * .0026);' }); });

  has('nickel', (m) => { m.roughness = 0.3; });
  has('gloss', (m) => { m.roughness = 0.07; });
  // silicone: light sinks in and comes back softer and a touch warmer at the thin rim
  has('tip', (m) => { hex(m, '#e6e4e2'); m.roughness = 0.42;
    patch(m, { final: `{ float edge = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.); float lum = dot(gl_FragColor.rgb, vec3(.33)); gl_FragColor.rgb = mix(gl_FragColor.rgb, ${foot ? 'vec3(1.03, .985, .955)' : 'vec3(.985, .985, 1.)'} * lum, ${foot ? '.5' : '.7'}) * (1. + .30 * edge) + .022 * ${foot ? 'vec3(1., .88, .84)' : 'vec3(.97, .98, 1.)'}; }` }); });
  return model;
}
