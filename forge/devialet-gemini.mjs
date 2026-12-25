// Devialet Gemini II, Opéra de Paris edition. Right bud, millimetres.
// Measured in research/devialet-gemini.md: there Z = 0 is the white lip; here everything sits Z0 further out so the bud turns about its own middle.
import * as S from './sdf.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { hypot, abs, max, min, sqrt, cos, sin, PI, pow, sign } = Math, { clamp, mix, smoothstep } = S;
const Z0 = 8;
const bud = (f) => S.at(f, 0, 0, Z0), bb = (lo, hi) => [[lo[0], lo[1], lo[2] + Z0], [hi[0], hi[1], hi[2] + Z0]];

// ───────── shared outlines
/** Distance to the pill's spine: every stadium in the bud is a level set of this. */
const spine = (x, y, h = 3.5) => hypot(x, y - clamp(y, -h, h));
const quarter = (cx, cy, a, b, n, count, from = 0) => Array.from({ length: count + 1 }, (_, i) => { // superellipse quarter, 0 = +x axis … 1 = +y axis
  const t = (from + (1 - from) * (i / count)) * (PI / 2); return [cx + a * pow(cos(t), 2 / n), cy + b * pow(sin(t), 2 / n)];
});
const flip = (p) => p.slice().reverse();

// body section (distance from spine, z): flat lip, soft shoulder, barrel, domed back
const bodySection = [[-3, 0], [0, 0], ...flip(quarter(6.72, -1.25, 1.2, 1.25, 2.3, 18)), ...quarter(3.0, 7.3, 5.0, 4.05, 2.35, 34).map(([q, z]) => [q, -z]), [0, -11.35], [-3, -11.35]];
const clean = (pts) => pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
const poly = S.polygon2(clean(bodySection)), body = (x, y, z) => poly(spine(x, y), z);

// neck: flows out of the lower end wall, leaves a clear shoulder above
const neckLoft = S.loft([
  { z: -17.9, x: 2.44, y: -5.09, rx: 3.6, ry: 3.6 }, { z: -16.2, x: 1.98, y: -4.92, rx: 4.0, ry: 4.05 }, { z: -14.2, x: 1.38, y: -4.7, rx: 5.0, ry: 5.1 },
  { z: -12.2, x: 0.75, y: -4.42, rx: 6.25, ry: 6.35 }, { z: -10.2, x: 0.25, y: -4.1, rx: 7.1, ry: 7.2 }, { z: -8.2, x: 0, y: -3.9, rx: 7.3, ry: 7.4 }], 0.35);
const AX = [0.29, -0.12, -0.95], AL = hypot(...AX), ax = AX.map((v) => v / AL), ROOT = [0.3, -4.2, -10.5], along = (t) => ROOT.map((v, k) => v + ax[k] * t);
const RIM = 7.45, neck = S.blend(0.5, neckLoft, S.rod(along(5), along(9.2), 3.05, 2.95)), under = (x, y, z) => spine(x, y) - 7.835; // under: keeps the neck flush with the barrel below
const onAxis = (f, t) => S.aim(f, ax, along(t));

// openings
const PUCK = -3.5, SEAM = -8.7, OPEN = 6.375;
const arch = (x, y) => { const a = hypot(x, max(y - 6.62, 0)) - 2.45, u = hypot(x, y - PUCK), b = 6.52 - u, k = 0.45, h = max(k - abs(a - b), 0) / k; return max(max(a, 1.5 - y), b) + h * h * h * k * (1 / 6) * (y > 1 ? 1 : 0); };
const lowWin = (x, z) => S.rect2(2.55, 1.74, 1.72)(x, z + 3.3), oval = S.ellipse2(1.95, 0.82);
const prism = (f2, lo) => (x, y, z) => max(f2(x, y), lo - z);

