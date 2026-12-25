// Sparse surface nets: SDF -> welded triangles with exact gradient normals, then error-bounded simplification.
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';

const B = 8; // cells per block side

export async function meshSDF(f, { bounds, cell = 0.14, tol = 0.006, slack = 1.6, uv = null, polish = 0.6 }, slab = null) {
  const [lo, hi] = bounds, N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell / B) * B);
  const nb = N.map((n) => n / B), S = B + 1, half = (B * cell) / 2, reach = half * Math.sqrt(3) * slack + cell;
  const X = (i) => lo[0] + i * cell, Y = (j) => lo[1] + j * cell, Z = (k) => lo[2] + k * cell;
  const key = (i, j, k) => i + N[0] * (j + N[1] * k);
  const vert = new Map(), pos = [], cells = [], grid = new Float64Array(S * S * S);
  const g = (a, b, c) => grid[a + S * (b + S * c)];
  let border = 0;

  const [b0, b1] = slab ? [Math.floor((nb[2] * slab[0]) / slab[1]), Math.floor((nb[2] * (slab[0] + 1)) / slab[1])] : [0, nb[2]];
  for (let bk = Math.max(0, b0 - 1); bk < Math.min(nb[2], b1 + 1); bk++) for (let bj = 0; bj < nb[1]; bj++) for (let bi = 0; bi < nb[0]; bi++) {
    const i0 = bi * B, j0 = bj * B, k0 = bk * B;
    const d0 = f(X(i0) + half, Y(j0) + half, Z(k0) + half);
    if (!Number.isFinite(d0)) throw new Error(`SDF returned ${d0} at ${[X(i0) + half, Y(j0) + half, Z(k0) + half]}`);
    if (Math.abs(d0) > reach) continue;
    let p = 0, neg = false, plus = false;
    for (let c = 0; c < S; c++) for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
      const v = f(X(i0 + a), Y(j0 + b), Z(k0 + c)); grid[p++] = v; if (v < 0) neg = true; else plus = true;
    }
    if (!neg || !plus) continue;
    for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const v = [g(a, b, c), g(a + 1, b, c), g(a, b + 1, c), g(a + 1, b + 1, c), g(a, b, c + 1), g(a + 1, b, c + 1), g(a, b + 1, c + 1), g(a + 1, b + 1, c + 1)];
      let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m |= 1 << q;
      if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      const edge = (p0, p1) => {
        if ((v[p0] < 0) === (v[p1] < 0)) return;
        const t = v[p0] / (v[p0] - v[p1]);
        sx += (p0 & 1) + t * ((p1 & 1) - (p0 & 1)); sy += ((p0 >> 1) & 1) + t * (((p1 >> 1) & 1) - ((p0 >> 1) & 1));
        sz += (p0 >> 2) + t * ((p1 >> 2) - (p0 >> 2)); n++;
      };
      edge(0, 1); edge(2, 3); edge(4, 5); edge(6, 7); edge(0, 2); edge(1, 3); edge(4, 6); edge(5, 7); edge(0, 4); edge(1, 5); edge(2, 6); edge(3, 7);
      const i = i0 + a, j = j0 + b, k = k0 + c;
      if (i === 0 || j === 0 || k === 0 || i === N[0] - 1 || j === N[1] - 1 || k === N[2] - 1) border++;
      vert.set(key(i, j, k), pos.length / 3);
      pos.push(X(i) + (sx / n) * cell, Y(j) + (sy / n) * cell, Z(k) + (sz / n) * cell);
      cells.push(i, j, k, m);
    }
  }
  if (!cells.length) return { P: new Float32Array(0), N: new Float32Array(0), I: new Uint32Array(0), warn: [] };

  // project onto the true surface, take exact normals
  const nv = pos.length / 3, P = new Float32Array(pos), Nn = new Float32Array(nv * 3), e = Math.min(cell * 0.12, 0.012);
  for (let q = 0; q < nv; q++) {
    let x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2], gx, gy, gz, l;
    const ox = x, oy = y, oz = z;
    const grad = () => {
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e);
      l = Math.hypot(gx, gy, gz) || 1;
    };
    grad(); const g0 = l / (2 * e), ux = gx / l, uy = gy / l, uz = gz / l; // one gradient, three cheap steps along it
    for (let s = 0; s < 3; s++) { const d = f(x, y, z), st = Math.max(-0.5 * cell, Math.min(0.5 * cell, d / g0)); if (Math.abs(st) < 1e-5) break; x -= st * ux; y -= st * uy; z -= st * uz; }
    if (Math.hypot(x - ox, y - oy, z - oz) > cell * 1.2) { x = ox; y = oy; z = oz; }
    grad();
    P[q * 3] = x; P[q * 3 + 1] = y; P[q * 3 + 2] = z; Nn[q * 3] = gx / l; Nn[q * 3 + 1] = gy / l; Nn[q * 3 + 2] = gz / l;
  }

  let idx = []; let torn = 0;
  const quad = (a, b, c, d, flip) => {
    if (a === undefined || b === undefined || c === undefined || d === undefined) { torn++; return; }
    // split along the shorter diagonal
    const D = (p, q) => (P[p * 3] - P[q * 3]) ** 2 + (P[p * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[q * 3 + 2]) ** 2;
    const t = D(a, c) < D(b, d) ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
    if (flip) idx.push(...t); else idx.push(t[0], t[2], t[1], t[3], t[5], t[4]);
  };
  for (let q = 0; q < cells.length; q += 4) {
    if (cells[q + 2] < b0 * B || cells[q + 2] >= b1 * B) continue;
    const i = cells[q], j = cells[q + 1], k = cells[q + 2], m = cells[q + 3], s0 = m & 1, V = (a, b, c) => vert.get(key(a, b, c));
    if (s0 !== ((m >> 1) & 1)) quad(V(i, j, k), V(i, j - 1, k), V(i, j - 1, k - 1), V(i, j, k - 1), s0 === 1);
    if (s0 !== ((m >> 2) & 1)) quad(V(i, j, k), V(i, j, k - 1), V(i - 1, j, k - 1), V(i - 1, j, k), s0 === 1);
    if (s0 !== ((m >> 4) & 1)) quad(V(i, j, k), V(i - 1, j, k), V(i - 1, j - 1, k), V(i, j - 1, k), s0 === 1);
  }
  // creases: where neighbouring normals disagree, solve for the exact edge point and give each side its own normal
  const crease = new Uint8Array(nv), dotN = (N, a, b) => N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2];
  for (let q = 0; q < idx.length; q += 3) for (let k = 0; k < 3; k++) { const a = idx[q + k], b = idx[q + ((k + 1) % 3)]; if (dotN(Nn, a, b) < 0.95) crease[a] = crease[b] = 1; }
  const gradAt = (x, y, z) => { const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l]; };
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let v = 0; v < nv; v++) if (crease[v]) {
    const c0 = [X(cells[v * 4]), Y(cells[v * 4 + 1]), Z(cells[v * 4 + 2])], m = cells[v * 4 + 3], pts = [], c = [0, 0, 0];
    const at = (q) => [c0[0] + (q & 1) * cell, c0[1] + ((q >> 1) & 1) * cell, c0[2] + (q >> 2) * cell];
    for (const [a, b] of E) {
      if (((m >> a) & 1) === ((m >> b) & 1)) continue;
      let A = at(a), C = at(b), fa = f(...A), fc = f(...C), M;
      for (let s = 0; s < 5; s++) { const t = Math.min(0.95, Math.max(0.05, fa / (fa - fc))); M = A.map((q, k) => q + (C[k] - q) * t); const fm = f(...M); if ((fm < 0) === (fa < 0)) { A = M; fa = fm; } else { C = M; fc = fm; } if (Math.abs(fm) < 1e-5) break; }
      pts.push([M, gradAt(...M)]); for (let k = 0; k < 3; k++) c[k] += M[k];
    }
    for (let k = 0; k < 3; k++) c[k] /= pts.length;
    const L = 0.02, A = [L, 0, 0, L, 0, L], b = [0, 0, 0]; // xx xy xz yy yz zz
    for (const [q, n] of pts) {
      const d = n[0] * (q[0] - c[0]) + n[1] * (q[1] - c[1]) + n[2] * (q[2] - c[2]);
      A[0] += n[0] * n[0]; A[1] += n[0] * n[1]; A[2] += n[0] * n[2]; A[3] += n[1] * n[1]; A[4] += n[1] * n[2]; A[5] += n[2] * n[2]; b[0] += n[0] * d; b[1] += n[1] * d; b[2] += n[2] * d;
    }
    const [a, h, g2, d, i, j] = A, C0 = d * j - i * i, C1 = g2 * i - h * j, C2 = h * i - g2 * d, det = a * C0 + h * C1 + g2 * C2;
    const x = [(b[0] * C0 + b[1] * C1 + b[2] * C2) / det, (b[0] * C1 + b[1] * (a * j - g2 * g2) + b[2] * (g2 * h - a * i)) / det, (b[0] * C2 + b[1] * (g2 * h - a * i) + b[2] * (a * d - h * h)) / det];
    for (let k = 0; k < 3; k++) P[v * 3 + k] = Math.max(c0[k] - 0.25 * cell, Math.min(c0[k] + 1.25 * cell, c[k] + x[k]));
  }
  const PP = [...P], NN = [...Nn], fans = new Map();
  for (let q = 0; q < idx.length; q += 3) {
    const t = [idx[q], idx[q + 1], idx[q + 2]]; if (!(crease[t[0]] || crease[t[1]] || crease[t[2]])) continue;
    const G = [0, 1, 2].map((k) => (P[t[0] * 3 + k] + P[t[1] * 3 + k] + P[t[2] * 3 + k]) / 3);
    for (let k = 0; k < 3; k++) {
      const v = t[k]; if (!crease[v]) continue;
      const n = gradAt(...[0, 1, 2].map((a) => P[v * 3 + a] * 0.6 + G[a] * 0.4)), fan = fans.get(v) || (fans.set(v, []), fans.get(v));
      let r = fan.find((o) => o.n[0] * n[0] + o.n[1] * n[1] + o.n[2] * n[2] > 0.94 * Math.hypot(...o.n));
      if (r) { r.n = r.n.map((w, a) => w + n[a]); } else { r = { n, id: fan.length ? PP.length / 3 : v }; if (fan.length) { PP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); NN.push(0, 0, 0); } fan.push(r); }
      idx[q + k] = r.id;
    }
  }
  for (const fan of fans.values()) for (const r of fan) { const l = Math.hypot(...r.n); for (let k = 0; k < 3; k++) NN[r.id * 3 + k] = r.n[k] / l; }
  const warn = [];
  if (torn) warn.push(`${torn} missing quads: raise slack (now ${slack}) or soften displace()`);
  if (border) warn.push('surface touches the bounds: enlarge them');
  return { P: new Float32Array(PP), N: new Float32Array(NN), I: new Uint32Array(idx), warn };
}

