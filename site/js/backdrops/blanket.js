// A cream fur throw between the case and the terrace: soft locks, a few lazy folds, a hairy edge, and it falls softly over the step.
// The fur is combed once, strand by strand, into a small repeating picture (slopes, height, tone), so a frame costs hardly more than bare plaster.
export function blanket({ THREE, kit, own, LEAF, SHOWN, H, draw, flat }) {
  const { smooth, clamp, seeded, TAU } = kit, SPAN = 132, THICK = 7;
  const wool = new THREE.WebGLRenderTarget(1024, 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
  { const R = seeded(9), N = 24, A = [], B = [], strand = new THREE.InstancedBufferGeometry(), p = [], ix = [], bits = 9;
    for (let i = 0; i <= bits; i++) { p.push(-1, i / bits, 0, 1, i / bits, 0); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { // one lock: strands that start apart and lean together, combed towards the viewer in slow swirls
      const x = (i + R()) / N, y = (j + R()) / N, way = Math.PI / 2 + 0.75 * Math.sin(TAU * (x + 0.3 * Math.sin(TAU * y))) + 0.55 * Math.sin(TAU * (2 * y + x)) + (R() - 0.5) * 1.3, curl = (R() - 0.5) * 2.2, len = 0.10 + R() * 0.06, up = R(), tone = R(), tx = x + Math.cos(way) * len, ty = y + Math.sin(way) * len;
      for (let n = 0; n < 46; n++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.042, sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r, g = R() * TAU, e = 0.012 * R(), dx = tx + Math.cos(g) * e - sx, dy = ty + Math.sin(g) * e - sy, l = Math.hypot(dx, dy) * (0.75 + R() * 0.35), w = Math.atan2(dy, dx) - curl * 0.35;
        for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) { const X = sx + ox, Y = sy + oy; if (X < -0.2 || X > 1.2 || Y < -0.2 || Y > 1.2) continue; A.push(X, Y, w, l); B.push(curl + (R() - 0.5) * 0.5, 0.0013 + 0.0012 * R(), clamp(up * 0.75 + R() * 0.25, 0, 1), clamp(tone * 0.6 + R() * 0.4, 0, 1)); } } }
    strand.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); strand.setIndex(ix); strand.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); strand.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); strand.instanceCount = A.length / 4;
    const comb = new THREE.Mesh(strand, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `attribute vec4 a, b; varying vec4 v; varying vec2 vT; void main(){ float t = position.y, s = position.x, g = a.z + b.x * t; vec2 T = vec2(cos(g), sin(g)), C = vec2(-T.y, T.x), m = vec2(cos(a.z + b.x * t * .5), sin(a.z + b.x * t * .5)), at = a.xy + m * a.w * t + C * (s * b.y * (1.15 - t * t) + .0022 * sin(t * 9. + b.w * 40.) * t);
      float rise = t * (1.7 - t) / .7225; v = vec4(s, t, b.z, b.w); vT = T; gl_Position = vec4(at * 2. - 1., .85 - .5 * b.z - .4 * rise, 1.); }`, fragmentShader: `varying vec4 v; varying vec2 vT; void main(){ vec2 C = vec2(-vT.y, vT.x), g = vT * .42 * (1.7 - 2. * v.y) - C * v.x * .75; gl_FragColor = vec4(clamp(.5 + .25 * g, 0., 1.), clamp((.12 + .88 * pow(v.y, .7)) * (.62 + .38 * v.z), 0., 1.), v.w); }` }));
    const skin = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(position.xy, .98, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(.5, .5, .06, .5); }' })), sc = new THREE.Scene(); for (const m of [skin, comb]) { m.frustumCulled = false; sc.add(m); } draw(sc, flat, wool); for (const m of [skin, comb]) { m.geometry.dispose(); m.material.dispose(); } }
  const mat = new THREE.ShadowMaterial({ transparent: false, side: THREE.DoubleSide }); kit.patch(mat, { uniforms: { ...own, uWool: { value: wool.texture } }, vertex: 'vN = normal; vA = pile;' });
  const first = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'blanket'; mat.onBeforeCompile = (s) => { first(s); s.vertexShader = 'attribute vec2 pile; varying vec3 vN; varying vec2 vA;\n' + s.vertexShader;
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vN; varying vec2 vA; uniform sampler2D uWool; uniform float uDusk; uniform vec3 uSun; uniform vec4 uBox; ${LEAF} ${SHOWN}
      void main() {`).replace(/gl_FragColor = vec4\( color[^;]*;/, `
      vec3 P = vWorld, M = normalize(vN), V = normalize(cameraPosition - P); vec2 w = P.xz / ${SPAN}. + vec2(0., -P.y / ${SPAN}.); // vA: how far in from the edge, and how deep in a fold
      vec4 a = texture2D(uWool, w), b = texture2D(uWool, vec2(-w.y, w.x) * .87 + vec2(.31, .17)); float far = smoothstep(.12, .5, length(fwidth(P.xz))), m = smoothstep(-.12, .12, sin(P.x * .043 + 1.7 * sin(P.z * .029)) * sin(P.z * .037 + 1.) + (b.z - a.z) * .9); // two lays of the same fur, tangled where they meet, so that no pattern shows
      vec3 k = mix(a.xyz, vec3(b.y, 1. - b.x, b.z), m); float tone = mix(a.a, b.a, m), h = k.z; if (vA.x < 1. && vA.x < 1.02 - h * 1.25) discard; // only the longest hairs reach over the edge
      vec2 g = (k.xy - .5) * 4.2 * (1. - .3 * uDusk); vec3 N = normalize(M - vec3(g.x, 0., g.y));
      vec2 bq = abs(P.xz) - uBox.xy; float d = length(max(bq, 0.)) + min(max(bq.x, bq.y), 0.), low = 1. - step(12., P.y), ao = (1. - .34 * exp(-max(d, 0.) / 9.) * low) * (1. - .34 * vA.y), deep = smoothstep(.06, .80, h);
      vec3 lit = leafLight(P) * getShadowMask() * clamp((dot(N, uSun) + .15) / 1.45, 0., 1.) * mix(vec3(1.), uTint, .4), sky = mix(vec3(.655, .650, .655), vec3(.60, .555, .585), uDusk) * (.60 + .40 * N.y + .06 * N.x);
      vec3 fleece = mix(vec3(.975, .925, .845), vec3(1., .975, .93), tone) * mix(mix(vec3(.66, .585, .50), vec3(.80, .72, .65), uDusk), vec3(1.), deep);
      vec3 c = fleece * ao * (sky + mix(vec3(.37, .325, .255), vec3(.60, .42, .245), uDusk) * lit); float halo = pow(1. - clamp(dot(M, V), 0., 1.), 2.5); c += fleece * halo * (.05 + .14 * lit); // the nap catches light where it turns away
      gl_FragColor = vec4(shown(c), 1.);`); };
  let mesh = null, S = null;
  // where its edges run: a little askew, as it was thrown
  const left = (z) => -S.X - 5 + z * 0.05 + 2.2 * Math.sin(z * 0.045), right = (z) => S.X + 2 + z * 0.045 + 2.6 * Math.sin(z * 0.038 + 2), back = (x) => S.back + x * -0.035 + 2.4 * Math.sin(x * 0.03 + 1) + 1.2 * Math.sin(x * 0.071);
  const FOLDS = [[0.92, 0.38, 210, 0, 20, 7.5], [-0.55, 0.84, 170, 40, 16, 5.6], [0.24, 0.97, 260, -62, 18, 7], [0.99, -0.12, 190, 118, 15, 6.4], [0.78, -0.62, 230, -96, 17, 6]]; // direction it is measured in, its length, where, how wide, how high
  const fold = (x, z) => { const near = Math.hypot(Math.max(Math.abs(x) - S.W / 2, 0), Math.max(Math.abs(z) - S.D / 2, 0)), k = smooth(7, 42, near); if (!k) return 0; let h = 0; for (const [nx, nz, len, at, w, a] of FOLDS) { const across = x * nx + z * nz - at + 9 * Math.sin((x * -nz + z * nx) * 0.018 + at), along = x * -nz + z * nx; h += a * Math.exp(-((across / w) ** 2) * 2.2) * (0.55 + 0.45 * Math.sin((along / len) * TAU + at)); } return h * k * 0.8 + k * 0.8 * Math.sin(x * 0.055 + z * 0.02) * Math.sin(z * 0.05); };
  const rest = (z) => H * smooth(S.zs + 12, S.zs - 3, z), within = (x, z) => Math.min(x - left(z), right(z) - x, z - back(x));
  const height = (x, z) => { const e = within(x, z), r = clamp(e / 4.5, 0, 1); const near = Math.hypot(Math.max(Math.abs(x) - S.W / 2, 0), Math.max(Math.abs(z) - S.D / 2, 0)); /* the case presses it flat */ return rest(z) + THICK * (0.08 + 0.92 * smooth(1, 20, near)) * Math.sqrt(Math.max(0, 1 - (1 - r) ** 2)) + fold(x, z) * smooth(0, 16, e); };
  return {
    /** Spread it for this case and window. zs: where the step runs. */
    lay({ W, D, portrait }, zs) {
      const one = W < D; S = { W, D, zs, X: W / 2 + (one ? 170 : portrait ? 60 : 46), back: zs - (one ? 9 : 17) }; const front = D / 2 + (one ? 150 : portrait ? 300 : 130), nx = 130, nz = one || portrait ? 150 : 120, pos = [], nor = [], pile = [], idx = [], n = new THREE.Vector3();
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        let u = i / nx, v = j / nz; u = u + 0.045 * Math.sin(u * TAU) * -1; v = v ** 1.15; const z0 = S.back + (front - S.back) * v, x = left(z0) + (right(z0) - left(z0)) * u, z = back(x) + (front - back(x)) * v, y = height(x, z), e = 1.6, hx = (height(x + e, z) - height(x - e, z)) / (2 * e), hz = (height(x, z + e) - height(x, z - e)) / (2 * e), bend = (height(x + 11, z) + height(x - 11, z) + height(x, z + 11) + height(x, z - 11)) / 4 - y;
        n.set(-hx, 1, -hz).normalize(); pos.push(x, y, z); nor.push(n.x, n.y, n.z); pile.push(clamp(within(x, z) / 13, 0, 1), clamp(bend / 2.2, 0, 1)); if (i && j) { const b = j * (nx + 1) + i, a = b - nx - 1; idx.push(a - 1, b - 1, a, a, b - 1, b); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('pile', new THREE.Float32BufferAttribute(pile, 2)); g.setIndex(idx);
      mesh.geometry.dispose(); mesh.geometry = g;
    },
    /** How high something lying at x, z rests. */
    height: (x, z) => (S && within(x, z) > 0 ? height(x, z) : 0),
    mesh: (mesh = Object.assign(new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(9, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(9, 3)).setAttribute('pile', new THREE.Float32BufferAttribute(6, 2)), mat), { receiveShadow: true, castShadow: true, frustumCulled: false, renderOrder: -1 })),
  };
}
