// Entrance v2: every world opens in its own way. It is painted straight over the 3D picture, in the same canvas, and only while something opens or closes.
//   drop  a drop of liquid metal falls and splashes the page open
//   rings a spark runs round, and the wood grows ring by ring behind it
//   fan   a small silk opera fan sways in the dark, spreads until it covers everything, then parts in the middle
// k runs 0 (closed) to 1 (open) and may stop or turn round anywhere: it follows the scroll.
import { clamp, damp, smooth } from '../../lib/kit.js';
import v1 from './v1.js';

const HEAD = /* glsl */`precision highp float;
uniform vec2 uRes, uC; uniform float uK, uT, uD; uniform vec3 uPaper;
#define TAU 6.2831853
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float n = i.x + i.y * 57.; return mix(mix(h1(n), h1(n + 1.), f.x), mix(h1(n + 57.), h1(n + 58.), f.x), f.y); }
float ss(float a, float b, float x){ return smoothstep(a, b, x); }
vec2 hf, P; float px; // half the window with its short side as 1, this point, one pixel
void place(){ float m = min(uRes.x, uRes.y); hf = uRes / m; P = (gl_FragCoord.xy * 2. - uRes) / m; px = 2. / m; }
// veil: colour and how much of it hides the world; shade: shadow it throws on the world
void put(vec3 veil, float cover, float shade){ float fine_ = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; /* no steps in dark, slow gradients */ gl_FragColor = vec4((mix(uPaper, veil, uD) + fine_) * cover, cover + (1. - cover) * shade); }
`;

const DROP = HEAD + /* glsl */`
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float fall, burst, R, W, thick; // thick: half the thickness of the metal here
float rim(vec2 p){ float a = atan(p.y, p.x), l = length(p), soft = 1. - burst; float w = .030 * sin(3. * a + uT * .7) + .022 * sin(5. * a - uT * 1.1 + 1.) + .012 * sin(9. * a + uT * 1.7); return l - R * (1. + w * (.35 + soft)); }
float metal(vec2 p){
  float d = 1e3;
  if (burst < .001) { // it hangs from the top edge, stretches, lets go
    float hang = min(fall / .55, 1.), go = max(fall - .55, 0.) / .45, tremble = .010 * sin(uT * 2.3) * (1. - hang), top = hf.y + .06, y = mix(top - .13 - .34 * hang * hang + tremble, 0., go * go), r = mix(.085, .125, hang);
    vec2 q = p - vec2(0., y); q.y *= mix(mix(1., .86, hang), 1., go) * (q.y > 0. ? mix(1., .62, hang * (1. - go * .6)) : 1.); d = length(q) - r; thick = r;
    float v = clamp((p.y - y) / (top - y), 0., 1.), neck = mix(r, mix(.085, .016, hang), ss(0., .62, v)) + .13 * v * v * v, D = length(vec2(p.x, p.y - mix(y, top, v))) - neck; // one body from the ceiling to the drop, thinning until it parts
    if (go <= 0.) { d = D; thick = neck; } else { float P2 = length((p - vec2(0., top + .03)) * vec2(.6, 1.)) - .10 * (1. - go * .8); if (P2 < d) { d = P2; thick = .10; } }
  } else {
    float a = atan(p.y, p.x), n = 13., id = floor(a / TAU * n + .5), t = burst;
    thick = W * (.80 + ss(.12, .5, t) * (.20 * sin(a * 4. + 1.) + .16 * sin(a * 7. - uT * .6))); d = abs(rim(p)) - thick;
    float l = length(p); if (t < .85 && l > R * .9 && l < R * 1.04 + .75) for (int i = -1; i <= 1; i++) { // thrown drops, each with its own flight, falling back towards the rim
      float j = mod(id + float(i) + n, n), h = h1(j + 3.), k = h1(j + 21.), ac = (j + .5 * (k - .5)) * TAU / n, o = R * 1.04 + .05 + (.12 + .40 * h) * sin(min(t * 1.7, 1.) * 3.14159), s = .058 * (.22 + k * k) * ss(.0, .10, t) * (1. - ss(.5, .85, t));
      float e = length(p - o * vec2(cos(ac), sin(ac))) - s; if (s > .001) { if (e < d) thick = s; d = smin(d, e, .035); } }
  }
  return d;
}
vec3 chrome(vec3 n){ float y = n.y + .22 * n.x; vec3 c = mix(vec3(.80, .755, .765), vec3(1., .985, .98), ss(.05, .72, y)); c = mix(c, vec3(.13, .105, .12), ss(.22, .05, abs(y + .10)) * .94); c = mix(c, vec3(.60, .545, .56), ss(-.28, -.55, y)); c = mix(c, vec3(.95, .905, .905), ss(-.66, -.95, y)); return c + ss(.90, .99, dot(n, normalize(vec3(-.45, .62, .64)))) * .5; }
void main(){ place(); vec2 p = P - uC; float far = length(hf + abs(uC)) + .35;
  fall = clamp(uK / .36, 0., 1.); burst = clamp((uK - .36) / .64, 0., 1.); R = far * burst * burst * (1.6 - .6 * burst) + .10 * ss(0., .06, burst); W = .068 * ss(0., .05, burst) * (1. - .45 * burst);
  float d = metal(p), aa = px * 1.2, on = ss(aa, -aa, d), edge = burst > 0. ? rim(p) : 1.;
  vec3 c = uPaper; float open = burst > 0. ? ss(aa, -aa, edge) : 0.;
  // the page is the skin of the liquid: rings run out through it
  float wave = 0., l = length(p); if (burst > 0.) { float o = max(edge, 0.); wave = sin(o * 34. - uT * 3. - burst * 16.) * exp(-o * 3.4) * (1. - ss(.7, 1., burst)); } else wave = sin(l * 40. - fall * 18.) * exp(-l * 7.) * ss(.86, 1., fall);
  c += wave * .055 + max(wave, 0.) * vec3(.03, .012, .016); c *= 1. - .20 * exp(-max(d, 0.) * 15.) * (1. - on) * uD;
  if (d < .02) { vec2 e = vec2(.004, 0.); vec2 g = vec2(metal(p + e.xy) - d, metal(p + e.yx) - d); g /= max(length(g), 1e-5); metal(p); float h = clamp(1. + d / thick, 0., 1.); h *= h * .35 + .65; vec3 n = vec3(g * h, sqrt(max(1. - h * h, 0.))); c = mix(c, chrome(normalize(n)), on); }
  float shade = burst > 0. ? .42 * exp(-max(-edge - W * .5, 0.) * 11.) * (1. - ss(.8, 1., burst)) : 0.;
  put(c, max(1. - open, on), shade); }`;

