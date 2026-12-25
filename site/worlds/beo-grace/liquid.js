// Quicksilver. One small optical world shared by the sea, the polished stem and the environment map:
// a dawn sky designed as a studio (soft in front, tall cards and dark gaps behind the camera), and a mirror sea at y = 0 with capillary rings.
export const RINGS = 10;

export const SKY = /* glsl */`
#define PI 3.14159265
float band(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
const vec3 DAWN = vec3(1.55, 1.36, 1.32);
// d: unit direction, y up. +z is behind the camera, -z is the horizon we look at.
vec4 paint(vec3 d){
  float e = asin(clamp(d.y, -1., 1.)), az = atan(d.x, d.z) * 57.29578, front = smoothstep(98., 122., abs(az));
  vec3 f = mix(vec3(.800, .655, .668), vec3(.93, .800, .800), smoothstep(0., .115, e));     // haze lying on the horizon, then shell pink
  f = mix(f, vec3(.965, .895, .890), smoothstep(.05, .36, e));
  // behind the camera: a thin line of dawn, pewter above it, and the cards that draw the vertical bands on the stem
  vec3 c = f; float line = 0.;
  if (front < .999) {
  vec3 b = mix(vec3(.40, .37, .385), vec3(.52, .50, .515), smoothstep(.05, .5, e));
  float up = smoothstep(-.01, .012, e);
  b = mix(b, vec3(1.75, 1.68, 1.66) * mix(1., .5, smoothstep(-52., -8., az)), band(az, -73., -12., 1.6) * up);
  b = mix(b, vec3(.035, .034, .04), band(az, -93., -77., 1.4));
  b = mix(b, vec3(.045, .043, .05), band(az, 14., 47., 2.4));
  b = mix(b, vec3(1.5, 1.44, 1.43), band(az, 50., 57., 1.) * up);
  b = mix(b, vec3(.66, .62, .63), band(az, 61., 200., 2.));
  line = exp(-pow((e - .021) / .0115, 2.)) * (1. - .55 * smoothstep(20., 90., abs(az))) * (1. - .75 * band(az, -95., 32., 6.)) * (1. - front);
  c = mix(b, f, front); }
  // overhead: a bank of cloud, then one wide soft light. Ripples seen from above draw their dark lines with the bank
  c = mix(c, vec3(.92, .865, .865), smoothstep(.42, .60, e));
  c = mix(c, mix(vec3(.050, .046, .056), vec3(.80, .725, .73), front), band(e, .79, .95, .05));
  c = mix(c, vec3(.985, .945, .94), smoothstep(.95, 1.09, e));
  return vec4(c, line);
}
`;
// everything on screen reads that sky from a small filtered map: lod blurs it exactly as much as a pixel or a finish needs
export const SKYMAP = /* glsl */`
#define PI 3.14159265
uniform sampler2D uSky;
#ifdef SPLASH
#define LINE .22
#else
#define LINE 1.
#endif
vec3 sky(vec3 d, float lod){ float e = asin(clamp(d.y, 0., 1.)); vec4 c = textureLod(uSky, vec2(atan(d.x, d.z) / 6.2831853 + .5, e / 1.5707963), lod); vec3 o = c.rgb + vec3(1.55, 1.36, 1.32) * (c.a * LINE);
  float w = .0023 + .0050 * (exp2(lod) - 1.); return o * (1. - (vec3(.17, .20, .19) * (.0023 / w) * exp(-e * e / (w * w)) + vec3(.055, .07, .065) * exp(-e * e / .0009)) * smoothstep(.1, .5, -d.z)); } // the horizon: a line too fine for the map
float spread(vec3 r){ vec3 a = dFdx(r), b = dFdy(r); return log2(max(sqrt(max(dot(a, a), dot(b, b))) * 163., 1.)); }
`;
export const skyBake = `varying vec3 vFar; varying vec3 vNear; varying vec3 vSea; ${SKY} void main(){ vec2 u = gl_FragCoord.xy / vec2(1024., 256.); float az = (u.x - .5) * 6.2831853, e = u.y * 1.5707963; gl_FragColor = paint(vec3(sin(az) * cos(e), sin(e), cos(az) * cos(e))); }`;

