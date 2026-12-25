// Black lacquer stage: a mirror that softens with distance from the thing it reflects, boards you only notice in the light, and a pool under the follow spot.
import { GRAIN } from './grain.js'; import { DROP } from './hall.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
const TW = 80, TD = 40; // the trap in the boards, millimetres
export function floor(kit, tGrain, uGlow) {
  const { THREE } = kit;
  const shader = { name: 'stage-floor',
    uniforms: { tGrain: { value: null }, tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null }, uPool: { value: new THREE.Vector4(0, 0, 18, 1) }, uBlobA: { value: new THREE.Vector4(0, 0, 8, 0) }, uBlobB: { value: new THREE.Vector4(0, 0, 8, 0) }, uCase: { value: 0 }, uRes: { value: new THREE.Vector2(720, 450) }, uMirror: { value: 1 }, uFade: { value: 60 }, uCap: { value: 3 }, uGlow: { value: 1 }, uTint: { value: new THREE.Color('#ffe2c2') } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vU = textureMatrix * vec4(position, 1.); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: GRAIN + DROP + /* glsl */`
      uniform float uGlow; uniform sampler2D tDiffuse; uniform vec4 uPool, uBlobA, uBlobB; uniform vec2 uRes; uniform float uMirror, uCase, uFade, uCap; uniform vec3 color, uTint; varying vec4 vU; varying vec3 vW;
      float blob(vec4 b){ return 1. - b.w * exp(-dot(vW.xz - b.xy, vW.xz - b.xy) / (b.z * b.z)); }
      void main(){
        vec3 I = vW - cameraPosition; float dist = length(I); I /= dist; vec3 R = vec3(I.x, -I.y, I.z), n = normalize(vec3(cameraPosition.x, 0., cameraPosition.z));
        float t = dot(-vW, n) / min(dot(R, n), -.02), hgt = clamp(t * R.y, 0., 120.);                    // height above the boards of whatever is mirrored here
        float plank = vW.x / 7.5, id = floor(plank), e = abs(fract(plank) - .5) * 2., aa = fwidth(plank) * 2.; float seam = smoothstep(1. - .035 - aa, 1. - .012, e) * (1. - smoothstep(.1, .5, aa));
        vec2 uv = vU.xy / vU.w; uv.x += (hs(id) - .5) * .003 + .0012 * gn(vW.xz * .16);
        float px = min(max((.6 + hgt * .16) * uRes.y / dist * .9, 2.1), -I.y * uRes.y * 1.1), lod = clamp(log2(max(px * .55, 1.)), 0., 5.), ang = hs2(gl_FragCoord.xy) * 6.2831853; vec3 c = vec3(0.);
        for (int i = 0; i < 6; i++) { float a = ang + float(i) * 2.39996, r = sqrt((float(i) + .5) / 6.) * px; c += min(textureLod(tDiffuse, uv + vec2(cos(a) * .8, sin(a) * 1.5) * r / uRes, lod).rgb, vec3(uCap)); } c /= 6.;
        float fres = mix(.30, .95, pow(1. - clamp(-I.y, 0., 1.), 4.)); c *= fres * uMirror * exp(-hgt / uFade) * (1. - .55 * seam);
        float d = length(vW.xz - uPool.xy), pool = (1. - smoothstep(uPool.z * .72, uPool.z * 1.12, d)) * .85 + .15 * exp(-d * d / (uPool.z * uPool.z * 7.)); pool *= uPool.w * blob(uBlobA) * blob(uBlobB) * mix(1., smoothstep(-2., 16., length(max(abs(vW.xz) - vec2(19., 0.), 0.)) - 13.), uCase);
        vec3 wood = vec3(.027, .0125, .0088) * (.8 + .3 * hs(id + 4.) + .25 * gn(vec2(vW.x * 1.4, vW.z * .06 + id * 7.))) * (1. - .8 * seam);
        vec3 g = c + wood * uTint * pool * 3.4, fd = normalize(vec3(vW.x, 0., vW.z) + vec3(0., .0001, 0.)); g = mix(g, dropAt(fd, uGlow), smoothstep(300., 760., length(vW.xz)) * (1. - smoothstep(-.12, .3, fd.z))); // no edge where the stage meets the drop
        gl_FragColor = vec4(g, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` };
  const ring = new THREE.BufferGeometry(), R = 850, x = TW / 2, y = TD / 2; ring.setAttribute('position', new THREE.Float32BufferAttribute([-R, -R, 0, R, -R, 0, R, R, 0, -R, R, 0, -x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0], 3)); ring.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  const mesh = new Reflector(ring, { shader, textureWidth: 720, textureHeight: 450, multisample: 0, clipBias: 0.002 }); mesh.rotation.x = -Math.PI / 2; mesh.name = 'floor'; mesh.renderOrder = 2; mesh.frustumCulled = false;
  const rt = mesh.getRenderTarget(); rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const u = mesh.material.uniforms; u.tGrain.value = tGrain; u.uGlow = uGlow;
  // the lift: the same boards, filling the gap exactly when they are up. Below it a shaft with a brass lip and a little working light.
  const lift = new THREE.Mesh(new THREE.PlaneGeometry(TW, TD), mesh.material); lift.rotation.x = -Math.PI / 2; lift.layers.set(1); lift.renderOrder = 2; lift.name = 'lift';
  const pit = new THREE.Mesh(new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 70, 4, 1, true, Math.PI / 4).scale(TW, 1, TD).translate(0, -35, 0), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 q; void main(){ float d = -q.y, px = fwidth(d); vec3 c = vec3(.10, .030, .014) * exp(-d / 7.) * (.8 + .2 * smoothstep(0., .3, abs(fract((q.x + q.z) / 5.) - .5))); c = mix(c, vec3(.42, .27, .11), (1. - smoothstep(.55 - px, .55 + px, d))); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); pit.layers.set(1); pit.name = 'pit'; pit.visible = false;
  const X = x + 0.5, Y = y + 0.5, rim = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOn: { value: 0 } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uOn; void main(){ gl_FragColor = vec4(vec3(.30, .19, .075), uOn);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); // the brass frame round the trap
  rim.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-X, 0.03, Y, X, 0.03, Y, X, 0.03, -Y, -X, 0.03, -Y, -x, 0.03, y, x, 0.03, y, x, 0.03, -y, -x, 0.03, -y], 3)); rim.geometry.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]); rim.layers.set(1); rim.renderOrder = 4; rim.name = 'trap-rim'; pit.add(rim);
  return { mesh, lift, pit, rim, u, resize(w, h) { const k = Math.min(1, 500 / Math.max(w, h)), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); rt.setSize(W, H); u.uRes.value.set(W, H); } };
}