// the gold bowl
const depth = (x, y) => { const e = clamp((OPEN - 0.03 - spine(x, y)) / 4.3), D = mix(1.18, 1.72, smoothstep(8.5, 1.2, y)); return 0.13 + D * (1 - pow(1 - e, 2.5)); };
const bowl = S.normalized((x, y, z) => z + depth(x, y), 0.01);

const slot = (s) => S.at(S.box(0.45, 2.0, 0.35, 0.33), s * 7.98, 4.8, -5.8), hole = (s) => S.at(S.rot(S.cylinder(0.27, 1.1, 0.02), 0, 90, 0), s * 7.2, 3.16, -5.8);
const slots = (f) => (x, y, z) => f(1)(abs(x), y, z);

// ───────── geometry helpers
/** Sweep an open section [[q, z]…] round a stadium with spine half length h. axis 'z': spine along Y, height along Z (bud). axis 'y': spine along X, height along Y (case). */
function around(section, h, { axis = 'z', seg = 72, crease = 0.82, open } = {}) {
  const P = [], N = [], I = [], pts = section, runs = []; let run = [0];
  const nrm = (i) => { const a = pts[i], b = pts[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  for (let i = 1; i < pts.length - 1; i++) { const a = nrm(i - 1), b = nrm(i); if (a[0] * b[0] + a[1] * b[1] < crease) { run.push(i); runs.push(run); run = [i]; } else run.push(i); }
  run.push(pts.length - 1); runs.push(run);
  const ring = []; for (let k = 0; k < 2; k++) for (let i = 0; i <= seg; i++) { const a = k * PI + (i / seg) * PI; ring.push([cos(a), sin(a), k ? -h : h]); }
  if (open) ring.unshift(...ring.splice(seg + 1).map((v) => v)), ring.unshift([-1, 0, -open]), ring.push([-1, 0, open]); else ring.push(ring[0]); // open: leave a gap 2 × open wide at the back
  for (const r of runs) {
    const base = P.length / 3, m = r.length;
    for (const [c, s, o] of ring) for (let j = 0; j < m; j++) {
      const i = r[j], A = j > 0 ? nrm(r[j - 1]) : null, B = j < m - 1 ? nrm(i) : null, n = A && B ? [A[0] + B[0], A[1] + B[1]] : A || B, l = hypot(...n), [q, z] = pts[i], u = q * c, v = o + q * s, nu = (n[0] / l) * c, nv = (n[0] / l) * s, nz = n[1] / l;
      if (axis === 'z') { P.push(u, v, z); N.push(nu, nv, nz); } else { P.push(v, z, u); N.push(nv, nz, nu); }
    }
    for (let i = 0; i < ring.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = base + i * m + j, b = a + m; I.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
/** The outer few tenths of the gold bowl, swept exactly along the opening so the lip is knife clean. */
function lip() {
  const P = [], N = [], I = [], ring = [], Q = 6.24, qs = [5.6, 5.72, 5.84, 5.94, 6.02, 6.09, 6.15, 6.2, Q], edge = [[6.27, 0.02], [6.298, 0.028], [6.322, 0.02], [6.338, 0], [6.345, -0.03], [6.345, -0.9]];
  for (let k = 0; k < 2; k++) for (let i = 0; i <= 72; i++) { const a = k * PI + (i / 72) * PI; ring.push([cos(a), sin(a), k ? -3.5 : 3.5]); }
  const path = []; ring.forEach((v, i) => { path.push(v); const w = ring[(i + 1) % ring.length]; if (w[2] !== v[2]) for (let j = 1; j < 16; j++) path.push([v[0], 0, mix(v[2], w[2], j / 16)]); }); path.push(path[0]);
  for (const [c, sn, o] of path) {
    const put = (q, z, n) => { P.push(q * c, o + q * sn, z); const l = hypot(...n); N.push(n[0] / l, n[1] / l, n[2] / l); };
    for (const q of qs) { const x = q * c, y = o + q * sn, e = 1e-3; put(q, -depth(x, y) + 0.003, [(depth(x + e, y) - depth(x - e, y)) / (2 * e), (depth(x, y + e) - depth(x, y - e)) / (2 * e), 1]); }
    const zE = -depth(Q * c, o + Q * sn) + 0.003, sec = [[Q, zE], ...edge.map(([q, d]) => [q, zE + d])];
    for (let j = 1; j < sec.length; j++) { const a = sec[j - 1], b = sec[min(j + 1, sec.length - 1)], dq = b[0] - a[0], dz = b[1] - a[1]; put(...sec[j], [-dz * c, -dz * sn, dq]); }
  }
  const m = qs.length + edge.length; for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g.translate(0, 0, Z0);
}
/** Lathe round Z at (cx, cy) with crisp corners where the section turns sharply. */
const turned = (section, cx, cy, dz = 0, seg = 144) => around(section, 0, { seg: seg / 2 }).translate(cx, cy, dz);
const cap = (g) => { g.deleteAttribute('uv'); return g; };

// ───────── ear tip
const tipOut = [[5.5, -0.03], [5.62, 0.0], [5.7, 0.08], ...Array.from({ length: 8 }, (_, i) => { const t = 0.2 + (i / 8) * 2.2; return [6 - 0.27 * ((2.4 - t) / 2.2) ** 2, t]; }), ...quarter(2.36, 2.4, 3.64, 5.12, 2.12, 14), [2.2, 7.5], [2.08, 7.38], [2.03, 7.2], [2.02, 6.9]];
const tipIn = S.spline([[3.28, 0.5], [3.28, 2.6], [3.5, 4.0], [4.15, 4.4], [4.9, 3.75], [5.38, 2.4], [5.42, 1.3], [5.33, 0.35], [5.31, 0.14], [5.38, 0.02]], 20);
const tipLoop = clean([...tipOut, [2.02, 0.5], ...tipIn, tipOut[0]]);
const grille2 = (x, y) => {
  const r = hypot(x, y); let d = r - 2.1; d = max(d, 0.2 - r);
  const c = Math.SQRT1_2, X = abs(x * c - y * c), Y = abs(x * c + y * c), lo = min(X, Y), hi = max(X, Y);
  d = max(d, -(hypot(max(abs(hi - 1.2) - 0.3, 0), lo) - 0.2)); // four rounded slots
  const u = max(abs(x), abs(y)), v = min(abs(x), abs(y)); d = max(d, -(max(max(1.05 - u, r - 1.8), v - 0.5 - (u - 1.05) * 0.18) - 0.03)); // four wedges
  return d;
};

// ═════════ the case (Y up, X wide, +Z front, closed; base stands on y = 0)
const CH = 19.05, CR = 13.55, LIP = 26.75 + 7.75; // LIP: height of a seated bud's white lip
const cq = (x, z) => hypot(x - clamp(x, -CH, CH), z);
const terraceAt = (n, step = (pts) => S.spline(pts, n)) => [ // [inset, height above the seam]
  ...step([[0, 0], [0.06, 1.6], [0.14, 3.2], [0.22, 3.92], [0.36, 4.14], [0.54, 4.2]]), ...step([[0.54, 4.24], [0.74, 5.2], [0.92, 6.02], [1.1, 6.36], [1.48, 6.45]]),
  ...step([[1.48, 6.49], [1.92, 7.4], [2.5, 8.2], [2.96, 8.48]]), ...step([[2.96, 8.52], [3.65, 9.35], [4.45, 9.98], [4.79, 10.08]]), ...step([[4.79, 10.12], [5.7, 10.8], [6.7, 11.22], [7.35, 11.31]])];
const terrace = terraceAt(12), terraceSkin = terraceAt(6);
// Terraces are swept exactly (skin); the solid behind them is meshed a hair further in.
const sunk = (i, h) => i + 0.07 * smoothstep(3.0, 3.6, h);
const baseY = 9.48, baseH = (h) => baseY - (h < 4.21 ? h * 0.56 : 2.35 + (h - 4.2) * (7.13 / 7.11));
const lidSkin = () => around([...terraceSkin.filter(([, h]) => h > 2.6).map(([i, h]) => [CR + 0.07 - i, lidY + h]), [0, lidY + 11.312]], CH, { axis: 'y', seg: 36 });
const baseSkin = () => around([[0, baseH(11.312)], ...flip(terraceSkin.map(([i, h]) => [CR + 0.07 - i, baseH(h)])), [CR + 0.02, baseY], [CR - 0.6, baseY]].slice(5), CH, { axis: 'y', seg: 36 });
const lidY = 27.86, lidPoly = S.polygon2(clean([[-3, lidY], [CR + 0.07, lidY], ...terrace.map(([i, h]) => [CR + 0.07 - sunk(i, h), lidY + h - 0.05 * smoothstep(3, 3.6, h)]), [-3, lidY + 11.26]]));
const basePoly = S.polygon2(clean([[-3, 0.05], ...flip(terrace.map(([i, h]) => [CR - 0.01 - i, max(baseH(h) + 0.05, 0.05)])).filter(([, y]) => y < baseY - 0.06), [CR - 0.01, baseY - 0.05], [-3, baseY - 0.05]]));
const inBud = (f) => (x, y, z) => f(-z, 17 - abs(x), y - LIP); // case space → a seated bud's space (mirrored for the left)
const pill = (r, h) => (x, y) => spine(x, y, h) - r;
const lid = (() => {
  const outer = (x, y, z) => lidPoly(cq(x, z), y), boss = S.at(S.box(15.5, 3.2, 1.7, 0.6), 0, 30, 12.6), // the wall is thicker behind the thumb notch
    hollow = S.carve(0.6, S.trim(2.4, (x, y, z) => cq(x, z) - 12.35, (x, y, z) => y - 32.3), boss);
  const dish = (x, y, z) => { const a = (hypot(z / 10, (abs(x) - 17) / 13) - 1) * 10, b = y - 36.6, k = 8, /* soft ovals */ h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * h * k / 6; };
  const notch = (x, y, z) => max(S.rect2(13.92, 1.97, 1.12)(x, y - lidY), 12.13 - z), hinge = (x, y, z) => max(max(abs(x) - 15.15, y - 28.75), z + 10.7);
  return S.carve(0.12, S.carve(1.4, outer, S.blend(2.4, hollow, dish)), notch, hinge);
})();
/** The thumb notch, drawn exactly: soft bevel, steep wall, small cove, and a floor that runs down past the seam. It lies a hair proud of the hole cut in the lid. */
function recess() {
  const skin = terraceSkin.filter(([, h]) => h < 4), ins = (h) => { for (let i = 1; i < skin.length; i++) if (h <= skin[i][1]) return mix(skin[i - 1][0], skin[i][0], (h - skin[i - 1][1]) / (skin[i][1] - skin[i - 1][1])); return skin.at(-1)[0]; };
  const HX = 13.8, R = 1, top = lidY + 1.85, low = lidY - 0.05, path = [[-HX, low, -1, 0], [-HX, top - R, -1, 0]];
  for (let i = 1; i <= 12; i++) { const a = PI - (i / 12) * (PI / 2); path.push([-HX + R + R * cos(a), top - R + R * sin(a), cos(a), sin(a)]); } for (const p of flip(path)) path.push([-p[0], p[1], -p[2], p[3]]);
  const sec = [[0.38, 0.012], [0.3, 0.012]]; for (let i = 1; i <= 8; i++) { const a = (i / 8) * (PI / 2); sec.push([0.3 - 0.34 * sin(a), 0.012 - 0.34 * (1 - cos(a))]); } for (let i = 0; i <= 6; i++) { const a = (i / 6) * (PI / 2); sec.push([-0.09 - 0.24 * (1 - cos(a)), -1.13 - 0.24 * sin(a)]); }
  const P = [], N = [], I = [], m = sec.length, put = (x, y, z, n) => { P.push(x, y, z); N.push(...n); return P.length / 3 - 1; };
  for (const [x, y, u, v] of path) sec.forEach(([d, dz], j) => { const a = sec[max(j - 1, 0)], b = sec[min(j + 1, m - 1)], t = [b[1] - a[1], a[0] - b[0]], l = hypot(...t), X = x + u * d, Y = y + v * d; put(X, Y, 13.62 - ins(Y - lidY) + dz, [(t[0] / l) * u, (t[0] / l) * v, t[1] / l]); });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const inner = path.map((_, i) => i * m + m - 1), z = P[inner[0] * 3 + 2], ring = [...inner.map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]), ...[[HX + 0.1, low], [HX + 0.1, 27.42], [-HX - 0.1, 27.42], [-HX - 0.1, low]].map(([x, y]) => [x, y, z])], ids = ring.map((p) => put(...p, [0, 0, 1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(p[0], p[1])), [])) { const q = (k) => ring[k], s = (q(b)[0] - q(a)[0]) * (q(c)[1] - q(a)[1]) - (q(b)[1] - q(a)[1]) * (q(c)[0] - q(a)[0]); I.push(...(s > 0 ? [ids[a], ids[b], ids[c]] : [ids[a], ids[c], ids[b]])); }
  for (let t = 0; t < I.length; t += 3) { const v = [0, 1, 2].map((k) => new THREE.Vector3().fromArray(P, I[t + k] * 3)), g = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])), n = new THREE.Vector3().fromArray(N, I[t] * 3).add(new THREE.Vector3().fromArray(N, I[t + 1] * 3)).add(new THREE.Vector3().fromArray(N, I[t + 2] * 3)); if (g.dot(n) < 0) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const well = S.blend(1.0, S.trim(3.2, (x, y, z) => spine(x, y) - 8.38, (x, y, z) => -11.75 - z), S.rod([0.9, -4.55, -11], [3.0, -5.3, -18.6], 7.35, 7.2));
const deck = (() => {
  const solid = S.trim(0.5, (x, y, z) => cq(x, z) - (y < 9.7 ? 12.2 : 12.84), (x, y, z) => y - 27.5 + 0.0009 * z * z, (x, y, z) => 6.9 - y);
  return S.carve(0.35, solid, inBud(well));
})();
const band = () => mergeGeometries([around([[12.9, 21.9], [12.9, 9.66], [12.99, 9.57], [13.46, 9.57], [13.55, 9.66], [13.55, 21.9]], CH, { axis: 'y', seg: 80 }), around([[13.55, 21.9], [13.55, 27.68], [13.46, 27.77], [12.99, 27.77], [12.9, 27.68], [12.9, 21.9]], CH, { axis: 'y', seg: 80, open: 15.1 })]);
const pins = () => mergeGeometries([[2.85, 7.35], [-2.85, 7.35], [4.45, 5.7], [-4.45, 5.7]].flatMap(([bx, by]) => [1, -1].map((s) => {
  const g = new THREE.LatheGeometry([[0, 0.95], [0.2, 0.93], [0.3, 0.8], [0.32, 0.3], [0.55, 0.28], [0.58, 0.2], [0.58, -0.4]].map(([r, y]) => new THREE.Vector2(r, y)), 20); return cap(g.translate(s * (17 - by), LIP - 11.75, -bx));
})));

export default {
  slug: 'devialet-gemini',
  materials: {
    shell: { color: '#edecea', roughness: 0.52 },
    disc: { color: '#f0f1f2', roughness: 0.34 },
    gold: { color: '#dcc28c', metalness: 1, roughness: 0.28 },
    bead: { color: '#e6cc92', metalness: 1, roughness: 0.12 },
    steel: { color: '#8c8882', metalness: 1, roughness: 0.35 },
    grey: { color: '#a9a7a4', roughness: 0.5 },
    nickel: { color: '#a5a09a', metalness: 1, roughness: 0.3 },
    black: { color: '#0b0a0a', roughness: 0.75 },
    gloss: { color: '#0d0c0e', roughness: 0.08, clearcoat: 1 },
    tip: { color: '#e4e2e1', roughness: 0.4 },
    casewhite: { color: '#e9e8e6', roughness: 0.5 },
    deckwhite: { color: '#e6e5e3', roughness: 0.36 },
    band: { color: '#d9c18f', metalness: 1, roughness: 0.32 },
  },
  pivots: { 'case/lid': [0, 28.0, -12.75] },
  parts: [
    { name: 'barrel', material: 'shell', cell: 0.12, tol: 0.011, bounds: bb([-8.4, -11.9, -9], [8.4, 11.9, 0.4]), sdf: bud((() => {
      const wall = S.trim(0.07, body, (x, y, z) => SEAM + 0.06 - z), pocket = prism((x, y) => spine(x, y) - (OPEN + 0.035), -3.4);
      const win = (x, y, z) => max(lowWin(x, z) - 0.05, max(y + 8, -body(x, y, z) - 0.55)), mk = (x, y, z) => max(oval(x, z + 5) - 0.03, max(8 - y, -body(x, y, z) - 0.3));
      return S.carve(0.07, wall, pocket, win, mk, slots(slot), slots(hole));
    })()) },
    { name: 'backshell', slack: 2.2, material: 'shell', cell: 0.13, tol: 0.009, bounds: bb([-8.7, -12.4, -23], [8.9, 12.2, -8.2]), sdf: bud(S.trim(0.07, S.trim(0.5, S.blend(2.6, body, neck), under), (x, y, z) => z - SEAM + 0.06)) },
    { name: 'seam', material: 'black', geometry: () => around([[7.2, SEAM + 0.3], [7.62, SEAM + 0.3], [7.62, SEAM - 0.3], [7.2, SEAM - 0.3]], 3.5).translate(0, 0, Z0) },
    { name: 'hairline', material: 'black', geometry: () => around([[OPEN + 0.05, -0.13], [OPEN - 0.06, -0.13]].reverse(), 3.5).translate(0, 0, Z0) },
    { name: 'scoop', material: 'gold', cell: 0.08, tol: 0.008, polish: 1.4, /* 8 slabs of 2 mm, so no join crosses the visible gold */ bounds: bb([-6.8, -10.4, -8.05], [6.8, 10.4, 7.95]), sdf: bud((() => {
      const plate = S.trim(0.06, bowl, (x, y, z) => spine(x, y) - 5.78, (x, y, z) => -3.1 - z);
      return S.carve(0.13, plate, (x, y, z) => max(arch(x, y), -0.42 - bowl(x, y, z)));
    })()) },
    { name: 'scooplip', material: 'gold', geometry: lip },
    { name: 'mesh', material: 'steel', cell: 0.1, tol: 0.003, bounds: bb([-2.9, 1.6, -2.9], [2.9, 9.6, 0.1]), sdf: bud((x, y, z) => max(max(bowl(x, y, z) + 0.13, -0.6 - bowl(x, y, z)), arch(x, y) + 0.05)) },
    { name: 'meshwell', material: 'black', cell: 0.16, tol: 0.02, bounds: bb([-3, 1.4, -3.2], [3, 9.7, 0.1]), sdf: bud((x, y, z) => max(max(bowl(x, y, z) + 0.3, -0.7 - bowl(x, y, z)), arch(x, y) - 0.04)) },
    { name: 'bead', material: 'bead', geometry: () => new THREE.TorusGeometry(6.0, 0.265, 12, 144).translate(0, PUCK, Z0 + 0.27) },
    { name: 'puck', material: 'bead', geometry: () => turned([[6.0, 0.16], [6.2, 0.16], [6.25, 0.14], [6.285, 0.1], [6.3, 0.04], [6.3, -2.4]].reverse(), 0, PUCK, Z0) },
    { name: 'disc', material: 'disc', geometry: () => turned([...Array.from({ length: 4 }, (_, i) => { const r = [0, 2.8, 4.8, 5.62][i]; return [r, 0.47 + 0.035 * (1 - (r / 5.62) ** 2)]; }), [5.68, 0.455], [5.715, 0.42], [5.725, 0.37], [5.725, 0.1]].reverse(), 0, PUCK, Z0) },
    { name: 'discgap', material: 'black', geometry: () => turned([[5.6, 0.2], [5.95, 0.2]].reverse(), 0, PUCK, Z0) },
    { name: 'voicemesh', material: 'steel', cell: 0.1, tol: 0.003, bounds: bb([-3, -11.9, -5.4], [3, -9.6, -1.2]), sdf: bud((x, y, z) => max(max(body(x, y, z) + 0.09, -0.4 - body(x, y, z)), max(lowWin(x, z) + 0.02, y + 9))) },
    { name: 'mark', material: 'grey', cell: 0.1, tol: 0.004, bounds: bb([-2.4, 10, -6.2], [2.4, 11.9, -3.8]), sdf: bud((x, y, z) => max(max(body(x, y, z) + 0.02, -0.25 - body(x, y, z)), max(oval(x, z + 5), 9 - y))) },
    { name: 'slotdark', material: 'black', geometry: () => mergeGeometries([1, -1].map((s) => cap(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 20).rotateZ(PI / 2).translate(s * 6.95, 3.16, Z0 - 5.8)))) },
    { name: 'slotfloor', material: 'grey', geometry: () => mergeGeometries([1, -1].map((s) => { const o = new THREE.Shape(); o.absarc(0, 1.7, 0.29, 0, PI); o.absarc(0, -1.7, 0.29, PI, 2 * PI); return cap(new THREE.ShapeGeometry(o, 12).rotateY((s * PI) / 2).translate(s * 7.56, 4.8, Z0 - 5.8)); })) }, // the slots read grey from end to end
    { name: 'pads', material: 'nickel', cell: 0.08, tol: 0.006, bounds: bb([-5.6, 4.6, -11.9], [5.6, 8.5, -10.4]), sdf: bud((x, y, z) => S.trim(0.05, (a, b, c) => body(a, b, c) - 0.03, (a, b) => min(hypot(abs(a) - 2.85, b - 7.35), hypot(abs(a) - 4.45, b - 5.7)) - 0.72, (a, b, c) => c + 10.7)(x, y, z)) },
    { name: 'padlines', material: 'black', cell: 0.09, tol: 0.006, bounds: bb([-5.7, 4.5, -11.9], [5.7, 8.6, -10.4]), sdf: bud((x, y, z) => max(max(body(x, y, z) - 0.006, min(hypot(abs(x) - 2.85, y - 7.35), hypot(abs(x) - 4.45, y - 5.7), hypot(x, y - 7.35) - 0.3) - 0.79), z + 10.6)) },
    { name: 'sensor', material: 'gloss', geometry: () => cap(new THREE.SphereGeometry(1, 40, 20, 0, 2 * PI, 0, PI / 2).scale(1.03, 0.26, 1.03).rotateX(-PI / 2).translate(0, 7.35, Z0 - 11.34)) },
    { name: 'eartip', material: 'tip', geometry: () => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...ax)), p = along(RIM); return around(tipLoop, 0, { seg: 40 }).applyQuaternion(q).translate(p[0], p[1], p[2] + Z0); } },
    { name: 'grille', material: 'tip', cell: 0.07, tol: 0.015, bounds: (() => { const a = along(RIM + 6.3); return bb(a.map((v) => v - 2.7), a.map((v) => v + 2.7)); })(), sdf: bud(onAxis(S.rot(S.extrude(grille2, 0.2, 0.05), 0, 0, 14), RIM + 6.3)) },
    { name: 'bore', material: 'black', geometry: () => { const g = cap(new THREE.CylinderGeometry(2.05, 2.05, 0.3, 40).rotateX(PI / 2)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...ax)), p = along(RIM + 5.3); return g.applyQuaternion(q).translate(p[0], p[1], p[2] + Z0); } },
    // ───────── case
    { name: 'case-base', group: 'case/base', noLite: true, material: 'casewhite', cell: 0.24, tol: 0.05, slack: 1.8, bounds: [[-33, -0.5, -14], [33, 10, 14]], sdf: S.carve(0.1, (x, y, z) => basePoly(cq(x, z), y),
      (x, y, z) => max(cq(x, z) - 12.3, 6.7 - y), (x, y, z) => max(cq(x, z) - 6.0, y - 0.35), (x, y, z) => max(S.rect2(4.35, 1.42, 1.4)(x, z), y - 9)) },
    { name: 'case-plate', group: 'case/base', noLite: true, material: 'grey', cell: 0.2, tol: 0.01, bounds: [[-26, -0.6, -7], [26, 1, 7]], sdf: (x, y, z) => max(max(cq(x, z) - 5.94, abs(y - 0.22) - 0.18), -S.rect2(4.6, 1.65, 1.6)(x, z)) },
    { name: 'case-usb', group: 'case/base', noLite: true, material: 'nickel', cell: 0.1, tol: 0.004, bounds: [[-5, -0.4, -2], [5, 3.2, 2]], sdf: (x, y, z) => max(abs(S.rect2(4.42, 1.5, 1.48)(x, z)) - 0.14, abs(y - 1.4) - 1.45) },
    { name: 'case-usbdark', group: 'case/base', noLite: true, material: 'black', geometry: () => cap(new THREE.BoxGeometry(8.7, 0.2, 2.9).translate(0, 2.2, 0)) },
    { name: 'case-band', group: 'case/base', noLite: true, material: 'band', geometry: band },
    { name: 'case-deck', group: 'case/base', noLite: true, material: 'deckwhite', cell: 0.18, tol: 0.035, slack: 1.8, bounds: [[-33, 6, -14], [33, 28, 14]], sdf: deck },
    { name: 'case-hinge', group: 'case/base', noLite: true, material: 'casewhite', cell: 0.14, tol: 0.006, bounds: [[-15.6, 21, -14.2], [15.6, 29.4, -10]], sdf: S.subtract(S.at(S.box(14.98, 3.32, 1.35, 0.35), 0, 25.3, -12.2), (x, y, z) => max(abs(x) - 1.8, max(28.2 - y, abs(z + 11.2) - 0.5))) },
    { name: 'case-pin', group: 'case/base', noLite: true, material: 'nickel', geometry: () => cap(new THREE.CylinderGeometry(0.42, 0.42, 30.1, 20).rotateZ(PI / 2).translate(0, 28.0, -10.95)) },
    { name: 'case-pogo', group: 'case/base', noLite: true, material: 'band', geometry: pins },
    { name: 'case-led', group: 'case/base', noLite: true, material: 'gloss', geometry: () => cap(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 28).rotateX(PI / 2).translate(0, 11.85, CR - 0.13)) },
    { name: 'case-lidskin', group: 'case/lid', noLite: true, material: 'casewhite', geometry: lidSkin },
    { name: 'case-recess', group: 'case/lid', noLite: true, material: 'casewhite', geometry: recess },
    { name: 'case-baseskin', group: 'case/base', noLite: true, material: 'casewhite', geometry: baseSkin },
    { name: 'case-lid', group: 'case/lid', noLite: true, material: 'casewhite', cell: 0.2, tol: 0.045, slack: 1.8, bounds: [[-33, 27.2, -14.2], [33, 39.8, 14.2]], sdf: lid },
  ],
};