export const SEA = /* glsl */`
uniform vec4 uRing[${RINGS}]; // x, z, radius, height
uniform vec2 uRingK[${RINGS}]; // width of the packet, wavenumber
uniform int uRings;             // how many are alive
uniform vec4 uPit;  // x, z, radius, depth of the crater under the crown
uniform vec4 uMen;  // x, z, radius, height of the rounded lip the metal raises around what stands in it
uniform vec4 uMenB; // half box, and the cosine and sine of its turn
uniform vec3 uHum;  // height, wavenumber, phase: the surface trembling with sound
uniform float uTime;
const vec3 METAL = vec3(.86, .842, .842);
#ifdef COLUMN
#define BOUNCE 1.6 // light that leaves the loose metal and meets a steep crest beside it: blurred, or every pixel tells a different story
#elif defined(LOOSE)
#define BOUNCE .6
#else
#define BOUNCE .12
#endif
// height and slope together: x = h, yz = dh/dx, dh/dz
vec3 sea(vec2 q, float soft){
  vec3 o = vec3(0.);
  for (int i = 0; i < uRings; i++) { vec4 g = uRing[i];
    vec2 v = q - g.xy; float w = uRingK[i].x, k = uRingK[i].y, dd = dot(v, v), o1 = g.z + w * 2.4, o0 = max(g.z - w * 2.4, 0.); if (dd > o1 * o1 || dd < o0 * o0) continue;
    float d = sqrt(dd) + 1e-4, u = d - g.z;
    float fade = 1. / (1. + soft * k), en = exp(-u * u / (w * w)) * g.w * fade, c = cos(k * u), s = sin(k * u);
    // crests a little sharper than troughs, as a heavy liquid with a tight skin makes them
    float h = en * (c + .18 * cos(2. * k * u)), dh = en * (-k * s - .36 * k * sin(2. * k * u)) - h * 2. * u / (w * w);
    o += vec3(h, v / d * dh); }
  if (uPit.w > 1e-4) { vec2 v = q - uPit.xy; float d = length(v) + 1e-4, u = d / uPit.z, e = uPit.w * exp(-u * u * u * u); o += vec3(-e, v / d * e * 4. * u * u * u / uPit.z); }
  if (uMen.w > 1e-4) { mat2 m = mat2(uMenB.z, uMenB.w, -uMenB.w, uMenB.z); vec2 v = m * (q - uMen.xy), a = sign(v) * max(abs(v) - uMenB.xy, 0.); float d = length(a) + 1e-4, wd = 1.15 + soft * .6, u = (d - uMen.z - 1.1 * wd) / wd, e = uMen.w * 1.15 / wd * exp(-u * u); o += vec3(e, (a / d * e * -2. * u / wd) * m); }
  if (uHum.x > 1e-4) { float k = uHum.y, f = uHum.x * exp(-soft * soft * k * k * 2.); for (int i = 0; i < 3; i++) { float a = float(i) * 1.0472 + .35; vec2 n = vec2(cos(a), sin(a)); float ph = dot(q, n) * k; o += vec3(cos(ph), -k * sin(ph) * n) * f * cos(uHum.z + float(i) * 2.1); } }
  return o;
}
vec3 metal(float c){ return mix(METAL, vec3(1.), pow(1. - clamp(c, 0., 1.), 5.)); }
// what a ray leaving p along d ends up seeing: the sky, or the sky by way of the sea
vec3 far(vec3 p, vec3 d, float lod){
  bool up = d.y >= -.0004; vec3 r = d; float k = 1.;
  if (!up) { float t = -p.y / d.y; vec2 q = p.xz + d.xz * t; vec3 g = sea(q, BOUNCE + t * (.015 + exp2(lod) * .0045 / max(-d.y, .12))) * smoothstep(0., .14, -d.y); vec3 n = normalize(vec3(-g.y, 1., -g.z)); r = reflect(d, n); r.y = abs(r.y); k = -dot(d, n); lod += 5. * min(length(g.yz), .6); }
  vec3 c = sky(r, lod); return up ? c : metal(k) * c;
}
`;

