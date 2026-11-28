import { mulberry32 } from "../../pipeline/rng";

// Drishti's idea on the web: the pumpkin follows the pointer; bring it to the bottom and it smashes.
export interface Fragment { x: number; y: number; vx: number; vy: number; r: number; rot: number; spin: number; alpha: number; seed: boolean }

export function createPumpkin(box: { width: number; height: number }) {
  const rand = mulberry32(3);
  const home = () => ({ x: box.width / 2, y: box.height * 0.35 });
  const s = {
    ...home(), vx: 0, vy: 0, shattered: false, fragments: [] as Fragment[], since: 0,
    target: null as [number, number] | null,
    follow(tx: number, ty: number) { if (!s.shattered) s.target = [tx, ty]; },
    stop() { s.target = null; },
    resize(w: number, h: number) { box.width = w; box.height = h; },
    step(dt: number) {
      if (!s.shattered) {
        if (s.target) { // critically damped spring
          const k = 140, c = 2 * Math.sqrt(k);
          s.vx += ((s.target[0] - s.x) * k - s.vx * c) * dt;
          s.vy += ((s.target[1] - s.y) * k - s.vy * c) * dt;
        } else { s.vx *= 0.9; s.vy *= 0.9; }
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.y >= box.height - 40) shatter();
        return;
      }
      s.since += dt;
      const floor = box.height;
      for (const f of s.fragments) {
        f.vy += 1400 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.spin * dt;
        if (f.y > floor - f.r) { f.y = floor - f.r; f.vy *= -0.3; f.vx *= 0.7; f.spin *= 0.7; }
        if (s.since > 1.5) f.alpha = Math.max(0, 1 - (s.since - 1.5) / 1.4);
      }
      if (s.since >= 3) Object.assign(s, home(), { vx: 0, vy: 0, shattered: false, fragments: [], since: 0, target: null });
    },
  };
  function shatter() {
    s.shattered = true; s.since = 0; s.target = null;
    s.fragments = Array.from({ length: 22 }, (_, i) => {
      const a = -Math.PI * (0.1 + 0.8 * rand()), v = 250 + 500 * rand(), seed = i >= 14;
      return { x: s.x + (rand() - 0.5) * 30, y: s.y - 10, vx: Math.cos(a) * v * (rand() < 0.5 ? -1 : 1), vy: Math.sin(a) * v, r: seed ? 3 : 7 + 9 * rand(), rot: rand() * 6, spin: (rand() - 0.5) * 12, alpha: 1, seed };
    });
  }
  return s;
}
export type Pumpkin = ReturnType<typeof createPumpkin>;