/** Join slabs, weld shared vertices, simplify. */
export async function assemble(slabs, { cell = 0.14, tol = 0.006, uv = null, polish = 0.6 }) {
  await MeshoptSimplifier.ready;
  const P = [], N = [], I = [], seen = new Map();
  for (const s of slabs) {
    const map = new Uint32Array(s.P.length / 3).fill(0xffffffff);
    for (const v of s.I) {
      if (map[v] === 0xffffffff) {
        const p = [s.P[v * 3], s.P[v * 3 + 1], s.P[v * 3 + 2]], n = [s.N[v * 3], s.N[v * 3 + 1], s.N[v * 3 + 2]];
        const k = p.map((q) => Math.round(q * 2e4)).join() + '|' + n.map((q) => Math.round(q * 12)).join();
        let id = seen.get(k); if (id === undefined) { id = P.length / 3; seen.set(k, id); P.push(...p); N.push(...n); } map[v] = id;
      }
      I.push(map[v]);
    }
  }
  if (!I.length) throw new Error('empty: no surface inside bounds (check bounds, slack or cell size)');
  return { ...finish(new Float32Array(P), new Float32Array(N), null, new Uint32Array(I), tol, uv, polish), warn: [...new Set(slabs.flatMap((s) => s.warn))] };
}

