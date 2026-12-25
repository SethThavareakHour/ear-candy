// Surface work for the Beo Grace. Everything is a function of vLocal (mm on the part), so it holds in any scene and on either ear.
const F = (n) => n.toFixed(4);
export const EGG = { c: [0.35, 0.1, -10.25], base: [5.8, -3.75, -14.6], ax: [0.5384, -0.2991, -0.7877] };
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const ax = norm([0.54, -0.3, -0.79]), v3 = (v) => `vec3(${v.map(F).join(',')})`;

// gLine is a macro because kit.patch puts this text in the vertex stage too, where fwidth does not exist
export const LOCAL = /* glsl */`
#define gLine(d, w) (1. - smoothstep((w), (w) + max(fwidth(d), .004), abs(d)))
float gHash(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// how much sky a point on the head can see: the stem in front, the skirt of the tip, the scoop
float gStemShade(vec3 p){ float d = length(vec2(p.x, p.z)) - 3.23; float over = smoothstep(11.6, 8.6, abs(p.y + 5.4) - 5.6); return 1. - .82 * over * exp(-max(d, 0.) / 1.15) - .2 * over * exp(-max(d, 0.) / 3.4); }
float gSkirt(vec3 p){ return dot(p - ${v3(EGG.base)}, ${v3(ax)}); }
`;

