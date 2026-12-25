// Signed-distance sculpting in millimetres. Every shape is a function (x, y, z) => distance (negative inside).
// Sculpt with smooth blends here; forge/mesh.js turns the result into clean, welded, smooth-shaded triangles.

const { abs, sqrt, min, max, sin, cos, hypot, PI, sign, pow, exp, atan2, floor } = Math;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const DEG = PI / 180;

// ───────── 3D primitives (all centred on the origin)
export const sphere = (r) => (x, y, z) => sqrt(x * x + y * y + z * z) - r;

export const ellipsoid = (a, b, c) => (x, y, z) => {
  const k0 = sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
  const k1 = sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2);
  return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
};

/** Box with half extents and edge radius r. */
export const box = (hx, hy, hz, r = 0) => (x, y, z) => {
  const qx = abs(x) - hx + r, qy = abs(y) - hy + r, qz = abs(z) - hz + r;
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};

/** Cylinder along Z, half height h, rim radius r. */
export const cylinder = (R, h, r = 0) => (x, y, z) => {
  const a = sqrt(x * x + y * y) - R + r, b = abs(z) - h + r;
  return min(max(a, b), 0) + sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) - r;
};

export const torus = (R, r) => (x, y, z) => { const q = sqrt(x * x + y * y) - R; return sqrt(q * q + z * z) - r; };

/** Rod from a to b; radius goes linearly ra → rb. */
export const rod = (a, b, ra, rb = ra) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L2 = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = clamp((px * dx + py * dy + pz * dz) / L2);
    return hypot(px - dx * t, py - dy * t, pz - dz * t) - mix(ra, rb, t);
  };
};

/** Half space: keeps the side the normal points AWAY from. plane([0,0,1], 3) = everything below z = 3. */
export const plane = (n, d = 0) => {
  const l = hypot(...n), a = n[0] / l, b = n[1] / l, c = n[2] / l;
  return (x, y, z) => a * x + b * y + c * z - d;
};

/** |x/a|^n + |y/b|^n + |z/c|^n = 1 (n = 2 ellipsoid, 4 pillow, 8 near-box). */
export const superellipsoid = (a, b, c, n = 3) => normalized((x, y, z) =>
  (pow(pow(abs(x / a), n) + pow(abs(y / b), n) + pow(abs(z / c), n), 1 / n) - 1) * min(a, b, c));

// ───────── 2D profiles, for extrude / revolve
export const circle2 = (r) => (x, y) => sqrt(x * x + y * y) - r;
export const rect2 = (hx, hy, r = 0) => (x, y) => {
  const a = abs(x) - hx + r, b = abs(y) - hy + r;
  return min(max(a, b), 0) + sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) - r;
};
export const ellipse2 = (a, b) => (x, y) => {
  const k0 = sqrt((x / a) ** 2 + (y / b) ** 2), k1 = sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2);
  return k1 < 1e-9 ? -min(a, b) : (k0 * (k0 - 1)) / k1;
};
export const superellipse2 = (a, b, n) => (x, y) => {
  const f = (u, v) => (pow(pow(abs(u / a), n) + pow(abs(v / b), n), 1 / n) - 1) * min(a, b), e = 1e-3;
  const v = f(x, y), gx = (f(x + e, y) - f(x - e, y)) / (2 * e), gy = (f(x, y + e) - f(x, y - e)) / (2 * e);
  return v / max(hypot(gx, gy), 0.2);
};
/** Exact distance to a closed polygon [[x,y],...]. Feed it a dense smooth outline (see spline2). */
export const polygon2 = (pts) => {
  const n = pts.length;
  return (x, y) => {
    let d = Infinity, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
      const qx = wx - ex * t, qy = wy - ey * t;
      d = min(d, qx * qx + qy * qy);
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * sqrt(d);
  };
};

