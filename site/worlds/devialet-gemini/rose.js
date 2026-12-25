// A rose for each tap: thrown from the house, one soft bounce, and it stays where it lands.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
/** The bloom: one long petal ribbon wound outward, about 11 mm across. nv: how finely it is wound. */
export function flower({ THREE, clamp }, nv = 460) {
  const { PI, sin, cos, exp, pow } = Math;
  const nu = 14, P = [], C = [], I = [];
  for (let j = 0; j <= nv; j++) { const th = -2 * PI + (j / nv) * 17 * PI, phi = (PI / 2) * exp(-th / (8 * PI)), m = (((3.6 * th) % (2 * PI)) + 2 * PI) % (2 * PI), X = 1 - 0.5 * pow(1.25 * pow(1 - m / PI, 2) - 0.25, 2);
    for (let i = 0; i <= nu; i++) { const x = i / nu, y = 1.95653 * x * x * pow(1.27689 * x - 1, 2) * sin(phi), r = X * (x * sin(phi) + y * cos(phi)), h = X * (x * cos(phi) - y * sin(phi));
      P.push(r * sin(th) * 5.6, h * 5.6, r * cos(th) * 5.6); const s = clamp(0.16 + 0.84 * pow(x, 2.2) * (0.75 + 0.25 * X), 0, 1), q = j / nv; C.push(0.42 * s, 0.012 * s + 0.03 * s * q * pow(x, 6), 0.022 * s + 0.03 * s * q * pow(x, 6)); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const bloom = new THREE.BufferGeometry(); bloom.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bloom.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); bloom.setIndex(I); bloom.computeVertexNormals(); return bloom;
}
export function roses(kit, max = 9) {
  const { THREE, seeded, clamp, smooth } = kit, { PI, sin, cos, exp, pow } = Math;
  const paint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i), i), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
  const bloom = flower(kit);
  const curve = new THREE.CatmullRomCurve3([[0, 0.6, 0], [0.3, -5, 0.2], [-0.4, -13, 0.6], [0.6, -22, -0.2]].map((v) => new THREE.Vector3(...v))), green = () => [0.018, 0.034, 0.012];
  const stem = paint(new THREE.TubeGeometry(curve, 24, 0.38, 7), green);
  const leaf = (y, a, s) => { const g = new THREE.PlaneGeometry(1, 1, 6, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = 1.9 * sin(PI * pow(v, 0.8)) * (1 - 0.12 * Math.abs(sin(v * 22))); p.setXYZ(i, u * w, v * 7.4, 0.35 * Math.abs(u) * w - 1.6 * v * v + 0.3 * sin(v * 9)); } g.scale(s, s, s).rotateX(0.9).rotateY(a).translate(0, y, 0); g.computeVertexNormals(); return paint(g, () => [0.022, 0.044, 0.014]); };
  const sepal = (a) => { const g = new THREE.PlaneGeometry(1, 1, 2, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5; p.setXYZ(i, u * 0.8 * (1 - v), v * 3.4 * 0.55, 0.4 + 2.6 * v); } g.rotateY(a); g.computeVertexNormals(); return paint(g, green); };
  const parts = [bloom, stem, leaf(-8, 0.4, 1), leaf(-13, 2.7, 0.86), ...[0, 1, 2, 3, 4].map((k) => sepal(k * 1.2566))].map((g) => { const n = g.index ? g : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); return n; });
  const geo = mergeGeometries(parts); parts.forEach((g) => g.dispose());
  const mat = kit.patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: 1.5 }), { final: 'float ra = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); gl_FragColor.rgb += diffuseColor.rgb * pow(ra, 2.4) * .55;' });
  const mesh = new THREE.InstancedMesh(geo, mat, max); mesh.castShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'roses';
  const list = [], rnd = seeded(12), M = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const slots = [[13.5, 9, 2.5], [-14, 12, 0.7], [8, 15, 3.6], [-7.5, 16, -0.4], [18, 3, 1.9], [-18.5, 5, 1.1], [2, 19, 2.9], [-12, 4, 3.3], [15, 14, 0.2]];
  return { mesh,
    throwOne(t, az, curtainShut) { const [x, z, turn] = slots[list.length % slots.length], n = list.length; list.push({ t, az, turn: turn + rnd() * 0.4, x: x + rnd() * 1.5, z: z + (curtainShut ? 26 : 0), spin: 5 + rnd() * 3, n }); if (list.length > max) list.shift(); },
    update(t, make, calm, yaw, trap = 0) { // make: 0..1 how far the case, turned by yaw, needs the floor to itself; trap: the boards are open, so keep off a wider patch
      const HL = 19.5 + 4.5 * trap, HR = 14.6 + 7.4 * trap;
      mesh.count = list.length;
      list.forEach((r, i) => {
        const T = 0.72, k = calm ? 1.6 : (t - r.t) / T, fly = clamp(k, 0, 1), b = clamp((k - 1) / 0.5, 0, 1), rest = 3.6;
        let x = r.x, z = r.z; if (make > 0) { // the case nudges each rose aside: bloom, stem and tail are all kept outside its footprint
          const sy = sin(yaw), cy = cos(yaw), sr = sin(r.az), cr = cos(r.az); let wx = x * cr + z * sr, wz = -x * sr + z * cr; const dx = -sin(r.turn + r.az), dz = -cos(r.turn + r.az), ox = wx, oz = wz;
          for (let n = 0; n < 14; n++) for (const [d, rad] of [[0, 7.2], [7, 3], [14, 2.4], [23, 1.6]]) { const X = wx + dx * d, Z = wz + dz * d, qx = X * cy - Z * sy, qz = X * sy + Z * cy, ex = Math.sign(qx) * Math.max(Math.abs(qx) - HL, 0), l = Math.hypot(ex, qz) || 1e-3, gap = l - HR - rad; if (gap < 0) { const nx = ex / l, nz = l > 1e-2 ? qz / l : 1; wx -= gap * (nx * cy + nz * sy); wz -= gap * (-nx * sy + nz * cy); } }
          wx = ox + (wx - ox) * make; wz = oz + (wz - oz) * make; x = wx * cr - wz * sr; z = wx * sr + wz * cr; }
        const away = cos(r.az) < 0 ? -1 : 1, from = [r.x * 0.5 + away * 17, 30, 46], // always from the side of the house that has no words in front of it
          y = from[1] * (1 - fly) + rest * fly + 26 * fly * (1 - fly) * 1.6 + 3.2 * Math.sin(PI * b) * (1 - b * 0.4);
        const lx = from[0] + (x - from[0]) * fly, lz = from[2] + (z - from[2]) * fly, sa = sin(r.az), ca = cos(r.az); pos.set(lx * ca + lz * sa, y, -lx * sa + lz * ca);
        e.set(PI / 2 - 0.16, r.turn + r.az, 0, 'YXZ'); q.setFromEuler(e); qa.setFromAxisAngle(new THREE.Vector3(0.8, 0.3, 0.52).normalize(), (1 - smooth(0, 1.25, k)) * r.spin); q.multiply(qa);
        M.compose(pos, q, one.setScalar(smooth(0, 0.12, k))); mesh.setMatrixAt(i, M); one.setScalar(1);
      }); mesh.instanceMatrix.needsUpdate = true;
    } };
}
