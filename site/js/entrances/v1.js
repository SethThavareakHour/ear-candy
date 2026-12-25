// Entrance v1, the porthole: each world opens from a small gem to the full window, and closes to it again at the end.
import { lerp, smooth } from '../../lib/kit.js';

export default function porthole({ canvas }) {
  const clip = (i, p, over, open, born) => {
    const k = Math.min(smooth(0, 0.055, p), 1 - smooth(0.955, 1, p)) * open, w = innerWidth, h = innerHeight, m = Math.min(w, h);
    const gem = born * (1 - smooth(0.14, 0.47, over || 0)), [gx, gy, ar] = i.aperture || [0.2, 0.2, 1], ax = gx * gem, ay = gy * gem, e = k * k * (3 - 2 * k), W = lerp(m * ax, w / 2 + 2, e), H = lerp(m * ay, h / 2 + 2, e);
    const r = lerp(Math.min(m * ax, m * ay) * ar, 0, smooth(0.55, 1, k)) + (e < 1 ? e * Math.min(W, H) * ar * (1 - smooth(0.55, 1, k)) : 0);
    const sh = (over || 0) * h * (p < 0.5 ? 1 : -1);
    return k >= 1 && !over ? 'none' : `inset(${h / 2 - H + sh}px ${w / 2 - W}px ${h / 2 - H - sh}px ${w / 2 - W}px round ${r}px)`;
  };
  return { reset() {}, prepare() {}, covers: () => false, warm: () => null, draw({ info, p, over, open, born }) { canvas.style.clipPath = clip(info, p, over, open, born); return 1; } };
}
