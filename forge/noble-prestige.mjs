// Noble FoKus Prestige Encore, RIGHT bud, crown-upright frame. Proportions solved from posed photographs (see research/noble-prestige.md).
// No crown inlay or lettering is modelled: those are the maker's marks.
import * as S from './sdf.js';
const { hypot, abs, max, min, exp, PI } = Math;
const G = (v, w) => exp(-(v * v) / (w * w));

// ───────── faceplate outline, a guitar pick with the point down
export const OUTLINE = [[0, 10.8], [2.45, 10.2], [5.2, 9.4], [7.6, 8.4], [8.95, 7.1], [9.4, 5.6], [9.3, 3.7], [8.6, 0.9], [7.4, -1.7], [5.95, -4.2], [4.6, -6.5], [3.2, -8.75], [1.7, -10.3], [-0.1, -10.85], [-1.85, -10.25], [-3.4, -8.6], [-4.8, -6.75], [-6.15, -4.8], [-7.4, -2.7], [-8.4, -0.4], [-8.95, 1.6], [-8.95, 3.6], [-8.2, 5.8], [-6.75, 7.9], [-4.9, 9.55], [-2.6, 10.55]];
const pick = S.polygon2(S.spline2(OUTLINE, 150));

// ───────── nozzle axis, measured
export const MOUTH = [4.4, -7.2, -17.05];
const DIR = (() => { const d = [0.342, -0.152, -0.927], l = hypot(...d); return d.map((v) => v / l); })();
const along = (t, o = [0, 0, 0]) => MOUTH.map((v, i) => v + DIR[i] * t + o[i]);
const onAxis = (f) => S.aim(f, DIR, MOUTH);

const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + (h * h * h * k) / 6; };
// ───────── body: one lacquered skin
const block = (x, y, z) => {
  const front = S.smoothstep(-3, 7, x - 0.15 * y), low = S.smoothstep(6, -5, y);
  const H = 15.45 + 2.1 * G(y - 7.8, 2.8) + 0.5 * S.smoothstep(2, -5, y) - 2.2 * front * low; // low hill, valley for the pins, then the nozzle side
  const side = pick(x, y) - 0.12 * S.smoothstep(-2, -9, z) + 0.5 * S.smoothstep(-9, -17, z);
  return smax(side, -z - H, S.mix(7.2, 13.5, front));
};
const lobe = S.rod([2.2, -5.6, -8.5], along(1.5), 5.7, 5.25);
export const MICS = [[-0.15, 7.25], [0.25, -7.4]], LED = [0, 4.85], PINS = [[2.45, 3.15], [-0.65, 4.05]], VENT = [0.9, -10.6, -7.1];
// lacquer draws back from every drilled hole and leaves a soft funnel round it
const well = (d2, R, depth) => (d2 < R * R ? depth * (1 - d2 / (R * R)) ** 2 : 0);
const faceAt = (x, y) => -0.0016 * (x * x + y * y); // the plate is all but flat
const face = (x, y, z) => z - faceAt(x, y) + well((x - LED[0]) ** 2 + (y - LED[1]) ** 2, 0.8, 0.13) + MICS.reduce((s, [a, b]) => s + well((x - a) ** 2 + (y - b) ** 2, 1.75, 0.42), 0);
const raw = S.blend(5.2, block, lobe);
const skin = (x, y, z) => smax(smax(raw(x, y, z), face(x, y, z), 2.35), (x - MOUTH[0]) * DIR[0] + (y - MOUTH[1]) * DIR[1] + (z - MOUTH[2]) * DIR[2], 0.32);
const solid = S.normalized(skin, 0.01);
/** height of the back surface under (x, y) */
const backAt = (x, y) => { let a = -30, b = -6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (raw(x, y, m) > 0) a = m; else b = m; } return (a + b) / 2; };
const bore = ([x, y], r, depth) => S.at(S.cylinder(r, depth, 0), x, y, 0);
const pinWell = ([x0, y0]) => { const z0 = backAt(x0, y0); return S.at(S.cylinder(1.02, 0.55, 0.12), x0, y0, z0 - 0.2); };
const vent = (() => { const n = [0.05, -1, 0.02]; return S.rod(VENT.map((v, i) => v + n[i]), VENT.map((v, i) => v - n[i] * 1.6), 0.3); })();
const mouthBore = onAxis(S.cylinder(4.75, 1.2, 0));
const body = S.carve(0.3, solid, ...MICS.map((m) => bore(m, 0.5, 2.2)), bore(LED, 0.26, 1.2), ...PINS.map(pinWell), vent, mouthBore);

