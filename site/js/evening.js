// The end of the visit: keepsakes from the worlds lie beside the pairs, the lid comes down, and a thread of honey writes the name on it.
// Loaded only when somebody comes near the end. All measures in millimetres, in the space of the jewel case.
import * as kit from '../lib/kit.js';
const { THREE, clamp, lerp, damp, smooth, ease } = kit;
const pause = () => new Promise((r) => setTimeout(r, 40)); // it is made while the opera is still being watched: a little at a time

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
const CLEAR = `{ float c_ = abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb = mix(vec3(.42, .13, .006), vec3(.93, .56, .13), smoothstep(.15, .95, c_)); }`, GLOW = 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.34, .26, .16);'; // clear and golden through the middle, deep amber at the edges
const TW = 512, TH = 256;
/** How far each point lies inside the letters (outside: negative), in texels, softened; and the middle height of the ink in every column, for the pen. */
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
  const pen = new Float32Array(TW).fill(-1); let from = TW, to = 0; for (let x = 0; x < TW; x++) { let s = 0, n = 0; for (let y = 0; y < TH; y++) { const a = on(y * TW + x); s += a * y; n += a; } if (n > 2) { pen[x] = s / n; from = Math.min(from, x); to = Math.max(to, x); } }
  let last = TH / 2; for (let x = 0; x < TW; x++) last = pen[x] = pen[x] < 0 ? last : pen[x]; for (let n = 0; n < 30; n++) for (let x = 1; x < TW - 1; x++) pen[x] = (pen[x - 1] + pen[x] * 2 + pen[x + 1]) / 4;
  const half = new Uint16Array(TW * TH); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) half[y * TW + x] = THREE.DataUtils.toHalfFloat(d[y * TW + x]);
  const t = new THREE.DataTexture(half, TW, TH, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, pen, from, to };
}

