// The forest: five veils of trunks standing in mist. The silhouettes are drawn once, limb by limb,
// into two small textures; one shader hangs them round the log at different depths so they slide past each other.
const SPAN = 150, LOW = -0.2, TALL = 1.5; // degrees of azimuth and heights (in veil radii) the drawings cover

function drawVeils(kit) {
  const { seeded, lerp, clamp } = kit, W = 2048, H = 1024, rnd = seeded(23), pic = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); // drawn on the CPU: thousands of tiny leaves choke a GPU canvas
    g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round'; return g; });
  const px = W / SPAN, py = (h) => (1 - (h - LOW) / TALL) * H, unit = H / TALL;
  // [canvas, colour, trunks, thinnest, thickest (degrees), foliage]
  const veils = [[0, '#f00', 54, 0.22, 0.75, 0.5], [0, '#0f0', 34, 0.4, 1.3, 0.8], [0, '#00f', 22, 0.7, 2.1, 1], [1, '#f00', 13, 1.1, 3.2, 1], [1, '#0f0', 7, 2.4, 5.2, 0.5]];
  veils.forEach(([k, c, n, w0, w1, leafy], v) => {
    const g = pic[k]; g.fillStyle = g.strokeStyle = c; const leaves = [];
    const limb = (x, y, a, len, w, depth) => { const N = 7, bend = (rnd() - 0.5) * 0.9; for (let i = 0; i < N; i++) { const t = i / N, L = len / N, x1 = x + Math.cos(a) * L, y1 = y - Math.sin(a) * L; g.lineWidth = Math.max(w * (1 - t * 0.75), 0.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); x = x1; y = y1; a += bend / N + (rnd() - 0.5) * 0.34;
        if (depth < 2 && i > 1 && rnd() < 0.4) limb(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.45 + rnd() * 0.6), len * (0.35 + rnd() * 0.3), w * (1 - t * 0.7) * 0.6, depth + 1);
        if (depth > 0 && i > 3) for (let q = 0; q < 3 * leafy; q++) { const lx = x + (rnd() - 0.5) * 34 * (0.5 + v * 0.22), ly = y + (rnd() - 0.4) * 26 * (0.5 + v * 0.22), s = (0.9 + rnd() * 1.9) * (0.6 + v * 0.35); const c0 = Math.cos(q * 2.4) * s, s0 = Math.sin(q * 2.4) * s; leaves.push(lx - c0 * 1.6, ly - s0 * 1.6, lx + s0 * 0.7, ly - c0 * 0.7, lx + c0 * 1.6, ly + s0 * 1.6, lx - s0 * 0.7, ly + c0 * 0.7); } } };
    for (let i = 0; i < n; i++) {
      const x0 = ((i + 0.5 + (rnd() - 0.5) * 0.85) / n) * W; if (rnd() < 0.1) continue; const deg = x0 / px - SPAN / 2; if (v === 4 && Math.abs(deg) < 11) continue; // keep the nearest ones off the bud
      const w = lerp(w0, w1, rnd() ** 1.8) * px, lean = (rnd() - 0.5) * 0.09 * unit, ph = rnd() * 9, L = [], R = [];
      const mid = (h) => x0 + lean * h + (Math.sin(h * 3.1 + ph) * 0.35 + Math.sin(h * 7.3 + ph * 2) * 0.12) * w, half = (h) => 0.5 * w * (1 - 0.3 * clamp(h, 0, 1.3)) * (1 + 0.05 * Math.sin(h * 23 + ph) + 0.03 * Math.sin(h * 57 + ph * 3)) + w * 0.75 * Math.exp(-Math.max(h + 0.16, 0) * 16);
      for (let h = LOW; h <= LOW + TALL; h += 0.02) { L.push([mid(h) - half(h), py(h)]); R.unshift([mid(h) + half(h), py(h)]); } g.beginPath(); [...L, ...R].forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill();
      const nb = v === 4 ? 2 : 3 + ((rnd() * 5) | 0); for (let b = 0; b < nb; b++) { const h = 0.16 + rnd() * 1.0, s = rnd() < 0.5 ? 1 : -1, up = 0.15 + rnd() * 0.75 - (v < 3 ? 0 : 0.25); limb(mid(h), py(h), s > 0 ? up : Math.PI - up, (26 + rnd() * 60) * (0.55 + v * 0.42), Math.max(w * 0.2, 0.9), rnd() < 0.3 ? 1 : 0); }
    }
    for (let i = 0; i < leaves.length; ) { g.beginPath(); for (let j = 0; j < 200 && i < leaves.length; j++, i += 8) { const q = leaves; g.moveTo(q[i], q[i + 1]); g.lineTo(q[i + 2], q[i + 3]); g.lineTo(q[i + 4], q[i + 5]); g.lineTo(q[i + 6], q[i + 7]); } g.fill('nonzero'); }
  });
  return pic.map((g) => { const t = new kit.THREE.CanvasTexture(g.canvas); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = kit.THREE.LinearMipmapLinearFilter; return t; });
}