const RINGS = HEAD + /* glsl */`
#define N 9.
float far;
float bark(vec2 q){ float a = atan(q.y, q.x), l = length(q); return l * (1. + .045 * sin(3. * a + .8) + .028 * sin(5. * a + 2.4) + .012 * sin(11. * a)) + .010 * (n2(q * 26.) - .5); }
float grown(float i){ return ss(0., 1., clamp((uK * (N + 1.6) - i) / 2.6, 0., 1.)); }
float along(float a, float i){ float dir = mod(i, 2.) < .5 ? 1. : -1.; return fract((a * dir) / TAU + h1(i + 2.)); }
float cover(vec2 q){ float w = far / N, r = bark(q) / w, i = floor(r), g = grown(i), u = along(atan(q.y, q.x), i); float s = max(r * w, .05) * TAU, e = 2. * fract(r) - 1., nose = .5 * w * (1. - sqrt(max(1. - e * e, 0.))) / s * (1. - ss(.9, 1., g)) * ss(.5, 1.5, r); u += nose * (u < .5 * g ? -1. : 1.); /* rounded ends */ return g >= .999 ? 0. : g <= .001 ? 1. : max(ss(-px, px, (u - g) * s), (1. - ss(-px, px, u * s)) * (1. - ss(.9, .98, g))); }
void main(){ place(); vec2 q = P - uC; far = (length(hf + abs(uC)) + .1) * 1.09; float w = far / N, r = bark(q) / w, i = floor(r), f = fract(r), a = atan(q.y, q.x), g = grown(i), u = along(a, i), c0 = cover(q);
  vec2 L = vec2(-.018, .026); float sh = (cover(q + L) + cover(q + L * 1.9) + cover(q + L * .45) + cover(q + L * 3.)) * .25;
  // misty paper with the coming rings already faintly drawn in it
  float line = ss(.035, .0, abs(f - .5) * w - .0) * 0. + ss(px * 2.2, 0., min(f, 1. - f) * w), fine = .5 + .5 * sin(r * TAU * 5. + 2. * n2(q * 3.)); float near = ss(2.6, 0., i - uK * (N + 1.6));
  vec3 c = uPaper * (1. + .10 * (n2(q * 1.4 + uT * .05) - .5)) ; c *= 1. - .10 * near * fine * uD; c = mix(c, c * 1.45 + .03, line * .5 * near * uD);
  float lip = c0 - cover(q + L * .28); c += max(lip, 0.) * vec3(.16, .20, .20); 
  // the spark and the warm line it leaves
  vec3 glow = vec3(0.); float live = 0.;
  for (int k = 0; k < 4; k++) { float j = floor(uK * (N + 1.6)) - float(k); if (j < 0. || j >= N) continue; float gj = grown(j), dir = mod(j, 2.) < .5 ? 1. : -1., t = ss(0., .03, gj) * (1. - ss(.94, 1., gj)); if (t <= 0.) continue;
    float A = (gj - h1(j + 2.)) * TAU * dir; vec2 hd = vec2(cos(A), sin(A)); float R0 = (j + .5) * w; hd *= R0 * R0 / max(bark(hd * R0), .001); float d = length(q - hd); 
    float back = fract((gj - along(a, j))), tail = exp(-back * 7.) * exp(-pow((r - j - .5) * w / .012, 2.)); live += t * (.0009 / (d * d + .0004) * .55 + tail * .9 + .10 * exp(-d * 5.)); }
  { float A = -uT * 1.7, s = w * .55, d = length(q - s * vec2(cos(A), sin(A))), back = fract((a - A) / TAU), shut = (1. - ss(.0, .05, uK)) * uD; live += shut * (.0009 / (d * d + .0004) * .5 + exp(-back * 3.2) * exp(-pow((length(q) - s) / .008, 2.)) + .08 * exp(-d * 5.)); } // waiting: it circles the heart
  live = min(live, 2.2); glow = vec3(1., .66, .30) * live; float lit = clamp(live, 0., 1.);
  float cov = max(c0, lit * .9); c = mix(c, vec3(1., .72, .38), lit * (1. - c0) ) + glow * c0; c = min(c, vec3(1., .95, .86));
  put(c, cov, sh * .62 * (1. - c0) * step(1e-5, uK)); }`;

