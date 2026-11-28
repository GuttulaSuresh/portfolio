import type { Cloud } from "./types";
import { mulberry32 } from "./rng";

export interface GroundOpts { iterations: number; threshold: number; maxTiltDeg: number; seed: number }
export const DEFAULT_GROUND: GroundOpts = { iterations: 120, threshold: 0.1, maxTiltDeg: 10, seed: 0 };

/** NumPy's default (linear) quantile. */
function quantile(sorted: Float64Array, q: number): number {
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** RANSAC plane fit restricted to near-horizontal planes, hypotheses sampled from the lowest 40 % of points. Returns 1 for ground. */
export function groundRansac(p: Cloud, o: GroundOpts = DEFAULT_GROUND): Uint8Array {
  const n = p.length / 3;
  let best = new Uint8Array(n);
  if (n < 3) return best;
  const rand = mulberry32(o.seed);
  const zs = new Float64Array(n);
  for (let i = 0; i < n; i++) zs[i] = p[3 * i + 2];
  const zq = quantile(zs.slice().sort(), 0.4);
  const low: number[] = [];
  for (let i = 0; i < n; i++) if (zs[i] <= zq) low.push(i);
  if (low.length < 3) return best;
  const minNz = Math.cos((o.maxTiltDeg * Math.PI) / 180);
  let bestCount = -1;
  const mask = new Uint8Array(n);

  for (let it = 0; it < o.iterations; it++) {
    const a = low[Math.floor(rand() * low.length)];
    let b = a, c = a;
    while (b === a) b = low[Math.floor(rand() * low.length)];
    while (c === a || c === b) c = low[Math.floor(rand() * low.length)];
    const ax = p[3 * a], ay = p[3 * a + 1], az = p[3 * a + 2];
    const ux = p[3 * b] - ax, uy = p[3 * b + 1] - ay, uz = p[3 * b + 2] - az;
    const vx = p[3 * c] - ax, vy = p[3 * c + 1] - ay, vz = p[3 * c + 2] - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const norm = Math.hypot(nx, ny, nz);
    if (norm < 1e-9) continue;
    nx /= norm; ny /= norm; nz /= norm;
    if (Math.abs(nz) < minNz) continue;
    let count = 0;
    for (let i = 0; i < n; i++) {
      const d = Math.abs((p[3 * i] - ax) * nx + (p[3 * i + 1] - ay) * ny + (p[3 * i + 2] - az) * nz);
      const hit = d < o.threshold ? 1 : 0;
      mask[i] = hit; count += hit;
    }
    if (count > bestCount) { bestCount = count; best = mask.slice(); }
  }
  return best;
}
