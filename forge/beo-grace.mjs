// Bang & Olufsen Beo Grace, Natural Aluminium. Millimetres, RIGHT bud.
// Frame as in research/beo-grace.md: stem axis = Y through (0,0); origin level with the centre of the disc behind the stem; +Z outer face, +X front of face.
import * as S from './sdf.js';
import * as THREE from 'three';
const { sin, cos, hypot, max, min, abs, PI } = Math;

const R = 3.23, TOP = 10.25, BOT = -21.05, SEAM = 0.36, AZ = 97 * S.DEG; // slots and contacts sit at this azimuth, from +Z toward -X
const unit = (v) => { const l = hypot(...v); return v.map((a) => a / l); };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ───────── a grid surface with exact finite-difference normals: P(u, v) => [x, y, z]
function sheet(us, vs, P, flip = false) {
  const pos = [], nor = [], idx = [], e = 1e-4, W = vs.length;
  for (const u of us) for (const v of vs) {
    const p = P(u, v), a = P(u + e, v), b = P(u - e, v), c = P(u, v + e), d = P(u, v - e);
    const n = cross(a.map((q, i) => q - b[i]), c.map((q, i) => q - d[i])), l = (hypot(...n) || 1) * (flip ? -1 : 1);
    pos.push(...p); nor.push(...n.map((q) => q / l));
  }
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j, b = a + W; flip ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  return { pos, nor, idx };
}
const merge = (...m) => {
  const g = new THREE.BufferGeometry(), pos = [], nor = [], idx = []; let o = 0;
  for (const s of m) { for (const v of s.pos) pos.push(v); for (const v of s.nor) nor.push(v); for (const i of s.idx) idx.push(i + o); o += s.pos.length / 3; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
};
const join = (...gs) => merge(...gs.map((g) => ({ pos: [...g.attributes.position.array], nor: [...g.attributes.normal.array], idx: g.index ? [...g.index.array] : [...Array(g.attributes.position.count).keys()] })));
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// ───────── stem: a perfect tube. The rear strip carries two slots and four flat contacts
const SLOTS = [TOP - 3.5, TOP - 27.9], PADS = [0, 1, 2, 3].map((i) => TOP - 20.42 - i * 1.11);
const slotD = (s, y, yc) => hypot(s, max(abs(y - yc) - 0.6, 0)) - 0.3, padD = S.rect2(0.75, 0.4, 0.1);
function tubeRadius(s, y) { // s = arc length from the strip's centre line
  let r = R;
  for (const c of SLOTS) { const d = slotD(s, y, c); if (d < 0.07) r -= 0.75 * S.smoothstep(0.02, -0.07, d) + 0.05 * S.smoothstep(0.07, 0, d) ** 2; }
  for (const c of PADS) { const d = padD(s, y - c); if (d < 0.1) r = S.mix(r, (R - 0.035) / cos(s / R), S.smoothstep(0, -0.03, d)) - 0.07 * Math.exp(-(((d - 0.02) / 0.028) ** 2)); }
  return r;
}
function stem() {
  const y0 = BOT + SEAM + 0.025, y1 = TOP - SEAM - 0.025, half = 0.95 / R;
  const P = (a, y) => { const r = tubeRadius(a * R, y); return [-sin(AZ + a) * r, y, cos(AZ + a) * r]; };
  const ys = [y0], dense = (a, b, st) => ys.push(a - 0.25, ...range(a, b, Math.ceil((b - a) / st)), b + 0.25);
  dense(SLOTS[1] - 1, SLOTS[1] + 1, 0.06); dense(PADS[3] - 0.5, PADS[0] + 0.5, 0.036); dense(SLOTS[0] - 1, SLOTS[0] + 1, 0.06); ys.push(y1);
  const strip = sheet(range(-half, half, 48), ys, P, true);
  // the rest: long unbroken facets, 1.5 degrees each, so a line of light stays straight
  const N = 224, as = range(half, 2 * PI - half, N), g = { pos: [], nor: [], idx: [] };
  const V = (a, y) => { g.pos.push(-sin(AZ + a) * R, y, cos(AZ + a) * R); g.nor.push(-sin(AZ + a), 0, cos(AZ + a)); return g.pos.length / 3 - 1; };
  const L = as.slice(1, -1).map((a) => [V(a, y0), V(a, y1)]);
  for (let i = 0; i < L.length - 1; i++) g.idx.push(L[i][0], L[i][1], L[i + 1][0], L[i + 1][0], L[i][1], L[i + 1][1]);
  const fan = (a, [lo, hi], left) => { // joins the dense column to one long facet without T-junctions
    const c = ys.map((y) => V(a, y)), m = c.length >> 1, tri = (p, q, r) => (left ? g.idx.push(q, p, r) : g.idx.push(p, q, r));
    for (let j = 0; j < c.length - 1; j++) tri(c[j], j < m ? lo : hi, c[j + 1]); tri(c[m], lo, hi);
  };
  fan(as[0], L[0], true); fan(as[N], L[L.length - 1], false);
  const end = (y, s) => { // rolled into the hairline seam
    const M = 224, rr = [[R, 0, 1, 0], [R - 0.012, 0.018, 0.7, 0.7], [R - 0.05, 0.03, 0, 1], [R - 0.3, 0.03, 0, 1]], q = { pos: [], nor: [], idx: [] };
    for (const [r, d, nr, ny] of rr) for (let i = 0; i <= M; i++) { const a = (i / M) * 2 * PI; q.pos.push(sin(a) * r, y + d * s, cos(a) * r); q.nor.push(sin(a) * nr, ny * s, cos(a) * nr); }
    for (let k = 0; k < rr.length - 1; k++) for (let i = 0; i < M; i++) { const a = k * (M + 1) + i, b = a + M + 1; s > 0 ? q.idx.push(a, a + 1, b, a + 1, b + 1, b) : q.idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return q;
  };
  return merge(strip, g, end(y1, 1), end(y0, -1));
}

// ───────── end caps, axis Y
const roundCap = (yIn, yOut) => (x, y, z) => { // tube end with a 0.36 rolled edge; yOut is the outer face
  const s = Math.sign(yOut - yIn), r = hypot(x, z), h = (y - yIn) * s, H = abs(yOut - yIn), k = 0.36, a = r - R + k, b = h - H + k;
  return min(max(min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - k, -h), max(r - 2.92, -h - 0.62, h - 0.1)); // plus a plug reaching down into the tube
};
const capTop = (() => { // ring, polished concave groove with six holes, raised button
  const rg = 1.89, w = 0.465, dp = 0.44, rad = (w * w + dp * dp) / (2 * dp), w6 = PI / 3;
  const channel = (x, y, z) => hypot(hypot(x, z) - rg, y - (TOP - dp + rad)) - rad;
  const holes = (x, y, z) => { let a = Math.atan2(z, x); a -= w6 * Math.round(a / w6); const r = hypot(x, z); return hypot(r * cos(a) - rg, r * sin(a)) - 0.36; };
  return S.carve(0.05, roundCap(TOP - SEAM + 0.025, TOP), channel, holes);
})();
const KA = 23 * S.DEG, kidney = (x, z) => { let a = Math.atan2(z, x); const w = PI / 2; a -= w * Math.round(a / w); const r = hypot(x, z), c = S.clamp(a, -KA, KA); return hypot(r * cos(a) - 1.86 * cos(c), r * sin(a) - 1.86 * sin(c)) - 0.47; };
const capBottom = S.carve(0.09, roundCap(BOT + SEAM - 0.025, BOT), (x, y, z) => kidney(x, z));

// ───────── the head: an egg leaning toward the ear, cut flat behind the stem
const FACE = -4.8, C = [0.35, 0.1, -10.25], E = [[-0.76, 0.61, 0.21], [0.35, 0.67, -0.66], [0.54, 0.43, 0.72]].map(unit), egg = S.ellipsoid(9.18, 8.14, 7.04);
const ellipsoid = (x, y, z) => { const p = [x - C[0], y - C[1], z - C[2]]; return egg(dot3(p, E[0]), dot3(p, E[1]), dot3(p, E[2])); };
const AX = unit([0.54, -0.3, -0.79]), BASE = [5.8, -3.75, -14.6]; // ear tip: axis, and centre of its open skirt
const LONG = (() => { const u = [sin(24 * S.DEG), cos(24 * S.DEG), 0], d = dot3(u, AX); return unit(u.map((v, i) => v - AX[i] * d)); })(), SHORT = cross(AX, LONG);
const tipSpace = (x, y, z) => { const p = [x - BASE[0], y - BASE[1], z - BASE[2]]; return [dot3(p, LONG), dot3(p, SHORT), dot3(p, AX)]; };
const crown = S.at(S.ellipsoid(7.5, 7.5, 6.3), 0, 0, -8.36); // coaxial with the disc: passes through the seam and the rim of the scoop
const snoutE = S.ellipsoid(6.15, 5.3, 8.6), snout = (x, y, z) => { const [a, b, s] = tipSpace(x, y, z); return snoutE(a, b, s + 6); };
const eggBody = S.blend(2.6, S.blend(1.2, S.offset(ellipsoid, 0.16), crown), snout);
const headRaw = S.trim(0.8, eggBody, S.at(S.ellipsoid(10.95, 10.95, 11.2), 0, 0, -14)); // so the egg meets the seam at one height all the way round

// the two pills on the inner face, each in a frame lying on the surface
const pill = (c, tilt, len, wid) => {
  let q = [...c]; const e = 0.01, grad = (p) => unit([0, 1, 2].map((k) => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return headRaw(...a) - headRaw(...b); }));
  for (let i = 0; i < 12; i++) { const n = grad(q), d = headRaw(...q); q = q.map((v, k) => v - n[k] * d); }
  const n = grad(q), t = [-cos(tilt * S.DEG), sin(tilt * S.DEG), 0], k = dot3(t, n), u = unit(t.map((v, i) => v - n[i] * k)), v = cross(n, u);
  const shape = (l, w) => (g = 0) => (x, y, z) => { const p = [x - q[0], y - q[1], z - q[2]]; return hypot(max(abs(dot3(p, u)) - (l - w) / 2, 0), dot3(p, v)) - w / 2 - g; };
  return { q, d: shape(len, wid), shape, near: (x, y, z) => hypot(x - q[0], y - q[1], z - q[2]) < 3.2 };
};
const vent = pill([0.6, 6.6, -15.3], 35, 4.0, 1.85), sensor = pill([-3.5, 4.0, -16.2], 28, 3.2, 1.9), slot = vent.shape(2.6, 0.9);
const cutIf = (d, k, tool) => S.carve(k, () => d, () => tool)(0, 0, 0);
const head = (x, y, z) => {
  const raw = headRaw(x, y, z); let d = cutIf(raw, 0.34, S.rect2(6.24, 3, 0.1)(hypot(x, y), z - FACE - 2.1)); // round seat for the outer face
  if (vent.near(x, y, z)) d = cutIf(d, 0.09, max(vent.d()(x, y, z), -raw - 0.3));
  if (sensor.near(x, y, z)) d = cutIf(d, 0.07, max(sensor.d()(x, y, z), -raw - 0.35));
  return d;
};
const inlay = (shape, g, sink, deep, k) => S.trim(k, (x, y, z) => headRaw(x, y, z) + sink, shape(-g), (x, y, z) => -(headRaw(x, y, z) + sink + deep));

// ───────── outer face: seam, raised cap, rim, finger scoop, and the small neck that holds the stem
const faceLine = S.spline([[0, -4.98], [1.6, -4.97], [3.0, -4.86], [3.9, -4.56], [4.4, -4.12], [4.64, -3.72], [4.8, -3.55], [4.98, -3.56], [5.32, -3.74], [5.7, -4.07], [5.97, -4.42], [6.1, -4.72]], 64);
const face = () => new THREE.LatheGeometry([...faceLine, [6.12, -4.82], [6.12, -5.9]].map(([r, z]) => new THREE.Vector2(max(r, 0), z)).reverse(), 168).rotateX(PI / 2);
const neck = S.carve(0.1, S.normalized((x, y, z) => { const t = S.clamp((z + 5) / 2.2), f = 0.7 * Math.exp(-max(z + 4.98, 0) / 0.2); return max(S.superellipse2(1.75 + 0.2 * t + f, 3.1 + 1.1 * t * t + f, 2.6)(x, y - 0.1), z + 2.75, -5.15 - z); }), (x, y, z) => hypot(x, z) - R - 0.03);

// ───────── ear tip: an oval bell with a rolled lip and an undercut skirt. [distance along the axis, half length, half width]
const SKIN = [[0, 6.118, 5.201], [0.048, 6.176, 5.25], [0.19, 6.224, 5.299], [0.57, 6.263, 5.349], [1.235, 6.282, 5.378], [2.66, 6.195, 5.339], [4.18, 5.867, 5.102], [5.51, 5.327, 4.63], [6.65, 4.574, 3.92], [7.457, 3.783, 3.132], [7.809, 3.242, 2.581], [7.847, 2.934, 2.265], [7.619, 2.721, 2.049], [7.03, 2.663, 1.97], [4.94, 2.644, 1.95], [3.23, 2.663, 1.97], [2.85, 2.895, 2.206], [3.135, 3.763, 3.054], [3.325, 4.535, 3.792], [2.47, 5.259, 4.482], [1.14, 5.578, 4.748], [0.38, 5.732, 4.886], [0.095, 5.829, 4.964], [0, 5.964, 5.063]];
function tip() {
  const n = 230, loop = S.spline(SKIN, n, true), at = (v) => { const f = ((v % n) + n) % n, i = Math.floor(f), t = f - i, a = loop[i], b = loop[(i + 1) % n]; return a.map((q, k) => q + (b[k] - q) * t); };
  return merge(sheet(range(0, 2 * PI, 168), range(0, n, n), (a, v) => { const [s, l, w] = at(v), A = l * cos(a), B = w * sin(a); return [0, 1, 2].map((k) => BASE[k] + AX[k] * s + LONG[k] * A + SHORT[k] * B); }));
}
const nozzle = S.trim(0.35, (x, y, z) => { const [a, b] = tipSpace(x, y, z); return S.ellipse2(2.62, 1.88)(a, b); }, (x, y, z) => tipSpace(x, y, z)[2] - 4.6, (x, y, z) => -2 - tipSpace(x, y, z)[2]);

// ───────── charging case. Its own frame: X width, Y up, +Z front, origin at the centre of the closed case
const HX = 29.75, HY = 23.5, HZ = 11.9, SL = Math.tan(13 * S.DEG), YF = HY - 17.4, split = (z) => YF + (HZ - z) * SL; // the lid line climbs to the rear
const cR = 10.4, brick = S.normalized((x, y, z) => { // corners flow in with continuous curvature
  const n = 2.45, qx = max(abs(x) - HX + cR, 0), qy = max(abs(y) - HY + cR, 0), qz = max(abs(z) - HZ + cR, 0), q = (qx ** n + qy ** n + qz ** n) ** (1 / n);
  return q > 0 ? q - cR : max(abs(x) - HX, abs(y) - HY, abs(z) - HZ);
});
const sn = unit([0, 1, SL]), over = (x, y, z) => sn[1] * (y - YF) + sn[2] * (z - HZ), BACK = -HZ + 1.25, GAP = 0.09; // over > 0 above the lid line
// diamond-cut lip: a bevel that follows the front round both corners and stops in a blunt rounded end, 57.5 wide. deg > 0 on the base, < 0 on the lid
const LIP = { deg: [27, 29], h: [1.85, 1.85], x: 28.75, r: 1.1 }, lipEnd = (x) => { const u = min(max((abs(x) - LIP.x + LIP.r) / LIP.r, 0), 1); return Math.sqrt(1 - u * u); };
const lip = (k) => { const s = sin(LIP.deg[k] * S.DEG), c = cos(LIP.deg[k] * S.DEG), sg = k ? -1 : 1; return (x, y, z) => (z < 1 ? -4 : c * brick(x, y, z) + s * (sg * over(x, y, z) + LIP.h[k] * lipEnd(x))); };
const inner = (t) => (x, y, z) => brick(x, y, z) + t, below = (g) => (x, y, z) => over(x, y, z) + g, above = (g) => (x, y, z) => g - over(x, y, z), front = (g) => (x, y, z) => BACK + g - z, rear = (g) => (x, y, z) => z - BACK + g;
const port = (x, y, z) => S.extrude((a, b) => hypot(max(abs(a) - 2.9, 0), b) - 1.6, 4)(x, z + 0.4, y + HY);
const baseShell = S.carve(0.08, S.trim(0.12, brick, below(GAP), front(0.04), lip(0), (x, y, z) => -inner(1.5)(x, y, z)), port);
const lidShell = S.trim(0.12, brick, above(GAP), front(0.04), lip(1), (x, y, z) => -inner(1.5)(x, y, z));

// how the right bud stands in the case: stem at the outer rear corner, inner face to the viewer
export const SEAT = { pos: [22.6, 9.4, -5.6], yaw: 146 * S.DEG };
const budBulk = (x, y, z) => {
  const c = cos(SEAT.yaw), s = sin(SEAT.yaw), p = abs(x) - SEAT.pos[0], q = z - SEAT.pos[2], a = p * c - q * s, b = y - SEAT.pos[1], e = p * s + q * c, t = tipSpace(a, b, e);
  return S.blend(1.2, () => max(hypot(a, e) - R, abs(b + 5.4) - 15.65), () => eggBody(a, b, e), () => S.ellipsoid(6.6, 5.6, 9)(t[0], t[1], t[2] + 0.4))(0, 0, 0);
};
const well = (dy) => (x, y, z) => budBulk(x, y - dy, z) - 0.45;
const cradle = S.carve(1.1, S.trim(0.5, inner(1.62), below(1.5), front(0.1)), well(0), well(3), well(6.5));
const lidLiner = S.trim(0.4, S.trim(0.3, inner(1.62), (x, y, z) => -inner(2.7)(x, y, z)), above(1), front(0.1));

// ───────── small flat things
const disc = (r, y) => new THREE.CircleGeometry(r, 64).rotateX(-PI / 2).translate(0, y, 0);
const rounded = (w, h, r) => { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, 1.5 * PI); s.absarc(x, -y, r, 1.5 * PI, 2 * PI); return s; };
const curved = (w, h, r, rad, yc) => { const g = new THREE.ShapeGeometry(rounded(w, h, r), 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = AZ - p.getX(i) / rad; p.setXYZ(i, -sin(a) * rad, p.getY(i) + yc, cos(a) * rad); } g.computeVertexNormals(); return g; };
const plates = (which, y) => join(...which.map((k) => { const s = new THREE.Shape(), a0 = (k * PI) / 2 - KA * 1.85, a1 = (k * PI) / 2 + KA * 1.85; s.absarc(0, 0, 2.45, a0, a1); s.absarc(0, 0, 1.25, a1, a0, true); return new THREE.ShapeGeometry(s, 16).rotateX(PI / 2).translate(0, y, 0); }));
const bar = (w, h, d, r) => new THREE.ExtrudeGeometry(rounded(w, h, r), { depth: d - 0.3, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -d / 2 + 0.15);

const bBox = [[-10.5, -11.5, -21.5], [12.5, 10.5, -2]], cBox = [[-30.2, -24, -12.4], [30.2, 24, 12.4]], vBox = [[-3, 3.5, -18], [4.2, 9.5, -12]], rimZ = HZ - 3;
export default {
  slug: 'beo-grace',
  materials: {
    mirror: { color: '#e6e7e8', metalness: 1, roughness: 0.06 },
    satin: { color: '#d2d3d5', metalness: 1, roughness: 0.34 },
    dark: { color: '#0b0b0c', roughness: 0.8 },
    head: { color: '#1c1c1e', roughness: 0.5 },
    glass: { color: '#0c0b0b', roughness: 0.14 },
    tip: { color: '#1e1e20', roughness: 0.72 },
    grille: { color: '#b9babc', metalness: 1, roughness: 0.36 },
    shell: { color: '#c6c7c9', metalness: 1, roughness: 0.46 },
    liner: { color: '#161617', roughness: 0.62 },
    panel: { color: '#141415', roughness: 0.5 },
    soft: { color: '#202023', roughness: 0.85 },
  },
  pivots: { 'case/lid': [0, split(BACK) + 0.4, BACK - 0.2] },
  parts: [
    { name: 'stem', material: 'mirror', geometry: stem },
    { name: 'cap-top', material: 'satin', sdf: capTop, bounds: [[-3.5, 9.1, -3.5], [3.5, 10.5, 3.5]], cell: 0.05, tol: 0.004, polish: 0.6 },
    { name: 'cap-bottom', material: 'satin', sdf: capBottom, bounds: [[-3.5, -21.3, -3.5], [3.5, -19.9, 3.5]], cell: 0.05, tol: 0.005, polish: 0.5 },
    { name: 'stem-dark', material: 'dark', geometry: () => join(disc(3, 9.36), plates([0, 2], -20.55), new THREE.CylinderGeometry(3.11, 3.11, 30.4, 96, 1, true).translate(0, (TOP + BOT) / 2, 0), curved(0.6, 1.8, 0.29, R - 0.5, SLOTS[0]), curved(0.6, 1.8, 0.29, R - 0.5, SLOTS[1])) },
    { name: 'stem-inserts', material: 'mirror', geometry: () => plates([1, 3], -20.62) },
    { name: 'head', material: 'head', sdf: head, bounds: bBox, cell: 0.075, tol: 0.008, polish: 0.42 },
    { name: 'face', material: 'head', geometry: face, tol: 0.002, polish: 0.8 },
    { name: 'neck', material: 'head', sdf: neck, bounds: [[-3.2, -5.4, -5.4], [3.2, 5.6, -1.9]], cell: 0.07, tol: 0.01, polish: 0.4 },
    { name: 'vent', material: 'head', sdf: S.carve(0.06, inlay(vent.d, 0.07, 0.03, 0.22, 0.09), slot()), bounds: vBox, cell: 0.06, tol: 0.003 },
    { name: 'vent-mesh', material: 'dark', sdf: inlay(slot, -0.12, 0.13, 0.12, 0.02), bounds: vBox, cell: 0.08 },
    { name: 'sensor', material: 'glass', sdf: inlay(sensor.d, 0.06, 0.02, 0.25, 0.12), bounds: [[-6.5, 1, -19], [-0.5, 7, -13]], cell: 0.06, tol: 0.003 },
    { name: 'nozzle', material: 'grille', sdf: nozzle, bounds: [[1, -10, -21.5], [13, 2, -11]], cell: 0.1 },
    { name: 'tip', material: 'tip', geometry: tip, tol: 0.008, polish: 0.4 },

    { name: 'case-shell', material: 'shell', group: 'case/base', sdf: baseShell, bounds: cBox, cell: 0.18, tol: 0.018, polish: 0.28 },
    { name: 'case-back', material: 'panel', group: 'case/base', sdf: S.trim(0.12, brick, below(GAP), rear(0.04)), bounds: cBox, cell: 0.2, tol: 0.014, polish: 0.3 },
    { name: 'cradle', material: 'liner', group: 'case/base', sdf: cradle, bounds: cBox, cell: 0.26, tol: 0.05, polish: 0.2 },
    { name: 'case-port', material: 'dark', group: 'case/base', geometry: () => new THREE.CapsuleGeometry(1.2, 5.4, 6, 20).rotateZ(PI / 2).scale(1, 0.4, 1).translate(0, -HY + 1.4, -0.4) },
    { name: 'magnet-base', material: 'panel', group: 'case/base', geometry: () => bar(7, 1.1, 1.5, 0.35).translate(0, split(rimZ) - 1.35, rimZ) },
    { name: 'hinge', material: 'mirror', group: 'case/base', geometry: () => bar(15, 3.6, 1.6, 0.6).translate(0, split(BACK) - 0.2, BACK + 1.6) },
    { name: 'lid-shell', material: 'shell', group: 'case/lid', sdf: lidShell, bounds: cBox, cell: 0.18, tol: 0.018, polish: 0.28 },
    { name: 'lid-back', material: 'panel', group: 'case/lid', sdf: S.trim(0.12, brick, above(GAP), rear(0.04)), bounds: cBox, cell: 0.2, tol: 0.014, polish: 0.3 },
    { name: 'lid-liner', material: 'liner', group: 'case/lid', sdf: lidLiner, bounds: cBox, cell: 0.26, tol: 0.05, polish: 0.2 },
    { name: 'lid-pads', material: 'soft', group: 'case/lid', geometry: () => join(...[-1, 1].map((s) => new THREE.CylinderGeometry(2.3, 2.45, 0.6, 40).translate(s * 19.4, 20.7, -2.6))) },
    { name: 'magnet-lid', material: 'panel', group: 'case/lid', geometry: () => bar(7, 1.1, 1.5, 0.35).translate(0, split(rimZ) + 1.35, rimZ) },
  ],
};
