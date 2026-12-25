// The end of the visit: keepsakes from the worlds lie beside the pairs, the lid comes down, and a thread of honey writes the name on it.
// Loaded only when somebody comes near the end. All measures in millimetres, in the space of the jewel case.
import * as kit from '../lib/kit.js';
const { THREE, clamp, lerp, damp, smooth, ease } = kit;
const pause = (ms = 40) => new Promise((r) => setTimeout(r, ms)); // it is made while the opera is still being watched: a little at a time

// ───────── keepsakes
const shades = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
/** Three beads of the metal sea, resting as quicksilver does: nearly round, a little flat. */
function beads() {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: '#f1ecec', metalness: 1, roughness: 0.04, envMapIntensity: 1.25 }), pts = []; for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + (i / 40) * Math.PI, y = Math.sin(a), r = Math.cos(a); pts.push(new THREE.Vector2(Math.max(r, 0) ** 0.86, (y < 0 ? y * 0.62 : y * 0.78) + 0.62)); }
  const geo = new THREE.LatheGeometry(pts, 48); for (const [x, z, s] of [[-0.6, 0.6, 5.0], [5.2, -3.4, 2.5], [4.9, 2.9, 1.5]]) { const o = new THREE.Mesh(geo, m); o.position.set(x, 0, z); o.scale.setScalar(s); g.add(o); } return shades(g);
}
/** A thin slice of the listening tree, blue between its rings. */
function slice() {
  const m = kit.patch(new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 0.9 }), { uniforms: { uGlow: { value: 0 } }, head: kit.NOISE + 'uniform float uGlow;',
    vertex: 'float wa = atan(position.z, position.x); transformed.xz *= 1. + .035 * sin(wa * 3. + .8) + .02 * sin(wa * 5. + 2.);',
    color: `vec2 q = vLocal.xz + vec2(.7, -.4); float a = atan(q.y, q.x), r = length(q) * (1. + .05 * sin(3. * a + .8) + .03 * sin(5. * a + 2.4)) + .10 * snoise(vLocal * .55); float u = r * 1.05, id = floor(u), f = fract(u), t = hash11(id + 3.), aa = min(fwidth(u) * 1.3, .3);
      float blue = smoothstep(.10 - aa, .10 + aa, f) * smoothstep(.52 + .2 * t + aa, .52 + .2 * t - aa, f), fib = .5 + .5 * snoise(vec3(a * 7., r * 2.2, 3.));
      vec3 c = mix(vec3(.36, .275, .195) * (.72 + .5 * fib), mix(vec3(.012, .045, .20), vec3(.03, .13, .46), fib), blue); c = mix(c, vec3(.012, .012, .018), smoothstep(.06 + aa, .0, f) * .7);
      float bark = smoothstep(6.45, 6.65, length(vLocal.xz)); c = mix(c, vec3(.075, .046, .030) * (.7 + .8 * fib), bark); diffuseColor.rgb = c;`,
    emissive: 'totalEmissiveRadiance += vec3(1., .52, .18) * exp(-pow((r - uGlow * 7.5) / .28, 2.)) * smoothstep(0., .1, uGlow) * smoothstep(1., .6, uGlow) * .55;' });
  const e = 0.35, p = [[0, 0], [6.9 - e, 0], [6.9, e], [6.9, 2.2 - e], [6.9 - e, 2.2], [0, 2.2]].map(([x, y]) => new THREE.Vector2(x, y)), o = new THREE.Mesh(new THREE.LatheGeometry(p, 72), m), g = new THREE.Group(); o.rotation.set(0.05, 0.5, 0.03); o.position.y = 0.3; g.add(o); g.userData.glow = m.userData.uniforms.uGlow; return shades(g);
}
/** The rose that was thrown, without its stem, and one petal it lost. */
async function rose() {
  const { flower } = await import('../worlds/devialet-gemini/rose.js'), g = new THREE.Group(), m = kit.patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), { color: 'diffuseColor.rgb *= vec3(1.25, 1.5, 1.5);', final: 'float ra = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); gl_FragColor.rgb += diffuseColor.rgb * pow(ra, 2.4) * .5;' });
  const o = new THREE.Mesh(flower(kit, 300), m); o.scale.set(0.98, 0.8, 0.98); o.rotation.set(0.32, 0.4, 0.08); o.position.set(-0.8, 1.5, 0); g.add(o);
  const pg = new THREE.PlaneGeometry(1, 1, 8, 8).rotateX(-Math.PI / 2), P = pg.attributes.position, col = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * 2, z = P.getZ(i) * 2, w = Math.sqrt(Math.max(0, 1 - z * z * 0.96)) * (1 - 0.18 * z); P.setXYZ(i, x * w * 2.5, 0.25 + 0.5 * x * x * w + 0.55 * z * z, z * 2.6); col.push(0.36, 0.012, 0.022); } pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); pg.computeVertexNormals();
  const petal = new THREE.Mesh(pg, m); petal.position.set(-6.4, 0, 4.4); petal.rotation.y = -0.7; g.add(petal); return shades(g);
}
const KEEP = { 'beo-grace': beads, 'noble-prestige': slice, 'devialet-gemini': rose };