/** three.js BufferGeometry -> same mesh record. */
export async function meshGeometry(geo, { tol = 0, uv = null, polish = 0.6 } = {}) {
  await MeshoptSimplifier.ready;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const P = new Float32Array(geo.attributes.position.array), n = P.length / 3;
  const I = geo.index ? new Uint32Array(geo.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
  const T = !uv && geo.attributes.uv ? new Float32Array(geo.attributes.uv.array) : null;
  return { ...finish(P, new Float32Array(geo.attributes.normal.array), T, I, tol, uv, polish), warn: [] };
}

function finish(P, N, T, I, tol, uv, w) {
  const raw = I.length / 3;
  if (tol > 0) {
    [I] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, N, 3, [w, w, w], null, 0, tol, ['ErrorAbsolute']);
  }
  const map = new Int32Array(P.length / 3).fill(-1), out = new Uint32Array(I.length); let c = 0;
  for (let i = 0; i < I.length; i++) { if (map[I[i]] < 0) map[I[i]] = c++; out[i] = map[I[i]]; }
  const p = new Float32Array(c * 3), n = new Float32Array(c * 3), t = T || uv ? new Float32Array(c * 2) : null;
  for (let i = 0; i < map.length; i++) if (map[i] >= 0) {
    const o = map[i];
    for (let k = 0; k < 3; k++) { p[o * 3 + k] = P[i * 3 + k]; n[o * 3 + k] = N[i * 3 + k]; }
    if (uv) { const r = uv(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); t[o * 2] = r[0]; t[o * 2 + 1] = r[1]; }
    else if (T) { t[o * 2] = T[i * 2]; t[o * 2 + 1] = T[i * 2 + 1]; }
  }
  return { position: p, normal: n, uv: t, index: out, raw };
}
