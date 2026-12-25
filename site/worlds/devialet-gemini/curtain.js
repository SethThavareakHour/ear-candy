import { GRAIN } from './grain.js';
// The house curtain. One fold function drives both the painted canvas and the real velvet, so the paint turns to cloth exactly where it was painted.
const W = 150, H = 210, FOLDS = 19, TIE = 40;

const CLOTH = /* glsl */`
uniform vec2 uOpen, uLag; uniform float uSway, uT, uFront, uCalm;
const float W = ${W}.0, H = ${H}.0, TIE = ${TIE}.0;
// how far a fold stands out at a (0 wall edge, 1 leading edge), height y
float foldAt(float a, float y, float k){
  float s = a * ${FOLDS}.0, w = .32 * sin(y * .023 + s * .9) + .2 * sin(y * .049 - s * 1.7 + 2.);
  float p = s * 6.2831853 + w * (1. + k * 1.6);
  float r = pow(abs(cos(p * .5)), .62) * 2. - 1., r2 = pow(abs(cos(p * .809 + 1.05)), .7) * 2. - 1.; // round ridges, tight valleys
  return (r + .30 * cos(p * .5 + 1.3 + .3 * sin(y * .031)) + .42 * r2) / 1.62;
}
float leadAt(float y, float o){ return o * mix(mix(.86, 1., smoothstep(0., TIE, y)), .4, smoothstep(TIE, TIE + 90., y)); }
vec3 cloth(float a, float y, float real, float side){
  vec2 op = side > 0. ? vec2(uOpen.x, uLag.x) : vec2(uOpen.y, uLag.y); float low = 1. - clamp(y / TIE, 0., 1.), o = mix(op.x, op.y, low * low), L = leadAt(y, o) / W;
  float cl = 1. - L * 1.22 * pow(a, .22), k = clamp(1. - cl, 0., 1.), h = foldAt(a, y, k), amp = mix(1.55, 3.9, k) * real;
  vec3 p = vec3(-W + W * a - L * W * pow(a, 1.22), y, amp * h);
  p.x += amp * .42 * sin(a * ${FOLDS}.0 * 6.2831853 + 1.1) * (.4 + k);         // folds lean over one another
  float lift = clamp(o / 70., 0., 1.) * a * a * low * low; p.y += 15. * lift; p.z += 3. * lift * real; // the hem is carried up toward the tie
  float s = low * low * real; p.x += uSway * s * 5.; p.z += (uSway * 3. * sin(a * 5.) + uCalm * .5 * sin(uT * .7 + a * 9.) + uCalm * .22 * sin(uT * 1.13 - a * 23.)) * s;
  return p;
}
float realAt(float a, float side){ return 1. - smoothstep(uFront - 16., uFront + 16., (-W + W * a) * side); }`;

function braid(kit) { // our own galloon: a running leaf between two rows of beads. R = height, G = gold mask
  return kit.drawn(256, 256, (g, w) => {
    g.fillStyle = '#404040'; g.fillRect(0, 0, w, w); const line = (c, lw, f) => { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); f(); g.stroke(); };
    for (const x of [14, 242]) line('#d0d0d0', 16, () => { g.moveTo(x, -10); g.lineTo(x, 270); });
    for (const x of [40, 216]) for (let y = 16; y < 256; y += 32) { const r = g.createRadialGradient(x, y - 3, 1, x, y, 13); r.addColorStop(0, '#fff'); r.addColorStop(1, '#505050'); g.fillStyle = r; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
    line('#bdbdbd', 11, () => { for (let y = -8; y <= 264; y += 4) g.lineTo(128 + 34 * Math.sin((y / 256) * Math.PI * 4), y); });
    for (let k = 0; k < 5; k++) for (const o of [0]) { const y = k * 64 - 0 + o, s = k % 2 ? 1 : -1, x = 128 - s * 6; g.save(); g.translate(x, y); g.rotate(s * 0.75); const r = g.createLinearGradient(0, 0, s * 58, 0); r.addColorStop(0, '#9a9a9a'); r.addColorStop(0.6, '#fff'); r.addColorStop(1, '#8a8a8a'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 28, -26, s * 60, 0); g.quadraticCurveTo(s * 28, 22, 0, 0); g.fill(); g.restore(); }
  }, { srgb: false, repeat: true });
}

