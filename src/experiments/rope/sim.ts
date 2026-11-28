// MyDangle's idea on the web: a segmented rope (Verlet + distance constraints) with a weighted charm,
// a spring-damper pull toward the pointer, and flick momentum on release.
export interface RopeOpts { anchor: [number, number]; segment: number; gravity?: number }

/** How far below the rope end the middle of the charm image sits (px). */
export const CHARM_DROP = 36;

export function createRope(nodes = 18, o: RopeOpts) {
  const g = o.gravity ?? 900, seg = o.segment, n = nodes;
  const x = new Float64Array(n), y = new Float64Array(n), px = new Float64Array(n), py = new Float64Array(n);
  const invMass = new Float64Array(n).fill(1);
  invMass[0] = 0; // pinned to the top
  invMass[n - 1] = 0.25; // the charm is heavy
  for (let i = 0; i < n; i++) { x[i] = px[i] = o.anchor[0]; y[i] = py[i] = o.anchor[1] + i * seg; }
  let target: [number, number] | null = null;
  let lastDt = 1 / 60;
  let lastSpeed = 0;
  let calm = 0; // consecutive slow steps: a pendulum is briefly still at the top of every swing

  const charm = (): [number, number] => [x[n - 1], y[n - 1]];
  // The charm image hangs below the rope's end, so count a hit near the end or near the image's middle.
  const onCharm = (hx: number, hy: number) => {
    const [cx, cy] = charm(), dx = cx - x[n - 2], dy = cy - y[n - 2], len = Math.hypot(dx, dy) || 1;
    const mx = cx + (dx / len) * CHARM_DROP, my = cy + (dy / len) * CHARM_DROP;
    return Math.hypot(hx - cx, hy - cy) <= 34 || Math.hypot(hx - mx, hy - my) <= 40;
  };
  return {
    charm,
    /** Is (x, y) on the charm? */
    hits(hx: number, hy: number) { return onCharm(hx, hy); },
    grab(gx: number, gy: number) {
      if (!onCharm(gx, gy)) return false;
      target = [gx, gy];
      return true;
    },
    drag(dx: number, dy: number) { if (target) target = [dx, dy]; },
    /** Let go with a pointer velocity (px/s) so a flick keeps its momentum. */
    release(vx: number, vy: number) {
      target = null;
      px[n - 1] = x[n - 1] - vx * lastDt;
      py[n - 1] = y[n - 1] - vy * lastDt;
    },
    grabbed: () => target !== null,
    step(dt: number) {
      lastDt = dt;
      let maxV = 0;
      for (let i = 1; i < n; i++) {
        let vx = (x[i] - px[i]) * 0.975, vy = (y[i] - py[i]) * 0.975;
        let ax = 0, ay = g;
        if (target && i === n - 1) { // spring-damper toward the pointer
          ax += (target[0] - x[i]) * 260 - (vx / dt) * 22;
          ay += (target[1] - y[i]) * 260 - (vy / dt) * 22 - g;
        }
        px[i] = x[i]; py[i] = y[i];
        x[i] += vx + ax * dt * dt; y[i] += vy + ay * dt * dt;
        maxV = Math.max(maxV, Math.hypot(vx, vy) / dt);
      }
      x[0] = o.anchor[0]; y[0] = o.anchor[1];
      for (let it = 0; it < 40; it++) {
        for (let i = 1; i < n; i++) {
          const dx = x[i] - x[i - 1], dy = y[i] - y[i - 1], d = Math.hypot(dx, dy) || 1e-6;
          const w = invMass[i] + invMass[i - 1];
          if (!w) continue;
          const diff = (d - seg) / d / w;
          x[i - 1] += dx * diff * invMass[i - 1]; y[i - 1] += dy * diff * invMass[i - 1];
          x[i] -= dx * diff * invMass[i]; y[i] -= dy * diff * invMass[i];
        }
      }
      lastSpeed = maxV;
      calm = !target && maxV < 0.5 ? calm + 1 : 0;
    },
    /** Fastest node speed in px/s; used to stop the loop when the rope is at rest. */
    speed: () => lastSpeed,
    /** True once nothing has moved faster than 0.5 px/s for 20 steps in a row. */
    atRest: () => calm >= 20,
    points() {
      const out = new Float32Array(2 * n);
      for (let i = 0; i < n; i++) { out[2 * i] = x[i]; out[2 * i + 1] = y[i]; }
      return out;
    },
  };
}
export type Rope = ReturnType<typeof createRope>;