import { GRAIN, grain } from './grain.js';
export function forest(kit, words) {
  const { THREE } = kit, [A, B] = drawVeils(kit), C = (c) => ({ value: new THREE.Color(c) });
  const u = { npGrain: { value: grain(THREE) }, uA: { value: A }, uB: { value: B }, uT: { value: 0 }, uMist: C('#41626c'), uGlow: C('#a3bfc6'), uCrown: C('#14252f'), uInk: C('#0a1218'), uFloor: C('#13262c'), uEmber: { value: 1 }, uDim: { value: 1 }, uLog: { value: new THREE.Vector3(0, 0, 90) }, uGround: { value: -46 } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: GRAIN + /* glsl */`
      varying vec3 vP; uniform sampler2D uA, uB; uniform float uT, uEmber, uDim, uGround; uniform vec3 uMist, uGlow, uCrown, uInk, uFloor, uLog; uniform vec4 lgText; uniform vec2 lgRes; uniform float uShade;
      vec2 hang(vec3 o, vec3 d, float R){ float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - R * R, t = (-b + sqrt(max(b * b - a * c, 0.))) / max(a, 1e-5); vec3 q = o + d * t; return vec2(atan(q.x, -q.z) * 57.29578 / ${SPAN.toFixed(1)} + .5, q.y / R); }
      void main(){
        vec3 d = normalize(vP), o = cameraPosition - vec3(uLog.x, 0., uLog.y); float up = d.y, az = atan(d.x, -d.z) * 57.29578;
        float drift = gn(vec3(az * .035 + uT * .010, up * 3.2 - uT * .006, uT * .012)), heart = exp(-pow((az + 2.) / 25., 2.));
        // the sky in the mist: a pale heart low behind the log, closing to ink under the crowns
        vec3 col = mix(uMist, uCrown, smoothstep(.06, .62, up)); col = mix(col * .62, col, .35 + .65 * exp(-pow(az / 34., 2.)));
        float hv = exp(-pow((up - .10) / .22, 2.)); col += uGlow * heart * hv * (.58 + .16 * drift);
        vec3 air = col; float ea = az + 11.; // the last light lies behind every trunk: a wide low breath of amber, brightest in one place
        col += uEmber * (vec3(.200, .088, .042) * exp(-pow(ea / 13., 2.)) * exp(-pow((up - .022) / .050, 2.)) + vec3(.42, .165, .052) * exp(-pow(ea / 5., 2.)) * exp(-pow((up - .014 - .006 * drift) / .017, 2.)));
        for (int i = 0; i < 5; i++) {
          float f = float(i) / 4., R = i == 0 ? 2600. : i == 1 ? 1500. : i == 2 ? 900. : i == 3 ? 560. : 330.; vec2 q = hang(o, d, R), uv = vec2(q.x, (q.y - ${LOW.toFixed(2)}) / ${TALL.toFixed(2)});
          vec4 t = i < 3 ? texture2D(uA, uv, .3) : texture2D(uB, uv, i == 3 ? .9 : 2.2); float c = i == 0 ? t.r : i == 1 ? t.g : i == 2 ? t.b : i == 3 ? t.r : t.g;
          float low = smoothstep(.26 - .05 * f, -.07, q.y + .055 * sin(q.x * (31. - 14. * f) + f * 9. + uT * .02 * (1. + f)) + .045 * drift);
          vec3 trunk = mix(air, uInk, mix(.16, .93, pow(f, .85))); trunk = mix(trunk, air, low * mix(.95, .62, f));
          col = mix(col, trunk, c * mix(.9, 1., f)); col = mix(col, mix(uMist, air, .6) * 1.03, low * .15 * (1. - f * .4));
        }
        // the floor, dissolving into the same mist
        if (up < 0.) { float t = (uGround - cameraPosition.y) / min(up, -1e-4); vec3 q = cameraPosition + d * t; float r = length(q.xz - uLog.xy), k = smoothstep(96., 560., r);
          if (k < 1.) { float px = t * .0012, l = gn(vec3(q.xz * .035, 1.)) * .5 + gn(vec3(q.xz * .13, 5.)) * .36 * smoothstep(3., .5, px); vec3 fl = uFloor * (1. + .75 * l) + uFloor * vec3(.35, .9, .55) * smoothstep(.1, .8, l) * .8; fl *= mix(.30, 1., smoothstep(uLog.z * .9, uLog.z * 1.6, r)); col = mix(fl, col, k); } }
        // the crowns close over the top of the frame, and the mist thins to ink where words stand
        vec2 at = gl_FragCoord.xy / lgRes; col *= mix(vec3(1.), vec3(.40, .46, .50), uShade * smoothstep(.78, .955, at.y)); col *= mix(vec3(1.), vec3(.62, .66, .69), uShade * smoothstep(lgText.z, lgText.w, dot(at, lgText.xy)));
        gl_FragColor = vec4(col * uDim, 1.);
      }`,
  });
  u.uShade = { value: 1 }; const size = new THREE.Vector2(); // u.lgText and u.lgRes are shared with the log and the moss
  Object.assign(u, words);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 20), mat); mesh.frustumCulled = false; mesh.layers.enable(1);
  mesh.onBeforeRender = (r, s, cam) => { u.uShade.value = cam.userData.mirror ? 0 : 1; if (!cam.userData.mirror) { r.getDrawingBufferSize(size); u.lgRes.value.set(size.x, size.y); } mesh.matrixWorld.makeTranslation(cam.matrixWorld.elements[12], cam.matrixWorld.elements[13], cam.matrixWorld.elements[14]); };
  return { mesh, u, dispose() { A.dispose(); B.dispose(); } };
}