function tassels(kit) { // painted cord and tassels: they exist only while the curtain is paint
  return kit.drawn(512, 1024, (g, w, h) => {
    const rnd = kit.seeded(7), ochre = ['#5b2f12', '#8a4f1a', '#c08431', '#e3b45c', '#f7dc97'];
    const rope = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7); for (let k = 0; k < n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(y1 - y0, x1 - x0); g.save(); g.translate(x, y); g.rotate(a + 0.75); for (const [dx, c, lw] of [[2.5, ochre[0], 9], [0, ochre[2], 6], [-2, ochre[4], 2.4]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(dx, -r); g.lineTo(dx, r); g.stroke(); } g.restore(); } } };
    const curve = (a, b, c, d) => Array.from({ length: 26 }, (_, i) => { const t = i / 25, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
    const tassel = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = 'rgba(40,4,8,.5)'; g.beginPath(); g.ellipse(16, 150, 62, 150, 0, 0, 7); g.fill(); // painted shadow
      for (let i = 0; i < 260; i++) { const u = rnd() * 2 - 1, sh = u + (rnd() - 0.5) * 0.35, c = ochre[Math.max(0, Math.min(4, Math.round(2.4 - sh * 2.1 + (rnd() - 0.5) * 1.6)))]; g.strokeStyle = c; g.lineWidth = 1.5 + rnd() * 3; g.beginPath(); const L = 205 + rnd() * 26 + 10 * Math.cos(u * 3); g.moveTo(u * 30, 66); g.bezierCurveTo(u * 50, 110, u * 52, 170, u * 47 + (rnd() - 0.5) * 6, 66 + L); g.stroke(); }
      const ball = (cy, rx, ry) => { for (let i = 0; i < 90; i++) { const u = (i / 89) * 2 - 1, c = ochre[Math.max(0, Math.min(4, Math.round(2.6 - u * 2.4 + (rnd() - 0.5))))]; g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, cy, Math.abs(u) * rx, ry, 0, u < 0 ? Math.PI / 2 : -Math.PI / 2, u < 0 ? (3 * Math.PI) / 2 : Math.PI / 2); g.stroke(); } };
      ball(34, 36, 34); ball(70, 32, 9); ball(-2, 15, 13); g.restore(); };
    rope(curve([256, 250], [60, 120], [20, 330], [250, 262]), 8); rope(curve([256, 250], [452, 120], [492, 330], [262, 262]), 8);
    rope(curve([240, 250], [205, 330], [190, 400], [178, 470]), 7); rope(curve([272, 250], [320, 350], [336, 450], [338, 560]), 7);
    tassel(178, 480, 1.02); tassel(338, 570, 1.02);
    g.save(); g.translate(256, 250); for (let i = 0; i < 70; i++) { const a = rnd() * 7, r = rnd() * 30; g.strokeStyle = ochre[Math.max(0, Math.min(4, Math.round(2.4 + (-Math.cos(a - 0.7) * r) / 14 + rnd() - 0.5)))]; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r, a, a + 0.9); g.stroke(); } g.restore();
  });
}

