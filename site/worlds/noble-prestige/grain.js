// One small tiling block of 3D noise, looked up instead of computed: the same grain for a tenth of the work.
let made;
export function grain(THREE) {
  if (made) return made; const N = 64, CELL = 4, G = N / CELL, data = new Uint8Array(N * N * N), P = new Uint8Array(512); let s = 11; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let i = 0; i < 256; i++) P[i] = i; for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, t = P[i]; P[i] = P[j]; P[j] = t; } P.copyWithin(256, 0, 256);
  const g = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); }, F = (t) => t * t * t * (t * (t * 6 - 15) + 10), at = (i, j, k) => P[P[P[i % G] + (j % G)] + (k % G)];
  let o = 0; for (let z = 0; z < N; z++) { const k = (z / CELL) | 0, c = z / CELL - k + 0.125, w = F(c); for (let y = 0; y < N; y++) { const j = (y / CELL) | 0, b = y / CELL - j + 0.125, v = F(b); for (let x = 0; x < N; x++) { const i = (x / CELL) | 0, a = x / CELL - i + 0.125, u = F(a);
    const l = (p, q, t) => p + (q - p) * t, n = l(l(l(g(at(i, j, k), a, b, c), g(at(i + 1, j, k), a - 1, b, c), u), l(g(at(i, j + 1, k), a, b - 1, c), g(at(i + 1, j + 1, k), a - 1, b - 1, c), u), v), l(l(g(at(i, j, k + 1), a, b, c - 1), g(at(i + 1, j, k + 1), a - 1, b, c - 1), u), l(g(at(i, j + 1, k + 1), a, b - 1, c - 1), g(at(i + 1, j + 1, k + 1), a - 1, b - 1, c - 1), u), v), w);
    data[o++] = Math.max(0, Math.min(255, 127.5 + n * 127.5)); } } }
  made = new THREE.Data3DTexture(data, N, N, N); made.format = THREE.RedFormat; made.type = THREE.UnsignedByteType; made.minFilter = made.magFilter = THREE.LinearFilter; made.wrapS = made.wrapT = made.wrapR = THREE.RepeatWrapping; made.unpackAlignment = 1; made.needsUpdate = true; return made;
}
/** gn(vec3): stands in for snoise(vec3). The skew keeps the tiling off every fibre axis. */
export const GRAIN = /* glsl */`uniform highp sampler3D npGrain; float gn(vec3 v){ return (textureLod(npGrain, (v + v.yzx * .29 - v.zxy * .17) * ${(1 / 16).toFixed(5)}, 0.).r - .5) * 2.8; }
`;