// ───────── the name, in honey
const TW = 512, TH = 256; // the size of the drawing the name is measured in; everything about the letters is in its texels
/**
 * The hand: where the thread goes, laid by eye through the middle of every stroke of "Meli", in the order it is written.
 * lay: [x, y, how far the stroke may swell to each side]; the numbers after `on` say which of two layers a stroke lies in (from which point on), so that crossing strokes never share one.
 * Between strokes the thread slides back over honey already laid, or, where `hop` is set, thins and is carried across.
 */
const HAND = [
  { on: 0, lay: [[71, 187.5, 3], [92, 187, 6], [116, 187.5, 3]] }, // M: the foot of the thin stem, the stem, and the little flag at its top
  { on: 1, lay: [[92, 185, 7], [92, 176, 5.5], [92, 162, 3.6], [92, 145, 3], [92, 92, 3], [91.5, 78, 3.5], [87.5, 70.5, 3.5], [76, 68.6, 3]] },
  { on: 0, turn: 6, lay: [[96, 69, 6], [108, 72, 17], [114.5, 82, 17], [130, 116, 15.6], [145, 150, 15.6], [150, 167, 17], [146, 179, 12], [136, 184.6, 5], [127.5, 181.5, 3], [124.6, 173, 3], [127, 164, 3], [130.5, 158, 3]] }, // the broad diagonal and its loop
  { on: 1, lay: [[150.5, 126.5, 3], [158, 114, 3], [170, 93.5, 3], [180.5, 75.5, 3], [187, 69.5, 3], [200, 68.6, 3], [227, 68.6, 3]] },
  { on: 0, lay: [[199.5, 71, 18], [199.5, 110, 18], [199.5, 150, 18], [199.5, 185, 18]] },
  { on: 1, lay: [[199, 187.4, 3], [172.5, 187.4, 3]] }, { on: 1, lay: [[200, 187.4, 3], [227, 187.4, 3]] },
  { hop: 1, on: 0, turn: 6, lay: [[277, 154, 2.4], [285, 154, 2.6], [296, 149.5, 9], [304.5, 140, 16], [307, 128, 19], [302, 115, 13], [293, 107.8, 6], [283, 106.2, 3], [273.5, 108.6, 6], [262, 118.5, 14], [256, 132, 19], [254.6, 149, 20], [257.5, 166, 19], [265, 180, 12], [277, 188, 6], [291, 190, 3.5], [305, 185.6, 3], [315.5, 175, 3], [321.6, 162.5, 3]] }, // e, in one go
  { hop: 1, on: 0, lay: [[330, 68.7, 3], [343, 68.4, 4], [353, 70, 12], [357.4, 79, 17.5], [357.8, 110, 17.5], [357.8, 150, 17.5], [357.8, 185, 17.5]] }, // l
  { on: 1, lay: [[357, 187.4, 3], [331.5, 187.4, 3]] }, { on: 1, lay: [[358.5, 187.4, 3], [384.5, 187.4, 3]] },
  { hop: 1, on: 0, lay: [[388.5, 109.3, 3], [401, 109, 4], [411, 111, 12], [416, 120, 17.5], [416.6, 145, 17.5], [416.6, 185, 17.5]] }, // i
  { on: 1, lay: [[416, 187.4, 3], [390, 187.4, 3]] }, { on: 1, lay: [[417.5, 187.4, 3], [443, 187.4, 3]] },
  { hop: 1, on: 1, dwell: 70, lay: [[416.8, 80.6, 17.5], [416.8, 80.5, 17.5]] }, // and its dot
];
const SWELL = 42, SLOW = 58; // honey is laid as a narrow bead, and has spread by half of SWELL to each side after SLOW steps of the pen
/** The pen's whole way, a step at a time: { x, y, t, lift }, and the pieces that leave honey, for each layer. Time is counted in steps: one texel of a thin stroke, at full pace. */
function route() {
  const way = [], laid = [[], []]; let t = 0, last = null;
  const go = (P, on, turn, pace) => { let len = 0; const at = P.map((p, i) => (len += i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0)); // slow at both ends of a stroke, and a little slower where it is broad
    const v = (i) => pace * (0.4 + 0.6 * smooth(-2, 13, Math.min(at[i], len - at[i]))) / (1 + 0.3 * Math.min(1, P[i][2] / 20));
    P.forEach((p, i) => { const was = t; if (i) t += (at[i] - at[i - 1]) * 2 / (v(i) + v(i - 1)); way.push({ x: p[0], y: p[1], t, lift: 0 }); if (i && on >= 0) laid[p[3] >= turn ? 1 - on : on].push([P[i - 1][0], P[i - 1][1], p[0], p[1], was, t, P[i - 1][2], p[2]]); }); };
  for (const { on, turn = 99, hop, dwell, lay } of HAND) {
    const c = new THREE.CatmullRomCurve3(lay.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), P = [], n = lay.length - 1, o = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { const m = i < n ? Math.max(1, Math.round(Math.hypot(lay[i + 1][0] - lay[i][0], lay[i + 1][1] - lay[i][1]) / 2.5)) : 1; for (let k = 0; k < m; k++) { c.getPoint((i + k / m) / n, o); P.push([o.x, o.y, i < n ? lerp(lay[i][2], lay[i + 1][2], k / m) : lay[i][2], i + (k ? 1 : 0)]); } }
    if (last) { const [a, b] = last, [x, y] = P[0], d = Math.hypot(x - a, y - b); if (hop) { const T = 20 + d * 0.42; for (let k = 1; k < 24; k++) { const e = k / 24, s = e * e * (3 - 2 * e); way.push({ x: lerp(a, x, s), y: lerp(b, y, s), t: t + T * e, lift: Math.sin(Math.PI * e) ** 0.8 }); } t += T; } else if (d > 3) { const m = Math.ceil(d / 2.5); go(Array.from({ length: m + 1 }, (_, k) => [lerp(a, x, k / m), lerp(b, y, k / m), 0]), -1, 99, 2); } }
    go(P, on, turn, 1); if (dwell) way.push({ x: P[P.length - 1][0], y: P[P.length - 1][1], t: (t += dwell), lift: 0 }); last = P[P.length - 1];
  }
  const X = way.reduce((s, p) => s + p.x, 0) / way.length, Y = way.reduce((s, p) => s + p.t, 0) / way.length, k = way.reduce((s, p) => s + (p.x - X) * (p.t - Y), 0) / way.reduce((s, p) => s + (p.x - X) ** 2, 0);
  return { way, laid, end: t, even: [k, Y - k * X] }; // even: roughly, the time at each x. Only what differs from it is stored: small numbers, so that they stay exact in 16 bits
}
/** Two maps of the letters. t: how far each point lies inside them (outside: negative), in texels, softened. arrive: for each of the two layers, when the pen passes the nearest place on its way, and how far that is. */
async function lettering(text) {
  const font = '900 176px "Elsie Swash Caps"'; try { await Promise.race([document.fonts.load(font, text), new Promise((r) => setTimeout(r, 3000))]); } catch {}
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d', { willReadFrequently: true }); g.font = font + ', "Elsie", Georgia, serif'; const m = g.measureText(text), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(1, (TW - 40) / w, (TH - 40) / h);
  g.setTransform(k, 0, 0, k, TW / 2, TH / 2); g.fillText(text, m.actualBoundingBoxLeft - w / 2, m.actualBoundingBoxAscent - h / 2);
  const px = g.getImageData(0, 0, TW, TH).data, on = (i) => px[i * 4 + 3] / 255, INF = 1e9;
  const edt = (f) => { // squared distance to the nearest zero, rows then columns (Felzenszwalb and Huttenlocher)
    const run = (n, get, set) => { const v = new Int32Array(n), z = new Float64Array(n + 1), a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = get(i); let k = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (a[q] + q * q - a[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + a[v[k]]); } };
    for (let y = 0; y < TH; y++) run(TW, (i) => f[y * TW + i], (i, x) => (f[y * TW + i] = x)); for (let x = 0; x < TW; x++) run(TH, (i) => f[i * TW + x], (i, y) => (f[i * TW + x] = y)); return f; };
  const inn = new Float64Array(TW * TH), out = new Float64Array(TW * TH); for (let i = 0; i < TW * TH; i++) { const a = on(i); inn[i] = a <= 0 ? 0 : a >= 1 ? 1e6 : Math.max(0, a - 0.5) ** 2; out[i] = a >= 1 ? 0 : a <= 0 ? 1e6 : Math.max(0, 0.5 - a) ** 2; } edt(inn); await pause(); edt(out); await pause();
  let d = Float32Array.from(inn, (v, i) => Math.sqrt(v) - Math.sqrt(out[i])); for (let n = 0; n < 2; n++) { const e = d.slice(); for (let y = 1; y < TH - 1; y++) for (let x = 1; x < TW - 1; x++) { const i = y * TW + x; e[i] = (d[i] * 4 + (d[i - 1] + d[i + 1] + d[i - TW] + d[i + TW]) * 2 + d[i - TW - 1] + d[i - TW + 1] + d[i + TW - 1] + d[i + TW + 1]) / 16; } d = e; }
  const F = THREE.DataUtils.toHalfFloat, tex = (a, w, h, f) => { const t = new THREE.DataTexture(a, w, h, f, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const half = new Uint16Array(TW * TH); for (let i = 0; i < TW * TH; i++) half[i] = F(d[i]); await pause();
  // when the honey arrives: for each point the nearest stroke, a few milliseconds of work at a time
  const R = route(), a = new Uint16Array(TW * TH * 4).fill(F(9000)), N = 11; let laid; const near = (Y) => R.laid.map((l) => Float32Array.from(l.filter((p) => Math.abs(p[1] - Y - 4) < 34).flatMap(([x, y, X, Y, t, T, w, W]) => [x, y, X - x, Y - y, t, T - t, w * 0.75 + 1, (W - w) * 0.75, 45 / w ** 1.8, 45 / W ** 1.8 - 45 / w ** 1.8, 1 / ((X - x) ** 2 + (Y - y) ** 2 + 1e-6)]))); await pause(16); let since = performance.now();
  for (let y = 0; y < TH; y++) { if (performance.now() - since > 6) { await pause(8); since = performance.now(); } if (y % 8 === 0) laid = near(y);
    for (let x = 0; x < TW; x++) { if (d[y * TW + x] < -6) continue; const X = x + 0.5, Y = y + 0.5, dot = X > 398 && Y < 101 /* the dot is filled by nothing but its own drop */, mid = R.even[0] * X + R.even[1];
      for (let l = 0; l < 2; l++) { const S = laid[l]; let s = 9000, far = 99; for (let i = 0; i < S.length; i += N) { const px = X - S[i], py = Y - S[i + 1]; if (px > 30 || px < -30 || py > 30 || py < -30 || (S[i] > 398 && S[i + 1] < 101) !== dot) continue;
          const ux = S[i + 2], uy = S[i + 3]; let k = (px * ux + py * uy) * S[i + 10]; k = k < 0 ? 0 : k > 1 ? 1 : k; const dx = px - ux * k, dy = py - uy * k, dist = Math.sqrt(dx * dx + dy * dy); if (dist >= far) continue;
          const over = Math.max(0, dist - S[i + 6] - S[i + 7] * k), D = dist + (S[i + 8] + S[i + 9] * k) * over * over /* past its own width a stroke hardly spreads */; if (D < far) { far = D; s = S[i + 4] + S[i + 5] * k; } }
        const i = (y * TW + x) * 4 + l * 2; a[i] = F(s - mid); a[i + 1] = F(far); } } }
  return { map: tex(half, TW, TH, THREE.RedFormat), arrive: tex(a, TW, TH, THREE.RGBAFormat), ...R };
}

/** The falling thread. The mesh is a unit tube; its shape is made here, so that it stays fine near its end. uFrom..uTo: the heights it spans; uK: its size; uThin: how much of it is left; uLand: 1 when it stands on the lid. */
const THREAD = `uniform float uFrom, uTo, uK, uThin, uLand, uRest, uT; uniform vec2 uLean; varying float vH;
  float thick(float h) { float a = max(h - uFrom, 0.) / uK, r = uThin * mix(.36, 1.05, pow(clamp(h / 420., 0., 1.), .6));
    float hang = (1. - uLand) * (1. - uRest), b = .41 * mix(.55, 1., uThin); // in the air it ends in a long hanging drop
    r = mix(r, a < b ? sqrt(max(b * b - (b - a) * (b - a), 0.)) : max(r, mix(r, b, exp(-pow((a - b) / (7. * b), 2.)))), hang);
    r += uLand * uThin * .42 * exp(-a / 1.3); // it widens softly into the honey it lands in
    r *= 1. + .05 * sin(h * .16 + uT * 2.2) * smoothstep(4., 30., h);
    if (uRest > 0.) r *= sqrt(max(1. - pow(a * uK / max(uTo - uFrom, .001), 1.6), 0.)); // the last of it, sinking
    return r * uK; }
  vec2 drift(float h) { float s = smoothstep(0., 70., h); return uLean * (1. - exp(-h / 45.)) + s * vec2(.8 * sin(h * .021 - uT * .9) + .25 * sin(h * .05 - uT * 1.9), .6 * sin(h * .026 - uT * .8 + 2.)); }`;
const FALL = 'float hv = uFrom + (uTo - uFrom) * pow(position.y, uRest > .5 ? 1. : 2.6), rv = thick(hv); vec2 dv = drift(hv); transformed = vec3(position.x * rv + dv.x, hv, position.z * rv + dv.y); vH = hv;';
const strand = (uT) => {
  const V = { uFrom: { value: 0 }, uTo: { value: 460 }, uK: { value: 1 }, uThin: { value: 1 }, uLand: { value: 0 }, uRest: { value: 0 }, uLean: { value: new THREE.Vector2() }, uT };
  const m = kit.patch(new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true }), { uniforms: V, head: THREAD,
    vertex: FALL + ' vNormal = normalize(normalMatrix * normalize(vec3(position.x, (thick(hv - .04) - thick(hv + .04)) / .08, position.z)));',
    // clear and golden through the middle, deep amber at the edges; its foot melts into the honey below
    color: '{ float c_ = abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb = mix(vec3(.60, .22, .015), vec3(.97, .62, .18), smoothstep(.1, .85, c_)); diffuseColor.a = mix(.98, .84, smoothstep(.3, 1., c_)) * mix(1., smoothstep(0., .9 * uK, vH - uFrom), uLand); }', emissive: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.34, .26, .16);' });
  const o = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 150, true).translate(0, 0.5, 0), m); o.customDepthMaterial = kit.patch(new THREE.MeshDepthMaterial({ side: THREE.BackSide }), { uniforms: V, head: THREAD, vertex: FALL }); o.frustumCulled = false; o.castShadow = true; o.visible = false; o.renderOrder = 3; return { o, V };
};