/** What the lacquer sees: a gap in the canopy, bright slots between trunks, one ember low down. All edges are mist-soft. */
export const forestLight = (kit) => kit.studio(kit.renderer, {
  top: ['#24343e', 1], mid: ['#3a4f58', 1], low: ['#0b0f12', 1], size: 512,
  cards: [
    { pos: [-4, 18, 5], size: [15, 6.5], color: '#dbe6ec', power: 1.5, soft: 1, round: 1 },
    { pos: [-15, 12, -2.5], size: [15, 15], color: '#e3edf2', power: 1.8, soft: 0.6, round: 0.8 },
    { pos: [10, 14, -9], size: [9, 4], color: '#c6d8e0', power: 3.0, soft: 0.8, round: 0.9 },
    { pos: [-18, 8, 6], size: [3.4, 20], color: '#c9dbe2', power: 1.3, soft: 1, round: 1 },
    { pos: [20, 6, 0], size: [3.0, 17], color: '#93b2bd', power: 1.6, soft: 0.8, round: 0.9 },
    { pos: [-10, 6, -18], size: [6, 15], color: '#9fbac4', power: 1.3, soft: 0.8, round: 0.9 },
    { pos: [9, 6, -18], size: [8, 14], color: '#a9c2ca', power: 1.4, soft: 0.8, round: 0.9 },
    { pos: [14, 1.2, -14], size: [9, 1.7], color: '#ff9445', power: 1.5, soft: 0.7, round: 1 },
  ],
});