const FAN = HEAD + /* glsl */`
const vec3 GOLD = vec3(.86, .66, .33);
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
void main(){ place(); float A = ss(0., 1., clamp(uK / .52, 0., 1.)), B = clamp((uK - .54) / .46, 0., 1.), rest = 1. - A; B = B * B * (3. - 2. * B);
  vec2 pv = mix(vec2(0., -.44), vec2(0., -hf.y - .16), A), q = P - pv; float l = length(q), sway = (.045 * sin(uT * .8) + .02 * sin(uT * 1.7)) * rest, a = atan(q.x, q.y) - sway, full = 1.68, reach = length(vec2(hf.x, 2. * hf.y + .16)) + .12;
  a = a > 3.1416 ? a - TAU : a < -3.1416 ? a + TAU : a; float th = mix(1.06 + .035 * sin(uT * 1.1), full, ss(0., .85, A)) * mix(mix(.6, 1., ss(0., 1., uD)), 1., A), Rf = mix(.84, reach, ss(.0, 1., A)), in_ = full * 1.02 * B, n = 11., span = max(th - in_, .0001), v = (abs(a) - in_) / span, uu = v * n, id = floor(uu), f = fract(uu), side = a < 0. ? -1. : 1., size = mix(.56, 1., A);
  float aw = px / max(l, .05) / span * n, cw = span / n * l; // one pixel, in pleats; how wide a pleat is here
  float tri = abs(f - .5) * 2., edgeR = Rf * (1. - .018 * (1. - tri) * (1. - tri)), wedge = ss(aw, -aw, uu - n) * ss(-aw, aw, uu), leaf0 = Rf * .40, inside = wedge * ss(px, -px, l - edgeR);
  // pleats: one face to the light, one away
  float tight = clamp(.27 / max(span, .16), 0., 1.), face = f < .5 ? 1. : 0., lit = mix(.62, 1.12, side > 0. ? 1. - face : face); lit = mix(lit, lit * (.55 + .6 * tri), .35 + .4 * tight);
  float sheen = pow(max(0., 1. - abs(l / Rf - .68 - .06 * sin(uT * .6 + a * 2.)) * 2.4), 2.);
  vec3 silk = mix(vec3(.30, .012, .045), vec3(.60, .030, .080), ss(.15, .95, l / Rf)) * lit + vec3(.24, .035, .05) * sheen * lit; silk *= 1. + .28 * rest;
  // gold: trim near the edge, a running scroll below it, ribs on the folds
  float e = (Rf - l) / size, pe = px / size, ce = cw / size, s1 = ss(.004 + pe, .004, abs(e - .030)) + ss(.010 + pe, .010, abs(e - .062)) + ss(.0035 + pe, .0035, abs(e - .092)); vec2 cell = vec2((f - .5) * ce, e - .165); float curl = abs(length(cell) - .038), petal = abs(length(vec2(abs(cell.x) - ce * .25, cell.y + .018)) - .022); float orn = (ss(.0035 + pe, .0025, curl) + ss(.003 + pe, .002, petal) + ss(.010 + pe, .009, length(cell))) * ss(.06, .11, ce);
  float swag = ss(.0035 + pe, .0025, abs(e - .26 - .05 * cos((f - .5) * TAU * .5))) * ss(.05, .10, ce), hem = ss(.006 + px, .006, abs(l - leaf0 - .004)), trim = clamp(s1 + orn + swag, 0., 1.) * ss(leaf0, leaf0 + px, l);
  float bars = 1. - ss(leaf0 - px, leaf0 + px, l), rw = mix(.0075, .0045, l / Rf) * mix(.42, 1., A), rib = ss(rw + px, rw, min(f, 1. - f) * cw), bw = min(mix(.0085, .022, A), cw * .36) * (1. + .22 * sin(l / Rf * 58.)), bar = ss(bw + px, bw, min(f, 1. - f) * cw); // carved sticks under the silk
  float gw = mix(.013, .022, A), guard = ss(gw + px, gw, (th - abs(a)) * l) * wedge * step(B, .001); rib = max(mix(rib, bar, bars), guard);
  float shine = .62 + .55 * pow(.5 + .5 * sin(l * 5. - uT * .8 + id * .7 + a * 6.), 3.); vec3 gold = GOLD * shine * mix(.75, 1.1, face) + vec3(.35, .25, .10) * pow(max(sin(l * 3. + a * 9. - uT * .5), 0.), 18.);
  vec3 c = mix(silk * mix(1., .55, bars), gold, clamp(max(max(trim, rib), hem), 0., 1.));
  float o = (abs(a) - in_) * l; c *= .72 + .28 * ss(0., .05, B > 0. ? o : 1.); c *= 1. - .35 * bars * ss(.10, .0, leaf0 - l);
  // the dark behind it: a glow, and the fan's own shadow, a little lower
  vec2 qs = q + vec2(-.012, .045); float ls = length(qs), as = abs(atan(qs.x, qs.y)), out_ = max((as - th) * ls, max(ls - Rf, 0.)); vec3 bg = uPaper * (1. - .42 * exp(-max(out_, 0.) * 11.) * ss(.02, .30, ls)) + vec3(.10, .015, .02) * exp(-length(P - vec2(0., .1)) * 1.4) * uD;
  inside *= mix(1., mix(max(bar, guard), 1., ss(.25, .8, A)), bars); // between the sticks one looks through
  vec3 col = mix(bg, c, inside);
  if (rest > .02) { // the pin that holds it, and a silk tassel on a cord
    float t1 = sway * 2.2 + .10 * sin(uT * 1.25), t2 = t1 + .10 * sin(uT * 1.25 - .9); vec2 d1 = vec2(sin(t1), -cos(t1)), d2 = vec2(sin(t2), -cos(t2)), k0 = d1 * .115, r = q - k0; float y = dot(r, d2), x = dot(r, vec2(-d2.y, d2.x));
    float cord = ss(.0035 + px, .0035, seg(q, vec2(0.), k0)), w = .011 + .017 * ss(.0, .13, y), hair = .5 + .5 * sin(x / w * 13. + 2. * sin(y * 30.)), tas = ss(px, -px, abs(x) - w) * ss(-px, px, y) * ss(px, -px, y - .135 - .006 * hair), knot = ss(px, -px, length(r - d2 * .006) - .017), band = ss(px, -px, abs(y - .034) - .005) * ss(px, -px, abs(x) - .017);
    vec3 thread = GOLD * (.50 + .62 * hair) * (1. - .45 * abs(x) / w); col = mix(col, GOLD * .8, cord); col = mix(col, thread, tas); col = mix(col, GOLD * 1.12, max(knot * (.65 + .35 * ss(.017, .0, length(r - d2 * .006 - vec2(-.005, .006)))), band));
    float pin = length(q); col = mix(col, GOLD * (1.25 - 14. * abs(pin - .020)), ss(px, -px, pin - .031)); col = mix(col, vec3(.62, .03, .09) + vec3(.55, .30, .32) * ss(.011, .0, length(q - vec2(-.006, .007))), ss(px, -px, pin - .016)); }
  float hole = B > 0. ? ss(aw, -aw, uu) : 0., shade = .75 * exp(-max(in_ - abs(a), 0.) * l * 4.5) * (1. - ss(.85, 1., B));
  put(col, 1. - hole, shade); }`;

