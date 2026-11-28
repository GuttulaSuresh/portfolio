/** How many points are visible `elapsed` ms into a reveal of `total` points (ease-out, done at `durationMs`). */
export function revealCount(elapsed: number, total: number, durationMs = 2500): number {
  const t = Math.min(1, Math.max(0, elapsed / durationMs));
  return Math.round(total * (1 - (1 - t) ** 3));
}

export interface RevealOpts {
  reducedMotion?: boolean;
  durationMs?: number;
  raf?: (cb: FrameRequestCallback) => number;
  now?: () => number;
}

/** Calls onFrame with a growing count until all points show, then stops scheduling frames. */
export function runReveal(total: number, onFrame: (count: number) => void, o: RevealOpts = {}): Promise<void> {
  if (o.reducedMotion) { onFrame(total); return Promise.resolve(); }
  const raf = o.raf ?? requestAnimationFrame, now = o.now ?? (() => performance.now()), duration = o.durationMs ?? 2500;
  const start = now();
  return new Promise((resolve) => {
    const frame = () => {
      const n = revealCount(now() - start, total, duration);
      onFrame(n);
      if (n < total) raf(frame); else resolve();
    };
    raf(frame);
  });
}

/** Points ordered left to right as seen from the sensor (largest azimuth first), like a sweep across the scene. */
/** Point indices ordered left to right as seen from the sensor (largest azimuth first). */
export function columnOrderIndex(p: Float32Array): number[] {
  const n = p.length / 3;
  const idx = Array.from({ length: n }, (_, i) => i);
  const az = idx.map((i) => Math.atan2(p[3 * i + 1], p[3 * i]));
  idx.sort((a, b) => az[b] - az[a]);
  return idx;
}

/** Reorder a 3-wide attribute (positions or colours) by an index list. */
export function reorder3(a: Float32Array, idx: number[]): Float32Array {
  const out = new Float32Array(a.length);
  idx.forEach((s, j) => out.set(a.subarray(3 * s, 3 * s + 3), 3 * j));
  return out;
}

/** Points ordered left to right as seen from the sensor (largest azimuth first), like a sweep across the scene. */
export function columnOrder(p: Float32Array): Float32Array {
  return reorder3(p, columnOrderIndex(p));
}