// ───────── the full-screen pass: sky, sea, and the few bodies of loose metal, with true depth so the sculpture sits in it
export const seaVertex = /* glsl */`
varying vec3 vFar; varying vec3 vNear; varying vec3 vSea; uniform mat4 uInvVP;
void main(){ vSea = vec3(0.); vec4 a = uInvVP * vec4(position.xy, -1., 1.), b = uInvVP * vec4(position.xy, 1., 1.); vNear = a.xyz / a.w; vFar = b.xyz / b.w; gl_Position = vec4(position.xy, 1., 1.); }`;

export const seaFragment = /* glsl */`
varying vec3 vFar; varying vec3 vNear; varying vec3 vSea;
uniform mat4 uVP; uniform sampler2D uRefl; uniform float uReflOn; uniform vec2 uVeil; // in pixels from the foot of the frame: reflections dissolve between these, so nothing runs under the words on a phone
uniform mat4 uMVP;       // the mirrored picture is taken a little wider than the frame, so ripples can look past its edge
uniform vec3 uStem;      // what stands or hangs over the sea, seen from above: the stem, x, z, radius
uniform vec4 uBody;      // and the head, or the case: centre, cosine and sine of its turn
uniform vec2 uHalf;      // half its width and depth
uniform vec2 uTall;      // highest any ripple stands, and how far out from the origin there are any
uniform float uPix;      // size of a pixel at distance 1
uniform vec4 uBound;     // sphere around the loose metal, w = 0 when there is none
uniform float uTop;      // how high it reaches
uniform float uBase;     // and how low a ray has any business going
uniform vec4 uDrop;      // falling drop: xyz, radius
uniform vec2 uDropS;     // length of the tail above it, and how round it is
uniform vec4 uTapDrop;   // the drop you let fall
uniform vec4 uCrown;     // radius, height, wall, bead
uniform vec4 uJet;       // height, waist, bead radius, height of the free bead
uniform vec4 uAt;        // x, z of the splash; z = its liveliness for the tap crown (radius), w = height
uniform vec4 uTor[3];    // the three rings of liquid lying on the head: radius, height, thickness of the thread, radius of the pearls it breaks into
uniform vec4 uEnds[2];   // spare metal sliding off the two ends of the stem
uniform vec2 uTorN[3];   // number of beads, phase
uniform vec3 uTorC;      // centre
uniform vec4 uBar;       // the column: low front, high front, sheath, bulge
uniform mat4 uBarM;
uniform vec4 uDish;      // the dark head under the beads: x, z, radius, on
uniform float uK; uniform float uFlip;
${SKYMAP}${SEA}
float hash(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// a crown thrown up by a drop: a thin flaring wall, a scalloped rim, a finger and a bead at every scallop
float crown(vec3 p, vec4 c, float n){
  float away = length(vec2(max(length(p.xz) - c.x * 1.5 - .5, 0.), max(p.y - c.y * 2. - .5, 0.))); if (away > 2.) return away - .5; // far off: no need for its detail
  float r = length(p.xz), in_ = c.x * .8 - c.z - r; if (in_ > 1.) return in_; // nor deep inside the cup
  float a = atan(p.z, p.x), s = 2. * PI / n, id = floor(a / s + .5), sc = cos(a * n); a -= id * s; id = mod(id, n);
  float h1 = hash(id * 7.13 + 2.), h2 = hash(id * 3.71 + 9.), hw = c.y * (.56 + .13 * sc), y = clamp(p.y / c.y, 0., 1.2), rr = c.x * (.80 + .10 * y + .20 * y * y);
  float d = length(vec2(r - rr, max(p.y - hw, 0.))) - c.z * (1. - .3 * min(y, 1.));
  vec2 q = vec2(r * cos(a), r * sin(a)); float yt = c.y * (.82 + .34 * h1), y0 = c.y * .62; vec3 A = vec3(c.x * (.80 + .062 + .077), y0, 0.), B = vec3(c.x * (1.05 + .10 * h1), yt, 0.), P = vec3(q.x, p.y, q.y);
  vec3 ab = B - A; float t = clamp(dot(P - A, ab) / dot(ab, ab), 0., 1.);
  d = smin(d, length(P - A - ab * t) - c.z * mix(1.05, .55, t), c.z * 2.4);
  d = smin(d, length(P - B) - c.w * (.75 + .5 * h2), c.z * 1.6);
  if (h2 > .62) d = min(d, length(P - B - vec3(c.x * .13, c.y * (.10 + .42 * h1), 0.) * (.6 + h1)) - c.w * (.5 + .3 * h1));
  return d * .8;
}
float loose(vec3 p){
  float d = 1e3;
#ifdef SPLASH
  if (uDrop.w > 0.) { vec3 q = p - uDrop.xyz; float R = uDrop.w, y = clamp(q.y, 0., R * uDropS.x); d = (length(vec3(q.x, q.y / uDropS.y, q.z)) - R) * .94; if (uDropS.x > .02) d = smin(d, length(vec3(q.x, q.y - y, q.z)) - R * mix(.74, .05, y / (R * uDropS.x)), R * .5); }
  if (uCrown.y > .02) d = min(d, crown(p - vec3(uAt.x, 0., uAt.y), uCrown, 13.));
  if (uJet.x > .02) { vec3 q = p - vec3(uAt.x, 0., uAt.y); float y = clamp(q.y / uJet.x, 0., 1.), w = uJet.y * mix(1.9, .62, sqrt(y)); d = min(d, (length(vec3(q.x, q.y - clamp(q.y, 0., uJet.x), q.z)) - w) * .8); d = smin(d, length(q - vec3(0., uJet.w, 0.)) - uJet.z, 1.1); }
#endif
  if (uTapDrop.w > 0.) d = min(d, length(p - uTapDrop.xyz) - uTapDrop.w);
#ifdef COLUMN
  if (uTor[0].z + uTor[0].w > .004) { vec3 q = p - uTorC; float ang = atan(q.z, q.x), r = length(q.xz); for (int i = 0; i < 3; i++) { float n = uTorN[i].x, s = 2. * PI / n, a = ang + uTorN[i].y; a -= floor(a / s + .5) * s; float y = q.y - uTor[i].y, g = uTor[i].z > .01 ? length(vec2(r - uTor[i].x, y)) - uTor[i].z : 1e3, h = length(vec3(r * cos(a) - uTor[i].x, y * 1.12, r * sin(a))) - uTor[i].w;
    d = smin(d, uTor[i].w > .01 ? smin(g, h, .9) : g, .5); } }
  for (int i = 0; i < 2; i++) if (uEnds[i].w > .01) d = smin(d, length(p - uEnds[i].xyz) - uEnds[i].w, .7);
  if (uBar.z > .01) { vec3 q = (uBarM * vec4(p, 1.)).xyz; float c = clamp(q.y, uBar.x, uBar.y), f = max(q.y - uBar.x, 0.), g = max(uBar.y - q.y, 0.), k = 1. + 1.1 * smoothstep(2., 12., uBar.y - uBar.x); d = smin(d, (length(vec3(q.x, (q.y - c) * k, q.z)) - uBar.z - uBar.w * min(1., exp(-f * f / 3.) + exp(-g * g / 3.))) * mix(.88, .6, k - 1.), .8); }
#endif
  return d;
}
float mapL(vec3 p, float l){ float low = p.y - uTall.x - .5, bowl = uDish.w > .5 ? uDish.z - length(p.xz - uDish.xy) : -1e3; if (max(low, bowl) > l + uK) return l; return smin(max(p.y - sea(p.xz, 0.).x, bowl), l, uK); }
float map(vec3 p){ float l = loose(p); return uFlip < 0. ? l : mapL(p, l); }
vec3 grad(vec3 p, float e){ vec2 k = vec2(1., -1.); return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e)); }
vec2 ball(vec3 o, vec3 d, vec4 s){ vec3 c = o - s.xyz; float b = dot(c, d), h = b * b - dot(c, c) + s.w * s.w; if (h < 0.) return vec2(1., -1.); vec2 y = (vec2(uFlip < 0. ? .01 : uBase, uTop) - o.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y); return vec2(max(-b - sqrt(h), min(y.x, y.y)), min(-b + sqrt(h), max(y.x, y.y))); }
vec3 dish(vec3 p, vec3 d, vec3 c){ // the black head lying under the beads
  if (uDish.w < .5 || d.y >= 0.) return c; vec2 q = p.xz + d.xz * (1.6 - p.y) / min(d.y, -.02); return mix(c, vec3(.020, .019, .021), (1. - smoothstep(uDish.z - .6, uDish.z + .3, length(q - uDish.xy))) * step(1.6, p.y + .8)); }
// how far along its way a mirrored ray meets the sculpture. Zero is always safe: on still metal the picture under a pixel is already the right one
float reach(vec2 o, vec2 d){
  float dd = dot(d, d) + 1e-7; vec2 c = uStem.xy - o; float t = dot(c, d) / dd; vec2 m = c - d * t; float k = uStem.z * uStem.z - dot(m, m);
  if (uStem.z > 0. && k > 0.) { float w = sqrt(k / dd); if (t + w > 0.) return max(t - w, 0.); }
  mat2 R = mat2(uBody.z, uBody.w, -uBody.w, uBody.z); vec2 q = R * (o - uBody.xy), e = R * d; e += vec2(abs(e.x) < 1e-5 ? 1e-5 : 0., abs(e.y) < 1e-5 ? 1e-5 : 0.);
  vec2 a = (-sign(e) * uHalf - q) / e, b = (sign(e) * uHalf - q) / e; float n = max(a.x, a.y), f = min(b.x, b.y); return max(n < f ? n : clamp(-dot(q, e) / dd, f, n), 0.);
}
vec4 sculpture(vec3 p, vec3 r){ // filtered over the whole stretch of picture one pixel of rippled metal gathers up, so thin slices melt instead of tearing
  float t = reach(p.xz, r.xz); vec3 X = p + r * t; X.y = -X.y; vec4 c = uMVP * vec4(X, 1.); vec2 u = c.xy / c.w * .5 + .5, a = dFdx(u), b = dFdy(u), e = min(u, 1. - u);
  if (uReflOn < .01 || c.w < 0.) return vec4(0.); return textureGrad(uRefl, u, a, b) * (uReflOn * smoothstep(0., .012, min(e.x, e.y)) * smoothstep(uVeil.x, uVeil.y, gl_FragCoord.y)); }
vec3 lit(vec3 p, vec3 d, vec3 n, float lod){ vec3 r = reflect(d, n); vec3 c = far(p + n * .02, r, lod); return metal(-dot(d, n)) * dish(p, r, c); }

#ifdef LOOSE
// the loose metal itself, grown out of the surface. Drawn last and blended, so its edge is soft against whatever lies behind it
void main(){
  vec3 F = vec3(1., uFlip, 1.), ro = vNear * F, rd = normalize(vFar - vNear) * F; vec2 b = ball(ro, rd, uBound); if (b.y <= max(b.x, 0.)) discard;
  float t = max(b.x, 0.), m = 1e3, tm = t, em = 1e3, et = 0., h = 1e3; bool hit = false;
  for (int i = uFlip < 0. ? 16 : 0; i < 46 && t < b.y; i++) { vec3 p = ro + rd * t; float px = t * uPix, l0 = loose(p), l = l0 / px;
    if (p.y > .25 || uDish.w > .5) { if (l < m) { m = l; tm = t; } else if (m < 1. && l > m + 1.5 && em > 1.) { em = m; et = tm; m = 1e3; } } // brushed past an edge: remember it
    if (uFlip > 0. && l0 > uK * 1.02) { if (p.y < -1.) break; t += (l0 - uK) * .98 + .02; h = 1e3; continue; } // too far away to pull on the surface: leap
    h = uFlip < 0. ? l0 : mapL(p, l0); if (h < px * .42) { hit = true; break; } t += h * .92; }
  if (hit) t += h; // land exactly, or neighbouring pixels disagree about the light
  if (!hit && h < t * uPix * 2.5) hit = true; // ran out of steps on a grazing wall: as good as there
  if (!hit && em < 1.) { m = em; tm = et; }
  float d = hit ? t : tm, a = hit ? 1. : 1. - max(m, 0.); vec3 p = ro + rd * d, n = grad(p, max(.012, d * uPix * .6)), R = reflect(rd, n), jx = dFdx(R), jy = dFdy(R); float A = dot(jx, jx), B = dot(jy, jy), jump = max(abs(dFdx(d)), abs(dFdy(d)));
  if (a <= 0.) discard; float l = loose(p); if (hit) a = uDish.w > .5 ? step(l, .3) : 1. - smoothstep(uK * .55, uK * .95, l); if (uFlip > 0.) a *= smoothstep(uVeil.x, uVeil.y, gl_FragCoord.y); if (a <= .003) discard;
  vec3 col = lit(p, rd, n, log2(max(sqrt(jump > d * uPix * 30. ? min(A, B) : max(A, B)) * 163., 1.))); // across an edge, trust the direction that stays on one surface
  if (uFlip > 0. && hit && em < 1. && t - et > t * uPix * 6.) { vec3 q = ro + rd * et; col = mix(col, lit(q, rd, grad(q, et * uPix), 3.), 1. - max(em, 0.)); }
  vec4 c = uVP * vec4(p * F, 1.);
  gl_FragDepth = clamp(c.z / c.w * .5 + .5, 0., 1.) - 2e-6; gl_FragColor = vec4(col, a);
}
#else
void main(){
  vec3 ro = cameraPosition, rd = normalize(vSea - ro); vec3 col;
  { float t = -ro.y / rd.y, soft = t * uPix * 1.4 / max(-rd.y, .05); vec3 g = sea(ro.xz + rd.xz * t, soft);
    if (rd.y < -.55) { for (int i = 0; i < 2; i++) { t = (g.x - ro.y) / rd.y; g = sea(ro.xz + rd.xz * t, soft); } }
    else if (uTall.x > .06 && length(ro.xz + rd.xz * t) < uTall.y) { float a = (uTall.x - ro.y) / rd.y, z = (-uTall.x - ro.y) / rd.y, n = clamp(ceil((z - a) / .6), 3., 14.), st = (z - a) / n, y0 = uTall.x, t0 = a; t = z; // walk down through the layer the ripples fill, so steep crests hide what is behind them
      for (float i = 1.; i <= n; i++) { float u = a + st * i, y = ro.y + rd.y * u - sea(ro.xz + rd.xz * u, soft).x; if (y < 0.) { float lo = t0, hi = u; t = u; for (int k = 0; k < 3; k++) { t = mix(lo, hi, clamp(y0 / (y0 - y), .08, .92)); float v = ro.y + rd.y * t - sea(ro.xz + rd.xz * t, soft).x; if (v < 0.) { hi = t; y = v; } else { lo = t; y0 = v; } } break; } y0 = y; t0 = u; }
      g = sea(ro.xz + rd.xz * t, soft); }
    else { t = (g.x - ro.y) / rd.y; g = sea(ro.xz + rd.xz * t, soft); }
    vec3 p = ro + rd * t, n = normalize(vec3(-g.y, 1., -g.z)), r = reflect(rd, n); r.y = abs(r.y) + 1e-4;
    vec2 sl = g.yz / (1. + 2.4 * length(g.yz)); vec3 rs = reflect(rd, normalize(vec3(-sl.x, 1., -sl.y))); rs.y = abs(rs.y) + 1e-4; // pictures of things bend less than the light does, or steep rings would shred them
    vec3 c = sky(r, spread(r)); vec4 s = sculpture(p, rs); c = c * (1. - s.a) + s.rgb;
    col = metal(-dot(rd, n)) * c; }
  gl_FragColor = vec4(col, 1.);
}
#endif`;

