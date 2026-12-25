// One canvas, one renderer. Holds at most two worlds in memory and feeds each a plain `frame` object.
import * as THREE from 'three';
import * as kit from './kit.js';

const { clamp, damp, smooth, lerp } = kit;
const FULL = { x: 0, y: 0, w: 1, h: 1 };

export class Stage {
  constructor(canvas, { calm = false } = {}) {
    this.canvas = canvas; this.calm = calm; this.worlds = new Map(); this.tries = new Map(); this.dpr = Math.min(devicePixelRatio || 1, kit.eager ? 2 : 1.6); /* phones: a third fewer pixels, hardly visible on a small screen */ this.scale = 1;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', outputBufferType: THREE.HalfFloatType }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.AgXToneMapping;
    r.debug.checkShaderErrors = /[?&](manual|backdrop)\b/.test(location.search); // asking for errors makes the browser wait for every shader
    r.info.autoReset = false; this.resize(innerWidth, innerHeight);
  }
  resize(w, h) {
    this.w = w; this.h = h; this.renderer.setPixelRatio(this.dpr * this.scale); this.renderer.setSize(w, h, false);
    for (const s of this.worlds.values()) s.world?.resize?.(w, h);
  }
  /** Build shaders in the background. Drawing before they are ready would freeze the page, for a very long time on a phone. */
  compile(what, camera, scene = null) {
    // against the same kind of buffer the frame is drawn into, or every shader is built twice
    const r = this.renderer, rt = (this.hf ||= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })), was = r.getRenderTarget(); r.setRenderTarget(rt); const done = r.compileAsync(what, camera, scene); r.setRenderTarget(was); return done;
  }
  /** Start (or reuse) a world. Resolves when compiled and ready to draw. */
  load(slug) {
    let s = this.worlds.get(slug); if (s?.error && performance.now() - s.failed > 3000) { this.worlds.delete(slug); s = null; } if (s) { s.used = performance.now(); return s.ready; }
    s = { slug, used: performance.now(), f: { t: 0, dt: 0, p: 0, enter: 0, drag: { yaw: 0, pitch: 0 }, pointer: { x: 0, y: 0 }, tap: 0, taps: 0, level: 0, low: 0, high: 0, calm: this.calm, w: this.w, h: this.h, portrait: this.h > this.w, visible: false } };
    this.worlds.set(slug, s);
    s.ready = (async () => {
      const mod = await import(new URL(`../worlds/${slug}/world.js${this.tries.get(slug) ? '?again=' + this.tries.get(slug) : ''}`, import.meta.url).href) /* a browser may remember a failed address for good */;
      const world = await mod.default({ ...kit, renderer: this.renderer, calm: this.calm, quality: this.scale, portrait: this.h > this.w });
      if (s.dead) { kit.disposeScene(world.scene); world.dispose?.(); return null; }
      s.world = world; world.resize?.(this.w, this.h);
      world.update({ ...s.f, w: this.w, h: this.h }); this.apply(world);
      await this.compile(world.scene, world.camera);
      s.ok = true; this.tries.delete(slug); return s;
    })();
    s.ready.catch((e) => { s.error = e; s.failed = performance.now(); this.tries.set(slug, (this.tries.get(slug) || 0) + 1); console.error(`[${slug}]`, e); });
    return s.ready;
  }
  drop(slug) {
    const s = this.worlds.get(slug); if (!s) return; s.dead = true; this.worlds.delete(slug);
    if (s.world) { this.renderer.setEffects([]); this.fx = null; kit.disposeScene(s.world.scene); s.world.dispose?.(); for (const e of s.world.effects || []) e.dispose?.(); }
  }
  keep(slugs) { for (const k of [...this.worlds.keys()]) if (!slugs.includes(k)) this.drop(k); }
  apply(world) {
    const r = this.renderer; r.toneMapping = world.toneMapping ?? THREE.AgXToneMapping; r.toneMappingExposure = world.exposure ?? 1;
    const fx = world.effects || []; if (this.fx !== fx) { r.setEffects(fx); this.fx = fx; }
  }
  /** Aim the camera so the world origin of the shot sits in the middle of the free area, scaled to fit it. */
  frameCamera(cam, safe) {
    const { w, h } = this; cam.aspect = w / h;
    cam.zoom = (cam.userData.zoom ?? 1) * Math.min(1, Math.min(safe.w * w, safe.h * h) / h);
    cam.setViewOffset(w, h, -(safe.x + safe.w / 2 - 0.5) * w, -(safe.y + safe.h / 2 - 0.5) * h, w, h);
    cam.updateProjectionMatrix();
  }
  /** Advance and draw. input: { p, dt, safe, pointer, drag, tap, audio } */
  draw(slug, input) {
    const s = this.worlds.get(slug); if (!s?.ok) return false;
    const f = s.f; s.used = performance.now();
    const dt = Math.min(input.dt, 0.05); f.dt = dt; f.t += dt; f.p = input.p; f.enter = smooth(0, 2.4, f.t);
    f.w = this.w; f.h = this.h; f.portrait = this.h > this.w; f.calm = this.calm; f.safe = input.safe || FULL;
    f.pointer.x = damp(f.pointer.x, input.pointer?.x ?? 0, 4, dt); f.pointer.y = damp(f.pointer.y, input.pointer?.y ?? 0, 4, dt);
    f.drag.yaw = input.drag?.yaw ?? 0; f.drag.pitch = input.drag?.pitch ?? 0;
    f.tap = Math.max(0, f.tap - dt * 0.8); if (input.tap) { f.tap = 1; f.taps++; f.at = { x: input.pointer?.x ?? 0, y: input.pointer?.y ?? 0 }; }
    f.level = input.audio?.level ?? 0; f.low = input.audio?.low ?? 0; f.high = input.audio?.high ?? 0;
    s.world.update(f);
    if (input.skipRender) return true;
    this.apply(s.world); this.frameCamera(s.world.camera, f.safe);
    this.renderer.info.reset(); this.renderer.render(s.world.scene, s.world.camera);
    return true;
  }
}

/** Where text is not. side: 'left' | 'right' | 'none' = the side the TEXT is on. */
export function safeRect(p, sides, portrait) {
  const R = portrait
    ? { none: FULL, left: { x: 0, y: 0.07, w: 1, h: 0.55 }, right: { x: 0, y: 0.07, w: 1, h: 0.55 } }
    : { none: FULL, left: { x: 0.4, y: 0, w: 0.6, h: 1 }, right: { x: 0, y: 0, w: 0.6, h: 1 } };
  const k = [[0, 'none'], [0.05, 'none'], [0.13, sides[0]], [0.33, sides[0]], [0.42, sides[1]], [0.63, sides[1]], [0.72, sides[2]], [0.92, sides[2]], [1, 'none']];
  let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++;
  const t = smooth(k[i][0], k[i + 1][0], p), a = R[k[i][1]], b = R[k[i + 1][1]];
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) };
}
/** Opacity of each of the three text panels at progress p. */
export const panelAlpha = (p) => [[0.07, 0.14, 0.31, 0.37], [0.42, 0.48, 0.61, 0.67], [0.73, 0.79, 0.92, 0.97]].map(([a, b, c, d]) => clamp(Math.min(smooth(a, b, p), 1 - smooth(c, d, p)), 0, 1));
