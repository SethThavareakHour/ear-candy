// The log's rings: one coordinate k (whole numbers are ring borders), shared by the shader and the needle.
import { PITCH } from './wood.js';
export const R_LOG = 78;
const warp = (r, a) => (0.75 * Math.sin(2 * a + r * 0.035 + 1) + 0.52 * Math.sin(3 * a - r * 0.05 + 2.1) + 0.26 * Math.sin(5 * a + r * 0.02 + 0.8) + 0.11 * Math.sin(9 * a + r * 0.07));
const ramp = (r) => { const t = Math.min(Math.max(r / 22, 0), 1); return t * t * (3 - 2 * t); };
const count = (rr) => rr / PITCH + 0.95 * Math.sin(rr * 0.17) + 0.36 * Math.sin(rr * 0.53 + 1) + 0.15 * Math.sin(rr * 1.31 + 2);
export const ringAt = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); return count(r + warp(r, a) * ramp(r)); };
/** radius of the log's edge at angle a, so the outermost ring follows the bark */
const RIM = Float32Array.from({ length: 2049 }, (_, i) => { const a = (i / 2048) * Math.PI * 2; let r = R_LOG; for (let k = 0; k < 4; k++) r = R_LOG - warp(r, a); return r; });
export const rimAt = (a) => { const q = (a / (Math.PI * 2) - Math.floor(a / (Math.PI * 2))) * 2048, i = Math.floor(q); return RIM[i] + (RIM[i + 1] - RIM[i]) * (q - i); };

export const RINGS = /* glsl */`
uniform vec4 lgPulse[4];   // x front (rings from the needle), y strength, z tail (rings), w warmth
uniform vec3 lgAwake;      // x how far the rings are awake, y how bright, z breath
uniform float lgNeedle, lgTrail; uniform float lgAt; // ring under the needle, trail strength, bearing of the needle on the log
float lgRR;
float lgCount(vec2 p, out float r){ r = length(p); float a = atan(p.y, p.x), t = clamp(r / 22., 0., 1.); t = t * t * (3. - 2. * t);
  float rr = r + t * (.75 * sin(2. * a + r * .035 + 1.) + .52 * sin(3. * a - r * .05 + 2.1) + .26 * sin(5. * a + r * .02 + .8) + .11 * sin(9. * a + r * .07));
  lgRR = rr; return rr / ${PITCH.toFixed(3)} + .95 * sin(rr * .17) + .36 * sin(rr * .53 + 1.) + .15 * sin(rr * 1.31 + 2.); }
// a slow wander, so that no ring runs true
float lgWander(vec2 p){ return .10 * sin(p.x * .13 + 1.7 * sin(p.y * .10)) + .045 * sin(p.y * .41 + 2.1 * sin(p.x * .29 + 1.)); }
const vec3 warm = vec3(1., .50, .13), cool = vec3(.24, .60, .84);
vec3 lgOne(vec4 q, float x){ float d = q.x - x, e = q.y * smoothstep(-.8, .6, d) * exp(-max(d, 0.) / q.z - x * .022); return e * mix(cool, warm, clamp(q.w * (exp(-x * .16) + exp(-max(d, 0.) * 1.2) * .55), 0., 1.)); }
// light held in the ring that k falls in: warm where it was just woken, silver-blue once it has travelled
// aa: how many rings one pixel spans. Past half a ring there are no single rings left to light, only a sheen
vec3 lgLight(vec2 p, float r, float k, float aa){
  float melt = smoothstep(.25, .7, aa), id = mix(floor(k) + .5, k, melt), x = abs(id - lgNeedle), h = mix(fract(sin((floor(k) + .5) * 12.9898) * 43758.5453), .5, melt); vec3 sum = vec3(0.);
  sum += lgOne(lgPulse[0], x) + lgOne(lgPulse[1], x) + lgOne(lgPulse[2], x) + lgOne(lgPulse[3], x);
  sum += cool * lgAwake.y * smoothstep(0., 3., lgAwake.x - x) * (.35 + .65 * h) * (1. + lgAwake.z * sin(id * 2.4) * 1.2) * exp(-x * .035);
  // the groove being played keeps its light for most of a turn behind the needle
  float da = mod(atan(p.y, p.x) - lgAt + 6.28318, 6.28318);
  sum += lgTrail * exp(-pow(k - lgNeedle, 2.) * 1.4) * mix(cool, warm, exp(-da * 1.5)) * exp(-da * .75) * smoothstep(0., 1.6, da * r) * 1.6; // it swells out from under the lip, never starts with an edge
  return sum;
}
`;
export const ringUniforms = (THREE) => ({ lgPulse: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 4, 0)) }, lgAwake: { value: new THREE.Vector3() }, lgNeedle: { value: 0 }, lgTrail: { value: 0 }, lgAt: { value: 0 } });
