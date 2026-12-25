// The one shader language of this world: dyed, crossed, resin-pressed plies under thick lacquer.
// Works in millimetres. A ply is blue in its core, black at its glued margins, silver-umber in between.
import { GRAIN } from './grain.js';
export const WOOD = GRAIN + /* glsl */`
float npAA = 0.;
float npH(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
// Kajiya-style fibre sheen: bright where the half vector lies across the fibre. This is what swings when it turns.
float npSheen(vec3 T, vec3 V, vec3 L, float n){ float d = dot(T, normalize(L + V)); return pow(max(1. - d * d, 0.), n); }
/* k     ply coordinate, one unit per blue-to-blue pitch
   a, c  position along and across the fibre (mm) for the blue veneer; g along, h across for the grey one
   side  how much each fibre lies in the surface (x blue, y grey): 0 end grain, 1 long grain
   sh    sheen of each (x blue, y grey)
   fine  1 close up, 0 far away
   out relief: tiny height for the base normal */
vec3 npPly(float k, vec2 bf, vec2 gf, vec2 side, vec2 sh, float fine, out float relief, out float blue){
  float id = floor(k), seed = npH(id + 3.1), lot = npH(id + 21.7), w3 = k * 1.57;
  float w = .285 + .20 * (seed - .5), mid = w * .5 + .06 + .09 * npH(id * 1.7), soft = smoothstep(.0, .34, fine);
  // c: how far outside the blue core, in pitches. First without fibres, so that each is only worked out where it can be seen
  float c = abs(fract(fract(k) - mid + .5) - .5) - w * .5, hb = 0., hg = 0., tone = .5; bool nb = c < .10 + npAA, ng = c > -.06 - npAA;
  if (nb) { tone = clamp(.5 + .62 * gn(vec3(bf.x * .09, bf.y * 1.1, id * 4.)), 0., 1.);
    if (fine > .01) hb = gn(vec3(bf.x * .70, bf.y * 5., w3 * 3. + id)) * .5 * soft; if (fine > .25) hb += gn(vec3(bf.x * 1.5, bf.y * 13., w3 * 7.)) * .5 * fine; }
  if (ng) { if (fine > .01) hg = gn(vec3(gf.x * .16, gf.y * 4.2, w3 * 3. + id + 40.)) * .5 * soft; if (fine > .25) hg += gn(vec3(gf.x * .34, gf.y * 12., w3 * 7. + 9.)) * .5 * fine; }
  // where a veneer lies flat to the eye its border is torn into fibres; across the grain it is a clean line
  float e = c + (.02 + .07 * side.x) * hb + .03 * hg, s1 = .02 + .035 * side.x;
  blue = 1. - smoothstep(-s1 - npAA * .5, s1 + npAA * .5, e);
  // resin soaks deep into the undyed ply: only its heart stays pale, and it fades out hair by hair
  float heart = smoothstep(.09 - npAA * .4, .30 + npAA * .4, c + (.03 + .06 * side.y) * hg + .06 * (npH(id + 8.) - .5));
  // dyed blue: deep, streaked, nearly black where the fibres are cut across
  float dye = clamp(.03 + .84 * tone + .75 * hb, 0., 1.);
  vec3 B = mix(vec3(.0014, .0040, .026), vec3(.0045, .023, .160), dye) * (.12 + .98 * side.x) * (.58 + .72 * lot); // every veneer took the dye a little differently
  B = mix(B, mix(vec3(.011, .062, .36), vec3(.018, .100, .50), lot), sh.x * sh.x * side.x * side.x * clamp(.04 + .74 * tone + .95 * hb, .02, 1.));
  // undyed: umber on the end grain, a warm tan when the fibre catches light
  float dust = smoothstep(.42, .9, hg) * (1. - side.y);
  vec3 G = mix(vec3(.0165, .0112, .0088), vec3(.056, .044, .036), side.y);
  G *= .85 + .6 * hg * fine + 2.2 * dust * fine;
  G = mix(G, vec3(.335, .268, .205) * (.92 + .30 * hg), sh.y * side.y * side.y * clamp(.58 + .34 * hg, .06, 1.)); // long, close grain: strong contrast here turns timber into fur
  // a rare amber knot
  vec2 q = vec2(gf.x * .30, gf.y * .30 + id * 3.7), qi = floor(q), qf = fract(q) - .5; float r = npH(dot(qi, vec2(17.3, 41.7)) + id * 5.);
  if (r > .968) { float knot = 1. - smoothstep(.03, .15, length((qf + .4 * (vec2(npH(r * 7.), npH(r * 13.)) - .5)) * vec2(.55, 1.5)) + .05 * hg); G = mix(G, vec3(.42, .135, .022) * (.7 + .5 * hg + .6 * sh.y), knot * .85); }
  vec3 K = vec3(.0034, .0034, .0048) * (1. + .8 * hg * fine);
  relief = (hb * blue + hg * (1. - blue)) * .010 * fine;
  return mix(mix(K, G, heart), B, blue);
}
`;
export const PITCH = 1.57;