// up to here the world is wholly covered and need not be drawn
const covered = { 'beo-grace': 0.34, 'noble-prestige': 0.004, 'devialet-gemini': 0.52 };
export const kinds = { 'beo-grace': DROP, 'noble-prestige': RINGS, 'devialet-gemini': FAN };

// a moment further on in the world, whose parts are sent to the graphics chip while everything is still covered
const ahead = { 'beo-grace': 0.12, 'noble-prestige': 0.1 };

export default function entrances({ canvas, stage }) {
  const r = stage.renderer, gl = r.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile'), progs = new Map(), names = ['uRes', 'uC', 'uK', 'uT', 'uD', 'uPaper']; let vao = null;
  canvas.addEventListener('webglcontextlost', () => { progs.clear(); vao = null; });
  /** Build a world's shader ahead of time, off to the side where the browser can. */
  const prepare = (slug) => {
    if (progs.has(slug) || !kinds[slug] || gl.isContextLost()) return progs.get(slug); const p = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; };
    const o = [sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'), sh(gl.FRAGMENT_SHADER, kinds[slug])]; gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const it = { p, o, u: null, bad: false }; progs.set(slug, it); return it;
  };
  const ready = (it) => {
    if (!it || it.bad) return false; if (it.u) return true; if (ext && !gl.getProgramParameter(it.p, ext.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(it.p, gl.LINK_STATUS)) { it.bad = true; console.error('entrance', it.o.map((s) => gl.getShaderInfoLog(s)).join('\n')); return false; }
    it.u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(it.p, n)])); return true;
  };
  const triangle = () => { vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  const old = v1({ canvas }); let k = 0, deco = 0, t = 0, drawn = '';
  return {
    prepare, reset() { k = deco = 0; drawn = ''; },
    /** True while nothing of the world can be seen. Its very first frame is always drawn, so that the wait for it falls here and not in the opening. */
    covers(slug, ok) { if (!ok || !ready(progs.get(slug))) return false; if (drawn !== slug) { drawn = slug; return false; } return k < covered[slug]; },
    /** The place in the world to draw once, unseen, before it opens; or nothing. */
    warm(slug, ok) { return ok && drawn !== slug && k === 0 ? ahead[slug] : null; },
    /** Returns how far the world is open, 0..1, so that the words can wait for it. */
    draw(f) {
      const { slug, p, over = 0, dt, ok, settled } = f, it = prepare(slug); if (it?.bad || !kinds[slug]) return old.draw(f);
      const want = ok && ready(it) ? Math.min(smooth(0, 0.055, p), 1 - smooth(0.955, 1, p)) * (1 - smooth(0.02, 0.4, over)) : 0; t += dt;
      // never faster than the eye enjoys, but in a hurry when the reader is
      const deep = Math.min(p, 1 - p), rate = (want > k ? 0.5 + 0.7 * smooth(0.12, 0.25, deep) : 1.15 + 3 * over) * dt; k = settled ? want : Math.min(k + clamp(want - k, -rate, rate), 1 - smooth(0.25, 0.48, over)); if (f.at != null) k = f.at;
      deco = settled ? 1 : damp(deco, 1, 3, dt); canvas.style.clipPath = 'none'; canvas.style.visibility = ready(it) ? 'visible' : 'hidden'; if (k >= 1 || !ready(it)) return k;
      const u = it.u, w = canvas.width, h = canvas.height, paper = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255); // the page may still be fading from one paper to the next
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); for (const c of [gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(c); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(it.p); if (vao) gl.bindVertexArray(vao); else triangle(); gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uC, 0, 0); gl.uniform1f(u.uK, k); gl.uniform1f(u.uT, t); gl.uniform1f(u.uD, deco * (1 - smooth(0.1, 0.45, over))); gl.uniform3f(u.uPaper, ...paper); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); r.resetState(); return k;
    },
  };
}