// ───────── nozzle: cone, neck, lip, recessed end
const P = (pts) => S.polygon2(pts);
const noz = S.revolve(P([[4.7, -1.0], [5.12, -0.9], [5.16, -0.05], [5.08, 0.12], [2.98, 2.12], [2.72, 2.3], [2.56, 2.52], [2.52, 2.8], [2.52, 5.72], [2.62, 5.86], [2.9, 5.92], [2.97, 6.02], [2.97, 7.2], [2.86, 7.34], [2.7, 7.4], [2.22, 7.4], [2.12, 7.3], [2.12, 6.6], [1.9, 6.6], [1.9, -1.0]]));
const vents = S.polar(S.aim(S.cylinder(0.33, 1.4, 0), [0.7, 0, 0.72], [4.05, 0, 1.08]), 3, 0.6);
const nozzle = onAxis(S.carve(0.14, noz, vents));

// ───────── ear tip: one moulded mushroom, sleeve inside
const tipOuter = S.spline([[5.62, 1.45], [5.98, 2.6], [6.2, 4.2], [6.22, 5.5], [5.95, 7.2], [5.3, 8.9], [4.35, 10.4], [3.35, 11.35], [2.75, 11.55]], 40);
const tipInner = S.spline([[3.35, 9.0], [4.2, 8.4], [4.95, 7.3], [5.4, 5.8], [5.55, 4.3], [5.42, 2.7], [5.18, 1.55]], 28);
const SEATED = -0.8, tip = onAxis(S.at(S.offset(S.revolve(P([...tipOuter, [2.35, 11.3], [2.18, 10.9], [2.18, 8.4], [2.6, 8.2], [2.6, 3.2], [3.3, 3.1], [3.35, 4.5], ...tipInner, [5.28, 1.38], [5.5, 1.36]])), 0.04), 0, 0, SEATED)); // pushed fully home, so only a line of nickel shows

// ───────── charging case. X width, Y up, Z to the front; closed; origin at its centre
const W = 34, D = 20, SEAM = 8.9, TOP = 18.2, BOT = -18.2;
const plan = (x, z) => { const q = S.rect2(W, D, 15.5)(x, z); return q + 0.55 * S.smoothstep(0, 1, (x / W) ** 2) * S.smoothstep(14, 20, abs(z)) + 0.45 * S.smoothstep(0, 1, (z / D) ** 2) * S.smoothstep(26, 34, abs(x)); };
const LEDY = SEAM - 12;
export const LEDS = [-5.85, -1.95, 1.95, 5.85];
const caseHull = (x, y, z) => { let s = plan(x, z); if (z > 14 && abs(y - LEDY) < 2) for (const a of LEDS) s += well((x - a) ** 2 + (y - LEDY) ** 2, 1.5, 0.3); const t = y - TOP + 0.0011 * x * x + 0.0032 * z * z; return smax(smax(s + 0.012 * max(0, -y - 4), t, 9.5), BOT - y, 5.5); };
const inner = (o) => (x, y, z) => plan(x, z) + o, within = (o) => (x, y, z) => caseHull(x, y, z) + o;
const notch = S.at(S.ellipsoid(6.5, 1.0, 1.6), 0, SEAM, D + 0.55);
const wBase = S.carve(0.7, S.trim(1.5, caseHull, S.plane([0, 1, 0], SEAM - 0.05)), S.intersect(inner(2.3), S.plane([0, -1, 0], 16.3)), notch);
const wLid = S.carve(0.7, S.trim(1.5, caseHull, S.plane([0, -1, 0], -SEAM - 0.05)), S.intersect(inner(2.3), within(2.3)), notch);
const zFront = (x, y) => { let a = 10, b = 26; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (caseHull(x, y, m) < 0) a = m; else b = m; } return a; };
const hole = (x) => S.at(S.cylinder(0.45, 2, 0), x, LEDY, D);
const usb = S.at(S.extrude(S.rect2(4.6, 1.7, 1.65), 3), 0, -1.5, -D - 0.5);
const base = S.carve(0.3, wBase, ...LEDS.map(hole), usb);

// how each bud lies in the case: face up, point outward
export const SEAT = { at: [14.2, 12.4, 0.4], rot: [-90, 0, 62] }; // degrees; first turn about Z (crown), then face up
const seat = (f, g = 0) => { const a = (-62 * PI) / 180, c = Math.cos(a), s = Math.sin(a); // bud point -> case point inverse
  return (x, y, z) => { const X = x - SEAT.at[0], Y = -(z - SEAT.at[2]), Z = y - SEAT.at[1]; return f(X * c - Y * s, X * s + Y * c, Z) - g; }; };
