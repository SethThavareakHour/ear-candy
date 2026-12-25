// Quicksilver: a pale dawn over a sea of liquid metal. Only the metal forms from it; the black head arrives as the one still, dark thing.
import { dress } from './dress.js';
import { RINGS, SKY, skyBake, seaVertex, planeVertex, seaFragment, skyFragment, stemVertex, stemFragment } from './liquid.js';

const DEG = Math.PI / 180, TOP = 10.25, BOT = -21.05, KNOT = 14.6, HINGE = 13.05; // HINGE: top of the hinge block, from the forge
// height of the head's outer face over radius, in the bud's own z
const FACE = [[0, -4.98], [3, -4.86], [3.9, -4.56], [4.64, -3.72], [4.98, -3.56], [5.7, -4.07], [6.1, -4.72], [7, -5.6], [7.6, -6.7], [8.3, -7.1], [40, -7.1]];
const faceZ = (r) => { let i = 0; while (i < FACE.length - 2 && r > FACE[i + 1][0]) i++; const [a, u] = FACE[i], [b, v] = FACE[i + 1]; return u + ((v - u) * (r - a)) / (b - a); };
const SEAT = { pos: [22.6, 9.4, -5.6], yaw: 146 * DEG };

export default async function create(kit) {
  const { THREE, renderer, smooth, track, ease, clamp, lerp } = kit, V3 = THREE.Vector3, V4 = THREE.Vector4;
  const model = await kit.loadModel('beo-grace'); dress(model, kit);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(16, 1, 8, 90000), rig = new THREE.Group(); scene.add(rig);
  const bin = [], lin = (a, b, v) => clamp((v - a) / (b - a), 0, 1), bump = (x) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));

  // ───────── light: the same sky and sea, baked once for the satin, black and pearl parts
  const env = (() => {
    const sc = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 d; ${SKY} void main(){ vec3 n = normalize(d); float below = step(n.y, 0.); n.y = abs(n.y); vec4 c = paint(n); gl_FragColor = vec4((c.rgb + DAWN * c.a) * mix(vec3(1.), vec3(.82), below), 1.); }` }));
    sc.add(dome); const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(sc, 0, 0.1, 100, { size: 256 }); g.dispose(); dome.geometry.dispose(); dome.material.dispose();
    rt.texture.userData.target = rt; return rt.texture;
  })();
  scene.environment = env;

  const skyMap = new THREE.WebGLRenderTarget(1024, 256, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  { const sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vFar; varying vec3 vNear; varying vec3 vSea; void main(){ vFar = vNear = vSea = vec3(0.); gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: skyBake })), was = renderer.getRenderTarget();
    m.frustumCulled = false; sc.add(m); renderer.setRenderTarget(skyMap); renderer.render(sc, camera); renderer.setRenderTarget(was); m.geometry.dispose(); m.material.dispose(); }

  // ───────── shared uniforms
  const U = { uPix: { value: 0.001 }, uSky: { value: skyMap.texture }, uRing: { value: Array.from({ length: RINGS }, () => new V4()) }, uRingK: { value: Array.from({ length: RINGS }, () => new THREE.Vector2(1, 1)) }, uPit: { value: new V4(0, 0, 1, 0) },
    uMen: { value: new V4() }, uMenB: { value: new V4(0, 0, 1, 0) }, uHum: { value: new V3() }, uTime: { value: 0 }, uRings: { value: 0 }, uFlip: { value: 1 } };
  const E = [[-0.76, 0.61, 0.21], [0.35, 0.67, -0.66], [0.54, 0.43, 0.72]].map((v) => new V3(...v).normalize()), semi = [9.34, 8.3, 7.2], egg = new THREE.Matrix3().set(...E.flatMap((e, i) => [e.x, e.y, e.z].map((v) => v / semi[i])));
  const show = { value: new THREE.Vector2(-99, 99) };
  const mirror = new THREE.ShaderMaterial({ vertexShader: stemVertex, fragmentShader: stemFragment, uniforms: { ...U, uShow: show, uEgg: { value: egg }, uEggC: { value: new V3(0.35, 0.1, -10.25) }, uTube: { value: 1 } } });
  model.part('stem').material = mirror; kit.patch((model.part('hinge').material = model.mats.panel.clone()), { color: 'float edge = smoothstep(top_ - .55, top_ - .12, vLocal.y); diffuseColor.rgb = mix(vec3(.010), vec3(.93, .91, .915), edge);'.replaceAll('top_', HINGE.toFixed(3)), rough: 'roughnessFactor = mix(.16, .10, edge); metalnessFactor = edge;' }); model.mats.shell.userData.world = 1;
  // The sky alone lights evenly from all round, which leaves black flat. So: the dawn stands on one side, the pink sea answers from below, and things darken where they meet the water.
  const ROOM = `vec3 wN = inverseTransformDirection(normal, viewMatrix), wV = inverseTransformDirection(normalize(vViewPosition), viewMatrix); wN.y *= uFlip; wV.y *= uFlip; float sea = smoothstep(0., 5., abs(vWorld.y)), side = dot(wN, normalize(vec3(-.52, .70, .49)));`;
  const BLACK = `{ ${ROOM} float sky = smoothstep(-.45, .95, side); reflectedLight.indirectDiffuse *= mix(vec3(.24, .185, .20), vec3(1.40, 1.29, 1.29), sky) * mix(.5, 1., sea); reflectedLight.indirectSpecular *= mix(vec3(.50, .40, .425), vec3(1.25, 1.16, 1.16), sky);
    float edge = pow(1. - clamp(dot(wN, wV), 0., 1.), 3.5), low = smoothstep(.1, -.9, wN.y); reflectedLight.indirectDiffuse += vec3(.030, .0175, .020) * low + vec3(.095, .068, .073) * edge * (.35 + .65 * sky) * diffuseColor.a; }`;
  const METAL = `{ ${ROOM} vec3 R = reflect(-wV, wN); reflectedLight.indirectSpecular *= mix(vec3(.80, .675, .70), vec3(1.10, 1.06, 1.055), smoothstep(-.75, .55, R.y + .35 * side)) * mix(.62, 1., sea); }`;
  // everything else: lit by the env, and cut at the waterline when it is drawn upside down for its reflection
  for (const m of new Set(Object.values(model.parts).map((o) => o.material))) {
    if (m === mirror) continue; m.envMap = env; if (m === model.mats.shell || m === model.mats.shellLid) { m.envMapIntensity = 1.05; m.color.set('#cbc8c9'); } if (m.metalness < 0.5) m.envMapIntensity = m === model.mats.glass ? 0.7 : 2.3; // black needs more light than metal here, or the pale tone curve swallows it
    if (!m.userData.uniforms) kit.patch(m, {});
    const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = () => key.call(m) + '|sea' + (m.metalness < 0.5);
    const dawn = m.metalness < 0.5 ? BLACK : METAL;
    m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.uFlip = U.uFlip; s.fragmentShader = 'uniform float uFlip;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n if (uFlip < 0. && vWorld.y > .45) discard;').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + dawn); };
  }
  for (const k in model.parts) model.parts[k].castShadow = model.parts[k].receiveShadow = false;

  // ───────── silk
  const thread = { uGone: { value: 0 }, uMirror: { value: 1 }, uTopFade: { value: new THREE.Vector2(9e5, 9e6) } }; // how far dissolved, how much of it the sea still shows, and the pixels between which it fades out of the frame
  const makeSilk = (line) => { const m = kit.patch(new THREE.MeshStandardMaterial({ color: '#8d5f68', roughness: 0.62, envMap: env, transparent: line }), { color: 'diffuseColor.rgb *= .62 + .5 * smoothstep(-.5, .6, sin(vLocal.y * 9. + atan(vLocal.z, vLocal.x) * 2.));' + (line ? ' diffuseColor.a = (1. - uGone) * (uFlip < 0. ? uMirror : 1. - smoothstep(uTopFade.x, uTopFade.y, gl_FragCoord.y)); if (diffuseColor.a < .004) discard;' : '') });
    const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); Object.assign(s.uniforms, thread, { uFlip: U.uFlip }); s.fragmentShader = 'uniform float uFlip; uniform float uGone; uniform float uMirror; uniform vec2 uTopFade;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n if (uFlip < 0. && vWorld.y > .45) discard;'); }; return m; };
  const silk = makeSilk(false), silkLine = makeSilk(true);
  const loopGeo = (s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.89, 9.2], [1.9, 10.1], [1.5, 11.1], [0.62, 13.2], [0.1, KNOT - 0.1], [0, KNOT + 0.2]].map(([x, y]) => new V3(x * s, y, 0))), 40, 0.1, 8);
  const loops = [loopGeo(1), loopGeo(-1), new THREE.TorusKnotGeometry(0.17, 0.085, 48, 8, 2, 3).rotateX(Math.PI / 2).translate(0, KNOT, 0)], line = new THREE.CylinderGeometry(0.125, 0.125, 900, 10, 1).translate(0, 450 + KNOT, 0);

  // ───────── the pair
  const budSrc = model.group('bud'), caseG = model.group('case'), lid = model.group('case/lid'), home = new THREE.Group(); rig.add(home); home.add(caseG);
  const ear = (src, parent) => { const body = new THREE.Group(), tie = new THREE.Group(), up = new THREE.Mesh(line, silkLine); body.add(src); for (const g of loops) tie.add(new THREE.Mesh(g, silk)); body.add(tie); parent.add(body, up); return { body, tie, up }; };
  const leftSrc = budSrc.clone(true), right = ear(budSrc, rig), flip = new THREE.Group(); flip.scale.x = -1; home.add(flip); const left = ear(leftSrc, flip);
  const pieces = Object.fromEntries(['cap-top', 'cap-bottom', 'stem-dark', 'stem-inserts', 'neck'].map((n) => [n, model.part(n)]));

  // ───────── the full-screen metal
  const refl = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 16 }), size = new THREE.Vector2(), clear = new THREE.Color(), VP = new THREE.Matrix4(), tor = [0, 1, 2];
  const WIDE = 0.86, wide = new THREE.Matrix4().makeScale(WIDE, WIDE, 1), MVP = new THREE.Matrix4(), mirrorCam = new THREE.PerspectiveCamera(); mirrorCam.matrixAutoUpdate = mirrorCam.matrixWorldAutoUpdate = false;
  const L = { ...U, uVP: { value: VP }, uInvVP: { value: new THREE.Matrix4() }, uRefl: { value: refl.texture }, uReflOn: { value: 0 }, uMVP: { value: MVP }, uStem: { value: new V3() }, uBody: { value: new V4(0, 0, 1, 0) }, uHalf: { value: new THREE.Vector2(1, 1) }, uBound: { value: new V4() }, uTop: { value: 0 }, uBase: { value: -0.7 }, uVeil: { value: new THREE.Vector2(-2, -1) },
    uDrop: { value: new V4() }, uDropS: { value: new THREE.Vector2(1, 1) }, uTapDrop: { value: new V4() }, uCrown: { value: new V4() }, uJet: { value: new V4() }, uAt: { value: new V4() },
    uTor: { value: tor.map(() => new V4()) }, uTorN: { value: tor.map(() => new THREE.Vector2(1, 0)) }, uTorC: { value: new V3() }, uBar: { value: new V4() }, uEnds: { value: [new V4(), new V4()] }, uBarM: { value: new THREE.Matrix4() }, uDish: { value: new V4() }, uK: { value: 1.4 }, uTall: { value: new THREE.Vector2() } };
  // one lean program for each kind of moment: a bare sea, a splash, the column. Loose metal is a second, blended pass
  const quad = new THREE.PlaneGeometry(2, 2), flat = new THREE.CircleGeometry(80000, 48).rotateX(-Math.PI / 2), add = (geo, order, opt) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: L, ...opt })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const pass = (defines, blend) => add(blend ? quad : flat, blend ? 10 : 2, { defines, vertexShader: blend ? seaVertex : planeVertex, fragmentShader: seaFragment, transparent: !!blend });
  add(quad, 3, { vertexShader: seaVertex, fragmentShader: skyFragment, depthWrite: false });
  const first = add(quad, -10, { vertexShader: 'void main(){ gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }', depthWrite: false, colorWrite: false }); // draws nothing: it is where the reflection gets painted, before all else
  const seas = { plain: pass({}) }, loose = { splash: pass({ SPLASH: 1, LOOSE: 1 }, true), column: pass({ COLUMN: 1, LOOSE: 1 }, true) };
  let busy = false, veil = null, tallFrame = false;
  const before = (r, s, cam) => {
    if (busy) return; busy = true;
    VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); L.uInvVP.value.copy(VP).invert();
    r.getDrawingBufferSize(size); thread.uTopFade.value.set(tallFrame ? size.y * 0.80 : 9e5, tallFrame ? size.y * 0.90 : 9e6); if (veil) L.uVeil.value.set(veil[0] * size.y, veil[1] * size.y); else L.uVeil.value.set(-2, -1); L.uPix.value = (2 * Math.tan((cam.fov * DEG) / 2)) / (cam.zoom * size.y);
    if (L.uReflOn.value) {
      const w = Math.max(8, Math.round(size.x * 0.78)), h = Math.max(8, Math.round(size.y * 0.78)); if (refl.width !== w || refl.height !== h) refl.setSize(w, h);
      const target = r.getRenderTarget(), alpha = r.getClearAlpha(); r.getClearColor(clear);
      mirrorCam.matrixWorld.copy(cam.matrixWorld); mirrorCam.matrixWorldInverse.copy(cam.matrixWorldInverse); mirrorCam.projectionMatrix.multiplyMatrices(wide, cam.projectionMatrix); mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert(); MVP.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
      U.uFlip.value = -1; rig.scale.y = -1; rig.updateMatrixWorld(true); r.setRenderTarget(refl); r.setClearColor(0x000000, 0); r.clear(); r.render(rig, mirrorCam);
      const drop = loose.splash.visible ? loose.splash : loose.column.visible ? loose.column : null; if (drop) { const px = L.uPix.value, clean = r.autoClear; r.autoClear = false; VP.copy(MVP); L.uInvVP.value.copy(MVP).invert(); L.uPix.value = px * (size.y / h) / WIDE; r.render(drop, mirrorCam); r.autoClear = clean; VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); L.uInvVP.value.copy(VP).invert(); L.uPix.value = px; }
      U.uFlip.value = 1; rig.scale.y = 1; rig.updateMatrixWorld(true); r.setRenderTarget(target); r.setClearColor(clear, alpha);
    }
    busy = false;
  };
  first.onBeforeRender = before;

  // ───────── camera: [aim x, y, z, height of the frame at the subject, elevation]
  const shot = track([
    [0, [0, 0.9, 0, 45, 10]], [0.045, [0, 1.6, 0, 40, 12]], [0.1, [0, 6, 0, 50, 11]], [0.175, [0, 11.2, 0, 60, 6.5]], [0.33, [0, 11.6, 0, 57, 6]],
    [0.4, [0, 2, 0, 62, 46]], [0.452, [0, 2, 0.4, 34, 74]], [0.5, [0, 3, 0.6, 27, 77]], [0.53, [0, 4, 4.8, 42, 72]],
    [0.592, [-4.4, 15, 0, 43, 11]], [0.635, [-4.2, 15.4, 0, 41, 9]], [0.69, [0, 14, 0, 92, 26]], [0.725, [0, 20, 0, 104, 22]], [0.765, [0, 27, 0, 108, 10]], [0.84, [0, 22, 0, 84, 15]], [0.91, [0, 22, 0, 82, 15]], [0.955, [0, 19, 0, 104, 13]], [0.99, [0, 0.6, 0, 262, 11]],
  ]);

  // ───────── taps: a drop falls where you touch
  const falls = [], ray = new THREE.Raycaster(), sea0 = new THREE.Plane(new V3(0, 1, 0), 0), hit = new V3(); let seen = 0, lies = false;
  const touch = (f) => {
    ray.setFromCamera(new THREE.Vector2(f.pointer.x, f.pointer.y), camera); const d = ray.ray.direction; if (d.y > -0.03) d.y = -0.03; d.normalize();
    if (!ray.ray.intersectPlane(sea0, hit)) return; const m = Math.hypot(hit.x, hit.z), far = Math.max(18, camera.position.length() * 0.26); if (m > far) hit.multiplyScalar(far / m); if (lies && Math.abs(hit.x + 4) < 26 && hit.z < 13) hit.z = 13; // never behind the stem
    falls.push({ x: hit.x, z: hit.z, t: f.t, k: clamp(camera.position.length() / 200, 0.4, 1.5) }); if (falls.length > 4) falls.shift();
  };

  const turnWide = track([[0, 0.42], [0.105, 0.36], [0.178, -0.62], [0.33, -0.36], [0.4, 0.3]]), turnTall = track([[0, -0.08], [0.125, -0.08], [0.19, -0.62], [0.33, -0.36], [0.4, 0.3]]); // it comes in with its head behind the stem, clear of the words at the top
  const q1 = new THREE.Quaternion(), eu = new THREE.Euler(), knot = new V3(), tmp = new V3(), ringSet = [];
  let calm = 1; const ring = (x, z, r, a, w = 5, len = 4) => { a = Math.min(a, len * 0.1) * calm; if (Math.abs(a) > 0.002 && ringSet.length < RINGS) ringSet.push([x, z, r, a, w, (2 * Math.PI) / len]); };
  const hang = (e, x, y, z, yaw, pitch, roll) => { // hung from its knot: tilts like a pendulum, turns with the thread
    eu.set(pitch, yaw, roll, 'XZY'); e.body.quaternion.setFromEuler(eu); knot.set(x, y + KNOT, z); e.body.position.copy(knot).sub(tmp.set(0, KNOT, 0).applyQuaternion(e.body.quaternion)); e.up.position.set(x, y, z); };

  // the head and its tip as the sea needs to know them: one box, seen from above, wherever the bud has turned
  const h0 = new V3(), h1 = new V3(), shadowOf = (o) => { o.updateMatrixWorld(); h0.set(0.35, 0, -10.6).applyMatrix4(o.matrixWorld); h1.set(9.2, -5.8, -19.8).applyMatrix4(o.matrixWorld); const dx = h1.x - h0.x, dz = h1.z - h0.z, d = Math.hypot(dx, dz) + 1e-3; L.uBody.value.set((h0.x + h1.x) / 2, (h0.z + h1.z) / 2, dx / d, -dz / d); L.uHalf.value.set(d / 2 + 7.4, 8.4); };

  function update(f) {
    const { p, t } = f, live = f.calm ? 0 : 1, yaw = f.drag.yaw, pitch = f.drag.pitch; ringSet.length = 0; calm = lerp(lerp(0.8, 0.45, smooth(0.098, 0.125, p)) * (1 - 0.35 * smooth(0.2, 0.3, p)), 1, smooth(0.345, 0.385, p));
    if (f.taps > seen) { seen = f.taps; touch(f); }
    const [ax, ay, az, H, el] = shot(p), tall = f.portrait ? 1.0 : 1, D = (H * tall) / (2 * Math.tan(8 * DEG)), sway = live * (0.6 * Math.sin(t * 0.13)), e = (el + live * 0.35 * Math.sin(t * 0.17)) * DEG, a = (sway + f.pointer.x * 1.6 * live) * DEG;
    camera.position.set(ax + D * Math.cos(e) * Math.sin(a), ay + D * Math.sin(e), az + D * Math.cos(e) * Math.cos(a)); camera.up.set(0, Math.cos(e), -Math.sin(e)); camera.lookAt(ax, ay, az); camera.updateMatrixWorld();
    U.uTime.value = t; tallFrame = f.portrait; const lets = 1 - smooth(0.945, 0.975, p); veil = f.portrait && p > 0.085 && p < 0.975 ? [0.27 * smooth(0.085, 0.11, p) + 0.085 * smooth(0.5, 0.535, p) + 0.055 * smooth(0.66, 0.74, p), 0.01 + 0.39 * smooth(0.085, 0.11, p) + 0.065 * smooth(0.5, 0.535, p) + 0.085 * smooth(0.66, 0.74, p)].map((v) => v * lets) : null; let bx = 0, by = 0, bz = 0, br = 0, top = 0; const bound = (x, y, z, r, up = y + r) => { top = Math.max(top, up); if (!br) { [bx, by, bz, br] = [x, y, z, r]; return; } const d = Math.hypot(x - bx, y - by, z - bz), R = Math.max(br, d + r, (br + d + r) / 2); const k = d > 1e-3 ? clamp((R - br) / d, 0, 1) : 0; bx += (x - bx) * k; by += (y - by) * k; bz += (z - bz) * k; br = R + 0.01; };

    // one: the drop, the crown, the first ring
    const fall = lin(0, 0.045, p), c = lin(0.043, 0.098, p), j = lin(0.083, 0.128, p), wob = live * Math.sin(t * 4.2) * 0.035 * (1 - fall);
    L.uDrop.value.set(0, 6.7 * (1 - fall ** 1.8) - 0.6 * fall, 0, p < 0.0455 ? 2.75 : 0); L.uDropS.value.set(1.72 * (1 - smooth(0.0, 0.42, fall)), 0.95 + 0.05 * Math.cos(fall * 9) + wob);
    if (p < 0.0455) bound(0, L.uDrop.value.y + 0.8, 0, 4.4);
    L.uCrown.value.set(3 + 7 * Math.sqrt(c), 8.6 * Math.sin(Math.PI * c ** 0.72), lerp(0.62, 0.34, c) * (1 - 0.4 * smooth(0.8, 0.97, c)), 0.86 * lerp(0.35, 1, smooth(0, 0.3, c)) * (1 - 0.72 * smooth(0.74, 0.97, c))); L.uAt.value.set(0, 0, 0, 0); if (c <= 0 || c >= 0.995) L.uCrown.value.y = 0; else { const h = L.uCrown.value.y, R = L.uCrown.value.x * 1.35 + 1.5; bound(0, h * 0.8, 0, Math.hypot(R, h * 0.95) + 0.6, h * 2 + 1.2); }
    U.uPit.value.set(0, 0, L.uCrown.value.x * 0.86, 2.1 * bump(c) - 1.2 * bump(j)); if (U.uPit.value.w < 0) U.uPit.value.w = 0;
    const jh = 10.5 * bump(j); L.uJet.value.set(jh, 0.95, 1.55 * Math.min(1, jh / 3), jh + 1.0 + 3.4 * j * bump(j)); if (jh > 0.02) bound(0, L.uJet.value.w * 0.5, 0, L.uJet.value.w * 0.5 + 3, L.uJet.value.w + 2);
    ring(0, 0, 7 + 480 * (p - 0.062), 0.75 * smooth(0.058, 0.075, p) * (1 - smooth(0.11, 0.2, p)), 6, 5.2); ring(0, 0, 2 + 420 * (p - 0.128), 0.42 * smooth(0.126, 0.136, p) * (1 - smooth(0.16, 0.24, p)), 4.4, 4);

    // two: hung from a thread over its own reflection; then lowered until the surface takes it
    const arrive = 1 - ease.out(lin(0.088, 0.172, p)), sink = 47 * smooth(0.328, 0.386, p) ** 1.25, heroY = -BOT + 1.5 + 62 * arrive - sink, pair = p >= 0.645, home2 = p >= 0.72, lying = p > 0.4 && p < 0.70, shut = p > 0.952; lies = p > 0.55 && p < 0.66;
    const turn = (f.portrait ? turnTall : turnWide)(p) + live * 0.07 * Math.sin(t * 0.31);
    right.body.visible = (p > 0.085 && p < 0.392) || lying || (home2 && !shut); right.tie.visible = right.up.visible = p > 0.085 && p < 0.396; left.body.visible = left.tie.visible = left.up.visible = home2 && !shut; home.visible = pair; thread.uGone.value = p < 0.5 ? smooth(0.374, 0.394, p) : smooth(0.828, 0.839, p); thread.uMirror.value = p < 0.5 ? 1 - smooth(0.345, 0.366, p) : 1;
    if (p <= 0.4) { hang(right, 0, heroY, 0, turn + yaw, pitch * 0.5 + live * 0.012 * Math.sin(t * 0.9), live * 0.014 * Math.sin(t * 0.73 + 1)); L.uStem.value.set(0, 0, 3.5); shadowOf(right.body); }
    show.value.set(-99, 99); for (const k in pieces) pieces[k].visible = true;
    U.uMen.value.set(0, 0, 3.23, 0); U.uMenB.value.set(0, 0, 1, 0); { const s = heroY + BOT; if (p < 0.39 && s < 0 && s > -13) U.uMen.value.w = 0.4 * Math.min(1, -s / 1.5) * smooth(-13, -9, s); }
    if (live && p > 0.14 && p < 0.36) for (let i = 0; i < 2; i++) { const s = (t * 0.5 + i * 3.1) % 6.2; ring(0, 0, 3 + s * 8, 0.04 * smooth(0, 0.8, s) * (1 - smooth(3, 6.2, s)) * smooth(0.14, 0.18, p) * (1 - smooth(0.33, 0.36, p)), 5, 5); }

    // three: the rings run out, turn, and come home; the head surfaces between them; the silver gathers and runs the length of the stem
    const RF = [8.25, 6.2, 4.85], N = [9, 7, 5];
    for (let i = 0; i < 3; i++) { const s = 0.338 + i * 0.013, x = lin(s, 0.458, p), out = [47, 37, 27][i]; if (x > 0 && p < 0.47) ring(0, 0, RF[i] * smooth(0, 0.5, x) + out * Math.sin(Math.PI * x ** 0.82) ** 1.15, (0.30 + 0.32 * smooth(0.7, 1, x)) * smooth(0, 0.08, x) * (1 - smooth(0.452, 0.468, p)), lerp(4.2, 1.5, smooth(0.6, 1, x)), lerp(4.6, 2.4, smooth(0.6, 1, x))); }
    let lift = 0; L.uDish.value.w = 0; L.uBase.value = -0.7; for (const u of L.uTor.value) u.z = u.w = 0; for (const u of L.uEnds.value) u.w = 0; L.uBar.value.set(0, 0, 0, 0); L.uK.value = p < 0.2 ? lerp(0.12, 1.9, smooth(0.0435, 0.049, p)) : 0.9; // the sea must not reach up for the drop before it lands
    if (lying) {
      const up = smooth(0.552, 0.598, p); lift = lerp(-3, 7, smooth(0.44, 0.476, p)) + 16.5 * up + 74 * smooth(0.636, 0.70, p) ** 1.25; const psi = -1.2 * smooth(0.525, 0.592, p) + yaw * 1.0;
      eu.set(-Math.PI / 2 + clamp(pitch, -0.5, 0.5) * 0.35 * smooth(0.5, 0.56, p), 0, 0); right.body.quaternion.setFromAxisAngle(tmp.set(-Math.sin(psi), 0, -Math.cos(psi)), 1.02 * up).multiply(q1.setFromEuler(new THREE.Euler(0, psi, 0))).multiply(q1.setFromEuler(eu)); right.body.position.set(0, lift + live * 0.06 * Math.sin(t * 0.6), 0); right.body.updateMatrixWorld();
      L.uStem.value.set(0, 0, 0); shadowOf(right.body);
      const grow = smooth(0.480, 0.509, p), hi = TOP * ease.inOut(lin(0.503, 0.53, p)) + 0.1, lo = BOT * ease.inOut(lin(0.503, 0.545, p)) - 0.1, M = right.body.matrixWorld;
      show.value.set(grow < 1 ? 1 : p < 0.5445 ? lo + 0.4 : -99, grow < 1 ? 0 : p < 0.5295 ? hi - 0.4 : 99);
      pieces.neck.visible = p > 0.506; pieces['cap-top'].visible = p > 0.5295; pieces['cap-bottom'].visible = pieces['stem-dark'].visible = pieces['stem-inserts'].visible = p > 0.5445;
      if (p > 0.480 && p < 0.548) { const rise = 1.75 * (1 - smooth(0.498, 0.514, p)); L.uBar.value.set(lo, hi, 3.05 * Math.cbrt(grow), 0.23 * grow); L.uBarM.value.copy(M).invert(); L.uBarM.value.elements[14] += rise;
        const m = tmp.set(0, (lo + hi) / 2, 0).applyMatrix4(M); bound(m.x, m.y, m.z, (hi - lo) / 2 + 5, lift + 4.3); }
      // the spare metal slides off each end and falls back as a bead
      [[TOP, 0.5295, 1], [BOT, 0.5445, -1]].forEach(([y, s, dir], n) => { const off = lin(s, s + 0.024, p); if (off <= 0 || off >= 1) return; const m = tmp.set(0, y - dir * 1.5 + dir * 7.5 * ease.out(off) , 0).applyMatrix4(M); m.y -= (lift + 2.5) * off ** 2.6; L.uEnds.value[n].set(m.x, m.y, m.z, lerp(3.3, 1.9, smooth(0, 0.55, off))); bound(m.x, m.y, m.z, 5); });
      [[TOP + 6, 0.551], [BOT - 6, 0.566]].forEach(([y, s]) => { const m = tmp.set(0, y, 0).applyMatrix4(M), v = p - s; if (v > 0 && v < 0.07) ring(m.x, m.z, 1.5 + v * 460, 0.2 * smooth(0, 0.006, v) * (1 - smooth(0.012, 0.04, v)), 3, 3); });
      if (p > 0.45 && p < 0.512) { L.uTorC.value.set(0, lift, 0);
        for (let i = 0; i < 3; i++) { const born = smooth(0.450, 0.466, p), pinch = smooth(0.468 - i * 0.002, 0.488 - i * 0.002, p), roll = ease.inOut(lin(0.485 - i * 0.0035, 0.508 - i * 0.003, p)), rr = RF[i] * (1 - roll), m = 0.36 * born, bead = 0.92 * [1, 0.94, 0.88][i];
          L.uTor.value[i].set(rr, Math.max(faceZ(rr), -lift + 0.05) + lerp(m * 0.6, bead * 0.86, pinch), rr < 0.5 ? 0 : m * (1 - pinch) ** 0.8, rr < 0.5 ? 0 : bead * pinch ** 0.55); L.uTorN.value[i].set(N[i], i * 0.7 + 0.5 * roll); }
        bound(0, Math.max(lift - 5, 0), 0, 10.5, Math.max(1.2, lift - (p > 0.484 ? 0 : 2.4))); L.uDish.value.set(0, 0, 7.7, lift > 3 ? 1 : 0); if (lift > 6.5) L.uBase.value = lift - 5.3; }
      if (lift > 0 && lift < 14) U.uMen.value.set(0, 0, lerp(5, 7.75, smooth(2, 7, lift)), 0.34 * smooth(1.5, 5, lift) * (1 - smooth(7.4, 10, lift)));
      if (live && p > 0.55 && p < 0.65) { const s = (t * 0.42) % 5.5; ring(0, 0, 8 + s * 8, 0.03 * smooth(0, 0.8, s) * (1 - smooth(2.6, 5.5, s)) * smooth(0.58, 0.6, p), 5, 4.4); }
    }

    // four: the case floats up open, and the pair is let down into it
    if (pair) {
      const come = ease.out(lin(0.645, 0.735, p)), tilt = (1 - smooth(0.688, 0.752, p)), float = 18.4 - 62 * (1 - come) + 9.5 * smooth(0.95, 0.985, p) + live * 0.12 * Math.sin(t * 0.55), down = 25 * (1 - smooth(0.772, 0.832, p)) + (f.portrait ? 190 : 84) * (1 - ease.out(lin(0.728, 0.805, p))), away = 300 * smooth(0.83, 0.87, p) ** 1.6;
      home.position.set(0, float, 0); home.rotation.set(-0.55 * tilt + live * 0.006 * Math.sin(t * 0.5), -0.30 - 0.12 * smooth(0.94, 0.99, p) + yaw + live * 0.02 * Math.sin(t * 0.21), 0.17 * tilt + live * 0.005 * Math.sin(t * 0.43), 'YXZ'); lid.rotation.x = -(96 * DEG) * smooth(0.728, 0.775, p) * (1 - smooth(0.912, 0.945, p));
      home.updateMatrixWorld(); if (home2) for (const ear of [right, left]) { if (ear.body.parent !== (ear === left ? flip : home)) { home.add(right.body, right.up); } hang(ear, SEAT.pos[0], SEAT.pos[1] + down, SEAT.pos[2], SEAT.yaw + live * 0.03 * Math.sin(t * 0.4 + (ear === left ? 2 : 0)) * smooth(1, 8, down), 0, 0); ear.up.position.y += away; ear.tie.visible = p < 0.8315; ear.up.visible = p < 0.87; }
      const cy = Math.cos(home.rotation.y), sy = Math.sin(home.rotation.y); if (float > -23 && float < 19) { U.uMen.value.set(0, 0, 8.6, 0.34 * smooth(-23, -12, float) * (1 - smooth(0.02, 0.5, tilt))); U.uMenB.value.set(20.9, 3.1, cy, sy); }
      if (float > -20) { L.uStem.value.set(0, 0, 0); L.uBody.value.set(0, 0, cy, sy); L.uHalf.value.set(29.75, 11.9); }
      if (live) { const s = (t * 0.4) % 6; ring(0, 0, 30 + s * 9, 0.07 * smooth(0, 1, s) * (1 - smooth(3, 6, s)) * smooth(0.75, 0.79, p) * (1 - smooth(0.93, 0.95, p)), 7, 7); }
      ring(0, 0, 26 + 520 * (p - 0.668), 0.5 * smooth(0.662, 0.69, p) * (1 - smooth(0.72, 0.80, p)), 8, 7.5);
      ring(0, 0, 30 + 900 * (p - 0.944), 0.4 * smooth(0.943, 0.95, p) * (1 - smooth(0.965, 0.995, p)), 8, 8); // the lid closes, and the sea answers once
    }
    if (!home2 && right.body.parent !== rig) rig.add(right.body, right.up);

    // your drops
    L.uTapDrop.value.w = 0;
    for (let i = 0; i < falls.length; i++) { const d = falls[i], s = t - d.t; if (s > 5 || s < 0) continue; const k = d.k, T = 0.46;
      if (s < T) { L.uTapDrop.value.set(d.x, 17 * k * (1 - (s / T) ** 2), d.z, 1.25 * k); bound(d.x, L.uTapDrop.value.y, d.z, 1.6 * k); }
      else { const u = (s - T) / 0.62; if (u < 1 && c <= 0 | c >= 1 && i === falls.length - 1) { L.uAt.value.set(d.x, d.z, 0, 0); L.uCrown.value.set(k * (1.4 + 2.9 * Math.sqrt(u)), k * 3.6 * Math.sin(Math.PI * u ** 0.72), k * lerp(0.3, 0.17, u), k * 0.42 * Math.min(1, 8 * (1 - u))); if (L.uCrown.value.y > 0.03) bound(d.x, 1.6 * k, d.z, 7.4 * k, L.uCrown.value.y * 2 + 0.7 * k); }
        const v = s - T; ring(d.x, d.z, k * (2 + 15 * v), k * 0.42 * smooth(0.05, 0.3, v) * (1 - smooth(1, 4.2, v)), k * 4.2, k * 3.6); ring(d.x, d.z, k * 11 * (v - 0.5), k * 0.2 * smooth(0.55, 0.8, v) * (1 - smooth(1.2, 3.8, v)), k * 3, k * 2.8); } }

    let tallest = U.uPit.value.w > 0.05 ? 0.3 : 0, reach = 14; ringSet.forEach(([x, z, r, a, w, k], i) => { U.uRing.value[i].set(x, z, r, a); U.uRingK.value[i].set(w, k); tallest = Math.min(0.9, tallest + Math.abs(a) * 1.18); if (Math.abs(a) > 0.03) reach = Math.max(reach, Math.hypot(x, z) + r + w * 2); });
    U.uRings.value = ringSet.length; L.uTall.value.set(tallest, reach);
    U.uHum.value.set(0.026 * f.level * (H / 57), 1.15 * (57 / H) ** 0.8, t * 5.2);
    L.uBound.value.set(bx, by, bz, br); L.uTop.value = top; const kind = p > 0.45 && p < 0.575 ? 'column' : 'splash'; for (const k in loose) loose[k].visible = k === kind && br > 0;
    // from high above, a mirrored picture has nothing true to show; and nothing is mirrored until enough of it stands clear
    if (p < 0.088) { L.uStem.value.set(0, 0, 0); L.uBody.value.set(0, 0, 1, 0); const w = p < 0.045 ? 2.7 : L.uCrown.value.x * 0.8; L.uHalf.value.set(w, w); }
    L.uReflOn.value = (p < 0.4 ? (right.body.visible ? 1 - smooth(0.35, 0.374, p) : 1) : p < 0.66 ? (right.body.visible ? 1 - smooth(0.64, 0.655, p) : 0) : smooth(-10, 6, home.position.y) * (1 - 0.5 * smooth(0.955, 0.985, p))) * (1 - smooth(42, 60, el));
  }
  return { scene, camera, update, toneMapping: THREE.NeutralToneMapping, exposure: 1, dispose() { refl.dispose(); skyMap.dispose(); for (const g of loops) g.dispose(); line.dispose(); silk.dispose(); silkLine.dispose(); mirror.dispose(); model.root.traverse((o) => o.geometry?.dispose()); bin.forEach((x) => x.dispose()); } };
}
