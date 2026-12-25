// Materials for the Encore: a solid of dyed plies seen through lacquer. Independent of any scene.
import { WOOD, PITCH } from './wood.js';
import { grain } from './grain.js';

// view-space axes of the part, so fibre directions survive any pose, scale or mirroring
const AXES = { head: 'varying vec3 npX, npY, npZ;', vertex: 'npX = normalize(mat3(modelViewMatrix) * vec3(1.,0.,0.)); npY = normalize(mat3(modelViewMatrix) * vec3(0.,1.,0.)); npZ = normalize(mat3(modelViewMatrix) * vec3(0.,0.,1.));' };

// kit.BUMP uses derivatives, which only exist in the fragment stage; `head` is compiled into both
const frag = (code) => `\n#ifdef texture2DLodEXT\n${code}\n#endif\n`;

/** Extra slots a world may add on top of the wood: { uniforms, head, emissive, final } */
function lacquered(kit, mat, { solid, lite, extra = {} }) {
  const { THREE } = kit, m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.46, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.022, specularIntensity: 0.24, envMapIntensity: 1 });
  m.name = mat.name;
  kit.patch(m, {
    uniforms: { npKey: { value: new THREE.Vector3(-0.42, 0.8, 0.45).normalize() }, npKey2: { value: new THREE.Vector3(0.75, 0.25, 0.35).normalize() }, npGain: { value: 1 }, npGrain: { value: grain(THREE) }, ...extra.uniforms },
    head: AXES.head + frag(kit.BUMP) + WOOD + `
      uniform vec3 npKey, npKey2; uniform float npGain; float npRelief, npBlue; ${extra.head || ''}`,
    vertex: AXES.vertex,
    color: /* glsl */`{
      vec3 V = normalize(vViewPosition), N = normalize(vNormal); if (!gl_FrontFacing) N = -N;
      // look through 0.3 mm of lacquer: the grain sits below the reflection and slides against it
      vec3 R = refract(-V, N, 1. / 1.5), p = vLocal + ${lite ? '0.' : '.30'} * vec3(dot(R, npX), dot(R, npY), dot(R, npZ));
      vec3 n = vec3(dot(N, npX), dot(N, npY), dot(N, npZ));
      float px = length(fwidth(vLocal)), fine = smoothstep(.22, .05, px);
      vec3 pn, fb, fg; float u, seam = 0.;
      ${solid}
      // slow figure in the timber: the fibres lean and recover, so the sheen travels in bands
      float wave = ${lite ? '0.' : 'gn(vec3(dot(p, fb) * .16, dot(p, fg) * .16, u * .1))'} * .22 + .10 * sin(dot(p, fg) * .9 + dot(p, fb) * .35);
      vec3 tb = normalize(fb + pn * wave), tg = normalize(fg + pn * wave * 1.2);
      vec2 side = vec2(1. - pow(abs(dot(fb, n)), 1.6), 1. - pow(abs(dot(fg, n)), 1.6));
      vec3 Tb = tb.x * npX + tb.y * npY + tb.z * npZ, Tg = tg.x * npX + tg.y * npY + tg.z * npZ;
      vec3 L1 = normalize((viewMatrix * vec4(npKey, 0.)).xyz), L2 = normalize((viewMatrix * vec4(npKey2, 0.)).xyz);
      vec2 sh = vec2(npSheen(Tb, V, L1, 9.) + .5 * npSheen(Tb, V, L2, 16.), npSheen(Tg, V, L1, 9.) + .5 * npSheen(Tg, V, L2, 16.)) * .72;
      npAA = min(fwidth(u) / ${PITCH.toFixed(3)}, .5);
      vec3 col = npPly(u / ${PITCH.toFixed(3)}, vec2(dot(p, fb), dot(p, fg)), vec2(dot(p, fg), dot(p, fb)), side, clamp(sh, 0., 1.), ${lite ? 'fine * .5' : 'fine'}, npRelief, npBlue);
      col = mix(col, vec3(.003, .003, .005), seam);
      diffuseColor.rgb = col * npGain * 1.35; }`,
    rough: 'roughnessFactor = mix(.5, .38, npBlue);',
    normal: lite ? '' : 'normal = bump(normal, -vViewPosition, npRelief);',
    emissive: extra.emissive || '', final: extra.final || '',
  });
  // a lamp is a point here, and a point mirrored in lacquer is a glaring dot: let the soft cards of the sky make the highlights
  const go = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { go(s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
clearcoatSpecularDirect *= 0.; reflectedLight.directSpecular *= .3;
      // the small dishes round the microphones and the light would focus the sky into bright eyes
      ${solid === BUD ? 'float npDish = max(max(smoothstep(1.85, 1.25, distance(vLocal.xy, vec2(-.15, 7.25))), smoothstep(1.85, 1.25, distance(vLocal.xy, vec2(.25, -7.4)))), smoothstep(.95, .6, distance(vLocal.xy, vec2(0., 4.85)))) * smoothstep(-2.5, -1.5, vLocal.z); clearcoatSpecularIndirect *= 1. - .78 * npDish;' : ''}`); };
  return m;
}
// bud: ply normal leans 9 degrees from the front; the plate is a second block, turned a quarter and slipped sideways
const OFF = 0.27; // slides the shell's plies: a blue one lies flat along the back wall, an undyed one along the front, as in the photographs
const BUD = /* glsl */`
  float plate = smoothstep(-1.36, -1.32, vLocal.z);
  seam = (1. - smoothstep(.02, .075, abs(vLocal.z + 1.34))) * .9;
  float a = mix(.235, .185, plate); pn = vec3(cos(a), -sin(a), 0.); vec3 s = vec3(sin(a), cos(a), 0.);
  fb = mix(vec3(0., 0., 1.), s, step(.5, plate)); fg = mix(s, vec3(0., 0., 1.), step(.5, plate));
  u = dot(p, pn) + .28 * gn(p * vec3(.12, .065, .065) + plate * 9.) + mix(${OFF.toFixed(2)} - .42 * smoothstep(1., 7., p.x), 1.41, plate);`;
const CASE = /* glsl */`
  pn = vec3(0., 1., 0.); fb = vec3(1., 0., 0.); fg = vec3(0., 0., 1.);
  u = p.y + (.95 * gn(vec3(p.x * .010 + 2.3, npLid * 3., p.z * .085)) + .22 * gn(vec3(p.x * .05, 7., p.z * .06)) - .055 * p.z) * smoothstep(3., 8., p.y + npLid * 8.7) + .14 * gn(vec3(p.x * .035, p.y * .2, p.z * .05 + 4.));`;

export function dress(model, kit, { lite = false, extra = {} } = {}) {
  const { THREE } = kit, M = model.mats, out = {};
  const swap = (name, mat) => { const old = M[name]; if (!old) return; mat.name = name; model.root.traverse((o) => { if (o.isMesh && o.material === old) o.material = mat; }); M[name] = mat; old.dispose(); return mat; };
  out.wood = swap('wood', lacquered(kit, M.wood, { solid: BUD, lite, extra }));
  if (M.caseWood) {
    const mk = (lid) => lacquered(kit, M.caseWood, { solid: CASE, lite, extra: { ...extra, uniforms: { npLid: { value: lid }, ...(extra.uniforms || {}) }, head: 'uniform float npLid;' + (extra.head || '') } });
    const b = mk(0), l = mk(1); model.root.traverse((o) => { if (o.isMesh && o.material === M.caseWood) o.material = o.name === 'lid' ? l : b; }); M.caseWood.dispose(); M.caseWood = b; M.lidWood = l; out.caseWood = [b, l];
  }
  // turned metal: hairlines run round the nozzle axis
  const AX = 'const vec3 npC = vec3(4.4, -7.2, -17.05), npD = vec3(0.34210, -0.15205, -0.92728);';
  const metal = new THREE.MeshPhysicalMaterial({ color: '#ebe4d8', metalness: 1, roughness: 0.32, envMapIntensity: 1.25 });
  swap('metal', lite ? metal : kit.patch(metal, {
    head: AXES.head + kit.NOISE + AX, vertex: AXES.vertex,
    rough: 'float npT = dot(vLocal - npC, npD); vec3 npQ = vLocal - npC - npD * npT; float npR = length(npQ); float npL = snoise(vec2(npT * 9., npR * 9.)) * .6 + snoise(vec2(npT * 23., npR * 23. + 4.)) * .4; roughnessFactor = .31 + .06 * npL;',
    normal: 'normal = normalize(normal + normalize(npX * npD.x + npY * npD.y + npZ * npD.z) * npL * .07 * smoothstep(.14, .03, length(fwidth(vLocal))));',
  }));
  const mesh = new THREE.MeshPhysicalMaterial({ color: '#8b8780', metalness: 0.9, roughness: 0.42 });
  swap('mesh', lite ? mesh : kit.patch(mesh, {
    head: AX, color: /* glsl */`{ vec3 q = vLocal - npC, a = normalize(cross(npD, vec3(0., 1., 0.))), b = cross(npD, a); vec2 g = vec2(dot(q, a), dot(q, b)) / .17; float w = max(length(fwidth(g)), .001);
      vec2 l = abs(fract(g) - .5); float over = mod(floor(g.x) + floor(g.y), 2.); float wire = max(smoothstep(.30 + w, .30 - w, l.x) * (.65 + .35 * over), smoothstep(.30 + w, .30 - w, l.y) * (1. - .35 * over));
      diffuseColor.rgb *= mix(.035, .75, mix(wire, .5, smoothstep(.5, 1.2, w))); }`,
  }));
  // pale, warm silicone: light goes in on one side and comes out, dimmer and warmer, on the other
  const tip = new THREE.MeshPhysicalMaterial({ color: lite ? '#a5998e' : '#8d9390', roughness: 0.52, clearcoat: 0.16, clearcoatRoughness: 0.42, specularIntensity: 0.5 });
  swap('tip', kit.patch(tip, { uniforms: { npKey: out.wood ? out.wood.userData.uniforms.npKey : { value: new THREE.Vector3(-0.42, 0.8, 0.45).normalize() } }, head: 'uniform vec3 npKey;',
    emissive: 'vec3 npN = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.); float npF = pow(1. - abs(dot(npN, normalize(vViewPosition))), 2.); float npT = .5 - .5 * dot(npN, normalize((viewMatrix * vec4(npKey, 0.)).xyz)); totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .85) * (.05 + .14 * npF + .13 * npT);' }));
  const g = M.gold; if (g) { g.color.set('#f0cd7a'); g.roughness = 0.3; g.envMapIntensity = 1.3; }
  if (M.dark) { M.dark.color.set('#07080b'); }
  const led = M.led; if (led) { led.color.set('#0a0f1c'); led.emissive?.set('#3f72e8'); led.emissiveIntensity = 0.0; out.led = led; }
  return out;
}
