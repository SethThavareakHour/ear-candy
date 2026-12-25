// A cream sheepskin between the case and the terrace: deep tufts of fine curly hair, a few lazy folds, a fuzzy edge, and it falls softly over the step.
// Every hair is real, but it is drawn only once: hair by hair, as the opening camera sees it, into one picture that already knows how much sky and how much
// sun (at noon, and in the evening) finds its way down between the tufts. A frame then only has to look that picture up, which costs no more than bare plaster.
export function blanket({ THREE, kit, own, LEAF, SHOWN, H, renderer, sun }) {
  const { smooth, clamp, lerp, seeded, TAU } = kit, { Vector2: V2, Vector3: V3, Vector4: V4 } = THREE, THICK = 7, TALL = 15, WALL = 3.7; // WALL: how far the case's side stands out past W and D
  const NOON = [-215 / 330, 160 / 330], LATE = [-300 / 215, 118 / 215]; // where the sun stands in terrace.js, for each mm of height
  let S = null, mesh = null, fur = null, baked = null;
  // where its edges run: a little askew, as it was thrown
  const left = (z) => -S.X - 5 + z * 0.05 + 2.2 * Math.sin(z * 0.045), right = (z) => S.X + 2 + z * 0.045 + 2.6 * Math.sin(z * 0.038 + 2), back = (x) => S.back + x * -0.035 + 2.4 * Math.sin(x * 0.03 + 1) + 1.2 * Math.sin(x * 0.071);
  const FOLDS = [[0.92, 0.38, 210, 0, 20, 7.5], [-0.55, 0.84, 170, 40, 16, 5.6], [0.24, 0.97, 260, -62, 18, 7], [0.99, -0.12, 190, 118, 15, 6.4], [0.78, -0.62, 230, -96, 17, 6]]; // direction it is measured in, its length, where, how wide, how high
  const fold = (x, z, near) => { const k = smooth(7, 42, near); if (!k) return 0; let h = 0; for (const [nx, nz, len, at, w, a] of FOLDS) { const across = x * nx + z * nz - at + 9 * Math.sin((x * -nz + z * nx) * 0.018 + at), along = x * -nz + z * nx; h += a * Math.exp(-((across / w) ** 2) * 2.2) * (0.55 + 0.45 * Math.sin((along / len) * TAU + at)); } return h * k * 0.8 + k * 0.8 * Math.sin(x * 0.055 + z * 0.02) * Math.sin(z * 0.05); };
  const beside = (x, z) => Math.hypot(Math.max(Math.abs(x) - S.W / 2, 0), Math.max(Math.abs(z) - S.D / 2, 0)), rest = (z) => H * smooth(S.zs + 12, S.zs - 3, z), within = (x, z) => Math.min(x - left(z), right(z) - x, z - back(x));
  const height = (x, z) => { const e = within(x, z), near = beside(x, z); /* the case presses it flat */ return rest(z) + 0.5 + THICK * (0.02 + 0.98 * smooth(1, 14, near)) * smooth(-2, 20, z - back(x)) * smooth(-2, 17, Math.min(x - left(z), right(z) - x)) + (e > 0 ? fold(x, z, near) * smooth(0, 16, e) : 0); };
  /** From the side of the case: negative inside it. */
  const clear = (x, z) => { const r = 5 + WALL, a = Math.abs(x) - (S.W / 2 + WALL - r), b = Math.abs(z) - (S.D / 2 + WALL - r); return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };

  // ───────── the hairs. One lock is a bundle of them; each lock turns, bends and stretches the same bundle its own way
  const BITS = 7, HAIRS = kit.eager ? 84 : 54, lock = new THREE.InstancedBufferGeometry();
  { const R = seeded(9), p = [], k = [], ix = []; for (let h = 0; h < HAIRS; h++) { const a = R() * TAU, r = Math.sqrt((h + R()) / HAIRS), len = 0.66 + 0.42 * R(), wild = R() < 0.16 ? 0.9 + R() * 0.7 : 0.26 + 0.34 * R(), own = R(), o = p.length / 3; // wild: how much it keeps away from the others at its tip
      for (let i = 0; i <= BITS; i++) for (const s of [-1, 1]) { p.push(s, i / BITS, own); k.push(a, r, len, wild); } for (let i = 0; i < BITS; i++) { const b = o + i * 2; ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } }
    const order = [...Array(HAIRS).keys()].sort((a, b) => ((a * 23) % HAIRS) - ((b * 23) % HAIRS)), step = BITS * 6; lock.setIndex(order.flatMap((h) => ix.slice(h * step, (h + 1) * step))); // shuffled, so that the first third is a fair sample
    lock.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); lock.setAttribute('k', new THREE.Float32BufferAttribute(k, 4)); }
  const HAIR = `attribute vec4 k, a, b; attribute vec3 c; uniform vec4 uRect; uniform vec3 uEye;
    // a: x z direction length, b: how steeply it rises, curl, a number of its own, width, c: slope and height of the tuft it stands on
    vec3 hair(float t){ float th = b.x, bow = th + .5 + .25 * k.y, L = a.w * k.z, go = a.z + b.y * t + (fract(position.z * 57.) - .5) * (.2 + .6 * t), r = (sin(th) - sin(th - bow * t)) / bow * L, y = c.z * (1. - .55 * t * t) + (cos(th - bow * t) - cos(th)) / bow * L;
      vec2 f = vec2(cos(go), sin(go)), n = vec2(-f.y, f.x), o = vec2(cos(k.x + b.z * 6.28), sin(k.x + b.z * 6.28)) * k.y * b.w; float gather = mix(1., k.w, pow(t, .7));
      float crimp = (.2 + .5 * t) * sin(t * (8. + 5. * b.z) + b.z * 40. + k.y * 1.6) + .34 * t * sin(t * 13. + position.z * 40.);
      return vec3(a.xy + f * r + o * gather + n * crimp, max(0., y * (1.08 - .42 * k.y * k.y) + o.y * .25 * t + .2 * cos(t * 12. + position.z * 30.) * t)).xzy; }
`; // out: x, height, z
  const TO = 'vec4 onto(vec2 q, float y){ return vec4((q - uRect.xy) / uRect.zw * 2. - 1., .9 - y * .08, 1.); }';
  const U = { uRect: { value: new V4() }, uEye: { value: new V3() }, uSlope: { value: new V2() }, uThin: { value: 0.1 }, uGive: { value: 0.05 }, uSky: { value: null }, uNoon: { value: null }, uLate: { value: null } };
  // how much hair lies over each spot, looking along the light, above four heights
  const shade = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, forceSinglePass: true, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `${HAIR} uniform vec2 uSlope; uniform float uThin; varying float vY; ${TO} void main(){ float t = position.y; vec3 p = hair(t), q = hair(t + .04); vec2 u = p.xz - uSlope * p.y, d = q.xz - uSlope * q.y - u; vY = p.y; gl_Position = onto(u + vec2(-d.y, d.x) / (length(d) + 1e-5) * position.x * uThin * (1.1 - .8 * t * t), 0.); }`,
    fragmentShader: 'varying float vY; uniform float uGive; void main(){ gl_FragColor = smoothstep(vec4(-1.5, 1.5, 4.5, 7.5), vec4(1.5, 4.5, 7.5, 10.5), vec4(vY)) * uGive; }' });
  const DENSE = 'float over(sampler2D m, vec2 q, float y, float lod){ vec4 d = textureLod(m, (q - uRect.xy) / uRect.zw, lod); float s = clamp(y / 3., 0., 4.); return s < 1. ? mix(d.x, d.y, s) : s < 2. ? mix(d.y, d.z, s - 1.) : s < 3. ? mix(d.z, d.w, s - 2.) : d.w * (4. - s); }';
  const paint = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: `${HAIR} uniform float uThin; varying vec3 vP, vT, vN; varying vec3 vS; ${TO} vec2 see(vec3 p){ return p.xz - (uEye.xz - p.xz) / uEye.y * p.y; }
      void main(){ float t = position.y; vec3 p = hair(t), q = hair(t + .04); vec2 u = see(p), d = see(q) - u; vP = p; vT = q - p; vS = vec3(position.x, t, fract(position.z * 7. + b.z * 3.)); vec2 o = vec2(cos(k.x + b.z * 6.28), sin(k.x + b.z * 6.28)) * k.y; vN = vec3(o.x * .6 + c.x, .8, o.y * .6 + c.y);
        gl_Position = onto(u + vec2(-d.y, d.x) / (length(d) + 1e-5) * position.x * uThin * (1.1 - .85 * t * t), p.y); }`,
    fragmentShader: `varying vec3 vP, vT, vN; varying vec3 vS; uniform sampler2D uSky, uNoon, uLate; uniform vec4 uRect; ${DENSE}
      float lit(sampler2D m, vec3 S, float thick){ vec2 q = vP.xz - S.xz * vP.y; vec3 L = normalize(S), T = normalize(vT), N = normalize(vN); float d = .25 * over(m, q, vP.y + .5, 0.) + .45 * over(m, q, vP.y + .5, 2.) + .3 * over(m, q, vP.y + .5, 3.2), s = dot(T, L); return exp(-d * thick) * mix(.80, 1., sqrt(max(0., 1. - s * s))) * mix(.72, 1.05, clamp(dot(N, L) * .6 + .4, 0., 1.)); }
      void main(){ float near = over(uSky, vP.xz, vP.y + .5, 1.6), wide = over(uSky, vP.xz, vP.y + .3, 3.6), sky = .45 * exp(-near * 3.) + .55 * exp(-wide * 3.), own = (.94 + .08 * vS.z) * (1. - .05 * vS.x * vS.x);
        gl_FragColor = vec4(clamp(vec3(sky, lit(uNoon, vec3(${NOON[0].toFixed(4)}, 1., ${NOON[1].toFixed(4)}), 5.4), lit(uLate, vec3(${LATE[0].toFixed(4)}, 1., ${LATE[1].toFixed(4)}), 4.2)) * own, 0., 1.), .5 + .5 * clamp(vP.y / ${TALL}., 0., 1.)); }` });
  // the skin the hairs grow from; past the edge only a breath of shade on the terrace
  const skin = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, vertexShader: `attribute vec2 e; varying vec2 vE; uniform vec4 uRect; ${TO} void main(){ vE = e; gl_Position = onto(position.xz, 0.); }`, uniforms: U, fragmentShader: 'varying vec2 vE; void main(){ gl_FragColor = vE.y < .7 ? vec4(.52, .42, .42, 0.) : vE.x > 2.5 ? vec4(.56, .45, .43, .5) : vec4(.42, .3, .3, .15 * exp(min(vE.x - .5, 0.) / 3.5)); }' });
  const flat = new THREE.Camera(), over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { m: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D m; void main(){ gl_FragColor = texture2D(m, u); }' })); over.frustumCulled = false;
  const target = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, ...o });
  const shoot = (rt, ...what) => { const sc = new THREE.Scene(), was = renderer.getRenderTarget(), c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); sc.add(...what); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, flat); renderer.setRenderTarget(was); renderer.setClearColor(c, a); };

  { const sc = new THREE.Scene(), rt = target(4, 4, { samples: 4, depthBuffer: true }), was = renderer.getRenderTarget(), g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); for (const m of [shade, paint, skin, over.material]) sc.add(new THREE.Mesh(g, m)); // have their shaders built alongside those of the case, so that nothing waits for them later
    renderer.setRenderTarget(rt); renderer.compileAsync(sc, flat).then(() => rt.dispose()); renderer.setRenderTarget(was); }

  /** Grow the locks over x0..x1, z0..z1 and take their picture. */
  const bake = (f, x0, z0, x1, z1, dense) => {
    const R = seeded(4), A = [], B = [], C = [], STEP = 3.3, TUFT = 17, tufts = new Map();
    const tuft = (i, j) => { const key = i * 4096 + j; let t = tufts.get(key); if (!t) { const q = seeded(i * 7919 + j * 104729 + 5); q(); tufts.set(key, (t = { x: (i + 0.15 + 0.7 * q()) * TUFT, z: (j + 0.15 + 0.7 * q()) * TUFT * 0.9, a: (q() - 0.5) * 1.5, h: 0.82 + 0.36 * q(), r: 0.85 + 0.3 * q(), curl: (q() - 0.5) * 2.4, k: q() })); } return t; };
    let e; for (let z = z0 - 14; z < z1 + 6; z += STEP) for (let x = x0 - 8; x < x1 + 8; x += STEP) {
      const X = x + (R() - 0.5) * STEP * 1.3, Z = z + (R() - 0.5) * STEP * 1.3, r1 = R(), r2 = R(), r3 = R(), r4 = R(), d = clear(X, Z); if (d < -1.5 || (e = within(X, Z)) < 0.6) continue;
      let t, best = 1e9; const i = Math.floor(X / TUFT), j = Math.floor(Z / (TUFT * 0.9)); for (let v = j - 1; v < j + 2; v++) for (let u = i - 1; u < i + 2; u++) { const q = tuft(u, v), g = Math.hypot(q.x - X, q.z - Z) / q.r; if (g < best) { best = g; t = q; } }
      const m = clamp(best / 11, 0, 1), sweep = Math.PI / 2 + 0.85 * Math.sin(X * 0.034 + 1.4 * Math.sin(Z * 0.027)) + 0.5 * Math.sin(Z * 0.051 + X * 0.022 + 1) + t.a; // combed towards the viewer in slow swirls
      let dx = Math.cos(sweep) * 11 + (t.x - X) * 1.05, dz = Math.sin(sweep) * 11 + (t.z - Z) * 1.05; // and every lock leans in to the tip of its tuft
      const out = 1 - smooth(1, 11, d); if (out) { const a = 1, nx = (clear(X + a, Z) - clear(X - a, Z)) / 2, nz = (clear(X, Z + a) - clear(X, Z - a)) / 2; dx += nx * 16 * out; dz += nz * 16 * out; } // pushed aside by the case
      const hem = (1 - smooth(0, 2 + 11 * t.k, e)) * (t.k < 0.6 ? 0 : 0.8); if (hem) { const a = 1, nx = (within(X + a, Z) - within(X - a, Z)) / 2, nz = (within(X, Z + a) - within(X, Z - a)) / 2; dx -= nx * 17 * hem; dz -= nz * 17 * hem; } // and hanging over the edge
      const way = Math.atan2(dz, dx) + (r1 - 0.5) * 0.7, len = (15 + 5 * r2) * t.h * lerp(1.1, 0.78, m) * lerp(0.24, 1, smooth(0, 9, d)) * lerp(0.6, 1, smooth(0, 9, e));
      A.push(X, Z, way, len); B.push(lerp(1.32, 0.95, m) - 0.35 * hem + (r3 - 0.5) * 0.25, t.curl * 0.8 + (r4 - 0.5) * 0.8, r3, 2.9 + 0.9 * r4); const hill = 4.8 * t.h * smooth(1, 9, d) * smooth(0, 9, e), g = Math.max(best * t.r, 0.1); C.push(((X - t.x) / g) * m * 1.1, ((Z - t.z) / g) * m * 1.1, hill * (1 - m * m));
    }
    const wool = new THREE.InstancedBufferGeometry().copy(lock); wool.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); wool.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); wool.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); wool.instanceCount = A.length / 4; // a new geometry each time, because three remembers how many copies the first one held
    const w = x1 - x0, h = z1 - z0, tw = Math.round(w * dense), th = Math.round(h * dense * 0.86), mw = Math.round(w * 3.2), mh = Math.round(h * 3.2); U.uRect.value.set(x0, z0, w, h); U.uEye.value.copy(f.cam.position);
    const hairs = new THREE.Mesh(wool, shade), maps = []; hairs.frustumCulled = false;
    wool.setDrawRange(0, (HAIRS / 3) * BITS * 6); U.uThin.value = 0.26; U.uGive.value = 0.055; for (const [k, s] of [['uSky', [0, 0]], ['uNoon', NOON], ['uLate', LATE]]) { const m = target(mw, mh); U.uSlope.value.set(...s); shoot(m, hairs); maps.push(m); U[k].value = m.texture; }
    const pos = [], es = [], ix = [], NX = 150, NZ = 120; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = x0 + (w * i) / NX, z = z0 + (h * j) / NZ; pos.push(x, 0, z); es.push(within(x, z), clear(x, z)); if (i && j) { const b = j * (NX + 1) + i, a = b - NX - 1; ix.push(a - 1, b - 1, a, a, b - 1, b); } }
    const ground = new THREE.Mesh(new THREE.BufferGeometry(), skin); ground.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ground.geometry.setAttribute('e', new THREE.Float32BufferAttribute(es, 2)); ground.geometry.setIndex(ix); ground.frustumCulled = false; ground.renderOrder = -1;
    wool.setDrawRange(0, Infinity); hairs.material = paint; U.uThin.value = Math.max(0.085, 0.62 / dense); const crisp = target(tw, th, { samples: 4, depthBuffer: true, generateMipmaps: false, minFilter: THREE.LinearFilter }); shoot(crisp, ground, hairs);
    fur?.dispose(); fur = target(tw, th, { wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, anisotropy: 4 }); over.material.uniforms.m.value = crisp.texture; shoot(fur, over); // the big work buffer goes, a plain picture stays
    for (const o of [crisp, ...maps, ground.geometry, wool]) o.dispose(); uFur.value = fur.texture; uAt.value.copy(U.uRect.value);
  };

  // ───────── the sheet that wears the picture
  const uFur = { value: null }, uAt = { value: new V4(0, 0, 1, 1) }, uUp = { value: new V3() };
  const make = (o, uSolid) => { const mat = Object.assign(new THREE.ShadowMaterial(), o); kit.patch(mat, { uniforms: { ...own, uFur, uAt, uUp, uSolid: { value: uSolid } }, vertex: 'vN = normal; vA = pile;' }); const first = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'blanket'; mat.onBeforeCompile = (s) => { first(s); s.vertexShader = 'attribute vec3 pile; varying vec3 vN; varying vec3 vA;\n' + s.vertexShader;
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmask_pars_fragment>', 'vec3 lifted = vec3(0.);\n' + THREE.ShaderChunk.shadowmask_pars_fragment.replaceAll('vDirectionalShadowCoord[ i ]', '( vDirectionalShadowCoord[ i ] + vec4( lifted, 0. ) )')).replace('void main() {', `varying vec3 vN; varying vec3 vA; uniform sampler2D uFur; uniform vec4 uAt; uniform float uDusk, uSolid; uniform vec3 uSun, uUp; uniform vec4 uBox; ${LEAF} ${SHOWN}
      void main() {`).replace(/gl_FragColor = vec4\( color[^;]*;/, `
      vec4 k = texture2D(uFur, (vA.xy - uAt.xy) / uAt.zw); float h = clamp(k.a * 2. - 1., 0., 1.) * ${TALL}. - 3.; vec3 P = vWorld + vec3(0., h, 0.), M = normalize(vN); lifted = uUp * h; // shadows fall on the hairs, not on the sheet: their edges ruffle
      vec2 bq = abs(vA.xy) - uBox.xy; float d = length(max(bq, 0.)) + min(max(bq.x, bq.y), 0.), ao = (1. - .18 * exp(-max(d, 0.) / 6.)) * (1. - .30 * vA.z);
      float open = clamp(dot(M, uSun), 0., 1.6); vec3 lit = leafLight(P) * getShadowMask() * mix(k.g, k.b, uDusk) * open * mix(vec3(1.), uTint, .4), sky = mix(vec3(.748, .696, .655), vec3(.715, .625, .62), uDusk) * (.62 + .38 * M.y) * (.22 + .94 * k.r);
      vec3 fleece = mix(vec3(.92, .775, .62), vec3(1., .950, .886), smoothstep(.05, .75, k.r)) * mix(vec3(1.), vec3(1.02, .985, .985), uDusk), c = fleece * ao * (sky + mix(vec3(.47, .415, .33), vec3(.63, .445, .30), uDusk) * lit); c = mix(c, .72 + .28 * (1. - exp((.72 - c) / .28)), step(.72, c)); // the lightest hairs keep their drawing
      gl_FragColor = vec4(shown(c), max(uSolid, min(1., k.a * 2.)));`); }; return mat; };
  // inside it covers everything below it; the rim is hair with the terrace showing through
  const solid = make({ transparent: false, blending: THREE.NoBlending }, 1), rim = make({ transparent: true, side: THREE.FrontSide }, 0);
  const empty = () => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['pile', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(n * 3, n)); return g; };
  mesh = new THREE.Group(); const body = Object.assign(new THREE.Mesh(empty(), solid), { receiveShadow: true, castShadow: true, frustumCulled: false }), hem = Object.assign(new THREE.Mesh(empty(), rim), { receiveShadow: true, frustumCulled: false, renderOrder: -1 }); mesh.add(body, hem);
  body.onBeforeRender = () => { const e = sun.shadow.matrix.elements; uUp.value.set(e[4], e[5], e[6]); };

  return {
    /** Spread it for this case and window. zs: where the step runs. */
    lay(f, zs) {
      const { W, D, portrait, cam } = f, one = W < D, fresh = !S || S.W !== W || S.D !== D || S.portrait !== portrait || S.zs !== zs; S = { W, D, portrait, zs, X: W / 2 + (one ? 170 : portrait ? 60 : 46), back: zs - (one ? 9 : 17) };
      // the part of it a window like this can show, and how finely
      const e = cam.position, halfW = (z) => Math.tan(Math.PI / 18) * cam.aspect * Math.hypot(e.y, e.z - z), shift = one ? 0.38 * halfW(0) : 0, half = halfW(S.back) * 1.12 + 14, x0 = Math.max(-half + shift, -S.X - 24), x1 = Math.min(half + shift, S.X + 24), z0 = S.back - 24, z1 = D / 2 + (one ? 66 : portrait ? 128 : 66);
      const px = renderer.getDrawingBufferSize(new V2()).x / Math.min(2 * halfW(D / 2), W + (portrait ? 62 : 60)) /* the ending comes closer */, most = kit.eager ? 4.2e6 : 1.7e6, dense = Math.min(px * 1.05, Math.sqrt(most / ((x1 - x0) * (z1 - z0) * 0.86)), 4000 / Math.max(x1 - x0, z1 - z0));
      if (fresh || x0 < baked.x0 - 6 || x1 > baked.x1 + 6 || dense > baked.dense * 1.2) { bake(f, x0, z0, x1, z1, dense); baked = { x0, x1, dense }; }
      if (!fresh) return;
      const front = D / 2 + (one ? 150 : portrait ? 300 : 130), nx = 130, nz = one || portrait ? 150 : 120, pos = [], nor = [], pile = [], inner = [], outer = [], n = new V3(), OUT = 16;
      const M = nx + 1, ins = [], Y = (i, j) => pos[(clamp(j, 0, nz) * M + clamp(i, 0, nx)) * 3 + 1], X = (i, j) => pos[(j * M + clamp(i, 0, nx)) * 3], Z = (i, j) => pos[(clamp(j, 0, nz) * M + i) * 3 + 2];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let u = i / nx, v = j / nz; u = u - 0.045 * Math.sin(u * TAU); v = v ** 1.15; const z0 = S.back - OUT + (front - S.back + OUT) * v, xl = left(z0) - OUT, x = xl + (right(z0) + OUT - xl) * u, zb = back(x) - OUT, z = zb + (front - zb) * v; pos.push(x, height(x, z), z); ins.push(within(x, z)); }
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const k = j * M + i, x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2]; n.set((Y(i - 1, j) - Y(i + 1, j)) / (X(i + 1, j) - X(i - 1, j)), 1, (Y(i, j - 1) - Y(i, j + 1)) / (Z(i, j + 1) - Z(i, j - 1))).normalize(); nor.push(n.x, n.y, n.z);
        pile.push(x, z, ins[k] > 3 && beside(x, z) > 9 ? clamp(((Y(i - 4, j) + Y(i + 4, j) + Y(i, j - 5) + Y(i, j + 5)) / 4 - y) / 2.2, 0, 1) : 0); if (i && j) { const a = k - M; (Math.min(ins[k], ins[k - 1], ins[a], ins[a - 1]) > 3 ? inner : outer).push(a - 1, k - 1, a, a, k - 1, k); }
      }
      // a few hairs climb the foot of the case: a low fence round it, wearing what the camera would see there
      const wide = W / 2 + WALL + 0.35, deep = D / 2 + WALL + 0.35, r = 5.3 + WALL, o = pos.length / 3, N = 14; let m = 0;
      for (let c = 0; c < 4; c++) for (let i = 0; i <= N; i++) { const a = ((c + i / N) * Math.PI) / 2, x = (c === 0 || c === 3 ? 1 : -1) * (wide - r) + r * Math.cos(a), z = (c < 2 ? 1 : -1) * (deep - r) + r * Math.sin(a), base = height(x, z); for (const up of [0, 5]) { const k = up / e.y; pos.push(x, base + up, z); nor.push(0, 1, 0); pile.push(x - (e.x - x) * k, z - (e.z - z) * k, 0); } m++; }
      for (let i = 0; i < m; i++) { const a = o + i * 2, b = o + ((i + 1) % m) * 2; outer.push(a, a + 1, b, b, a + 1, b + 1); }
      const P = new THREE.Float32BufferAttribute(pos, 3), Q = new THREE.Float32BufferAttribute(nor, 3), L = new THREE.Float32BufferAttribute(pile, 3);
      for (const [o, ix] of [[body, inner], [hem, outer]]) { o.geometry.dispose(); const g = (o.geometry = new THREE.BufferGeometry()); g.setAttribute('position', P); g.setAttribute('normal', Q); g.setAttribute('pile', L); g.setIndex(ix); }
    },
    /** How high something lying at x, z rests. */
    height: (x, z) => (S && within(x, z) > 0 ? height(x, z) + 3 * smooth(0, 14, beside(x, z)) : 0),
    mesh,
  };
}