/** Curvature-continuous cubic spline through points of any dimension, chord-length spaced. Returns `count` samples. */
export const spline = (pts, count = 96, closed = false, knots = null) => {
  const Q = closed ? [...pts.slice(-3), ...pts, ...pts.slice(0, 4)] : pts, n = Q.length, K = [0];
  for (let i = 1; i < n; i++) K.push(K[i - 1] + (knots ? knots[i] - knots[i - 1] : Math.max(hypot(...Q[i].map((v, k) => v - Q[i - 1][k])), 1e-6)));
  const D = Q[0].length, M2 = Array.from({ length: n }, () => new Array(D).fill(0));
  for (let k = 0; k < D && n > 2; k++) { // Thomas solve for second derivatives, natural ends
    const c = new Array(n).fill(0), d = new Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
      const h0 = K[i] - K[i - 1], h1 = K[i + 1] - K[i], r = 6 * ((Q[i + 1][k] - Q[i][k]) / h1 - (Q[i][k] - Q[i - 1][k]) / h0), m = 2 * (h0 + h1) - h0 * c[i - 1];
      c[i] = h1 / m; d[i] = (r - h0 * d[i - 1]) / m;
    }
    for (let i = n - 2; i > 0; i--) M2[i][k] = d[i] - c[i] * M2[i + 1][k];
  }
  const s0 = closed ? K[3] : 0, s1 = closed ? K[3 + pts.length] : K[n - 1], out = []; let i = 0;
  for (let s = 0; s < count; s++) {
    const u = mix(s0, s1, s / (closed ? count : count - 1)); while (i < n - 2 && K[i + 1] < u) i++;
    const h = K[i + 1] - K[i], b = (u - K[i]) / h, a = 1 - b;
    out.push(Q[i].map((v, k) => a * v + b * Q[i + 1][k] + (((a ** 3 - a) * M2[i][k] + (b ** 3 - b) * M2[i + 1][k]) * h * h) / 6));
  }
  return out;
};
export const spline2 = (pts, count = 120) => spline(pts, count, true);

/** 2D profile in XY pushed along Z by ±h, rim radius r. */
export const extrude = (f, h, r = 0) => (x, y, z) => {
  const a = f(x, y) + r, b = abs(z) - h + r;
  return min(max(a, b), 0) + sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) - r;
};
/** 2D profile (radius, z) spun around Z. */
export const revolve = (f) => (x, y, z) => f(sqrt(x * x + y * y), z);

/**
 * Loft along Z through superellipse sections: [{ z, x, y, rx, ry, n, rot }], z ascending. Everything is
 * splined, so a handful of sections gives an organic body. The ends are flat; `cap` (mm) softens the shoulder where side meets end.
 * x/y shift the centre, n is squareness (2 ellipse … 5 squircle), rot is in degrees.
 */
export const loft = (sections, cap = 1) => {
  const N = 1600, z0 = sections[0].z, z1 = sections[sections.length - 1].z;
  const key = sections.map((s) => [s.x || 0, s.y || 0, s.rx, s.ry, s.n || 2, (s.rot || 0) * DEG]);
  const tab = spline(key, N + 1, false, sections.map((s) => s.z)).map((v) => [0, ...v]);
  const raw = (x, y, z) => {
    const u = clamp((z - z0) / (z1 - z0)) * N, i = min(floor(u), N - 1), t = u - i, a = tab[i], b = tab[i + 1];
    const cx = mix(a[1], b[1], t), cy = mix(a[2], b[2], t), rx = mix(a[3], b[3], t), ry = mix(a[4], b[4], t);
    const n = mix(a[5], b[5], t), r = mix(a[6], b[6], t), c = cos(r), s = sin(r);
    const px = (x - cx) * c + (y - cy) * s, py = -(x - cx) * s + (y - cy) * c;
    return (pow(pow(abs(px / rx), n) + pow(abs(py / ry), n), 1 / n) - 1) * min(rx, ry);
  };
  const side = normalized(raw), zm = (z0 + z1) / 2, zh = (z1 - z0) / 2, k = Math.max(cap * 2.2, 0.02);
  return (x, y, z) => { // curvature-continuous shoulder between side and flat end
    const a = side(x, y, z), b = abs(z - zm) - zh, h = max(k - abs(a - b), 0) / k;
    return max(a, b) + h * h * h * k * (1 / 6);
  };
};