export async function evening({ box, lid, stage, cam, scene, slugs, look }) {
  const kept = new Map(), all = new THREE.Group(); box.add(all);
  for (const s of slugs) if (KEEP[s]) { const g = await KEEP[s](); g.visible = false; all.add(g); kept.set(s, { g, k: 0 }); await pause(); }
  const { t: map, pen, from, to } = await lettering('Meli'), U = { uMap: { value: map }, uPen: { value: -99 }, uMm: { value: 0.18 }, uSun: { value: new THREE.Vector3(-0.8, 0.45, 0.3).normalize() }, uT: { value: 0 } };
  const honey = kit.patch(new THREE.MeshPhysicalMaterial({ roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, envMapIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }), {
    uniforms: U, head: 'uniform sampler2D uMap; uniform float uPen, uMm, uT; uniform vec3 uSun; float hnH, hnD, hnIn;',
    color: `{ vec2 q = vLocal.xz / uMm; vec2 uv = vec2(q.x / ${TW}. + .5, q.y / ${TH}. + .5); float d = texture2D(uMap, uv).r * uMm, back = uPen - vLocal.x + 1.3 * sin(vLocal.z * .55 + 1.) , full = smoothstep(-.5, 15., back); // it wells up behind the thread
      hnD = min(d - mix(3.2, -.28, sqrt(full)), back * .6); float aa = max(fwidth(hnD), .02), k = uMm / .18, s = clamp(hnD / (4.6 * k), 0., 1.); hnH = 2.5 * k * sqrt(max(1. - (1. - s) * (1. - s), 0.)) * (.35 + .65 * full); hnIn = smoothstep(-aa * .5, aa * .5, hnD);
      float ds = texture2D(uMap, uv + uSun.xz * vec2(1.9, 1.9) * k / uMm / vec2(${TW}., ${TH}.)).r * uMm - mix(3.2, 0., sqrt(full)), sh = step(0., back) * smoothstep(-1.1 * k, 1.5 * k, ds) * full; // the golden shadow it throws on the lid
      diffuseColor.a = max(hnIn, sh * .62); if (diffuseColor.a < .01) discard;
      diffuseColor.rgb = mix(vec3(.80, .46, .20), mix(vec3(.95, .60, .16), vec3(.40, .115, .006), smoothstep(.15 * k, 2.3 * k, hnH)), hnIn); }`,
    normal: `{ vec2 T = 2.2 / vec2(${TW}., ${TH}.), u = vLocal.xz / uMm / vec2(${TW}., ${TH}.) + .5; vec2 g = vec2(texture2D(uMap, u + vec2(T.x, 0.)).r - texture2D(uMap, u - vec2(T.x, 0.)).r, texture2D(uMap, u + vec2(0., T.y)).r - texture2D(uMap, u - vec2(0., T.y)).r) / 4.4; // the slope, measured in the map itself: smooth at any size
      float k = uMm / .18, s = clamp(hnD / (4.6 * k), 0.06, 1.), rise = 2.5 / 4.6 * (1. - s) / sqrt(max(1. - (1. - s) * (1. - s), .01)); normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x * rise, 1., -g.y * rise)), 0.)).xyz); nonPerturbedNormal = normal; }`,
    emissive: '{ vec3 wN = inverseTransformDirection(normal, viewMatrix); float thru = clamp(-dot(normalize(wN.xz + 1e-4), normalize(uSun.xz)), 0., 1.) * smoothstep(.0, .5, length(wN.xz)); totalEmissiveRadiance += hnIn * vec3(1., .47, .07) * (.07 + .62 * thru); }', // light gathers on the side it leaves by
    final: `{ vec3 Vw = normalize(cameraPosition - vWorld), Rw = reflect(-Vw, inverseTransformDirection(normal, viewMatrix)); // a tall window of sky, bent by every curve
      vec2 g = vec2(dot(Rw, normalize(vec3(.8, .0, .6))), dot(Rw, normalize(vec3(-.45, .55, .70)))); float win = smoothstep(.74, .80, g.y) * (1. - .75 * smoothstep(.0, .02, .015 - abs(g.x + .02))); vec3 sunR = normalize(uSun + vec3(0., .55, 0.)); gl_FragColor.rgb += hnIn * (vec3(1., .93, .80) * win * .30 + vec3(1., .95, .85) * smoothstep(.965, .985, dot(Rw, sunR)) * .9);
      if (hnIn < .999) gl_FragColor.rgb = mix(diffuseColor.rgb, gl_FragColor.rgb, hnIn); }`,
  });
  const name = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH).rotateX(-Math.PI / 2), honey); name.position.y = 14.47; name.visible = false; name.receiveShadow = true; lid.add(name); let mm = 0;
  // the thread: a long thin column that swings a little, and a small coil where it lands
  const V = { uTip: { value: 0 }, uCut: { value: 999 }, uT: U.uT }, amber = kit.patch(new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }), { uniforms: V, head: 'uniform float uTip, uCut, uT;',
    vertex: 'float hy = position.y; float r_ = mix(.50, 1.25, smoothstep(0., 260., hy)) * (1. + .10 * sin(hy * .21 + uT * 5.)); r_ *= smoothstep(uCut + 1., uCut - 26., hy) ; float tipD = hy - uTip; r_ *= 1. + 1.1 * exp(-pow((tipD - 2.) / 2.2, 2.)) * step(.5, uTip); transformed.xz *= r_; float sw = smoothstep(0., 40., hy); transformed.x += sw * (.5 * sin(hy * .024 - uT * 1.1) + .2 * sin(hy * .06 - uT * 2.3)); transformed.z += sw * .4 * sin(hy * .03 - uT * .9 + 2.);',
    color: 'if (vLocal.y < uTip || vLocal.y > uCut) discard; ' + CLEAR, emissive: GLOW });
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 460, 12, 230, true).translate(0, 230, 0), amber), coil = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), kit.patch(new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }), { color: CLEAR, emissive: GLOW })); thread.frustumCulled = false; thread.castShadow = coil.castShadow = true; thread.visible = coil.visible = false; box.add(thread, coil);
  // shaders are built off to the side, so that nothing stutters when they are first seen
  const hidden = [name, thread, coil, ...[...kept.values()].map((k) => k.g)]; for (const o of hidden) { await pause(); const one = new THREE.Group(); one.add(Object.assign(o.clone(), { visible: true })); stage.apply(look); await stage.compile(one, cam, scene); }

  return {
    hide() { all.visible = name.visible = thread.visible = coil.visible = false; },
    /** q: 0..1 through the ending. cells: where each pair lies. seen: which worlds were visited. rise: 1 while the case is open, less as the lid comes near. */
    update({ q, t, dt, cells, seen, rise, W, D, calm }) {
      all.visible = true; U.uT.value = calm ? 0 : t; const want = clamp(Math.min((W + 8) * (W < D ? 0.55 : 0.5) / (to - from), (Math.min(D, 90) + 8) * 0.92 / TH), 0.05, 0.3); if (want !== mm) { mm = want; name.scale.set(1, 1, 1); name.geometry.dispose(); name.geometry = new THREE.PlaneGeometry(TW * mm, TH * mm).rotateX(-Math.PI / 2); U.uMm.value = mm; }
      cells.forEach((c, i) => { const K = kept.get(c.slug); if (!K) return; const on = seen.has(c.slug) && q > 0.012 + i * 0.02; K.k = calm ? +on : damp(K.k, +on, on ? 3.2 : 6, dt); K.g.visible = K.k > 0.02 && rise > 0.05; if (!K.g.visible) return;
        const e = K.k; K.g.position.set(c.g.position.x + 27.6, 18.75 + (1 - e) ** 2 * 26, c.g.position.z + 27.2); K.g.scale.setScalar(lerp(0.7, 1, e) * lerp(0.75, 1, rise)); K.g.rotation.y = (1 - e) * 2.4 + i * 0.3; if (K.g.userData.glow) K.g.userData.glow.value = calm ? 0 : (t * 0.22) % 1.6; });
      // honey: it reaches down, writes, and lets go
      const fall = smooth(0.655, 0.715, q), w = clamp((q - 0.71) / 0.215, 0, 1), along = ease.sine(w), off = smooth(0.925, 0.985, q), col = lerp(from - 3, to + 3, along), i = clamp(Math.round(col), 0, TW - 1), x = (col - TW / 2) * mm, z = (pen[i] - TH / 2) * mm, y = 14.5 + 14.5;
      name.visible = q > 0.708; U.uPen.value = w <= 0 ? -999 : x + smooth(0.9, 1, w) * 24; thread.visible = q > 0.655 && off < 1; thread.position.set(x, y, z); V.uTip.value = (1 - fall) * 455; V.uCut.value = off > 0 ? lerp(470, 0, off) : 999; const land = smooth(0.98, 1, fall) * (1 - smooth(0.9, 1, off)); coil.visible = land > 0.01; coil.position.set(x, y + 0.5, z); coil.scale.set(1.9 * land, 1.15 * land, 1.9 * land);
    },
  };
}