export async function evening({ box, lid, stage, cam, scene, slugs, look }) {
  const kept = new Map(), all = new THREE.Group(), letters = lettering('Meli'); /* meanwhile */ box.add(all);
  for (const s of slugs) if (KEEP[s]) { const g = await KEEP[s](); g.visible = false; all.add(g); kept.set(s, { g, k: 0 }); await pause(); }
  const { map, arrive, way, end, even } = await letters, U = { uMap: { value: map }, uArrive: { value: arrive }, uPen: { value: -99 }, uEven: { value: new THREE.Vector2(...even) }, uFoot: { value: new THREE.Vector4() }, uMound: { value: 0 }, uFat: { value: 0 }, uAll: { value: 0 }, uMm: { value: 0.18 }, uSun: { value: new THREE.Vector3(-0.8, 0.45, 0.3).normalize() } }, clock = { value: 0 };

  const honey = kit.patch(new THREE.MeshPhysicalMaterial({ roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, envMapIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }), {
    uniforms: U, head: `uniform sampler2D uMap, uArrive; uniform float uPen, uAll, uMm, uFat, uMound; uniform vec3 uSun; uniform vec4 uFoot; uniform vec2 uEven; float hnOld; float hnH, hnD, hnIn, hnW;
      const vec2 SIZE = vec2(${TW}., ${TH}.);
      float swell(float t) { t = max(t, 0.) / ${SLOW}.; return 1.8 + uFat + ${SWELL}. * t / (1. + t); } // how far honey has spread to each side, so long after the pen went by
      float bead(vec2 a) { float t = a.x; return swell(t) - length(vec2(a.y, 1.5 * max(-t, 0.))); }
      /** How deep inside the honey a point lies, in texels, at this moment; w: how wide the honey is there. */
      float pour(vec2 uv, out float w) { float d = textureLod(uMap, uv, 0.).r + uFat; w = 99.; if (uAll >= 1.) return d;
        vec4 a = textureLod(uArrive, uv, 0.); vec2 at = uv * SIZE; a.xz = uPen - a.xz - uEven.x * at.x - uEven.y; hnOld = swell(max(a.x, a.z));
        float p = bead(a.xy), q = bead(a.zw), h = clamp(.5 + (p - q) / 6., 0., 1.), l = mix(q, p, h) + 3. * h * (1. - h); w = max(1.8 + uFat, max(swell(a.x) * smoothstep(-2., 3., p), swell(a.z) * smoothstep(-2., 3., q)));
        float c = clamp(.35 * w, 1., 8.); h = clamp(.5 + (d - l) / (2. * c), 0., 1.); l = mix(d, l, h) - c * h * (1. - h); // it stays inside the letter
        vec2 v = at - uFoot.xy, b = uFoot.zw - uFoot.xy; float e = clamp(dot(v, b) / (dot(b, b) + .01), 0., 1.), f = uMound * (1. - .5 * e) - length(v - b * e); h = clamp(.5 + (l - f) / 4., 0., 1.); l = mix(f, l, h) + 2. * h * (1. - h); // the soft mound under the thread
        return mix(l, d, uAll); }`,
    color: `{ vec2 uv = vLocal.xz / uMm / SIZE + .5; float k = uMm / .18, w0, w1; hnD = pour(uv, w0) * uMm; float aa = clamp(fwidth(hnD), .02, 1.5 * length(fwidth(vLocal.xz))); hnW = min(4.6 * k, w0 * uMm); // a fresh bead is round and narrow; it settles into the letter's own shape
      float s = clamp(hnD / hnW, 0., 1.); hnH = 2.5 * k * sqrt(hnW / (4.6 * k)) * sqrt(max(1. - (1. - s) * (1. - s), 0.)); hnIn = smoothstep(-aa * .5, aa * .5, hnD);
      float ds = pour(uv + uSun.xz * 1.9 * k / uMm / SIZE, w1) * uMm - .28, sh = smoothstep(-1.1 * k, 1.5 * k, ds) * mix(smoothstep(3., 26., hnOld), 1., uAll); // the golden shadow it throws on the lid, as it rises
      diffuseColor.a = max(hnIn, sh * .62); if (diffuseColor.a < .01) discard;
      diffuseColor.rgb = mix(vec3(.80, .46, .20), mix(vec3(.95, .60, .16), vec3(.40, .115, .006), smoothstep(.15 * k, 2.3 * k, hnH)), hnIn); }`,
    normal: `{ float k = uMm / .18, st = 1.2 + 2. * smoothstep(.5, 2., hnW / k) - smoothstep(3., 4.6, hnW / k), w_; vec2 T = st / SIZE, u = vLocal.xz / uMm / SIZE + .5; vec2 g = vec2(0.); for (int i = 0; i < 4; i++) { vec2 e = i == 0 ? vec2(1., 0.) : i == 1 ? vec2(-1., 0.) : i == 2 ? vec2(0., 1.) : vec2(0., -1.); g += e * pour(u + e * T, w_); } g /= 2. * st; g /= max(1., length(g)); // the slope, measured in the maps themselves: smooth at any size
      float s = clamp(hnD / hnW, 0.06, 1.), rise = min(2.5 / 4.6 * sqrt(4.6 * k / hnW) * (1. - s) / sqrt(max(1. - (1. - s) * (1. - s), .01)), mix(.7, 1.6, smoothstep(1.2, 4.4, hnW / k))); normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x * rise, 1., -g.y * rise)), 0.)).xyz); nonPerturbedNormal = normal; }`,
    emissive: '{ vec3 wN = inverseTransformDirection(normal, viewMatrix); float thru = clamp(-dot(normalize(wN.xz + 1e-4), normalize(uSun.xz)), 0., 1.) * smoothstep(.0, .5, length(wN.xz)); totalEmissiveRadiance += hnIn * vec3(1., .47, .07) * (.07 + .62 * thru); }', // light gathers on the side it leaves by
    final: `{ vec3 Vw = normalize(cameraPosition - vWorld), Rw = reflect(-Vw, inverseTransformDirection(normal, viewMatrix)); // a tall window of sky, bent by every curve
      vec2 g = vec2(dot(Rw, normalize(vec3(.8, .0, .6))), dot(Rw, normalize(vec3(-.45, .55, .70)))); float win = smoothstep(.74, .80, g.y) * (1. - .75 * smoothstep(.0, .02, .015 - abs(g.x + .02))); vec3 sunR = normalize(uSun + vec3(0., .55, 0.)); gl_FragColor.rgb += hnIn * (vec3(1., .93, .80) * win * .30 + vec3(1., .95, .85) * smoothstep(.965, .985, dot(Rw, sunR)) * .9);
      if (hnIn < .999) gl_FragColor.rgb = mix(diffuseColor.rgb, gl_FragColor.rgb, hnIn); }`,
  });
  const name = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH).rotateX(-Math.PI / 2), honey); name.visible = false; name.receiveShadow = false; /* light passes through it */ name.renderOrder = 2; lid.add(name); let mm = 0;
  const thread = strand(clock), rest = strand(clock); rest.V.uRest.value = 1; box.add(thread.o, rest.o); // the thread, and what is left of it once it has let go
  // shaders are built off to the side, so that nothing stutters when they are first seen
  const hidden = [...[...kept.values()].map((k) => k.g), thread.o, new THREE.Mesh(thread.o.geometry, thread.o.customDepthMaterial) /* its shadow */, name]; // in the order they are seen
  for (const o of hidden) { await pause(); const one = new THREE.Group(); one.add(Object.assign(o.clone(), { visible: true })); stage.apply(look); await stage.compile(one, cam, scene); }

  /** Where the pen is at time t. */
  const pen = (t, o) => { let a = 0, b = way.length - 1; while (b - a > 1) { const m = (a + b) >> 1; way[m].t <= t ? (a = m) : (b = m); } const A = way[a], B = way[b], k = clamp((t - A.t) / (B.t - A.t || 1), 0, 1); o.x = lerp(A.x, B.x, k); o.y = lerp(A.y, B.y, k); o.lift = lerp(A.lift, B.lift, k); return o; };
  const at = {}, was = {}, soon = {}, START = 0.695, STOP = 0.94, GONE = 0.985; let s = -1; // s: q as the honey follows it, a moment behind, so that a turn of the wheel is a movement and not a jump
  return {
    hide() { all.visible = name.visible = thread.o.visible = rest.o.visible = false; s = -1; },
    /** q: 0..1 through the ending. cells: where each pair lies. seen: which worlds were visited. rise: 1 while the case is open, less as the lid comes near. */
    update({ q, t, dt, cells, seen, rise, W, D, calm }) {
      all.visible = true; clock.value = calm ? 0 : t; const want = clamp(Math.min((W + 8) * (W < D ? 0.55 : 0.5) / 374 /* how wide the word is drawn */, (Math.min(D, 90) + 8) * 0.92 / TH), 0.05, 0.3); if (want !== mm) { mm = want; name.scale.set(1, 1, 1); name.geometry.dispose(); name.geometry = new THREE.PlaneGeometry(TW * mm, TH * mm).rotateX(-Math.PI / 2); U.uMm.value = mm; U.uFat.value = 0.28 / mm; /* honey stands a little wider than the letters were drawn */ }
      cells.forEach((c, i) => { const K = kept.get(c.slug); if (!K) return; const on = seen.has(c.slug) && q > 0.012 + i * 0.02; K.k = calm ? +on : damp(K.k, +on, on ? 3.2 : 6, dt); K.g.visible = K.k > 0.02 && rise > 0.05; if (!K.g.visible) return;
        const e = K.k; K.g.position.set(c.g.position.x + 27.6, 18.75 + (1 - e) ** 2 * 26, c.g.position.z + 27.2); K.g.scale.setScalar(lerp(0.7, 1, e) * lerp(0.75, 1, rise)); K.g.rotation.y = (1 - e) * 2.4 + i * 0.3; if (K.g.userData.glow) K.g.userData.glow.value = calm ? 0 : (t * 0.22) % 1.6; });
      // honey: it reaches down, writes, and lets go
      s = calm || s < 0 || q < 0.65 || Math.abs(q - s) > 0.2 ? q : Math.abs(q - s) < 1e-5 ? q : damp(s, q, 7, dt);
      const T = Math.max(0, s - START) / (STOP - START) * end, top = lid.userData.top ?? 14.4, k = Math.min(1.1, (mm / 0.27) ** 0.45); // top: the lid's upper face
      pen(T, at); pen(T - 13, was); pen(T + 22, soon); const fall = smooth(0.65, START, s), neck = smooth(STOP - 0.004, STOP + 0.016, s), sink = smooth(STOP + 0.012, STOP + 0.03, s), up = clamp((s - STOP - 0.014) / (GONE - STOP - 0.014), 0, 1) ** 1.6, down = smooth(0.2, 0, at.lift) * smooth(0.97, 1, fall);
      name.position.y = top + 0.07; name.visible = s > START - 0.002; U.uPen.value = T <= 0 ? -999 : T; U.uAll.value = smooth(GONE - 0.02, GONE - 0.002, s); { const a = smooth(0.3, 0, Math.max(at.lift, was.lift)); U.uFoot.value.set(at.x, at.y, lerp(at.x, was.x, a), lerp(at.y, was.y, a)); } U.uMound.value = lerp(-12, 2.5 + U.uFat.value, down * (1 - sink));
      const x = (at.x - TW / 2) * mm, z = (at.y - TH / 2) * mm, y = lid.position.y + top + 0.1, gap = 8 * k, V = thread.V, Z = rest.V;
      for (const v of [V, Z]) { v.uK.value = k; v.uLean.value.set(soon.x - was.x, soon.y - was.y).multiplyScalar(mm * 0.3); }
      thread.o.visible = s > 0.65 && up < 1; thread.o.position.set(x, y, z); V.uThin.value = (1 - 0.3 * at.lift) * (1 - 0.62 * neck); V.uLand.value = sink > 0 ? 0 : down; V.uFrom.value = sink > 0 ? gap + up * 330 : lerp(330, 0, fall) + at.lift * 2 * k; V.uTo.value = 470;
      rest.o.visible = sink > 0 && sink < 1; rest.o.position.set(x, y, z); Z.uThin.value = lerp(0.45, 1.7, sink); Z.uLand.value = 1; Z.uTo.value = gap * (1 - sink);
    },
  };
}