/**
 * Sweep a superellipse along a 3D path. path: control points; section(t) => { a, b, n } where a is the half
 * width along the binormal and b the half thickness along the normal. `up` fixes the frame.
 */
export const sweep = (path, section, { up = [0, 0, 1], samples = 1200, closed = false } = {}) => {
  const P = spline(path, samples, closed), n = P.length, F = [], step = 24;
  for (let i = 0; i < n; i++) {
    const p = P[closed ? (i - 1 + n) % n : max(i - 1, 0)], q = P[closed ? (i + 1) % n : min(i + 1, n - 1)];
    let t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const l = hypot(...t); t = t.map((v) => v / l);
    let b = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]];
    const lb = hypot(...b) || 1; b = b.map((v) => v / lb);
    const m = [b[1] * t[2] - b[2] * t[1], b[2] * t[0] - b[0] * t[2], b[0] * t[1] - b[1] * t[0]];
    F.push({ t, b, m, s: { n: 2, ...section(closed ? i / n : i / (n - 1)) } });
  }
  const d2 = (i, x, y, z) => (x - P[i][0]) ** 2 + (y - P[i][1]) ** 2 + (z - P[i][2]) ** 2, last = closed ? n : n - 1;
  return normalized((x, y, z) => {
    let best = Infinity, bi = 0;
    for (let i = 0; i < n; i += step) { const d = d2(i, x, y, z); if (d < best) { best = d; bi = i; } }
    if (!closed) { const d = d2(n - 1, x, y, z); if (d < best) { best = d; bi = n - 1; } }
    for (let h = step; h >= 1; h >>= 1) for (const j of [bi - h, bi + h]) {
      const i = closed ? (j + n) % n : clamp(j, 0, n - 1), d = d2(i, x, y, z); if (d < best) { best = d; bi = i; }
    }
    // exact foot point on the two neighbouring segments
    let si = bi, bt = 0; best = Infinity;
    for (const j of [bi - 1, bi]) {
      const i = closed ? (j + n) % n : j; if (i < 0 || i >= last) continue;
      const a = P[i], c = P[(i + 1) % n], ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2], wx = x - a[0], wy = y - a[1], wz = z - a[2];
      const t = clamp((wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez)), d = (wx - ex * t) ** 2 + (wy - ey * t) ** 2 + (wz - ez * t) ** 2;
      if (d < best) { best = d; si = i; bt = t; }
    }
    const A = F[si], B = F[(si + 1) % n], a = P[si], c = P[(si + 1) % n];
    const wx = x - mix(a[0], c[0], bt), wy = y - mix(a[1], c[1], bt), wz = z - mix(a[2], c[2], bt);
    const f = (v, w) => wx * mix(v[0], w[0], bt) + wy * mix(v[1], w[1], bt) + wz * mix(v[2], w[2], bt);
    const u = f(A.b, B.b), v = f(A.m, B.m), w = f(A.t, B.t);
    const sa = mix(A.s.a, B.s.a, bt), sb = mix(A.s.b, B.s.b, bt), e = mix(A.s.n, B.s.n, bt), k = min(sa, sb);
    return (pow(pow(abs(u / sa), e) + pow(abs(v / sb), e) + pow(abs(w / k), e), 1 / e) - 1) * k;
  });
};