export function dress(model, kit, { lite = false } = {}) {
  const { THREE, patch } = kit, { mats } = model, up = (name, props) => { const m = new THREE.MeshPhysicalMaterial(); m.name = name; m.color.copy(mats[name].color); m.metalness = mats[name].metalness; m.roughness = mats[name].roughness; Object.assign(m, props); swap(name, m); return m; };
  const swap = (name, m) => { const old = mats[name]; for (const k in model.parts) if (model.parts[k].material === old) model.parts[k].material = m; old.dispose(); mats[name] = m; };

  // seen small, the seams round the charging pads are thinner than a pixel and would sparkle like lettering: there the tube is simply a tube
  const tube = lite ? { head: LOCAL + 'varying vec3 vTube;', vertex: 'vTube = normalMatrix * vec3(position.x, 0., position.z);', normal: '{ float px = length(vec2(dFdx(vLocal.y), dFdy(vLocal.y))); normal = normalize(mix(normal, normalize(vTube), smoothstep(.035, .09, px) * step(2.6, length(vLocal.xz)))); nonPerturbedNormal = normal; }' } : { head: LOCAL };
  // polished tube: drawn in one direction, so highlights smear very slightly round it and never along it
  patch(mats.mirror, { ...tube, rough: `roughnessFactor = .055 + .02 * gHash(floor(vec3(atan(vLocal.x, vLocal.z) * 190., 0., 1.)));` });

  // caps: satin flats, bright rolled edge and groove
  patch(mats.satin, { head: LOCAL, rough: `{ float r = length(vLocal.xz), top = step(-5., vLocal.y); float flatTop = smoothstep(2.9, 2.84, r) * (1. - top * smoothstep(1.39, 1.43, r) * smoothstep(2.4, 2.34, r));
    roughnessFactor = mix(.09, .33, flatTop * step(.9, abs(normalize(cross(dFdx(vLocal), dFdy(vLocal))).y))); ${lite ? 'roughnessFactor = mix(roughnessFactor, .34, smoothstep(.05, .12, length(vec2(length(dFdx(vLocal)), length(dFdy(vLocal))))));' : ''} }`,
    color: `{ float deep = top_(vLocal); diffuseColor.rgb *= deep; }`.replace('top_(vLocal)', `(vLocal.y > -5. ? smoothstep(9.35, 9.95, vLocal.y) : smoothstep(-20.5, -20.95, vLocal.y)) * .85 + .15`) });

  // satin polymer. One hairline parting line leans toward the ear; the rest is occlusion
  const headColor = `{ float part = gLine((.36 * vLocal.x - .18 * vLocal.y - 9.54 - vLocal.z) / 1.0778, .035) * step(vLocal.z, -5.2) * step(gSkirt(vLocal), -.4); diffuseColor.rgb *= 1. - .75 * part; }`;
  const headShade = `{ float r = length(vLocal.xy); float ao = gStemShade(vLocal) * mix(1., .55, smoothstep(4.7, 2.2, r) * step(-5.3, vLocal.z)) * (1. - .8 * smoothstep(-1.6, .5, gSkirt(vLocal))); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= mix(1., ao, .6); reflectedLight.directSpecular *= mix(1., ao, .6); }`;
  const ao = (mat, code) => { const old = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { old(s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + code); }; const k = mat.customProgramCacheKey; mat.customProgramCacheKey = () => k() + code; };
  const head = up('head', { sheen: 0.25, sheenColor: new THREE.Color('#8d8a90'), sheenRoughness: 0.5 }); patch(head, { head: LOCAL, color: headColor, rough: 'roughnessFactor = .5 + .05 * gHash(floor(vLocal * 26.));' }); ao(head, headShade);
  const glass = up('glass', { clearcoat: 0.6, clearcoatRoughness: 0.12, roughness: 0.2 }); patch(glass, { head: LOCAL });

  // silicone: matte, very slightly lifted at grazing angles, dark under the skirt and in the bore
  const tip = up('tip', { sheen: 0.55, sheenColor: new THREE.Color('#6d6a70'), sheenRoughness: 0.75 });
  patch(tip, { head: LOCAL + 'varying vec3 vObjN;', vertex: 'vObjN = normal;' }); ao(tip, `{ vec3 q = vLocal - ${v3(EGG.base)}; float s = dot(q, ${v3(ax)}); vec3 rad = q - s * ${v3(ax)}; float inw = smoothstep(.12, -.12, dot(normalize(vObjN), normalize(rad))) * smoothstep(8.3, 7.6, s), ao = mix(1., mix(.10, .5, smoothstep(6.2, 7.9, s)), inw); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= ao; reflectedLight.directSpecular *= ao; }`);

  // grille deep inside the tip: staggered round holes
  patch(mats.grille, { head: LOCAL, color: `{ vec3 q = vLocal - ${v3(EGG.base)}; float s = dot(q, ${v3(ax)}); vec2 g = vec2(dot(q, vec3(.36,.93,-.11)), dot(q, vec3(.76,-.22,.6))) / .62; g.x += .5 * step(1., mod(g.y, 2.)); vec2 c = fract(g) - .5; diffuseColor.rgb *= mix(1., .05, (1. - smoothstep(.3, .38, length(c))) * step(4.2, s)) * .55; }` });

  if (lite || !model.groups) return;
  // pearl-blasted shell with two diamond-cut lips; button outline and thirty-five micro holes on its right side
  const shell = up('shell', {}); shell.userData.led = { value: 0 };
  const sn = [Math.cos(13 * Math.PI / 180), Math.sin(13 * Math.PI / 180)], cs = (d) => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)], [c0, s0] = cs(27), [c1, s1] = cs(29);
  patch(shell, { head: LOCAL + /* glsl */`
      // the two diamond-cut lips, solved exactly: normal in xyz, distance from a lip in w. t runs up its height
      vec4 gLip(vec3 p, out float t){ vec2 q = max(abs(p.xz) - vec2(19.35, 1.5), 0.); float l = pow(pow(q.x, 2.45) + pow(q.y, 2.45), 1. / 2.45); vec2 g = l > 0. ? pow(q / l, vec2(1.45)) : vec2(0., 1.); float k = length(g); g = g / k * sign(p.xz);
        float d = l > 0. ? (l - 10.4) / k : abs(p.z) - 11.9, over = ${F(sn[0])} * (p.y - 6.1) + ${F(sn[1])} * (p.z - 11.9), u = clamp((abs(p.x) - 27.65) / 1.1, 0., 1.), h = 1.85 * sqrt(1. - u * u), up = step(0., over);
        float L = mix(${F(c0)} * d + ${F(s0)} * (over + h), ${F(c1)} * d + ${F(s1)} * (h - over), up); t = mix(1. + over / 1.85, over / 1.85, up);
        vec3 n = normalize(vec3(g.x, 0., g.y) * mix(${F(c0)}, ${F(c1)}, up) + vec3(0., ${F(sn[0])}, ${F(sn[1])}) * mix(${F(s0)}, -${F(s1)}, up)); return vec4(n, p.z > 1. && u < .9 ? abs(L) : 9.); }
      // the same lips for when a pixel is wider than their edges (px in mm): normal, how much of the pixel is lip, and the plain wall behind
      vec4 gLipFar(vec3 p, float px, out vec3 wall, out float near, out float split){ vec2 q = max(abs(p.xz) - vec2(19.35, 1.5), 0.); float l = pow(pow(q.x, 2.45) + pow(q.y, 2.45), 1. / 2.45); vec2 g = l > 0. ? normalize(pow(q / l, vec2(1.45))) : vec2(0., 1.); wall = vec3(g * sign(p.xz), 0.).xzy;
        float over = ${F(sn[0])} * (p.y - 6.1) + ${F(sn[1])} * (p.z - 11.9), u = clamp((abs(p.x) - 27.65) / 1.1, 0., 1.), e = 1.85 * sqrt(1. - u * u) - abs(over); near = step(1., p.z) * step(-1.7, e) * step(abs(p.x), 28.9); split = clamp(1. - abs(over) / px, 0., 1.) * min(.3 / px, 1.);
        return vec4(normalize(wall + vec3(0., ${F(sn[0])}, ${F(sn[1])}) * mix(${F(s0)}, -${F(s1)}, smoothstep(-px, px, over))), near * clamp(e / px + .5, 0., 1.) * step(u, .999)); }
      `, uniforms: { gLid: { value: 0 }, gLed: shell.userData.led },
    color: `float gLt; vec4 gL = gLip(vCase, gLt); float gLp = 1. - smoothstep(.02, .05 + min(fwidth(gL.w), .25), gL.w); float gPx = clamp(max(length(dFdx(vCase)), length(dFdy(vCase))), .02, .7), gFar = smoothstep(.09, .16, gPx), gWall, gSplit; vec3 gW; vec4 gM = gLipFar(vCase, gPx, gW, gWall, gSplit); gFar *= gWall; gLp = mix(gLp, gM.w, gFar); { vec3 q = max(abs(vCase) - vec3(29.75, 23.5, 11.9) + 10.4, 0.); float ins = pow(pow(q.x, 2.45) + pow(q.y, 2.45) + pow(q.z, 2.45), 1. / 2.45) - 10.4; float inside = max(max(abs(vCase.x) - 28.4, abs(vCase.y) - 22.1), abs(vCase.z) - 10.5) < 0. ? 1. : 0.; inside *= smoothstep(-1.3, -1.42, ins); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008), inside);
      if (vCase.x > 20.) { float d = length(vCase.yz - vec2(-11.3, -.1)); diffuseColor.rgb *= 1. - .55 * gLine(d - 3.36, .04); vec2 h = vCase.yz - vec2(-3., -.1); float r = length(h), k = floor(r / .2 + .5), n = max(1., floor(6.2832 * k * .2 / .21)), a = atan(h.x, h.y) / 6.2832 * n; vec2 c = vec2((fract(a) - .5) * .21, r - k * .2); float hFar = smoothstep(.045, .09, gPx); diffuseColor.rgb *= 1. - .85 * step(k, 3.) * mix(1. - smoothstep(.045, .075, length(c)), .16, hFar); } }`,
    normal: `if (max(gLp, gFar) > .01) { normal = normalize(mix(mix(normal, normalMatrix * gW, gFar), normalMatrix * mix(gL.xyz, gM.xyz, gFar), gLp)); nonPerturbedNormal = normal; }`,
    rough: `{ float g = gHash(floor(vCase * 9.)), g2 = gHash(floor(vCase * 17. + 4.)); float far = clamp(fwidth(vCase.x + vCase.y) * 9., 0., 1.); float room = vCase.x / 26. - 2.2 * dot(normalize(vViewPosition), normalMatrix[0]) + (gLt - .5) * .5; roughnessFactor = mix(.36 + .16 * mix(g, .5, far * .7), .045, gLp); diffuseColor.rgb *= mix(vec3(.94 + .10 * mix(g2, .5, far * .7)), mix(vec3(.30, .29, .31), vec3(1.30), smoothstep(-.55, .25, room)), gLp) * (1. - .7 * gSplit * gFar * gLp); if (dot(diffuseColor.rgb, vec3(1.)) < .06) { metalnessFactor = 0.; roughnessFactor = .6; } }` });
  // the lid's geometry is stored relative to its hinge; bring both halves back into one frame
  const lid = model.group('case/lid'), off = { value: new THREE.Vector3() }, was = shell.onBeforeCompile;
  const fix = (m, o) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.gOff = { value: o }; s.fragmentShader = 'uniform mat3 normalMatrix; uniform vec3 gOff;\n#define vCase (vLocal + gOff)\n' + s.fragmentShader; }; };
  const lidShell = shell.clone(); lidShell.onBeforeCompile = was; const key = shell.customProgramCacheKey; lidShell.customProgramCacheKey = key; lidShell.userData = shell.userData;
  fix(shell, off.value); fix(lidShell, lid.position.clone()); model.part('lid-shell').material = lidShell; mats.shellLid = lidShell;
}