export function curtain(kit, tGrain) {
  const { THREE } = kit, u = { tGrain: { value: tGrain }, uOpen: { value: new THREE.Vector2() }, uLag: { value: new THREE.Vector2() }, uSway: { value: 0 }, uT: { value: 0 }, uCalm: { value: 1 }, uFront: { value: -200 }, uKey: { value: new THREE.Vector3(-0.8, 0.3, 0.5).normalize() }, uKeyPow: { value: 1 }, uSpot: { value: 0 }, uHouse: { value: 1 }, uDim: { value: 1 }, tBraid: { value: braid(kit) }, tCord: { value: tassels(kit) } };
  const nx = 228, ny = 42, g = new THREE.BufferGeometry(), P = [], I = [];
  for (let s = 0; s < 2; s++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(i / nx, Math.pow(j / ny, 1.35) * H, s ? -1 : 1);
  for (let s = 0; s < 2; s++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = s * (nx + 1) * (ny + 1) + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(...(s ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H / 2, 0), 260);
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: CLOTH + /* glsl */`
      varying vec3 vC, vW; varying float vReal;
      void main(){ vC = position; vReal = realAt(position.x, position.z); vec3 p = cloth(position.x, position.y, vReal, position.z); p.x *= position.z; vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GRAIN + CLOTH + /* glsl */`
      varying vec3 vC, vW; varying float vReal; uniform vec3 uKey; uniform float uKeyPow, uSpot, uHouse, uDim; uniform sampler2D tBraid, tCord;
      vec3 ramp(float t){ // gouache reds, dark to light
        vec3 a = vec3(.040,.0045,.007), b = vec3(.155,.010,.017), c = vec3(.40,.030,.036), d = vec3(.64,.085,.066), e = vec3(.86,.235,.15);
        return t < .25 ? mix(a, b, t * 4.) : t < .5 ? mix(b, c, t * 4. - 1.) : t < .75 ? mix(c, d, t * 4. - 2.) : mix(d, e, t * 4. - 3.); }
      vec3 ochre(float t){ vec3 a = vec3(.075,.022,.006), b = vec3(.30,.115,.022), c = vec3(.66,.35,.09), d = vec3(.98,.77,.36); return t < .33 ? mix(a, b, t * 3.) : t < .66 ? mix(b, c, t * 3. - 1.) : mix(c, d, t * 3. - 2.); }
      void main(){
        float a = vC.x, y = vC.y, side = vC.z, d1 = 1. - a, low = 1. - clamp(y / TIE, 0., 1.), o = side > 0. ? mix(uOpen.x, uLag.x, low * low) : mix(uOpen.y, uLag.y, low * low), k = clamp(leadAt(y, o) / W * 1.22, 0., 1.);
        float h = foldAt(a, y, k), rim = d1 * W;                                  // rim: millimetres of cloth from the leading edge
        vec3 P1 = cloth(a, y, 1., side), dX = cloth(a + .0007, y, 1., side) - P1, dY = cloth(a, y + .4, 1., side) - P1; dX.x *= side; dY.x *= side; // slope of the fold itself, exact at every pixel
        // trimmings: braid down the leading edge and along the hem, bullion fringe below it
        float tw = 2.7, px = fwidth(a * W), aa = max(px, .02); float edge = 1. - smoothstep(tw - aa, tw + aa, rim), hemB = smoothstep(3.1 - aa, 3.1 + aa, y) - smoothstep(5.8 - aa, 5.8 + aa, y), fr = 1. - smoothstep(3.1 - aa, 3.1 + aa, y);
        float th = a * W / .24, id = floor(th), fx = fract(th) * 2. - 1.; if (y < (.22 + .16 * hs(id) + .16 * abs(sin(id * .3927)) + .1 * fx * fx) * smoothstep(.15, .95, vReal)) discard;
        vec2 bu = edge > .5 ? vec2(rim / tw, y / tw) : vec2((y - 3.1) / 2.7, a * W / 2.7); float bt = texture2D(tBraid, bu).r, gold = max(max(edge, hemB), fr);
        float bh = fr > .5 && edge < .5 ? .2 + .8 * sqrt(max(0., 1. - fx * fx)) * (.86 + .14 * sin(y * 16. + fx * 2.5 + id * 1.7)) : bt; bh = mix(bh, .55, smoothstep(.09, .3, px));
        vec3 V = normalize(cameraPosition - vW), col = vec3(0.); vec2 xy = vec2((-W + W * a) * side, y);

        if (vReal < .995) { // ── canvas and paint
          vec3 n = normalize(cross(dX, dY)); if (n.z < 0.) n = -n;
          float t = dot(n, normalize(vec3(-.55, .35, .62))) * .62 + .26 * h + .2;
          t += .13 * gn(vec2(xy.x * .55 + .06 * y, y * .16)) + .07 * gn(vec2(xy.x * 1.7 - .12 * y, y * .42 + 9.)); // loaded brush, long strokes
          float bris = gn(vec2(xy.x * 7. + .5 * y, y * .45)); t += .03 * bris;
          float q = clamp(t, 0., 1.) * 5., tq = (floor(q) + smoothstep(.25, .75, fract(q))) / 5.; vec3 c = ramp(clamp(mix(t, tq, .7), 0., 1.) * .94) * (1. + .07 * bris);
          float gt = clamp(bh * .85 + .28 * t - .12 + .1 * gn(xy * 3.), 0., 1.); c = mix(c, ochre(gt), gold);
          c *= mix(.55, 1., gold > .5 ? 1. : smoothstep(tw - .2, tw + 1.1, rim));
          vec4 cord = texture2D(tCord, vec2(xy.x / 17. + .5, (y - 4.) / 34.)); if (abs(xy.x) < 8.5 && y > 4. && y < 38.) c = mix(c, cord.rgb, cord.a * (1. - smoothstep(.0, .12, vReal))); // the painted bow goes before the braid beneath it turns to thread
          float weave = sin(xy.x * 21.) * sin(y * 21.); c *= 1. + .07 * weave * (1. - smoothstep(.05, .14, px)) + .07 * gn(xy * .13);
          col = c * uHouse * (.92 - .25 * length((xy - vec2(0., 15.)) / vec2(90., 80.)));
        }
        if (vReal > .005) { // ── velvet
          vec3 zr = vec3(1., 1., max(vReal, .05)), n = normalize(cross(dX * zr, dY * zr)) * side * (gl_FrontFacing ? 1. : -1.); n = normalize(n - V * min(dot(n, V), 0.)); // where the mesh is coarser than the fold, turn the cloth edge-on rather than inside out
          float hh = h * sign(V.z);
          float ao = mix(.10, 1., smoothstep(-.9, .7, hh)), nv = clamp(dot(n, V), 0., 1.);
          float nl = max((dot(n, uKey) + .12) / 1.12, 0.), away = exp(-max(y - 24., 0.) / 62.) ;
          float fine = 1. - smoothstep(.06, .22, px), nap = 1. + .13 * gn(xy * .17 + 3.) + (.10 * gn(vec2(a * W * 1.1 + .3 * y, y * .8)) + .09 * gn(vec2(a * W * 6., y * 5.))) * fine;
          float spot = uSpot * (1. - smoothstep(17., 25., length(vW.xy - vec2(0., 15.))));
          float light = (uKeyPow * nl * 1.5 + .16) * away + spot * (.35 + .65 * max(n.z * sign(V.z), 0.)) * 1.5;
          vec3 base = vec3(.225, .0072, .0125), sheen = vec3(.86, .10, .085);
          float asp = pow(1. - nv, 2.6) * .85 + .10 * pow(1. - nv, 1.);                       // pile catching light at grazing angles
          vec3 v = (base * light * nap + sheen * asp * (light * .34 + .035)) * ao;
          float gs = 0.; { vec3 Hv = normalize(uKey + V); gs = pow(max(dot(n, Hv), 0.), 14.); }
          vec3 gc = vec3(.56, .335, .125) * (.06 + .78 * light * (.35 + .65 * bh)) * (.22 + .95 * bh) + vec3(1., .74, .38) * gs * light * bh * bh * .9; v = mix(v, gc * mix(.35, 1., ao), gold);
          v *= gold > .5 ? 1. : mix(.5, 1., smoothstep(tw - .2, tw + 1.6, rim));
          float front = exp(-pow((xy.x - uFront + 6.) / 15., 2.)); v *= 1. + mix(1.05, .25, gold) * front;     // the raking beam itself, passing over
          col = mix(col, v, smoothstep(0., 1., vReal));
        }
        gl_FragColor = vec4(col * uDim * mix(1., smoothstep(.06, .62, a), smoothstep(62., 112., o)), 1.); // drawn right back, the cloth sinks into the dark of the wings
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.name = 'curtain';
  return { mesh, u };
}