// ───────── combine
export const union = (...f) => (x, y, z) => { let d = Infinity; for (const g of f) d = min(d, g(x, y, z)); return d; };
export const intersect = (...f) => (x, y, z) => { let d = -Infinity; for (const g of f) d = max(d, g(x, y, z)); return d; };
export const subtract = (a, ...f) => (x, y, z) => { let d = a(x, y, z); for (const g of f) d = max(d, -g(x, y, z)); return d; };
const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * h * k * (1 / 6); };
/** Blend: k is the width of the fillet in mm. The k argument comes first. */
export const blend = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = sm(d, f[i](x, y, z), k); return d; };
/** Carve with a rounded edge of width k. */
export const carve = (k, a, ...f) => (x, y, z) => { let d = -a(x, y, z); for (const g of f) d = sm(d, g(x, y, z), k); return -d; };
/** Intersection with a rounded edge of width k. Use for soft bevels. */
export const trim = (k, a, ...f) => (x, y, z) => { let d = -a(x, y, z); for (const g of f) d = sm(d, -g(x, y, z), k); return -d; };
/** Morph a → b by weight t (number or function of position). */
export const morph = (a, b, t) => (x, y, z) => mix(a(x, y, z), b(x, y, z), typeof t === 'function' ? t(x, y, z) : t);

// ───────── modify
export const offset = (f, r) => (x, y, z) => f(x, y, z) - r;
/** Hollow shell whose outer surface is f, wall thickness w inward. */
export const shell = (f, w) => (x, y, z) => { const d = f(x, y, z); return max(d, -d - w); };
export const at = (f, tx, ty, tz) => (x, y, z) => f(x - tx, y - ty, z - tz);
/** Rotate by Euler degrees, applied X then Y then Z. */
export const rot = (f, rx = 0, ry = 0, rz = 0) => {
  const [a, b, c] = [rx * DEG, ry * DEG, rz * DEG], ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cc = cos(c), sc = sin(c);
  return (x, y, z) => {
    const x1 = x * cc + y * sc, y1 = -x * sc + y * cc;
    const x2 = x1 * cb - z * sb, z2 = x1 * sb + z * cb;
    return f(x2, y1 * ca + z2 * sa, -y1 * sa + z2 * ca);
  };
};
/** Point the shape's +Z along dir, then move it to pos. */
export const aim = (f, dir, pos = [0, 0, 0]) => {
  const l = hypot(...dir), d = dir.map((v) => v / l), up = abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  let r = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]];
  const lr = hypot(...r); r = r.map((v) => v / lr);
  const u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]];
  return (x, y, z) => {
    const a = x - pos[0], b = y - pos[1], c = z - pos[2];
    return f(a * r[0] + b * r[1] + c * r[2], a * u[0] + b * u[1] + c * u[2], a * d[0] + b * d[1] + c * d[2]);
  };
};
export const scale = (f, s) => (x, y, z) => f(x / s, y / s, z / s) * s;
export const mirrorX = (f) => (x, y, z) => f(abs(x), y, z);
/** Repeat n times around Z. */
export const polar = (f, n, phase = 0) => (x, y, z) => {
  const w = (2 * PI) / n, r = hypot(x, y); let a = atan2(y, x) - phase;
  a -= w * Math.round(a / w); return f(r * cos(a), r * sin(a), z);
};
/** Push the surface outward by g(x,y,z) mm. Keep it gentle (|gradient| < 0.5) or the mesh will tear. */
export const displace = (f, g) => (x, y, z) => f(x, y, z) - g(x, y, z);
/** A groove of the given width and depth where `along` crosses zero on the surface of f. */
export const groove = (f, along, width, depth, k = 0.08) => (x, y, z) => {
  const d = f(x, y, z);
  if (d < -depth * 3 - 1 || d > 1) return d;
  const cut = max(abs(along(x, y, z)) - width / 2, -d - depth);
  return -sm(-d, cut, k);
};
/** Rescale any implicit function to roughly unit gradient so blends and offsets are in mm. */
export function normalized(f, e = 0.004) {
  return (x, y, z) => {
    const v = f(x, y, z);
    const gx = f(x + e, y, z) - v, gy = f(x, y + e, z) - v, gz = f(x, y, z + e) - v;
    return v / max(sqrt(gx * gx + gy * gy + gz * gz) / e, 0.25);
  };
}