export const seatPoint = (p) => { const a = (62 * PI) / 180, c = Math.cos(a), s = Math.sin(a), X = p[0] * c - p[1] * s, Y = p[0] * s + p[1] * c; return [X + SEAT.at[0], p[2] + SEAT.at[1], -Y + SEAT.at[2]]; };
const tipBlob = S.rod(along(3.5), along(8), 6.35, 5.6);
const hollow0 = seat(S.blend(3, S.offset(raw, 0.35), tipBlob)), hollow = (x, y, z) => smax(hollow0(x, y, z), -15.4 - y, 1), hollow2 = (x, y, z) => hollow(-x, y, z);
const pocket = (x, y, z) => { const s = smax(abs(x) - 28.6 + 0.012 * (z + 3) * (z + 3), smax(abs(z - 1.6) - 11.8, -z - 60, 1), 14); return smax(s + (y - 6) * -0.12, 1.6 - y + 0.0 * x, 3); };
const insertHull = S.intersect(inner(2.42), S.plane([0, 1, 0], SEAM - 0.9), S.plane([0, -1, 0], 16.2));
const hingeCut = S.at(S.box(7.9, 5, 4.6, 0.5), 0, SEAM + 0.5, -D + 6.2);
const insert = S.carve(0.9, insertHull, pocket, hollow, hollow2, hingeCut, S.at(S.rot(S.cylinder(2.15, 2, 0.1), 90), 0, 2.0, -7.4));
const lidPlan = S.intersect(inner(2.42), S.plane([0, -1, 0], -SEAM - 0.7), within(2.42));
const lidLiner = S.carve(1.4, lidPlan, S.offset(within(3.6), -0.4), S.at(S.box(8.2, 4, 3.4, 0.4), 0, SEAM, -D + 4.6));
const pinZ = (p) => { const q = seatPoint([p[0], p[1], backAt(p[0], p[1])]); return [q[0], q[1] - 0.55, q[2]]; };
const both = (f) => (x, y, z) => min(f(x, y, z), f(-x, y, z));

