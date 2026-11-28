// "Steer the laser": pure, testable pieces of the arrival beam.
// Each point carries a glow (0..1). The beam lights points within `radius` px of its aim on screen;
// glow then fades, so the beam leaves a short trail like a scanning lidar.

/** Light points under the beam and fade the rest. Returns how many points were newly lit this frame. */
export function updateGlow(glow: Float32Array, sx: Float32Array, sy: Float32Array, aimX: number, aimY: number, radius: number, dt: number, fadeSeconds = 1.2): number {
  const r2 = radius * radius, fade = Math.min(1, dt / fadeSeconds);
  let lit = 0;
  for (let i = 0; i < glow.length; i++) {
    const dx = sx[i] - aimX, dy = sy[i] - aimY;
    if (dx * dx + dy * dy <= r2) { if (glow[i] < 0.5) lit++; glow[i] = 1; }
    else if (glow[i] > 0) glow[i] = Math.max(0, glow[i] - fade);
  }
  return lit;
}

/** Colour = base colour dimmed to `rest` when dark, full (plus a little extra) when lit. */
export function mixColors(out: Float32Array, base: Float32Array, glow: Float32Array, rest = 0.3): void {
  for (let i = 0; i < glow.length; i++) {
    const k = rest + (1.25 - rest) * glow[i];
    out[3 * i] = Math.min(1, base[3 * i] * k);
    out[3 * i + 1] = Math.min(1, base[3 * i + 1] * k);
    out[3 * i + 2] = Math.min(1, base[3 * i + 2] * k);
  }
}

/** Where the beam aims when nobody is steering: a slow left-right sweep across the middle of the view. */
export function idleAim(t: number, w: number, h: number): [number, number] {
  return [w * (0.5 + 0.42 * Math.sin(t * 0.8)), h * (0.56 + 0.06 * Math.sin(t * 1.9))];
}

/** Smooth a per-frame count into a points-per-second rate (exponential moving average). */
export function rate(prev: number, litThisFrame: number, dt: number, tau = 0.5): number {
  if (dt <= 0) return prev;
  const a = Math.min(1, dt / tau);
  return prev + a * (litThisFrame / dt - prev);
}
