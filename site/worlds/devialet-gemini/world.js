// Curtain call. A painted curtain turns to velvet, parts on two dancers in white and gold, and falls again.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress } from './dress.js'; import { curtain } from './curtain.js'; import { floor } from './floor.js'; import { hall } from './hall.js'; import { roses } from './rose.js'; import { grain, GRAIN } from './grain.js'; import { glow } from './glow.js';

// Layers: 0 is seen by the eye and the mirror, 1 by the eye alone, 2 by the mirror alone.
// Every part of a bud has the same origin, so depth sorting cannot help: draw what covers most first.
const FRONT = { disc: -9, shell: -8, bead: -7, gold: -6, band: -5, casewhite: -4, deckwhite: -3 };
/** Fold parts that share a material and a role into one mesh: a bud becomes 11 draws instead of 24. */
function fold(THREE, group, casts, layer) {
  const by = new Map(); for (const o of [...group.children]) if (o.isMesh) { const c = casts(o.name), l = layer(o.name), k = o.material.uuid + c + l; if (!by.has(k)) by.set(k, { m: o.material, c, l, list: [] }); by.get(k).list.push(o); group.remove(o); }
  for (const { m, c, l, list } of by.values()) { const g = mergeGeometries(list.map((o) => { for (const k in o.geometry.attributes) if (k !== 'position' && k !== 'normal') o.geometry.deleteAttribute(k); return o.geometry; })); if (list.length > 1) list.forEach((o) => o.geometry.dispose()); const n = new THREE.Mesh(g, m); n.castShadow = c; n.receiveShadow = true; n.name = m.name; n.layers.set(l); n.renderOrder = FRONT[m.name] ?? -1; group.add(n); }
}

