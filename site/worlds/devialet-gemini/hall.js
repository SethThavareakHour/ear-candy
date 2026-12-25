/** Colour of the far drop for a direction n from the middle of the stage. The floor uses it too, so its last metres melt into the cloth. */
export const DROP = /* glsl */`
vec3 dropAt(vec3 n, float glow){ float el = degrees(asin(n.y)), f = degrees(atan(n.x, -n.z)), s = f * .34, fold = .5 + .5 * (cos(s * 3.1 + .4 * sin(s)) * .7 + .3 * cos(s * 5.02 + 1.)); fold = mix(fold, .5, smoothstep(.1, .8, fwidth(s)));
  float low = exp(-max(el + 1., 0.) / 13.), mid = exp(-pow(f / 46., 2.)); return mix(vec3(.0085, .0016, .0021), vec3(.115, .0058, .0115) * (.3 + .7 * fold * fold), low * (.25 + .75 * mid) * glow); }`;
// What surrounds the stage: a far crimson drop on one side, and on the other the dark house, five horseshoe tiers of small lamps, out of focus.
export function hall(kit) {
  const { THREE } = kit, AZ = 80, E0 = -14, E1 = 66, w = 2048, h = 1024;
  const tex = kit.drawn(w, h, (g) => {
    const rnd = kit.seeded(21), X = (az) => (az / (2 * AZ) + 0.5) * w, Y = (el) => (1 - (el - E0) / (E1 - E0)) * h, D = (az) => { const a = (az * Math.PI) / 180; return 1 / Math.sqrt((Math.cos(a) / 27) ** 2 + (Math.sin(a) / 13.5) ** 2); }, el = (m, az) => (Math.atan2(m, D(az)) * 180) / Math.PI;
    g.fillStyle = '#070203'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.55, `rgba(${c},${a * 0.72})`); q.addColorStop(0.8, `rgba(${c},${a * 0.22})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    // stalls: rows of plush, barely there
    for (let r = 0; r < 13; r++) for (let az = -AZ; az < AZ; az += 2.2) glow(X(az + (r % 2)), Y(-11.5 + r * 0.62), 15, '128,12,24', 0.2 + 0.12 * rnd());
    const tiers = [2.6, 6.0, 9.3, 12.4, 15.2]; // metres above the stage
    tiers.forEach((m, t) => {
      for (let az = -AZ; az < AZ; az += 0.5) { const d = 27 / D(az), y0 = Y(el(m, az)), y1 = Y(el(m + 2.4, az)); // red lining of the boxes, then the gilded front of the balcony
        const q = g.createLinearGradient(0, y1, 0, y0); q.addColorStop(0, 'rgba(40,3,8,0)'); q.addColorStop(1, `rgba(150,18,26,${0.5 - t * 0.045})`); g.fillStyle = q; g.fillRect(X(az), y1, w / (4 * AZ) + 1, y0 - y1);
        const b0 = Y(el(m - 0.85, az)); g.fillStyle = `rgba(206,136,60,${0.24 - t * 0.02 + 0.05 * Math.sin(az * 9)})`; g.fillRect(X(az), y0, w / (4 * AZ) + 1, b0 - y0); void d; }
      let arc = 0; for (let az = -AZ; az < AZ; az += 0.1) { arc += (D(az) * Math.PI) / 1800; if (arc < 1.9) continue; arc = 0; const s = 27 / D(az), x = X(az);
        g.fillStyle = 'rgba(170,96,44,.10)'; const top = Y(el(m + 2.4, az)), bot = Y(el(m, az)); g.fillRect(x - 2.2 * s, top, 4.4 * s, bot - top);
glow(x, Y(el(m + 0.45, az)), 24 * s, '236,172,74', 0.2);
glow(x, Y(el(m + 0.5, az)), 7.6 * s, '255,232,158', 0.62 + 0.16 * rnd()); }
    });
    for (let r = 0; r < 4; r++) { const n = 9 + r * 7, R = 1.6 + r * 2.4; for (let i = 0; i < n; i++) { const a = (i / n) * 7; glow(X(R * 1.3 * Math.cos(a)), Y(50 + R * 0.42 * Math.sin(a) - r * 1.5), 9, '255,206,136', 0.5); } } glow(X(0), Y(47), 190, '200,110,44', 0.22);
  });
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  const u = { tHall: { value: tex }, uLamp: { value: 1 }, uSoft: { value: 0 }, uGlow: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p; }',
    fragmentShader: DROP + /* glsl */`
      varying vec3 d; uniform sampler2D tHall; uniform float uLamp, uSoft, uGlow;
      void main(){
        vec3 n = normalize(d); float el = degrees(asin(n.y)), az = degrees(atan(-n.x, n.z)); vec3 drop = dropAt(n, uGlow);
        vec3 house = vec3(.004, .0012, .0014); float turn = smoothstep(-.12, .3, n.z);
        if (turn > 0.) { vec2 q = vec2(az / ${2 * AZ}. + .5, (el - (${E0}.)) / ${E1 - E0}.); vec3 c = vec3(0.); float r = (1.5 + 15. * uSoft) / 2048.;
          for (int i = 0; i < 7; i++) { float a = float(i) * 2.39996, k = sqrt((float(i) + .5) / 7.) * r; c += textureLod(tHall, q + vec2(cos(a), sin(a) * 2. * .5) * k, 3.5 * uSoft).rgb; } c /= 7.;
          float in1 = smoothstep(${AZ}., ${AZ - 22}., abs(az)) * smoothstep(${E0}., ${E0 + 3}., el) * smoothstep(${E1}., ${E1 - 14}., el);
          house = mix(house, (c * c * .55 + c * .62) * uLamp, in1); }
        gl_FragColor = vec4(mix(drop, house, turn), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 40), mat); mesh.renderOrder = 3; mesh.frustumCulled = false; mesh.name = 'dome';
  return { mesh, u };
}
