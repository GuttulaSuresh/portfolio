// A playable field of lidar-style scan rows that fills the opening screen. Dots sit on gently curved rows
// (denser toward the horizon at the top); the pointer pushes them aside and lights them up, and springs
// pull them home. Pure maths, no DOM, so it can be tested.
export function createField(w: number, h: number) {
  const homeX: number[] = [], homeY: number[] = [];
  const rows = Math.max(18, Math.round(h / 26));
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1); // 0 at the top (far), 1 at the bottom (near)
    const y0 = h * (0.03 + 0.96 * t ** 1.35);
    const spacing = 9 + 22 * t; // far rows are denser, like a real scan
    const bend = (0.10 + 0.22 * t) * h; // rows curve like rings seen in perspective
    for (let x = -spacing * (r % 2) / 2; x <= w + spacing; x += spacing) {
      const u = (x - w / 2) / (w / 2);
      homeX.push(x);
      homeY.push(y0 + bend * 0.25 * u * u);
    }
  }
  const n = homeX.length;
  const x = Float32Array.from(homeX), y = Float32Array.from(homeY);
  const vx = new Float32Array(n), vy = new Float32Array(n), glow = new Float32Array(n);
  let px: number | null = null, py = 0;
  let energy = 0;
  const R = Math.max(120, Math.min(w, h) * 0.2); // a generous reach so the effect is easy to find
  return {
    count: n, homeX: Float32Array.from(homeX), homeY: Float32Array.from(homeY), x, y, glow,
    /** Pointer position in field pixels, or null when it leaves. */
    pointer(nx: number | null, ny = 0) { px = nx; py = ny; },
    step(dt: number) {
      energy = 0;
      for (let i = 0; i < n; i++) {
        let ax = (homeX[i] - x[i]) * 60, ay = (homeY[i] - y[i]) * 60; // spring home
        if (px !== null) {
          const dx = x[i] - px, dy = y[i] - py, d = Math.hypot(dx, dy);
          if (d < R && d > 0.01) {
            const f = (1 - d / R) ** 2 * 5200;
            ax += (dx / d) * f; ay += (dy / d) * f;
            glow[i] = Math.max(glow[i], Math.min(1, 1.6 * (1 - d / R))); // pushed dots leave the centre, so light them generously
          }
        }
        vx[i] = (vx[i] + ax * dt) * 0.86; vy[i] = (vy[i] + ay * dt) * 0.86;
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
        glow[i] *= 0.94;
        energy += Math.abs(vx[i]) + Math.abs(vy[i]) + glow[i] * 50 + Math.abs(x[i] - homeX[i]) + Math.abs(y[i] - homeY[i]);
      }
    },
    /** True when nothing is moving or glowing, so the frame loop can stop. */
    atRest: () => px === null && energy < n * 0.02,
    /** Current pointer, for drawing the halo. */
    cursor: (): [number, number] | null => (px === null ? null : [px, py]),
  };
}
export type Field = ReturnType<typeof createField>;
