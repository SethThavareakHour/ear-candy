// Midday on a Greek island, from above: pale limewashed plaster, one low step, and the soft shadows of an olive branch and a bougainvillea moving in the breeze.
import { blanket } from './blanket.js';
export default ({ THREE, kit, scene, renderer, calm, box, sun, mats }) => {
  const { clamp, damp, lerp, smooth, ease, seeded, TAU } = kit, { Vector2: V2, Vector3: V3, Vector4: V4 } = THREE;
  const paper = '#f5f0e8', ink = '#2c3a36', dusk = { paper: '#ecd9cd', ink: '#3a2a33' };
  scene.background = new THREE.Color(paper); scene.environment.userData.target?.dispose();
  scene.environment = kit.studio(renderer, { top: ['#dbe8ff', 1.7], mid: '#8f8a90', low: ['#fff0dc', 1.0], size: 512, cards: [{ pos: [-12, 17, 6], size: [9, 7], power: 9, color: '#fff3dc' }, { pos: [14, 12, -6], size: [4, 16], power: 6, color: '#ffffff' }, { pos: [2, 14, 16], size: [16, 3], power: 4 }, { pos: [0, 4, -18], size: [40, 5], power: 0.12, color: '#b9c8d8' }] });
  const noon = scene.environment; let gone = null, sunny = '#fff0d8';
  scene.environmentIntensity = 0.8; sun.color.set('#fff0d8'); sun.intensity = 3.0; sun.position.set(-215, 330, 160); sun.shadow.radius = 3;
  mats.card.color.set('#fffaf0'); mats.card.roughness = 0.75; mats.suede.color.set('#dccfbd'); mats.gold.color.set('#e6c48e');

  // light through leaves: every leaf draws its own shadow into one small picture, already as soft as its height makes it, and petals let pink through
  const S = sun.position, leafMap = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false }), white = new THREE.Color(1, 1, 1);
  const U = { uLeaf: { value: leafMap.texture }, uRect: { value: new V4(-300, -300, 600, 600) }, uSlant: { value: new V2(S.x / S.y, S.z / S.y) }, uSun: { value: S.clone().divideScalar(S.y) }, uTint: { value: new THREE.Color(1, 1, 1) }, uBox: { value: new V4() }, uSpot: { value: new V3() },
    uWind: { value: 0 }, uGust: { value: 0 }, uLean: { value: 0 } };
  const LEAF = 'uniform sampler2D uLeaf; uniform vec4 uRect; uniform vec2 uSlant; uniform vec3 uSpot, uTint; vec3 leafLight(vec3 p){ vec2 q = p.xz - uSlant * p.y, d = q - uSpot.xy; float k = uSpot.z * exp(-dot(d, d) / 1500.); return mix(texture2D(uLeaf, (q - uRect.xy) / uRect.zw).rgb * (1. - .1 * uSpot.z), uTint * 1.9, k); }';
  const MAX = 900, quad = new THREE.InstancedBufferGeometry(), at = {}; quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
  for (const k of ['aAt', 'aSize', 'aRoot', 'aTint']) quad.setAttribute(k, (at[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4)));
  const leaves = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    // aAt: x z angle phase, aSize: half length, half width, softness, how far along the branch; aRoot: where the branch is held, swing; aTint: colour let through, strength
    vertexShader: `attribute vec4 aAt, aSize, aRoot, aTint; varying vec2 q; varying vec3 vS; varying vec4 vT; varying float vLeaf; uniform vec4 uRect; uniform float uWind, uGust, uLean; uniform vec3 uSpot;
      vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
      void main(){
        float ph = aRoot.w, k = aSize.w, bend = aRoot.z * k * (uGust * (sin(uWind + ph) + .45 * sin(uWind * 2.3 + ph * 2. + k * 2.)) + uLean);
        float leaf = step(0., aAt.w); vLeaf = leaf; vec2 c = aRoot.xy + rot(aAt.xy - vec2(-sin(aAt.z), cos(aAt.z)) * aSize.x * leaf - aRoot.xy, bend); /* a leaf is held where it meets the branch */ float fl = leaf * uGust * sin(uWind * 2.9 + aAt.w * 6.28);
        vec2 away = c - uSpot.xy; c += normalize(away + .01) * 30. * uSpot.z * exp(-dot(away, away) / 2600.); // branches draw aside from the cup being pointed at
        vS = vec3(aSize.y, aSize.x * (1. - leaf * .22 * (.5 + .5 * sin(uWind * 1.7 + aAt.w * 9.))), aSize.z); vS.x *= 1. - leaf * .3 * (.5 + .5 * sin(uWind * 2.2 + aAt.w * 17.));
        q = position.xy * (vS.xy + vS.z); vT = aTint; vec2 p = c + rot(q + vec2(0., vS.y * leaf), aAt.z + bend + fl * .5);
        gl_Position = vec4((p - uRect.xy) / uRect.zw * 2. - 1., 0., 1.); }`,
    fragmentShader: `varying vec2 q; varying vec3 vS; varying vec4 vT; varying float vLeaf;
      void main(){ vec2 p = abs(q); float w = vS.x, l = vS.y, r = (l * l + w * w) / (2. * w), d = r - w; // a leaf is where two circles overlap
        float e = (p.y - l) * d > p.x * l ? length(p - vec2(0., l)) : length(p - vec2(-d, 0.)) - r;
        e = vLeaf > .5 ? min(e, length(vec2(q.x, q.y - clamp(q.y, -l, 0.))) - min(w * .22, 1.1)) : length(vec2(q.x, q.y - clamp(q.y, -l, l))) - w; // its stalk; and a branch is one even line
        gl_FragColor = vec4(mix(vec3(1.), vT.rgb, vT.a * smoothstep(vS.z, -vS.z, e)), 1.); }` }));
  leaves.frustumCulled = false; const leafScene = new THREE.Scene(), flat = new THREE.Camera(); leafScene.add(leaves);
  const OLIVE = [0, 0, 0], PETAL = [1, 0.72, 0.7]; let count = 0;
  const put = (x, z, a, ph, l, w, soft, along, root, tint, k) => { if (count >= MAX) return; at.aAt.setXYZW(count, x, z, a, ph); at.aSize.setXYZW(count, l, w, soft, along); at.aRoot.setXYZW(count, ...root); at.aTint.setXYZW(count++, ...tint, k); };
  /** A branch from `a` heading for `b`; soft: [at the root, at the tip] in mm; kind: olive or bougainvillea. */
  const branch = (a, b, { soft, k = 1, bow = 0.2, size = 1, seed, petals = 0, twigs = 1, swing = 0.05 }) => {
    const R = seeded(seed), grow = (from, dir, len, bow, k0, k1, root, twig) => {
      const step = 13 * size, n = Math.ceil(len / step); let x = from.x, z = from.y, h = dir - bow;
      for (let i = 0; i < n; i++) {
        const t = i / n, along = lerp(k0, k1, t), s = lerp(soft[0], soft[1], along); h += (2 * bow) / n + (R() - 0.5) * 0.09; const dx = Math.cos(h), dz = Math.sin(h);
        put(x + dx * step / 2, z + dz * step / 2, h - Math.PI / 2, -1, step * 0.52, lerp(2.3, 0.8, along) * size * (twig ? 0.6 : 1), s * 0.8, along, root, OLIVE, k);
        for (const side of [-1, 1]) {
          if (petals && i % 3 === (side > 0 ? 1 : 2)) { const cx = x + (dz * -side) * 17 * size, cz = z + dx * side * 17 * size, a0 = R() * TAU, ph = R(); put(x - dz * side * 4 * size, z + dx * side * 4 * size, h, -1, 4 * size, 0.6 * size, s * 0.8, along, root, OLIVE, k); for (let j = 0; j < 3; j++) { const a = a0 + (j * TAU) / 3 + R() * 0.3, d = 10.5 * size; put(cx + Math.cos(a) * d, cz + Math.sin(a) * d, a - Math.PI / 2, ph + j * 0.07, 14.5 * size, 9.6 * size, s, along, root, PETAL, k * 0.92); } }
          else if (R() < (petals ? 0.55 : 0.93)) { const a = h + side * (0.5 + R() * 0.45), l = (petals ? 13 : 19 + R() * 9) * size * lerp(1, 0.72, t * t); put(x + dx * 3 + Math.cos(a) * l, z + dz * 3 + Math.sin(a) * l, a - Math.PI / 2, R(), l, (petals ? 6.5 : 4.3 + R() * 1.3) * size, s, along, root, OLIVE, k); }
          if (!petals && R() < 0.1) put(x - dz * side * 7.2 * size, z + dx * side * 7.2 * size, h + (side > 0 ? 0 : Math.PI), R(), 7.2 * size, 5.6 * size, s, along, root, OLIVE, k);
        }
        if (!twig && twigs && i > 2 && i % 5 === 3) { const side = (i / 5 | 0) % 2 ? 1 : -1; grow(new V2(x, z), h + side * 0.62, len * (1 - t) * 0.5 + 24 * size, -side * 0.16, along, Math.min(1, along + 0.35), root, true); }
        x += dx * step; z += dz * step;
      }
      const l = (petals ? 13 : 20) * size; put(x + Math.cos(h) * (l - 2), z + Math.sin(h) * (l - 2), h - Math.PI / 2, R(), l, (petals ? 6 : 4.4) * size, lerp(soft[0], soft[1], k1), k1, root, OLIVE, k); }; // and one leaf at the very tip
    const d = b.clone().sub(a); grow(a, Math.atan2(d.y, d.x), d.length(), bow, 0, 1, [a.x, a.y, swing, R() * TAU], false);
  };

  // hand-trowelled plaster, drawn once: slopes in r g, tone in b, pits and dust in a
  const wall = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
  const bake = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 u; ${kit.NOISE}
    vec3 lay(vec2 p){ vec2 w = p + .16 * vec2(snoise(p * 1.1), snoise(p * 1.1 + 40.)), c = floor(w * 1.9); float a = 0., b = 0., best = -1.; // overlapping strokes of the trowel, each a slightly tilted sheet
      for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = c + vec2(i, j), o = vec2(hash21(g), hash21(g + 7.7)), d = w * 1.9 - g - o; float t = hash21(g + 3.1) * 6.283, k = exp(-dot(d, d) * 5.); a += k * (dot(d, vec2(cos(t), sin(t))) * .9 + hash21(g + 9.) * .5); b += k; }
      float h = a / (b + .02) + .5 * snoise(p * .8) + .16 * snoise(p * 4.3) + .05 * snoise(p * 13.), pit = smoothstep(.62, .85, snoise(p * 21.)) * smoothstep(0., .5, snoise(p * 2.3 + 9.));
      return vec3(h - pit * .1, .5 + .32 * snoise(p * 1.3 + 5.) + .18 * snoise(p * 5.1 + 3.), pit); }
    void main(){ vec2 p = u * 6., m = smoothstep(.0, 1., u); vec3 v = mix(mix(lay(p), lay(p - vec2(6., 0.)), m.x), mix(lay(p - vec2(0., 6.)), lay(p - 6.), m.x), m.y); // blended with its own neighbours so it repeats
      gl_FragColor = vec4(clamp(.5 + vec2(dFdx(v.x), dFdy(v.x)) * 11., 0., 1.), v.y, v.z); }` }));
  const draw = (sc, cam, rt) => { const old = renderer.getRenderTarget(), c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(white, 1); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(old); renderer.setClearColor(c, a); };
  { const s = new THREE.Scene(); bake.frustumCulled = false; s.add(bake); draw(s, flat, wall); }

  const SHOWN = 'vec3 shown(vec3 c){ float p = max(c.r, max(c.g, c.b)); return c * (p > .76 ? (.0576 / (1.002 - min(p, .985)) + .52) / p : 1.) + .04; }'; // undoes the tone curve, so the colours in the shaders below are the ones on screen
  // the ground: two levels and the painted edge between them, one sheet bent over a step
  const H = 13, prof = [[900, 0, -900], [200, 0, -200], [60, 0, -60], [20, 0, -20], [6, 0, -6]]; for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; prof.push([3 - 3 * Math.sin(a), 3 - 3 * Math.cos(a), i * 0.9 - 3]); }
  for (let i = 0; i <= 7; i++) { const a = (i / 7) * Math.PI / 2; prof.push([-3 + 3 * Math.cos(a), H - 3 + 3 * Math.sin(a), H - 4.5 + i * 0.67]); } for (const d of [6, 10, 16, 30, 70, 200, 700, 1800]) prof.push([-d, H, H + d - 3]);
  const NX = 140, pos = [], along = [], idx = [], step = new THREE.BufferGeometry();
  for (let j = 0; j < prof.length; j++) for (let i = 0; i <= NX; i++) { const u = (i / NX) * 2 - 1, x = 900 * u * Math.abs(u), [z, y, s] = prof[j], k = Math.exp(-(z * z) / 1500); pos.push(x, y - (y > 9 ? k * (0.5 + 0.5 * Math.sin(x * 0.047)) : 0), z + k * (1.7 * Math.sin(x * 0.021 + 1) + 0.8 * Math.sin(x * 0.058))); along.push(s); if (j && i) { const b = j * (NX + 1) + i, a = b - NX - 1; idx.push(a - 1, a, b, a - 1, b, b - 1); } }
  step.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); step.setAttribute('along', new THREE.Float32BufferAttribute(along, 1)); step.setIndex(idx); step.computeVertexNormals();
  const plaster = new THREE.ShadowMaterial({ transparent: false }), own = { ...U, uWall: { value: wall.texture }, uDusk: { value: 0 } }; kit.patch(plaster, { uniforms: own, vertex: 'vN = normal; vA = along;' });
  const first = plaster.onBeforeCompile; plaster.onBeforeCompile = (s) => { first(s); s.vertexShader = 'attribute float along; varying vec3 vN; varying float vA;\n' + s.vertexShader;
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vN; varying float vA; uniform sampler2D uWall; uniform float uDusk; uniform vec3 uSun; uniform vec4 uBox; ${LEAF}
      ${SHOWN}
      void main() {`).replace(/gl_FragColor = vec4\( color[^;]*;/, `
      vec3 P = vWorld; vec4 a = texture2D(uWall, P.xz / 560.), b = texture2D(uWall, P.zx / 128. + vec2(.37, .11) + P.y * .01);
      vec2 g = (a.xy - .5) * .8 + (b.xy - .5) * .75; vec3 N = normalize(normalize(vN) - vec3(g.x, 0., g.y));
      float edge = (b.z - .5) * 5. + (a.z - .5) * 5., paint = smoothstep(-.9, -.2, vA + edge * .5) * smoothstep(${(H + 7.6).toFixed(1)}, ${(H + 6.4).toFixed(1)}, vA + edge), worn = smoothstep(.70, .80, b.z + .17 * exp(-pow((vA - ${(H - 2.2).toFixed(1)}) / 1.6, 2.)) + b.w * .2);
      vec3 lime = vec3(.985, .955, .90) * (.955 + .075 * a.z + .04 * b.z) * (1. - .22 * b.w), blue = vec3(.80, .845, .79) * (.93 + .12 * b.z); // the step's edge, washed in pale sage
      vec2 q = abs(P.xz) - uBox.xy; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.), low = 1. - step(6., P.y);
      float ao = 1. - .42 * exp(-max(d, 0.) / 7.) * low; ao *= 1. - .22 * exp(-max(-vA, 0.) / 5.) * low;
      vec3 leaf = leafLight(P), light = leaf * getShadowMask() * max(dot(N, uSun), 0.) * mix(vec3(1.), uTint, .4);
      vec3 sky = mix(vec3(.665, .685, .70), vec3(.625, .575, .605), uDusk) * (.8 + .2 * N.y), c = mix(lime * (sky + mix(vec3(.33, .295, .235), vec3(.60, .42, .245), uDusk) * light), blue * (mix(vec3(.70), vec3(.60, .53, .60), uDusk) + mix(vec3(.32), vec3(.66, .42, .22), uDusk) * light), paint * (1. - .75 * worn)) * ao;
      c += vec3(.06, .015, -.01) * leaf.g * max(1. - leaf.g, 0.) * (1. - paint) * step(.5, light.r + .5); c += vec3(.0, .012, .01) * exp(-max(-vA, 0.) / 9.) * low * (1. - paint);
      gl_FragColor = vec4(shown(c), 1.);`); };
  const ground = new THREE.Mesh(step, plaster); ground.receiveShadow = true; ground.frustumCulled = false; scene.add(ground);
  const throw_ = blanket({ THREE, kit, own, LEAF, SHOWN, H, renderer, sun }); scene.add(throw_.mesh);

  // the same leaf light falls on the box and its foil
  const dapple = (m) => { if (m.userData.dappled) return; m.userData.dappled = true; if (!m.userData.uniforms) kit.patch(m, {}); const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + 'leaf';
    m.onBeforeCompile = (s) => { was(s); Object.assign(s.uniforms, U); s.fragmentShader = LEAF + '\n' + s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 lf = leafLight(vWorld); reflectedLight.directDiffuse *= lf; reflectedLight.directSpecular *= lf; reflectedLight.indirectSpecular *= .72 + .28 * lf; }'); }; m.needsUpdate = true; };
  Object.values(mats).forEach(dapple); box.traverse((o) => o.isMesh && dapple(o.material));

  // fallen bracts and a few olive leaves, folded like paper
  const pg = new THREE.PlaneGeometry(1, 1, 12, 26).rotateX(-Math.PI / 2), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const s = pp.getX(i) * 2, t = pp.getZ(i) + 0.5, w = 0.36 * Math.sin(Math.PI * Math.pow(clamp(t, 0.002, 0.998), 0.72)) ** 0.75; pp.setXYZ(i, s * w, 0.03 + Math.abs(s) * w * 0.42 + 0.34 * (t - 0.42) ** 2 + 0.03 * Math.sin(t * 9 + s * 3), t - 0.5); } pg.computeVertexNormals();
  const petal = kit.patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0.9 }), { color: 'float ax = abs(vLocal.x), vein = smoothstep(.014, .0, ax) + .55 * smoothstep(.10, .0, abs(fract((vLocal.z + ax * .9) * 7.) - .5)) * smoothstep(.0, .05, ax); diffuseColor.rgb *= 1. - .3 * vein; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 1.6, 1.3) + .02, smoothstep(.1, .5, vLocal.z) * .5); diffuseColor.rgb *= .98 + .04 * sin(vLocal.x * 31. + sin(vLocal.z * 23.) * 2.) * sin(vLocal.z * 37. + vLocal.x * 9.);' }); dapple(petal);
  const pink = ['#e3b3aa', '#ebc6bc', '#dba79f', '#efd3c9'], green = '#a7ae92', R = seeded(11), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = new V3(), Z = new V3();
  const lying = []; let kin = null; // x z turn size kind
  const scatter = (f) => { lying.length = 0; const { W, D, portrait } = f, X = W / 2, Y = D / 2, one = (x, z, r, s, leaf) => lying.push({ x, z, r, s, leaf, n: lying.length, lift: 0, tip: (R() - 0.5) * 0.35, c: pink[lying.length % 4] }), flower = (x, z, r, s) => { const n = lying.length; for (let j = 0; j < 6; j++) { const a = r + (j * TAU) / 3 + (j > 2 ? 0.5 : 0), k = j > 2 ? 0.17 : 0.47; one(x + Math.sin(a) * s * k, z + Math.cos(a) * s * k, a, j > 2 ? s * 0.42 : s, j > 2); Object.assign(lying.at(-1), { n, tip: 0, lift: j > 2 ? 3 : 0, bloom: 1, c: j > 2 ? '#fff2c4' : pink[j] }); } }; // three bracts round three small cream flowers
    if (W < D) { flower(X + 14, Y + 14, 0.4, 17); one(-X - 9, Y - 24, 2.2, 18); one(X + 34, -Y - 14, 0.9, 17); one(X + 12, -Y - 20, 4, 24, 1); } else { one(X + 17, Y + 9, 5.4, 25); one(X + 26, Y - 22, 2.5, 21); one(-X - 16, Y - 6, 1.1, 23); one(-X - 9, Y + 11, 3.9, 19); one(-X - 24, -Y + 8, 0.6, 30, 1); flower(14, -Y - 54, 0.35, 19); one(-17, -Y - 40, 5.1, 15); portrait ? one(-X + 30, Y + 52, 1.9, 30, 1) : one(X - 62, Y + 15, 1.9, 31, 1); } 
    if (kin) { scene.remove(kin); kin.dispose(); } kin = new THREE.InstancedMesh(pg, petal, lying.length); kin.castShadow = kin.receiveShadow = true; kin.frustumCulled = false; lying.forEach((b, i) => kin.setColorAt(i, new THREE.Color(b.leaf && !b.bloom ? green : b.c))); scene.add(kin); };

  // where things hang depends on the window
  const v = new V3(), onGround = (cam, x, y) => { v.set(x, y, 0.5).unproject(cam).sub(cam.position); const k = -cam.position.y / v.y; return new V2(cam.position.x + v.x * k, cam.position.z + v.z * k); };
  let was = '', wind = 0, gust = 0;
  const hang = (f) => {
    const g = (x, y) => onGround(f.cam, x, y); count = 0;
    if (f.W < f.D) { // phone
      branch(g(1.5, 1.05), g(-0.5, 0.0), { soft: [4.5, 1.4], k: 0.9, bow: 0.25, size: 0.8, seed: 5 });
      branch(g(-1.7, -0.25), g(-0.2, -0.98), { soft: [3, 0.7], bow: -0.2, size: 0.7, seed: 8 });
      branch(g(1.6, -1.5), g(0.1, -0.93), { soft: [3, 0.8], bow: 0.2, size: 0.66, seed: 3, petals: 1 });
    } else if (f.portrait) { // square
      branch(g(1.4, 1.15), g(-0.3, 0.2), { soft: [5, 1.4], k: 0.9, bow: 0.25, size: 0.95, seed: 5 });
      branch(g(-1.5, -0.1), g(-0.5, -1.05), { soft: [3, 0.8], bow: -0.1, size: 0.8, seed: 8 });
      branch(g(1.5, -1.2), g(0.2, -0.95), { soft: [3, 0.8], bow: 0.12, size: 0.8, seed: 3, petals: 1 });
    } else {
      branch(g(0.2, 1.4), g(-0.34, -0.35), { soft: [4, 0.8], bow: 0.2, seed: 5, size: 0.78 });
      branch(g(-1.3, 0.25), g(-0.5, -1.0), { soft: [3, 0.7], bow: -0.25, seed: 8, size: 0.74 });
      branch(g(-1.3, 1.45), g(-0.35, 0.8), { soft: [7, 5], k: 0.6, bow: 0.1, seed: 21, size: 1.2 });
      branch(g(1.25, 0.1), g(0.35, -0.8), { soft: [2.5, 0.7], bow: 0.25, seed: 3, petals: 1, size: 0.85 });
    }
    quad.instanceCount = count; for (const k in at) at[k].needsUpdate = true; ground.position.z = -(f.D / 2 + 26); U.uBox.value.set(f.W / 2 + 3, f.D / 2 + 3, 0, 0); throw_.lay(f, ground.position.z); scatter(f);
  };
  const tints = [new THREE.Color(0.96, 1.02, 0.98), new THREE.Color(1.06, 1.0, 0.84), new THREE.Color(1.08, 0.94, 0.92)], tint = new THREE.Color(), spot = new V3();
  /** The same terrace late in the day: a low apricot sun, long shadows, lilac in the shade. */
  const prepare = () => (gone ||= kit.studio(renderer, { top: ['#dcd9ea', 1.4], mid: ['#a3918f', 0.95], low: ['#ffe8cf', 0.9], size: 512, cards: [{ pos: [-16, 8, 6], size: [10, 8], power: 10, color: '#ffc98a' }, { pos: [14, 12, -6], size: [4, 16], power: 4.5, color: '#e6d6ff' }, { pos: [2, 14, 16], size: [16, 3], power: 3.2, color: '#ffe9d2' }, { pos: [-10, 3, -16], size: [24, 5], power: 1.6, color: '#ffb478' }] })), evening = (on) => {
    if (on) prepare();
    scene.environment = on ? gone : noon; scene.environmentIntensity = on ? 0.85 : 0.8; sunny = on ? '#ffd6a4' : '#fff0d8'; sun.intensity = on ? 2.7 : 3.0; sun.position.set(...(on ? [-300, 215, 118] : [-215, 330, 160])); sun.shadow.radius = on ? 4 : 3; own.uDusk.value = on ? 1 : 0;
    U.uSlant.value.set(S.x / S.y, S.z / S.y); U.uSun.value.copy(S).divideScalar(S.y); scene.background.set(on ? dusk.paper : paper); return on ? dusk : { paper, ink };
  };
  return { look: { paper, ink }, prepare, evening, update(f) {
    const key = `${f.w} ${f.h} ${f.D}`; if (key !== was && !f.dive && f.away < 0.02) { was = key; hang(f); }
    // the picture of the shadows covers just the ground in view
    const c = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => onGround(f.cam, x, y)), x0 = Math.min(...c.map((p) => p.x)) - 12, x1 = Math.max(...c.map((p) => p.x)) + 30, z0 = Math.min(...c.map((p) => p.y)) - 12, z1 = Math.max(...c.map((p) => p.y)) + 12; U.uRect.value.set(x0, z0, x1 - x0, z1 - z0);
    const opening = Math.sin(Math.PI * smooth(0, 1, f.open)); gust = damp(gust, 0.32 + 0.95 * opening + 0.22 * f.hoverK, 2.5, f.dt); if (!calm) wind += f.dt * (0.55 + 0.9 * gust);
    U.uWind.value = wind; U.uGust.value = calm ? 0.3 : gust; U.uLean.value = calm ? 0 : f.pointer.x * 0.5 + opening * 0.9;
    if (f.hover >= 0) spot.lerp(A.copy(f.spots[f.hover]), 1 - Math.exp(-4 * f.dt)), tint.lerp(tints[f.hover % 3], 1 - Math.exp(-4 * f.dt)); U.uSpot.value.set(spot.x - U.uSlant.value.x * 24, spot.z - U.uSlant.value.y * 24, f.hoverK);
    U.uTint.value.copy(white).lerp(tint, f.hoverK * 0.5); sun.color.set(sunny).multiply(U.uTint.value);
    lying.forEach((b, i) => { const e = f.quiet && (b.z < -f.D / 2 - 10 || (f.W < f.D && b.z > f.D / 2)) ? 0 : ease.out(clamp(f.open * 1.2 - b.n * 0.035, 0, 1)), /* quiet: words stand here at the end */ k = 1 - e, up = Math.max(b.z < ground.position.z ? H : 0, (b.up ??= throw_.height(b.x, b.z) + 1.4)), n = calm ? 0 : Math.sin(wind * 1.6 + b.n * 2.1) * gust * 0.05; // the breeze that takes the lid brings them in
      A.set(b.x - k * 110, up + b.lift + Math.sin(k * Math.PI) * 48 + b.s * 0.02, b.z + k * 34); Q.setFromEuler(E.set(b.tip * 0.6 + n + k * 2.2, b.r + k * 5 + n, b.tip + k * 3, 'YXZ')); kin.setMatrixAt(i, M.compose(A, Q, Z.set(b.leaf ? b.s * 0.42 : b.s, b.s, b.s).multiplyScalar(f.quiet ? smooth(0, 0.4, e) : 1))); }); kin.instanceMatrix.needsUpdate = true;
    draw(leafScene, flat, leafMap);
  } };
};