export default async function create(kit) {
  const { THREE, renderer, track, smooth, damp, lerp, clamp, ease, seeded } = kit, PI = Math.PI, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 2, 2400);
  const bulbs = Array.from({ length: 9 }, (_, i) => ({ pos: [(i - 4) * 3.1, -5.2, 15 - Math.abs(i - 4) * 0.5], size: [1.1, 1.1], color: '#ffd9a8', power: 9, soft: 0.6, round: 1 }));
  scene.environment = kit.studio(renderer, { top: '#2e1c18', mid: ['#7a1018', 0.3], low: ['#6b3a20', 0.36], size: 512, cards: [
    { pos: [-11, 11, 12], size: [11, 13], color: '#fffaf3', power: 9.2, soft: 0.5 }, { pos: [15, 5, 7], size: [2.6, 19], color: '#ffeedd', power: 5.6, soft: 0.5 }, { pos: [2, 19, 4], size: [20, 7], color: '#fff6ec', power: 3.0, soft: 0.7 },
    { pos: [-15, -1, -9], size: [6, 17], color: '#d8202c', power: 1.5, soft: 0.9 }, { pos: [15, -1, -9], size: [6, 17], color: '#d8202c', power: 1.5, soft: 0.9 }, { pos: [-5, -4, -17], size: [2.4, 9], color: '#a81a24', power: 0.8, soft: 0.8 }, { pos: [5, -4, -17], size: [2.4, 9], color: '#a81a24', power: 0.8, soft: 0.8 }, { pos: [0, -13, 8], size: [30, 13], color: '#cf9a74', power: 0.7, soft: 0.9 }, { pos: [0, 11, -17], size: [34, 11], color: '#ffd9b0', power: 1.4, soft: 0.8 }, { pos: [1, -7, 22], size: [38, 25], color: '#fff3e6', power: 1.08, soft: 1 }, ...bulbs] });

  // ── the cast
  const foot = { value: new THREE.Vector4(0, -1, 0.4, 0) }, [model, small] = await Promise.all([kit.loadModel('devialet-gemini'), kit.loadModel('devialet-gemini', { lite: true })]); dress(model, kit, { foot }); model.mats.gold.envMapIntensity = 2.1; model.mats.band.envMapIntensity = 1.75; model.mats.bead.envMapIntensity = 1.5;
  const cast = new THREE.Group(); cast.name = 'cast'; scene.add(cast);
  const right = model.group('bud'), box = model.group('case'), lid = model.group('case/lid'), base = model.group('case/base');
  // Two weights of the same bud. Outlines and gold keep the full sculpt; the back and the smallest parts use the light one, which strays less than a pixel there and also serves the mirror and the shadow map.
  const HERO = new Set(['barrel', 'eartip', 'scoop', 'scooplip', 'bead', 'puck', 'disc', 'mesh', 'pads', 'padlines', 'sensor']), glass = new Set(['backshell', 'meshwell', 'voicemesh']), eye = new THREE.Group(), stand = new THREE.Group(), close = new THREE.Group(), far = new THREE.Group(); // from the bow onwards a bud is a third of the size on screen, and the light set does for all of it
  for (const n in model.parts) if (small.parts[n]) { const put = (g, src) => { const m = new THREE.Mesh(src.parts[n].geometry, model.parts[n].material); m.name = n; g.add(m); }; if (HERO.has(n)) { put(close, model); put(far, small); } else put(eye, small); if (['barrel', 'eartip', 'scoop', 'bead', 'puck', 'disc', 'mesh'].includes(n)) put(stand, small); }
  const caster = mergeGeometries(['barrel', 'backshell', 'eartip', 'disc'].map((n) => small.parts[n].geometry.clone())); fold(THREE, eye, () => false, (n) => (glass.has(n) ? 0 : 1)); fold(THREE, close, () => false, () => 1); fold(THREE, far, () => false, () => 1); fold(THREE, stand, () => false, () => 2); close.name = 'close'; far.name = 'far';
  const ghost = new THREE.Mesh(caster, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); ghost.castShadow = true; ghost.layers.set(1); ghost.name = 'caster'; ghost.renderOrder = 1;
  right.clear(); right.add(ghost, close, far, ...eye.children, ...stand.children); { const core = model.parts['case-base']; core.removeFromParent(); core.geometry.dispose(); const o = new THREE.Shape(); o.absarc(19.05, 0, 9.2, -PI / 2, PI / 2); o.absarc(-19.05, 0, 9.2, PI / 2, 1.5 * PI); const sole = new THREE.Mesh(new THREE.ShapeGeometry(o, 16).rotateX(PI / 2).translate(0, 0.12, 0), model.mats.deckwhite); sole.layers.set(2); sole.name = 'sole'; box.add(sole); } // only its underside ever shows, and that stands on the stage
  const inside = new Set(['case-deck', 'case-usb', 'case-usbdark', 'case-pogo', 'case-led', 'case-pin']);
  fold(THREE, base, (n) => n === 'case-baseskin' || n === 'case-band', (n) => (inside.has(n) ? 1 : 0)); fold(THREE, lid, (n) => n === 'case-lidskin' || n === 'case-recess', (n) => (n === 'case-lid' ? 1 : 0)); camera.layers.enable(1); const deck = base.children.find((o) => o.name === 'deckwhite');
  right.removeFromParent(); box.removeFromParent(); const left = kit.mirrored(right), A = new THREE.Group(), B = new THREE.Group(); A.add(right); B.add(left); A.rotation.order = B.rotation.order = 'YXZ'; cast.add(A, B, box);

  // ── the house
  const tGrain = grain(kit), cur = curtain(kit, tGrain); cur.mesh.position.z = 22; scene.add(cur.mesh);
  const hal = hall(kit), flo = floor(kit, tGrain, hal.u.uGlow); scene.add(flo.mesh, flo.lift, flo.pit); { const l = flo.mesh.getReflectionCamera(camera).layers; l.set(0); l.enable(2); } scene.add(hal.mesh); const ros = roses(kit); scene.add(ros.mesh);

  // ── light. The lamps follow the camera; velvet and boards colour whatever they do not reach
  const rig = new THREE.Group(); scene.add(rig);
  const lamp = (c, i, p) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); rig.add(l, l.target); return l; };
  const key = lamp('#fff7ee', 2.9, [-46, 70, 78]), rimL = lamp('#ff1c30', 1, [-26, 24, -94]), rimR = lamp('#ff2036', 1, [27, 34, -90]); const RIM = new THREE.Color('#ff2036'), FOOT = new THREE.Color('#ffecd8'), rimAt = rimR.position.clone(); // while the rims rest in the close look, the right one goes down to the footlights
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 220 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 3;

  // ── follow spot: a real cone from the upper gallery, with the dust that only it can show
  const S = new THREE.Vector3(-96, 176, 92), beamU = { tGrain: { value: tGrain }, uP: { value: 1 }, uT: { value: 0 }, uTo: { value: new THREE.Vector3() }, uFrom: { value: S }, uR: { value: 17 } };
  const BEAM = 'uniform vec3 uFrom, uTo; uniform float uP, uT, uR;';
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 80, 1, true), new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: BEAM + 'varying vec3 vW; void main(){ float k = .5 - position.y; vec3 ax = normalize(uTo - uFrom), s = normalize(cross(ax, vec3(0.,1.,0.))), t = cross(s, ax); vec3 o = s * position.x + t * position.z; vec3 w = mix(uFrom, uTo + ax * 26., k) + o * mix(2.2, uR, k); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
    fragmentShader: GRAIN + BEAM + `varying vec3 vW; void main(){ if (vW.y < .02) discard; vec3 ax = normalize(uTo - uFrom), q = vW - uFrom; float al = dot(q, ax), vK = al / (length(uTo - uFrom) + 26.); vec3 vN = q - ax * al; float f = abs(dot(normalize(vN), normalize(cameraPosition - vW))); float hz = .78 + .22 * gn(vec2(vW.x + vW.z, vW.y) * .035 + uT * .04);
      gl_FragColor = vec4(vec3(1., .84, .62) * pow(f, 2.4) * hz * smoothstep(1.02, .45, vK) * smoothstep(0., .12, vK) * uP * .22, 1.); }` })); cone.frustumCulled = false; cone.renderOrder = 5; cone.name = 'beam'; scene.add(cone);
  const nDust = 95, rnd = seeded(5), dp = new Float32Array(nDust * 3), ds = new Float32Array(nDust); for (let i = 0; i < nDust; i++) { dp.set([Math.sqrt(rnd()), rnd() * 2 * PI, rnd()], i * 3); ds[i] = 0.35 + rnd() * rnd() * 1.3; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('size', new THREE.BufferAttribute(ds, 1));
  const dustU = { ...beamU, uPx: { value: 900 }, uD: { value: 1 }, uFree: { value: new THREE.Vector4(-1, 1, -1, 1) } }, dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: BEAM + `attribute float size; uniform float uPx, uD; uniform vec4 uFree; varying float vA; void main(){ float h = fract(position.z - uT * .0035 * (.5 + size)); float y = h * 74.; vec3 ax = normalize(uTo - uFrom), s = normalize(cross(ax, vec3(0.,1.,0.))), t = cross(s, ax); float k = (y - uTo.y) / (uFrom.y - uTo.y), r = mix(uR, 2.2, k) * .96 * position.x, a = position.y + .16 * sin(uT * .11 + position.z * 40.); vec3 w = mix(uTo, uFrom, k) + (s * cos(a) + t * sin(a)) * r;
      w.x += .8 * sin(uT * .19 + position.z * 90.); float tw = pow(.5 + .5 * sin(uT * (.5 + size) + position.z * 200.), 3.); vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; vA = (.12 + tw) * smoothstep(0., .06, h) * smoothstep(1., .75, h) * smoothstep(1., .8, position.x) * smoothstep(24., 58., -v.z) * uP * uD; vec2 nd = gl_Position.xy / gl_Position.w; vA *= smoothstep(uFree.x - .06, uFree.x + .05, nd.x) * smoothstep(uFree.y + .06, uFree.y - .05, nd.x) * smoothstep(uFree.z - .06, uFree.z + .05, nd.y) * smoothstep(uFree.w + .06, uFree.w - .05, nd.y); float ps = size * .42 * uPx / -v.z; vA *= min(1., ps * .5); gl_PointSize = clamp(ps, 1.5, 22.); }`,
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord * 2. - 1.); gl_FragColor = vec4(vec3(1., .72, .34) * vA * (1. - smoothstep(.25, 1., d)) * 1.5, 1.); }' })); dust.frustumCulled = false; dust.renderOrder = 6; dust.name = 'dust'; scene.add(dust);

  // ── choreography, in scroll time
  const az = track([[0, 0], [0.31, 0], [0.45, PI * 0.97], [0.6, PI * 1.04], [0.712, 2 * PI], [1, 2 * PI]]);
  const dist = track([[0, 142], [0.08, 130], [0.16, 98], [0.31, 92], [0.4, 100], [0.5, 45], [0.6, 46], [0.66, 160], [0.705, 162], [0.755, 172], [0.89, 170], [1, 190]]), tall = track([[0, 15], [0.12, 16], [0.2, 19], [0.31, 20], [0.4, 27], [0.5, 23.2], [0.6, 23], [0.66, 48], [0.705, 58], [0.765, 100], [0.89, 97], [0.95, 40], [1, 24]]);
  const aim = track([[0, [0, 15.5, 0]], [0.12, [0, 14.5, 0]], [0.31, [0, 14.4, 0]], [0.4, [0, 15.5, 0]], [0.5, [0, 21.4, 0]], [0.6, [0, 21.4, 0]], [0.66, [0, 33.5, 0]], [0.705, [0, 33.5, 0]], [0.755, [0, 26, 0]], [0.89, [0, 26, 0]], [1, [0, 22, 0]]]);
  const flat = [[0.335, 122], [0.7, 122]], tail = (from, to) => [[from, 122], [to, 0], [1, 0]], opens = (at) => [[0, 0], [at, 0]]; // the left side runs behind the words, so it leaves before they come and returns once they have gone
  const wideL = track([...opens(0.044), [0.084, 60], [0.3, 60], ...flat, ...tail(0.944, 0.978)]), slimL = track([...opens(0.06), [0.145, 23], [0.3, 25], ...flat, ...tail(0.872, 0.953)]), openR = track([...opens(0.06), [0.145, 18.6], [0.21, 27], [0.3, 28], ...flat, ...tail(0.872, 0.953)]);
  const front = track([[0, -190], [0.018, -190], [0.06, 185], [0.968, 185], [0.995, -190], [1, -190]], (t) => t); // and at the very end it is a painting again
  // x y z in world space; yaw, pitch, roll. A is the right bud, B the left
  const rel = (p, v) => { const a = az(p), s = Math.sin(a), c = Math.cos(a), [x, y, z, yaw, ...r] = v; return [x * c + z * s, y, -x * s + z * c, yaw + a, ...r]; };
  const seat = (s) => [[0.75, [17 * s, 49, 0, 2 * PI, -PI / 2, (s * PI) / 2]], [0.79, [17 * s, 26.5, 0, 2 * PI, -PI / 2, (s * PI) / 2]], [1, [17 * s, 26.5, 0, 2 * PI, -PI / 2, (s * PI) / 2]]];
  const home0 = (s) => [[0.722, [14 * s, 50.5, 6, 2 * PI, -0.1, 0]], ...seat(s)];
  // the reverence: danced for whoever is looking, so it is written in the camera's own frame while the camera comes round
  const bow = (s, from) => track([[0.6, from], [0.65, [13 * s, 45, 7, -0.35 * s, -0.02, 0]], [0.678, [13 * s, 55, 13, -0.35 * s, -0.05, 0]], [0.703, [13 * s, 51.5, 13, -0.26 * s, 0.4, 0]], [0.722, [14 * s, 50.5, 7, -0.05 * s, -0.1, 0]]]), bowA = bow(1, [0, 15, 0, -0.34, -0.12, 0]), bowB = bow(-1, [-40, 15, -60, -0.2, 0, 0.05]);
  const danced = (pose, bw, p) => { const w = smooth(0.6, 0.625, p) * (1 - smooth(0.704, 0.728, p)), k = pose(p); if (w <= 0) return k; const r = rel(p, bw(p)); return k.map((v, i) => lerp(v, r[i], w)); };
  const keysA = [[0, [0, 14.2, -6, -2.4, 0, 0]], [0.08, [0, 14.2, -5, -1, 0, 0.02]], [0.165, [0, 14.4, 0, -0.5, 0.03, 0.05]], [0.31, [0, 14.4, 0, -0.34, 0.02, 0.05]], [0.385, rel(0.385, [8, 15.5, 4, 0.7, 0.03, -0.16])], [0.44, rel(0.44, [4, 15.5, 5, 0.6, 0.02, -0.1])], [0.5, rel(0.5, [0, 15, 0, 0.3, -0.12, 0])], [0.6, rel(0.6, [0, 15, 0, -0.34, -0.12, 0])], ...home0(1)];
  const keysB = [[0, [-30, 14, -46, 0.4, 0, 0]], [0.2, [-34, 14, -60, 0.5, 0, 0]], [0.31, [-28, 14, -40, 0.6, 0, -0.05]], [0.385, rel(0.385, [-12.5, 14.6, -4, 0.1, 0.02, 0.16])], [0.44, rel(0.44, [-15, 14.4, -16, -0.5, 0.02, 0.1])], [0.5, rel(0.5, [-46, 15, -84, -0.6, 0, 0.05])], [0.6, rel(0.6, [-40, 15, -60, -0.2, 0, 0.05])], ...home0(-1)];
  const poseA = track(keysA), poseB = track(keysB), rise = track([[0, 0], [0.596, 0], [0.628, -56], [0.634, -56], [0.692, 0], [1, 0]]), lidOpen = track([[0, 0], [0.664, 0], [0.71, 1.86], [0.885, 1.86], [0.92, 0], [1, 0]]);
  const sweep = track([[0.4, -0.95], [0.47, -0.85], [0.61, 0.85], [0.68, 1]], (t) => t), footOn = track([[0, 0], [0.42, 0], [0.485, 1], [0.6, 1], [0.64, 0], [1, 0]]);

  const st = { sway: 0, vel: 0, last: null, taps: 0, turns: 0, lv: 0, wide: 1 }, v3 = new THREE.Vector3(), fwd = new THREE.Vector3(), footAt = new THREE.Vector3();
  const place = (g, k, f, breathe, ph) => { const bob = f.calm ? 0 : Math.sin(f.t * 1.05 + ph) * 0.38 * breathe; g.position.set(k[0], k[1] + bob, k[2]); g.rotation.set(k[4] + bob * 0.02, k[3] + (f.calm ? 0 : Math.sin(f.t * 0.42 + ph) * 0.05 * breathe), k[5] + bob * 0.02); };
  const bloom = glow(kit);

  scene.background = new THREE.Color(0, 0, 0); // what the mirror falls back to at the horizon
  { const was = renderer.getRenderTarget(); renderer.setRenderTarget(flo.mesh.getRenderTarget()); const quad = new THREE.PlaneGeometry(2, 2); quad.deleteAttribute('normal'); const post = new THREE.Scene(); bloom.materials.forEach((m) => post.add(new THREE.Mesh(quad, m)));
    const ready = Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(post, camera)]); renderer.setRenderTarget(was); await ready; quad.dispose(); } // compile for the float buffer the picture is really drawn into
  return { scene, camera, effects: [bloom], toneMapping: THREE.NeutralToneMapping, exposure: 1.0, resize: (w, h) => { st.wide = clamp(w / h / 1.6, 1, 1.75); flo.resize(w, h); // a wider house needs its curtain drawn further
      dustU.uPx.value = h; },
    update(f) {
      const { p, t, dt } = f, a = az(p) + (f.calm ? 0 : f.pointer.x * 0.05), home = smooth(0.735, 0.79, p), turned = smooth(0.3, 1.1, Math.abs(Math.atan2(Math.sin(f.drag.yaw), Math.cos(f.drag.yaw)))), R = dist(p) * (1 + 0.85 * turned * smooth(0.43, 0.5, p) * (1 - smooth(0.6, 0.66, p))) * (f.portrait ? 1 + 0.06 * home + 0.24 * smooth(0.42, 0.5, p) * (1 - smooth(0.6, 0.66, p)) : 1), at = aim(p);
      // camera
      const ph = clamp(f.drag.pitch, -0.6, 0.9) + (f.calm ? 0 : f.pointer.y * -0.03), base = Math.asin((tall(p) - at[1]) / R), e = clamp(base + ph * 0.7, -at[1] / R + 0.05, 1.25);
      camera.position.set(at[0] + R * Math.cos(e) * Math.sin(a), at[1] + R * Math.sin(e), at[2] + R * Math.cos(e) * Math.cos(a)); camera.lookAt(at[0], at[1], at[2]);
      rig.rotation.y = a; scene.environmentRotation.y = a; rig.position.set(at[0], at[1], at[2]);

      // curtain: pure in scroll, with weight added in time
      const slim = f.portrait ? slimL : wideL, oL = slim(p) * st.wide, o = openR(p) * st.wide; if (st.last === null) st.last = o; const dv = clamp((o - st.last) / Math.max(dt, 1 / 240), -160, 160); st.last = o; const steps = 2; for (let i = 0; i < steps; i++) { const h = Math.min(dt, 0.05) / steps; st.vel += (dv * 0.02 - st.sway * 14 - st.vel * 2.1) * h; st.sway += st.vel * h; }
      const c = cur.u; cur.mesh.visible = p < 0.335 || p > 0.872; cur.mesh.renderOrder = -10; c.uOpen.value.set(oL, o); c.uLag.value.set(slim(p - 0.009) * st.wide, openR(p - 0.009) * st.wide); c.uSway.value = f.calm ? 0 : clamp(st.sway, -1.4, 1.4); c.uT.value = t; c.uCalm.value = f.calm ? 0 : 1 + f.low * 1.4; c.uFront.value = front(p);
      const shut = 1 - smooth(2, 16, o), end = smooth(0.88, 0.96, p); c.uSpot.value = shut * Math.max(smooth(0.05, 0.095, p) * (1 - end), end) * 0.95; c.uKeyPow.value = lerp(0.62, 0.95, shut) * (1 - 0.35 * home * (1 - end)); c.uHouse.value = 1;  c.uKey.value.set(-0.8, 0.3, 0.5).normalize();

      // cast
      const spinT = f.calm ? 0 : f.tap, near = smooth(0.43, 0.5, p) * (1 - smooth(0.6, 0.66, p)); if (st.taps < f.taps) st.turns = home > 0.5 || near > 0.12 ? 0 : 2; // up close the bud holds still and the light answers
      const spin = spinT > 0 ? ease.inOut(1 - spinT) * 2 * PI * st.turns + Math.sin(2 * PI * (1 - spinT)) * 0.1 * near : 0, hop = spinT > 0 ? Math.sin(PI * (1 - spinT)) * 2.6 * (1 - home) * (1 - 0.8 * near) : 0;
      place(A, danced(poseA, bowA, p), f, 1 - home, 0); place(B, danced(poseB, bowB, p), f, 1 - home, 1.9); A.rotation.y += spin; B.rotation.y -= spin; A.position.y += hop; B.position.y += hop * 0.8;
      if (spinT > 0 && home > 0.5) { const n = Math.sin(PI * (1 - spinT)) * 9 * home; A.position.y += n; B.position.y += n * 0.85; } // a last little bow out of the wells
      const lv = (st.lv = damp(st.lv, f.level, 5, dt)); if (!f.calm) { A.rotation.z += Math.sin(t * 2.1) * 0.05 * lv * (1 - home); B.rotation.z -= Math.sin(t * 2.1 + 0.6) * 0.05 * lv * (1 - home); }
      cast.rotation.y = f.drag.yaw; const shutUp = lidOpen(p) < 0.004; B.visible = p > 0.3 && !(shutUp && p > 0.9); box.position.y = flo.lift.position.y = rise(p); box.visible = p > 0.631; flo.pit.visible = rise(p) < -0.02; flo.rim.material.uniforms.uOn.value = smooth(0, -5, rise(p)); lid.rotation.x = -lidOpen(p) * (1 + 0.012 * lv); A.visible = p > 0.03 && !(shutUp && p > 0.9); deck.visible = !shutUp;

      // light
      const fo = footOn(p), sw = sweep(p) - Math.sin(2 * PI * (1 - spinT)) * 1.05 * near * Math.sign(sweep(p) || 1) * (spinT > 0 ? 1 : 0), flash = f.tap * f.tap, swell = 1 + 0.16 * lv + 0.35 * flash;
      key.position.set(lerp(-46, -40, home), lerp(70, 112, home), lerp(78, 34, home)); key.intensity = lerp(lerp(1.6, 1.1, fo), 1.75, home) * swell; // at home it rakes down the terraces
      v3.set(Math.sin(sw) * 0.95, -0.72 * Math.cos(sw) - 0.12, 0.56).normalize(); footAt.copy(v3).multiplyScalar(80);
      v3.lerp(fwd.copy(key.position).normalize(), 1 - fo).normalize().applyAxisAngle(fwd.set(0, 1, 0), a); foot.value.set(v3.x, v3.y, v3.z, lerp(lerp(1.05, 0.7, home), 1, fo) * (1 + 0.2 * lv)); // the gold always knows where its light is
      const boxy = smooth(0.625, 0.7, p), rest = 1 - smooth(0.32, 0.38, p); rimL.intensity = lerp(0.8, 1.5, rest);
      if (fo > 0) { rimR.color.copy(FOOT); rimR.intensity = 0.82 * fo; rimR.position.copy(footAt); } else { rimR.color.copy(RIM); rimR.intensity = lerp(0.6, 0.35, rest); rimR.position.copy(rimAt); } scene.environmentIntensity = lerp(lerp(0.98, 0.84, fo), 0.98, home) * (1 + 0.06 * lv);
      const on = smooth(8, 20, o); beamU.uP.value = on * lerp(1, 0.42, near) * lerp(1, 0.8, home) * swell; beamU.uT.value = f.calm ? 0 : t; beamU.uR.value = lerp(17, 44, home) + 2.5 * flash; const mid = lerp(0, 1, near); beamU.uTo.value.set(lerp((A.position.x + (p > 0.36 && p < 0.7 ? B.position.x : A.position.x)) / 2, 0, home) * (1 - mid) + A.position.x * mid, 0, lerp(A.position.z, 0, home)); dustU.uD.value = (1 - 0.5 * home) * (1 + 0.9 * lv); { const s = f.safe || { x: 0, y: 0, w: 1, h: 1 }; dustU.uFree.value.set(s.x * 2 - 1, (s.x + s.w) * 2 - 1, 1 - (s.y + s.h) * 2, 1 - s.y * 2); }
      const F = flo.u; F.uPool.value.set(beamU.uTo.value.x, beamU.uTo.value.z, beamU.uR.value, on * 1.0 * swell); F.uBlobA.value.set(A.position.x + 2, A.position.z - 2, 9, 0.75 * (1 - smooth(14, 40, A.position.y)) * (1 - home)); F.uBlobB.value.set(B.position.x + 2, B.position.z - 2, 9, B.visible ? 0.75 * (1 - smooth(14, 40, B.position.y)) * (1 - home) : 0); F.uCase.value = p > 0.631 ? smooth(-24, 0, rise(p)) : 0; F.uMirror.value = f.portrait ? 0.62 : 0.95; F.uFade.value = f.portrait ? 26 : 46; F.uCap.value = lerp(3, 0.5, boxy);
      { const small = p > 0.655; if (small !== st.small) { st.small = small; for (const g of [A, B]) g.traverse((o) => { if (o.name === 'close') o.visible = !small; if (o.name === 'far') o.visible = small; }); } }
      { const hid = p > 0.8 && spinT <= 0; if (hid !== st.hid) { st.hid = hid; for (const g of [A, B]) g.traverse((o) => { if (o.name === 'tip' || o.name === 'nickel') o.visible = !hid; }); } } // seated, the tips are deep in their wells
      { const b = smooth(-0.1, 0.35, Math.cos(a)); scene.background.setRGB(0.004 + 0.05 * b, 0.0012 + 0.0014 * b, 0.0014 + 0.004 * b); } hal.u.uLamp.value = (1 + 0.3 * lv) * (0.9 + 0.1 * Math.sin(f.calm ? 0 : t * 0.5)); hal.u.uSoft.value = lerp(0.16, 1, near); hal.u.uGlow.value = lerp(1, 0.8, home);

      while (st.taps < f.taps) { st.taps++; if (near < 0.12) ros.throwOne(t, Math.round(a / PI) * PI, o < 12); } ros.update(t, smooth(0.57, 0.596, p), f.calm, f.drag.yaw, smooth(0, -10, rise(p)));
    },
    dispose() { model.root.traverse((o) => { o.geometry?.dispose(); }); for (const k in model.mats) model.mats[k].dispose(); flo.mesh.getRenderTarget().dispose(); } };
}