export const planeVertex = 'varying vec3 vFar; varying vec3 vNear; varying vec3 vSea; void main(){ vFar = vNear = vec3(0.); vSea = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vSea, 1.); }';
export const skyFragment = `varying vec3 vFar; varying vec3 vNear; ${SKYMAP} void main(){ gl_FragColor = vec4(sky(normalize(vFar - vNear), 0.), 1.); }`;

// ───────── the polished aluminium: traced, not looked up, so the horizon and the real rings run along it
export const stemVertex = /* glsl */`
varying vec3 vL; varying vec3 vW; varying vec3 vN; varying vec3 vNL; varying mat3 vToL; varying vec3 vO;
void main(){ vL = position; vNL = normal; mat3 m = mat3(modelMatrix); vToL = transpose(m); vO = modelMatrix[3].xyz; vN = m * normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

export const stemFragment = /* glsl */`
varying vec3 vL; varying vec3 vW; varying vec3 vN; varying vec3 vNL; varying mat3 vToL; varying vec3 vO;
uniform float uFlip; uniform vec2 uShow; uniform mat3 uEgg; uniform vec3 uEggC; uniform float uTube; uniform float uPix;
${SKYMAP}${SEA}
void main(){
  if (uFlip < 0. && vW.y > .45) discard; if (vL.y < uShow.x || vL.y > uShow.y) discard;
  vec3 nl = normalize(vNL); if (uTube > .5 && abs(nl.y) < .02 && dot(nl.xz, vL.xz) > 3.15) nl = normalize(vec3(vL.x, 0., vL.z)); // the tube is exact, so its lines of light are exact
  // the walls of the pad seams are thinner than a pixel, and a position carried across them lands far off the metal. Seen small, meet the ideal tube along the same ray and leave the seams as a quiet engraved line
  vec3 q = vL; float seam = 0., px = uTube * smoothstep(.036, .058, distance(cameraPosition, vW) * uPix);
  if (px > 0.) { vec3 O = vToL * (cameraPosition - vO), D = vToL * (vW - cameraPosition); float A = dot(D.xz, D.xz), B = dot(O.xz, D.xz), H = B * B - A * (dot(O.xz, O.xz) - 10.4329);
    if (H > 0.) { vec3 X = O + D * (-B - sqrt(H)) / A; if (X.y > -14.15 && X.y < -9.5) { vec3 tube = vec3(X.x, 0., X.z) / 3.23; seam = px * smoothstep(.02, .3, 1. - dot(nl, tube)); nl = normalize(mix(nl, tube, px)); q = mix(vL, X, px); } } }
  vec3 F = vec3(1., uFlip, 1.), n = normalize(transpose(vToL) * nl) * F, p = vW * F, v = normalize(p - cameraPosition * F); // cameraPosition is above the sea; the mirrored copy is lit as if it were too
  if (uFlip < 0.) v = normalize(vW * F - cameraPosition * vec3(1., -1., 1.));
  vec3 r = reflect(v, n), c = far(vec3(p.x, max(p.y, .01), p.z), r, max(.9, spread(r) + .3)); // polished by hand, so a breath softer than glass
  // the black head in the polish behind and beside it
  vec3 rl = vToL * (r * F), a = uEgg * (q - uEggC), b = uEgg * rl; float bb = dot(b, b), ab = dot(a, b), h = ab * ab - bb * (dot(a, a) - 1.), near = -ab / bb;
  if (near > 0.) { float w = fwidth(h) + .02; c = mix(c, vec3(.022, .021, .024) + c * .02, smoothstep(-w, w, h)); }
  float cs = clamp(-dot(v, n), 0., 1.); c *= mix(vec3(.90, .905, .915), vec3(1.), pow(1. - cs, 5.));
  c *= mix(.12, 1., smoothstep(3.0, 3.2, length(q.xz)) + (1. - uTube)) * (1. - .3 * seam);
  gl_FragColor = vec4(c, 1.);
}`;