const bb = [[-11, -13, -21], [11.5, 13, 2]];
const cb = [[-36, -20, -22.5], [36, 20, 22.5]];
// The charging case is sculpted too, but the film never shows it, so it stays out of the download. Set to true to bake it in.
const WITH_CASE = false;
export default {
  slug: 'noble-prestige',
  materials: {
    wood: { color: '#1b2c5c', roughness: 0.42, clearcoat: 1 },
    ...(WITH_CASE ? { caseWood: { color: '#1b2c5c', roughness: 0.42, clearcoat: 1 } } : {}),
    metal: { color: '#cbc8c1', metalness: 1, roughness: 0.26 },
    mesh: { color: '#1c1b1b', metalness: 0.7, roughness: 0.5 },
    tip: { color: '#948a83', roughness: 0.6 },
    gold: { color: '#e6bd5a', metalness: 1, roughness: 0.24 },
    dark: { color: '#0b0c10', roughness: 0.55 },
    led: { color: '#20283c', roughness: 0.3 },
    plastic: { color: '#17181a', roughness: 0.72 },
  },
  ...(WITH_CASE ? { pivots: { 'case/lid': [0, SEAM + 0.2, -D + 2.6] } } : {}),
  parts: [
    { name: 'body', material: 'wood', sdf: body, bounds: bb, cell: 0.14, tol: 0.006, polish: 1.2 },
    { name: 'mics', material: 'dark', sdf: S.union(...MICS.map(([x, y]) => S.at(S.cylinder(0.62, 0.15, 0.03), x, y, faceAt(x, y) - 1.5)), S.at(S.cylinder(0.3, 0.1, 0.03), 0.88, -9.6, -7.1), onAxis(S.polar(S.aim(S.cylinder(0.36, 0.12, 0.03), [0.7, 0, 0.72], [3.62, 0, 0.64]), 3, 0.6))), bounds: [[-1.4, -13, -21.5], [10, 8.4, 0]], cell: 0.08 },
    { name: 'led', material: 'led', sdf: S.at(S.ellipsoid(0.3, 0.3, 0.12), LED[0], LED[1], -0.3), bounds: [[-0.6, 4.2, -0.6], [0.6, 5.5, 0.1]], cell: 0.05 },
    { name: 'pins', material: 'gold', sdf: S.union(...PINS.map(([x, y]) => S.at(S.cylinder(0.86, 0.4, 0.04), x, y, backAt(x, y) + 0.5))), bounds: [[-2.4, 1.6, -19], [4.2, 5.8, -13]], cell: 0.07 },
    { name: 'nozzle', material: 'metal', sdf: nozzle, bounds: [[-2.5, -14.5, -26], [13, -0.5, -14.5]], cell: 0.075, tol: 0.008, polish: 0.6 },
    { name: 'guard', material: 'mesh', sdf: onAxis(S.at(S.cylinder(2.06, 0.1, 0.02), 0, 0, 6.85)), bounds: [[3.5, -11.5, -25.5], [10, -5, -21]], cell: 0.09 },
    { name: 'tip', material: 'tip', sdf: tip, bounds: [[-1.5, -17, -31], [16, 0, -15]], cell: 0.14, tol: 0.014, polish: 0.6 },

    ...(WITH_CASE ? [
    { name: 'case', group: 'case/base', material: 'caseWood', sdf: base, bounds: [cb[0], [36, SEAM + 1, 22.5]], cell: 0.26, tol: 0.017, polish: 0.8 },
    { name: 'insert', group: 'case/base', material: 'plastic', sdf: insert, bounds: [[-33, -17, -19.5], [33, SEAM, 19.5]], cell: 0.28, tol: 0.045 },
    { name: 'pogo', group: 'case/base', material: 'gold', sdf: both(S.union(...PINS.map((p) => { const q = pinZ(p); return S.at(S.rot(S.cylinder(0.55, 0.9, 0.3), 90), ...q); }))), bounds: [[-24, -8, -10], [24, 2, 10]], cell: 0.1 },
    { name: 'button', group: 'case/base', material: 'plastic', sdf: S.at(S.rot(S.cylinder(1.9, 1.2, 0.35), 90), 0, 0.75, -7.4), bounds: [[-2.5, -1, -10], [2.5, 3, -5]], cell: 0.1 },
    { name: 'lights', group: 'case/base', material: 'led', sdf: S.union(...LEDS.map((x) => S.at(S.cylinder(0.52, 0.12, 0.03), x, LEDY, zFront(x, LEDY) - 0.62))), bounds: [[-7, LEDY - 1, 17], [7, LEDY + 1, 21]], cell: 0.08 },
    { name: 'socket', group: 'case/base', material: 'metal', sdf: S.at(S.subtract(S.extrude(S.rect2(4.5, 1.6, 1.55), 1.7, 0.1), S.extrude(S.rect2(4.15, 1.25, 1.2), 3)), 0, -1.5, -D + 1.6), bounds: [[-5.2, -3.6, -20.8], [5.2, 0.6, -16]], cell: 0.1 },
    { name: 'tongue', group: 'case/base', material: 'dark', sdf: S.union(S.at(S.box(3.3, 0.35, 1.4, 0.1), 0, -1.5, -D + 1.9), S.at(S.box(4.3, 1.4, 0.2, 0.05), 0, -1.5, -D + 3.1)), bounds: [[-5, -3.4, -20.5], [5, 0.4, -15]], cell: 0.12 },
    { name: 'foot', group: 'case/base', material: 'plastic', sdf: (x, y, z) => smax(plan(x, z) + 6.5, abs(y - BOT) - 0.35, 0.4), bounds: [[-31, BOT - 1, -16], [31, BOT + 1, 16]], cell: 0.28, tol: 0.045 },
    { name: 'lid', group: 'case/lid', material: 'caseWood', sdf: wLid, bounds: [[-36, SEAM - 1, -22.5], cb[1]], cell: 0.26, tol: 0.017, polish: 0.8 },
    { name: 'liner', group: 'case/lid', material: 'plastic', sdf: lidLiner, bounds: [[-33, SEAM - 1, -19.5], [33, 16.5, 19.5]], cell: 0.28, tol: 0.045 },
    { name: 'hinge', group: 'case/lid', material: 'plastic', sdf: S.blend(0.8, S.at(S.box(7.5, 1.1, 2.6, 0.4), 0, SEAM + 1.7, -D + 5.0), S.at(S.rot(S.cylinder(1.5, 7.5, 0.3), 0, 90), 0, SEAM + 0.2, -D + 3.6)), bounds: [[-8.6, SEAM - 3, -20], [8.6, SEAM + 4, -10]], cell: 0.14 },
    ] : []),
  ],
};
