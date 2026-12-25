// The listening tree. Blue hour; a felled trunk turns like a record; the bud is the needle.
import { glow } from '../devialet-gemini/glow.js';
import { dress } from './dress.js';
import { WOOD } from './wood.js';
import { grain } from './grain.js';
import { logMap, SPAN } from './logmap.js';
import { RINGS, ringAt, ringUniforms } from './rings.js';
import { forest, forestLight } from './forest.js';
import { growth } from './growth.js';

const MOUTH = [4.4, -7.2, -17.05], CENTRE = [1.6, -1.8, -9.6];

export default async function create(kit) {
  const { THREE, renderer, smooth, lerp, clamp, track, damp, ease, TAU } = kit, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const pause = () => new Promise((r) => setTimeout(r)); // let the page breathe between heavy steps
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 2, 9000);
  const words = { lgText: { value: new THREE.Vector4(1, 0, 2, 3) }, lgRes: { value: new THREE.Vector2(1, 1) } }, wood = forest(kit, words); // where the text stands: x, y direction, from, to
  await pause(); scene.environment = forestLight(kit); scene.add(wood.mesh); scene.fog = new THREE.FogExp2('#41626c', 0.0015);

  await pause();
  // ───────── light: the sky through the canopy, and a low last ember behind
  const key = new THREE.DirectionalLight('#cde6eb', 3.0); key.position.set(-70, 150, 60); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 4; key.shadow.normalBias = 0.12; key.shadow.bias = -0.0004; key.shadow.autoUpdate = false;
  Object.assign(key.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 80, far: 260 }); const ember = new THREE.DirectionalLight('#ffa258', 0.35); ember.position.set(120, 14, -110);
  const spark = new THREE.PointLight('#ffc48a', 0, 60, 1.6); scene.add(key, key.target, ember, spark); for (const l of [key, ember, spark]) l.layers.enable(1);

  // ───────── the log
  const stir = { mirror: true, n: 0, was: new Float64Array(24) }; // what has moved since the last frame
  const PITH = V(-29, 0, -16), log = new THREE.Group(); log.position.copy(PITH); scene.add(log);
  const plants = growth(kit, { words }), rings = ringUniforms(THREE);
  await pause();
  const map = await logMap(kit, kit.portrait || kit.quality < 0.7 ? 2048 : 3072, pause);
  const mirror = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, samples: 0 }), eye = new THREE.PerspectiveCamera(), mirrorM = { value: new THREE.Matrix4() }; eye.layers.set(1); eye.userData.mirror = true; eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
  const topU = { ...rings, lgMap: { value: map.texture }, npGrain: { value: grain(THREE) }, mT: { value: mirror.texture }, mM: mirrorM, bud: { value: new THREE.Vector4() }, bud2: { value: new THREE.Vector4() }, budK: { value: new THREE.Vector4(1, 0, 1, 0) }, npKey: { value: V(-0.42, 0.8, 0.45).normalize() }, mOn: { value: 1 }, lgGain: { value: 1.5 }, lgVinyl: { value: 0 }, lgCalm: { value: 0 }, ...words, lgSky: { value: new THREE.Color('#8aa3ad') } };
  const top = new THREE.Mesh(plants.top, kit.patch(new THREE.MeshPhongMaterial({ color: '#fff', specular: '#2a2c2e', shininess: 700 }), {
    uniforms: topU, head: WOOD + RINGS + /* glsl */`
      varying vec3 tX, tY, tZ; uniform sampler2D mT; uniform mat4 mM; uniform vec4 bud, bud2, budK; float lgBlot(vec2 p, vec4 s, float r){ vec2 a = (p - s.xy) / r, b = (p - s.zw) / r, m = (a + b) * .5; float d = min(min(dot(a, a), dot(b, b)), dot(m, m)); return exp(-d * sqrt(d)); } uniform vec3 npKey, lgSky; uniform float lgGain, mOn, lgVinyl, lgCalm; uniform vec4 lgText; uniform vec2 lgRes; uniform sampler2D lgMap; float npBlue, lgK, lgR; vec3 lgE; float lgAO; varying float tNy;`,
    vertex: 'tNy = normal.y; tX = normalize(mat3(modelViewMatrix) * vec3(1.,0.,0.)); tY = normalize(mat3(modelViewMatrix) * vec3(0.,1.,0.)); tZ = normalize(mat3(modelViewMatrix) * vec3(0.,0.,1.));',
    color: /* glsl */`{
      vec3 Vv = normalize(vViewPosition); vec3 Vl = vec3(dot(Vv, tX), dot(Vv, tY), dot(Vv, tZ)); vec2 p = vLocal.xz - Vl.xz / max(Vl.y, .25) * .32;
      vec4 wd = texture2D(lgMap, p / ${SPAN.toFixed(1)} + .5);
      lgK = lgCount(p, lgR); float px = length(fwidth(vLocal.xz)), fine = smoothstep(.12, .03, px), a = atan(p.y, p.x); vec2 rad = p / max(lgR, .001);
      npAA = min(fwidth(lgK), 1.); lgK += lgWander(p);
      vec3 T = normalize(-rad.y * tX + rad.x * tZ), L = normalize((viewMatrix * vec4(npKey, 0.)).xyz);
      // grooves run round the disc, so light gathers in two spokes, as on a record; the timber's rays cross them
      float lean = .10 * sin(p.x * .07 + 1.4 * sin(p.y * .055 + 2.)); vec2 sh = vec2(npSheen(normalize(T + tY * lean), Vv, L, 26.), npSheen(normalize(T - tY * lean * 1.4), Vv, L, 14.));
      npBlue = wd.r; float hair = fine > .02 ? 1. + .55 * fine * gn(vec3(lgR * 1.2, a * lgR * 9., 3.)) : 1.; vec2 lit = clamp(sh * vec2(.62, .85), 0., 1.);
      vec3 col = vec3(.0026, .0029, .0044) * (1. - wd.r) + wd.g * hair * mix(vec3(.0050, .0215, .118), vec3(.021, .105, .42), lit.x * lit.x) + (wd.b * mix(vec3(.062, .050, .042), vec3(.50, .435, .365), lit.y * .72) + wd.a * vec3(.30, .10, .018)) * hair;
      // the last ring is bark, dry and brown
      float bk = 0.; if (lgRR > 74.) { bk = smoothstep(75.4, 76.4, lgRR + .8 * gn(vec3(p * .8, 6.))); col = mix(col, vec3(.050, .031, .020) * (.7 + .8 * gn(vec3(p * 1.7, 2.))), bk); }
      // the rings lie quieter where words are
      float qt = smoothstep(lgText.z, lgText.w, dot(gl_FragCoord.xy / lgRes, lgText.xy)); col = mix(col, vec3(.0085, .0115, .0185), max(lgCalm, qt * .74));
      // quiet dark under each bud
      vec2 w = vWorld.xz; lgAO = (1. - .94 * budK.y * lgBlot(w, bud, budK.x)) * (1. - .94 * budK.w * lgBlot(w, bud2, budK.z)); lgAO *= (1. - .7 * budK.y * budK.y * lgBlot(w, bud, budK.x * .62)) * (1. - .7 * budK.w * lgBlot(w, bud2, budK.z * .62)); /* darkest where they touch */ col *= lgAO;
      // micro-grooves: seen from straight above, it could still be a record
      float mg = .5 + .5 * sin(lgK * 6.28318 * 9.) * smoothstep(.050, .020, npAA); col *= mix(1., .42 + .26 * mg, lgVinyl * .55); col += (vec3(.55, .66, .74) * sh.y + vec3(.12, .25, .62) * sh.x) * pow(max(sh.x, sh.y), 2.) * lgVinyl * .34 * (.4 + .6 * mg);
      lgE = lgLight(p, lgR, lgK, npAA) * (1. - .86 * qt) * (1. - bk); float lu = min(dot(lgE, vec3(.5)), 1.); diffuseColor.rgb = col * lgGain * (1. - .75 * lu * npBlue); lgE *= wd.r * .42 + wd.g * .75 + .05;
    }`,
    normal: /* glsl */`{ float gv = sin(lgK * 6.28318 * 7.) * .035 * smoothstep(.060, .025, npAA), g2 = sin(lgK * 6.28318) * .012 * (1. - smoothstep(.08, .30, npAA)); vec2 rd = vLocal.xz / max(length(vLocal.xz), .001); vec3 R3 = rd.x * tX + rd.y * tZ;
      normal = normalize(normal + R3 * (g2 + gv)); }`,
    emissive: 'totalEmissiveRadiance += lgE * 1.65 + diffuseColor.rgb * lgSky * .62;',
    final: /* glsl */`{ vec4 q = mM * vec4(vWorld, 1.); vec2 uv = q.xy / q.w * .5 + .5; vec3 Vw = normalize(cameraPosition - vWorld); float gw = sin(lgK * 6.28318) * (1. - smoothstep(.12, .45, npAA)), bv = smoothstep(.55, .95, tNy); uv += vec2(.0004, .0016) * gw * bv + (1. - bv) * vec2(0., -.05);
      float F = .042 + .958 * pow(1. - max(Vw.y, 0.), 5.); vec3 m = (texture2D(mT, uv + vec2(.0011, .0032)).rgb + texture2D(mT, uv + vec2(-.0011, .0011)).rgb + texture2D(mT, uv + vec2(.0011, -.0011)).rgb + texture2D(mT, uv - vec2(.0011, .0032)).rgb) * .25; m *= min(1., .42 / max(max(m.r, max(m.g, m.b)), .001)); // lacquer over wood: soft shapes, never glints
      gl_FragColor.rgb = gl_FragColor.rgb * (1. - F * .7 * mOn) + m * F * .82 * mOn * (.12 + .88 * lgAO); gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(3.)); }`,
  }));
  { const e = new THREE.Vector3(), flip = (x, y, z, w, s) => [x * s, -y * s, z * s, w]; // reflect the camera in the log, keep x, turn y: works with any view offset
    top.onBeforeRender = (r, sc, cam) => {
      if (cam === eye) return; r.getDrawingBufferSize(e); topU.lgRes.value.set(e.x, e.y); if (topU.mOn.value < 0.01 || !stir.mirror) return; stir.mirror = false; const c = cam.matrixWorld.elements, E = eye.matrixWorld.elements, P = eye.projectionMatrix;
      E.splice(0, 16, ...flip(c[0], c[1], c[2], 0, 1), ...flip(c[4], c[5], c[6], 0, -1), ...flip(c[8], c[9], c[10], 0, 1), c[12], -c[13], c[14], 1); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); eye.matrix.copy(eye.matrixWorld);
      P.copy(cam.projectionMatrix); P.elements[9] *= -1; eye.projectionMatrixInverse.copy(P).invert(); mirrorM.value.multiplyMatrices(P, eye.matrixWorldInverse);
      const b = r.getDrawingBufferSize(e), W = Math.ceil(b.x * 0.34), H = Math.ceil(b.y * 0.34); if (mirror.width !== W || mirror.height !== H) mirror.setSize(W, H);
      const rt = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(mirror); r.clear(); r.render(sc, eye); r.shadowMap.autoUpdate = au; r.setRenderTarget(rt); }; }
  top.receiveShadow = true; plants.bark.receiveShadow = plants.moss.receiveShadow = plants.fuzz.receiveShadow = true;
  log.add(top, plants.bark, plants.moss, plants.fuzz, plants.stalks); scene.add(plants.ferns);
  // near things first: whatever they hide is never shaded, and the forest only fills what is left
  plants.stalks.renderOrder = -1; for (const o of [plants.bark, plants.moss, plants.fuzz]) o.renderOrder = -2; wood.mesh.renderOrder = 5; plants.ferns.renderOrder = 6;
  wood.u.uLog.value.set(PITH.x, PITH.z, 88);

  // ───────── the pair. The lacquer also sees the woken rings: traced analytically from each pixel to the log
  const lit = { ...rings, lgM: { value: new THREE.Matrix4() }, lgOn: { value: 1 }, lgRim: { value: 0.42 } };
  const m = await kit.loadModel('noble-prestige');
  const mats = dress(m, kit, { extra: { uniforms: lit, head: RINGS + 'uniform mat4 lgM; uniform float lgOn, lgRim; float npDishMask(vec3 q){ return max(max(smoothstep(2.1, 1.7, distance(q.xy, vec2(-.15, 7.25))), smoothstep(2.1, 1.7, distance(q.xy, vec2(.25, -7.4)))), smoothstep(1.1, .8, distance(q.xy, vec2(0., 4.85)))) * smoothstep(-2.5, -1.5, q.z); }', final: /* glsl */`{
      vec3 Vw = normalize(cameraPosition - vWorld), Nw = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz), Rw = reflect(-Vw, Nw);
      float down = -Rw.y, t = max(vWorld.y, 0.) / max(down, .03), r, k; vec2 l = (lgM * vec4(vWorld + Rw * t, 1.)).xz; k = lgCount(l, r); float kw = fwidth(k); // how many rings one pixel spans: few enough to draw, or only a sheen
      float seen = lgOn * smoothstep(.03, .20, down) * smoothstep(-.5, .2, vWorld.y) * smoothstep(79., 74., r) * (1. - smoothstep(.45, 1.5, kw));
      if (seen > .004) { float F = .05 + .95 * pow(1. - max(dot(Nw, Vw), 0.), 5.), e = .06 + kw * .75;
        float line = mix(smoothstep(.28 + e, .28 - e, abs(fract(k - .28 + .5) - .5)), .5, smoothstep(.25, .8, kw)); vec3 e2 = lgLight(l, r, k + lgWander(l), kw); e2 = mix(e2, dot(e2, vec3(.40)) * vec3(.62, .84, 1.12), .72); gl_FragColor.rgb += e2 * (line * 1.6 + .25) * F * seen * exp(-t * .012) * (.3 + .7 * smoothstep(0., 9., t)) * .85; } 
      // a long soft window along the crown of the rim, about a millimetre wide, brightest where the rim turns to the open sky
      vec3 nv = normalize(vNormal); float nz = dot(nv, npZ), ew = fwidth(nz) + .012, up = dot(normalize(Nw - normalize((vec4(npZ, 0.) * viewMatrix).xyz) * nz), vec3(-.58, .80, .14));
      float band = smoothstep(.955 + ew, .955 - ew, nz) * smoothstep(.76 - ew * 2., .76 + ew * 2., nz) * smoothstep(-3.6, -2.4, vLocal.z); gl_FragColor.rgb += vec3(.80, .92, 1.) * band * lgRim * smoothstep(-.05, .85, up) * (1. - .74 * npDishMask(vLocal)); // and only a glint in the small dishes
      gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(2.2)); }` } });
  mats.wood.userData.uniforms.npGain.value = 1.3;
  const src = m.group('bud'); src.position.set(0, 0, 0);
  const mk = (inner) => { const g = new THREE.Group(), i = new THREE.Group(); i.position.set(-CENTRE[0], -CENTRE[1], -CENTRE[2]); i.add(inner); g.add(i); return g; };
  const lefty = new THREE.Group(); lefty.add(mk(src.clone(true))); lefty.scale.x = -1; const tip = m.part('tip'), right = mk(src); // left keeps its tip; the right one's comes off
  const tipG = new THREE.Group(); { const holder = new THREE.Group(); holder.position.set(-CENTRE[0], -CENTRE[1], -CENTRE[2]); holder.add(tip); tipG.add(holder); }
  scene.add(right, lefty, tipG); for (const g of [right, lefty, tipG]) g.traverse((o) => { o.layers.enable(1); if (o.isMesh) { o.receiveShadow = o.material.name !== 'metal'; o.castShadow = /wood|metal|tip/.test(o.material.name); } });
  for (const g of [right, lefty, tipG]) g.traverse((o) => { o.renderOrder = -3; });

  // ───────── poses: where the face looks and where the crown points
  const DIR = V(0.3421, -0.15205, -0.92728).normalize(), C = V(...CENTRE), NOZ = V(...MOUTH).addScaledVector(DIR, 7.36).sub(C), M4 = new THREE.Matrix4();
  const aim = (face, crown) => { const z = V(...face).normalize(), x = V(...crown).cross(z).normalize(), y = z.clone().cross(x); return new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(x, y, z)); };
  const lip = (q, out) => { const a = DIR.clone().applyQuaternion(q), low = V(0, -1, 0).addScaledVector(a, a.y); low.normalize().multiplyScalar(2.9); return out.copy(NOZ).applyQuaternion(q).add(low); };
  const verts = (() => { const out = []; for (const n of ['body', 'nozzle', 'tip']) { const a = m.part(n).geometry.attributes.position; for (let i = 0; i < a.count; i += 5) out.push(a.getX(i) - C.x, a.getY(i) - C.y, a.getZ(i) - C.z); } return out; })();
  const rest = (q) => { let lo = 1e9; const v = V(); for (let i = 0; i < verts.length; i += 3) lo = Math.min(lo, v.set(verts[i], verts[i + 1], verts[i + 2]).applyQuaternion(q).y); return -lo; };
  // let a bud roll until it truly lies still: the nearest pose in which its weight cannot sink any lower
  const heavy = V(0.3, -0.5, -7.4).sub(C), hull = (() => { const set = new Set(), n = verts.length / 3; for (let k = 0; k < 700; k++) { const y = 1 - (2 * k + 1) / 700, r = Math.sqrt(1 - y * y), a = k * 2.399963, x = Math.cos(a) * r, z = Math.sin(a) * r; let best = -1e9, at = 0; for (let i = 0; i < n; i++) { const d = verts[i * 3] * x + verts[i * 3 + 1] * y + verts[i * 3 + 2] * z; if (d > best) { best = d; at = i; } } set.add(at); } return [...set].map((i) => V(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2])); })();
  const sinkable = (q) => { let lo = 1e9; const v = V(); for (const h of hull) lo = Math.min(lo, v.copy(h).applyQuaternion(q).y); return v.copy(heavy).applyQuaternion(q).y - lo; };
  const settle = (q) => { let h = sinkable(q); const r = new THREE.Quaternion(), t = new THREE.Quaternion(), ax = V(); for (let step = 0.12; step > 0.0008; ) { let won = false; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; t.copy(q).premultiply(r.setFromAxisAngle(ax.set(Math.cos(a), 0, Math.sin(a)), step)); const g = sinkable(t); if (g < h - 1e-5) { h = g; q.copy(t); won = true; break; } } if (!won) step *= 0.5; } return q.normalize(); };
  const Q = {
    hero: aim([-0.40, 0.24, 0.88], [-0.30, 0.90, -0.05]), above: aim([-0.75, 0.35, 0.55], [-0.1, 0.9, -0.3]),
    needle: aim([-0.22, 0.74, 0.62], [-0.52, 0.56, -0.62]), macro: aim([-0.42, 0.62, 0.66], [-0.42, 0.62, -0.5]),
    restR: aim([-0.42, 0.42, 0.80], [-0.50, 0.70, -0.40]), restL: aim([-0.93, 0.14, 0.22], [0.10, 0.78, -0.55]),
  };
  const nl = lip(Q.needle, V()), NEEDLE = nl.clone().negate(), restRy = rest(settle(Q.restR)), restLy = rest(settle(Q.restL));
  const steps = [[0, Q.above, V(6, 92, -14)], [0.05, Q.above, V(6, 92, -14)], [0.155, Q.hero, V(0, 28, 0)], [0.325, Q.hero, V(0, 27, 0)], [0.415, Q.needle, NEEDLE], [0.645, Q.needle, NEEDLE], [0.735, Q.restR, V(11.5, restRy, 1)], [1, Q.restR, V(11.5, restRy, 1)]];
  const pose = (p, q, v) => { let i = 0; while (i < steps.length - 2 && p > steps[i + 1][0]) i++; const [a, qa, va] = steps[i], [b, qb, vb] = steps[i + 1], t = ease.sine(clamp((p - a) / (b - a), 0, 1)); q.slerpQuaternions(qa, qb, t); v.lerpVectors(va, vb, t); if (i === 5) v.y += Math.sin(t * Math.PI) * 6; if (i === 3) v.y += Math.sin(t * Math.PI) * 3; };

  // ───────── fireflies: three, no more
  const flies = new THREE.Group(), fg = new THREE.PlaneGeometry(1, 1), fm = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ map: kit.dot(), color: '#e9f2a8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const fly = fm.map((mm) => { const o = new THREE.Mesh(fg, mm); flies.add(o); return o; }); scene.add(flies);

  // ───────── camera
  const mid = NEEDLE.clone().multiplyScalar(0.62), N3 = (k = 1) => [mid.x * k, mid.y * k, mid.z * k];
  const shot = track([
    [0, [PITH.x, 96, PITH.z + 0.1, PITH.x, 0, PITH.z]], [0.045, [PITH.x, 100, PITH.z + 2, PITH.x + 0.5, 0, PITH.z]], [0.085, [-24, 78, 48, -15, 5, -8]], [0.155, [7, 33, 113, 0, 27.6, 0]], [0.33, [-7, 31, 109, 0, 26.6, 0]],
    [0.415, [-16, 27, 108, ...N3()]], [0.475, [-6, 58, 98, ...N3(0.9)]], [0.53, [10, 60, 84, ...N3(0.9)]], [0.59, [20, 34, 44, ...N3(0.95)]], [0.64, [24, 31, 44, ...N3(0.95)]],
    [0.725, [6, 44, 142, -1, 9, 0]], [0.965, [-10, 38, 138, -1, 9, 0]], [1, [-16, 56, 152, -1, 8, 0]],
  ]);
  const q = new THREE.Quaternion(), v = V(), t3 = V(), qd = new THREE.Quaternion(), E = new THREE.Euler(), qt = new THREE.Quaternion(), inv = new THREE.Matrix4();
  const halo = glow(kit, 0.06); let breath = 0, spin = 0;

  return {
    scene, camera, effects: [halo], exposure: 1.0, toneMapping: THREE.NeutralToneMapping,
    update(f) {
      const p = f.p, T = f.calm ? 0 : f.t; breath = damp(breath, f.level, 5, f.dt);
      const c = shot(p); camera.position.set(c[0] + f.pointer.x * 1.6, c[1] + f.pointer.y * 1.0, c[2]); camera.up.set(0, 1, 0); if (p < 0.05) camera.up.set(0, 1 - smooth(0.05, 0, p), -smooth(0.05, 0, p) || -0.001).normalize(); camera.lookAt(c[3], c[4] - (f.portrait ? 4 * smooth(0.68, 0.74, p) : 0), c[5]); camera.updateMatrixWorld(); camera.userData.zoom = f.portrait ? lerp(1, 0.80, smooth(0.66, 0.74, p)) : 1;
      // the page recentres the picture from 0.92 on; the pair stays where it is until the words are gone
      if (p > 0.92 && f.safe && !f.portrait) { const c0 = f.safe.x + f.safe.w / 2, want = lerp(0.7, 0.5, smooth(0.965, 1, p)), wide = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(t3.set(c[3], c[4], c[5])) * (f.w / f.h) / Math.min(1, (f.safe.w * f.w) / f.h); camera.translateX((c0 - want) * wide); camera.updateMatrixWorld(); }

      // the record turns
      spin = T * 0.055 + p * 1.6; log.rotation.y = spin; log.updateMatrixWorld(); inv.copy(log.matrixWorld).invert(); lit.lgM.value.copy(inv);
      // the bud
      pose(p, q, v); const free = 1 - smooth(0.36, 0.41, p) * (1 - smooth(0.65, 0.69, p)); // while it is the needle it may only pivot on its tip
      E.set(f.drag.pitch, f.drag.yaw + f.pointer.x * 0.10, 0, 'YXZ'); qd.setFromEuler(E); const bob = Math.sin(T * 0.8) * 0.5 * smooth(0.1, 0.18, p) * (1 - smooth(0.31, 0.37, p));
      if (free > 0.001 && p < 0.68) { right.quaternion.copy(qd).multiply(q); right.position.copy(v); }
      if (p >= 0.34 && p < 0.68) { E.set(f.drag.pitch * lerp(0.35, 1, free), f.drag.yaw * lerp(0.55, 1, free) + f.pointer.x * 0.06, 0, 'YXZ'); qd.setFromEuler(E); qt.copy(qd).multiply(q); right.quaternion.copy(qt); const s = lip(qt, t3); right.position.copy(v).add(lip(q, V())).sub(s); if (right.position.y + s.y < 0) right.position.y = -s.y; }
      if (p >= 0.68) { E.set(0, f.drag.yaw + f.pointer.x * 0.05, 0); qd.setFromEuler(E); right.quaternion.copy(qd).multiply(q); right.position.copy(v); }
      right.position.y += bob; right.updateMatrixWorld();
      // the other ear comes to rest beside it
      const s2 = smooth(0.655, 0.745, p); lefty.visible = p > 0.655; if (lefty.visible) { E.set(0, f.drag.yaw + f.pointer.x * 0.05, 0); qd.setFromEuler(E); const Lq = Q.restL; lefty.position.set(-13.5 - (1 - s2) * 44, restLy + (1 - s2) ** 2 * 26, 4); lefty.scale.x = -1; lefty.quaternion.copy(new THREE.Quaternion(Lq.x, -Lq.y, -Lq.z, Lq.w).premultiply(qd)); }
      // the silicone tip slides off before the needle goes down, lifts away out of sight, and comes home again after
      const off = smooth(0.335, 0.405, p) * (1 - smooth(0.665, 0.735, p)), a1 = smooth(0, 0.4, off), a2 = smooth(0.25, 1, off); tipG.visible = a2 < 0.98; t3.copy(DIR).applyQuaternion(right.quaternion).multiplyScalar(a1 * 9); tipG.position.copy(right.position).add(t3); tipG.position.x += a2 * a2 * 34; tipG.position.y += a2 * (2 - a2) * 8 + a2 * a2 * 52; tipG.position.z -= a2 * 10; tipG.quaternion.copy(right.quaternion).premultiply(qt.setFromAxisAngle(t3.set(0.4, 0, -1).normalize(), a2 * 0.9));

      // ── light in the rings
      const at = V(0, 0, 0).applyMatrix4(inv), kN = ringAt(at.x, at.z), down = smooth(0.400, 0.418, p) * (1 - smooth(0.612, 0.643, p)); // dark again before the needle lifts
      rings.lgNeedle.value = kN; rings.lgAt.value = Math.atan2(at.z, at.x); rings.lgTrail.value = down * (0.9 + 0.8 * breath);
      const W = rings.lgPulse.value, first = clamp((p - 0.408) / 0.122, 0, 1); W[0].set(first * 38 - 1, 1.15 * smooth(0, 0.05, first) * (1 - smooth(0.70, 1, first)), 4.2, 1);
      const beat = (T * 0.16 + 0.4) % 1; W[1].set(beat * 36 - 1, (f.calm ? 0 : 1) * (0.5 * down * smooth(0.45, 0.60, p) + 0.26 * smooth(0.74, 0.80, p)) * Math.exp(-beat * 2.2) * (1 - smooth(0.6, 1, beat)) * smooth(0, 0.04, beat) * (1 + breath), 4, 0.8);
      const age = 1 - f.tap, alive = f.tap > 0 ? 1 : 0; W[2].set(age * 36 - 0.6, alive * 1.5 * (1 - smooth(0.6, 1, age)), 2.6, 1); W[3].set((age - 0.2) * 34 - 1, alive * 0.6 * smooth(0.2, 0.26, age) * (1 - smooth(0.6, 1, age)), 1.8, 0.3);
      const awake = first * 40 * (1 - smooth(0.93, 1, p) * 0.7); rings.lgAwake.value.set(awake + 40 * smooth(0.66, 0.75, p), 0.085 * smooth(0.41, 0.5, p) + 0.10 * breath, breath * 0.8);
      const glow = W[0].y * Math.exp(-Math.max(W[0].x, 0) / 7) + W[1].y * Math.exp(-Math.max(W[1].x, 0) / 7) + W[2].y * Math.exp(-Math.max(W[2].x, 0) / 7); spark.position.set(1.5, 2.2, 3.5); spark.intensity = 7 * rings.lgTrail.value + 34 * glow; lit.lgOn.value = 1 - 0.7 * smooth(0.66, 0.74, p);
      const low = (g, u, o) => { t3.copy(NOZ).multiplyScalar(0.92); if (o) t3.x *= -1; t3.applyQuaternion(g.quaternion).add(g.position); u.value.set(g.position.x, g.position.z, t3.x, t3.z); }; low(right, topU.bud, 0); low(lefty, topU.bud2, 1);
      const hang = smooth(8, 26, right.position.y); topU.budK.value.set(lerp(11, 24, hang), lerp(1, 0.3, hang) * (1 - smooth(30, 60, right.position.y)), 11, s2 ** 3);

      // growth and air
      plants.fuzzU.gT.value = plants.fernsU.gT.value = T; plants.fuzzU.gWake.value.set(0, 0, f.tap > 0 ? age * 60 : -200, alive * 0.9 * (1 - smooth(0.6, 1, age)));
      wood.u.uT.value = T; const dusk = smooth(0.93, 1, p); wood.u.uDim.value = lerp(1, 0.62, dusk); wood.u.uEmber.value = lerp(1, 0.35, dusk); renderer.toneMappingExposure; key.intensity = lerp(3.0, 1.5, dusk); { const low = smooth(0.66, 0.76, p); key.position.set(lerp(-70, -64, low), lerp(150, 104, low), lerp(60, 128, low)); mats.wood.userData.uniforms.npKey.value.copy(key.position).normalize(); } scene.environmentIntensity = lerp(1, 0.6, dusk); lit.lgRim.value = lerp(0.42, 0.18, dusk);
      // the bud's own lamp keeps the rhythm the maker gave it: two blue blinks every eight seconds
      const b = T % 8, blink = Math.max(Math.exp(-(((b - 5.2) / 0.11) ** 2)), Math.exp(-(((b - 5.62) / 0.11) ** 2))); mats.led.emissiveIntensity = f.calm ? 0 : blink * 1.3;
      fly.forEach((o, i) => { const s = i * 2.1, A = T * (0.11 + i * 0.017) + s * 3; o.position.set([-46, 44, -8][i] + Math.sin(A) * 15 + Math.sin(A * 2.3 + s) * 5, [30, 22, 46][i] + Math.sin(A * 1.7 + s) * 7 + f.tap * 5, [-40, -30, -66][i] + Math.cos(A * 0.9) * 13); o.quaternion.copy(camera.quaternion); const g = (0.30 + 0.70 * Math.max(0, Math.sin(T * 0.7 + s * 2)) ** 2 + f.tap * 1.4 + breath) * smooth(0.06, 0.14, p); fm[i].color.set('#e3efa8').multiplyScalar(2.4 * Math.min(g, 1.6)); o.scale.setScalar(1.0 + Math.min(g, 1.4) * 0.35); });

      // shadows are drawn again only when a pose has changed; the reflection rests every second frame unless the camera leaps
      { const now = [right, lefty, tipG].flatMap((g) => [g.position.x, g.position.y, g.position.z, g.quaternion.x, g.quaternion.y, g.quaternion.z, g.visible ? 1 : 0]).concat(camera.position.x, camera.position.y, camera.position.z); let d = 0; now.forEach((x, i) => { d = Math.max(d, Math.abs(x - stir.was[i])); }); const turn = d > 1.2 || stir.n++ % 2 === 0; if (d > 1e-4) stir.shade = true; if (stir.shade && turn) { key.shadow.needsUpdate = true; stir.shade = false; } stir.mirror = stir.mirror || turn; now.forEach((x, i) => { stir.was[i] = x; }); }
      topU.mOn.value = smooth(0.055, 0.10, p); topU.lgVinyl.value = 1 - smooth(0.05, 0.13, p); topU.lgCalm.value = 0.30 * smooth(0.12, 0.18, p) * (1 - smooth(0.33, 0.40, p)) + 0.35 * smooth(0.68, 0.76, p); // DEBUG
      const said = Math.max(smooth(0.07, 0.14, p) * (1 - smooth(0.32, 0.38, p)), smooth(0.43, 0.48, p) * (1 - smooth(0.62, 0.68, p)), smooth(0.73, 0.79, p) * (1 - smooth(0.93, 0.98, p))), out = 0.7 * (1 - said); // where the text sits, in screen halves
      if (f.portrait) topU.lgText.value.set(0, -1, -0.53 + out, -0.40 + out); else if (p > 0.40 && p < 0.70) topU.lgText.value.set(1, 0, 0.50 + out, 0.66 + out); else topU.lgText.value.set(-1, 0, -0.50 + out, -0.32 + out);
    },
    dispose() { mirror.dispose(); map.dispose(); wood.dispose(); },
  };
}
