// One small tile of random numbers, read with smooth steps: noise for the price of a texture fetch.
export function grain({ THREE, seeded }) {
  const n = 256, d = new Uint8Array(n * n * 4), r = seeded(99); for (let i = 0; i < d.length; i++) d[i] = r() * 256;
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const GRAIN = /* glsl */`
uniform sampler2D tGrain;
float gn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(tGrain, (i + f + .5) / 256., 0.).r * 2. - 1.; }
float hs(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hs2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
