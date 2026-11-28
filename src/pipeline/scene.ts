import type { Cloud } from "./types";
import { mulberry32 } from "./rng";

// Port of lidar-prep's scene.py: a forward-facing lidar on a street, cast against boxes with the slab test.
export const SENSOR_HEIGHT = 1.8;
export const MAX_RANGE = 200;

export type Kind = "car" | "truck" | "person" | "pole" | "wall";
export interface SceneBox { kind: Kind; lo: [number, number, number]; hi: [number, number, number] }

export interface ScanOpts {
  seed?: number; cols?: number; rows?: number; hFovDeg?: number; vLoDeg?: number; vHiDeg?: number;
  rangeNoiseM?: number; dropout?: number; noisePoints?: number;
}
export interface Scan { points: Cloud; labels: Int32Array; intensity: Float32Array; boxes: SceneBox[] }

function rngs(seed: number) {
  const random = mulberry32(seed);
  const uniform = (a: number, b: number) => a + (b - a) * random();
  let spare: number | null = null;
  const normal = (mu: number, sigma: number) => {
    if (spare !== null) { const s = spare; spare = null; return mu + sigma * s; }
    let u = 0;
    while (u === 0) u = random();
    const r = Math.sqrt(-2 * Math.log(u)), th = 2 * Math.PI * random();
    spare = r * Math.sin(th);
    return mu + sigma * r * Math.cos(th);
  };
  return { random, uniform, normal };
}

const box = (kind: Kind, x: number, y: number, l: number, w: number, h: number): SceneBox =>
  ({ kind, lo: [x - l / 2, y - w / 2, 0], hi: [x + l / 2, y + w / 2, h] });

/** A street: parked cars both sides, a car ahead, an oncoming truck, people, poles, two walls. */
export function defaultBoxes(uniform: (a: number, b: number) => number): SceneBox[] {
  const b: SceneBox[] = [];
  for (const x of [12, 19, 27, 41]) b.push(box("car", x + uniform(-1, 1), -5.2, 4.5, 1.9, 1.5));
  for (const x of [16, 33]) b.push(box("car", x + uniform(-1, 1), 5.2, 4.6, 1.9, 1.6));
  b.push(box("car", 24, -1.6, 4.4, 1.8, 1.5));
  b.push(box("truck", 52, 1.8, 9, 2.5, 3.4));
  for (const [x, y] of [[9, 7.6], [22, -7.4], [30, 7.8], [14.5, 2.2]]) b.push(box("person", x, y, 0.5, 0.5, 1.75));
  for (const x of [10, 30, 50, 70]) b.push(box("pole", x, -8.2, 0.3, 0.3, 6));
  b.push({ kind: "wall", lo: [5, -14, 0], hi: [90, -12, 8] });
  b.push({ kind: "wall", lo: [5, 12, 0], hi: [90, 14, 9] });
  return b;
}

/** Slab-method ray/AABB distance, or Infinity. Mirrors NumPy's inf/NaN behaviour for axis-parallel rays. */
function slab(o: number[], d: number[], b: SceneBox): number {
  let near = -Infinity, far = Infinity;
  for (let k = 0; k < 3; k++) {
    const inv = 1 / d[k];
    const t1 = (b.lo[k] - o[k]) * inv, t2 = (b.hi[k] - o[k]) * inv;
    const lo = Math.min(t1, t2), hi = Math.max(t1, t2);
    if (!Number.isNaN(lo)) near = Math.max(near, lo);
    if (!Number.isNaN(hi)) far = Math.min(far, hi);
  }
  return far >= Math.max(near, 0) && near > 0 ? near : Infinity;
}

export function generateScan(opts: ScanOpts = {}): Scan {
  const { seed = 7, cols = 1200, rows = 64, hFovDeg = 120, vLoDeg = -25, vHiDeg = 8, rangeNoiseM = 0.02, dropout = 0.03, noisePoints = 300 } = opts;
  const { random, uniform, normal } = rngs(seed);
  const boxes = defaultBoxes(uniform);
  const o = [0, 0, SENSOR_HEIGHT];
  const lin = (a: number, b: number, n: number, i: number) => (n === 1 ? a : a + ((b - a) * i) / (n - 1));
  const rad = Math.PI / 180;

  const pts: number[] = [], labels: number[] = [], inten: number[] = [];
  for (let r = 0; r < rows; r++) {
    const el = lin(vLoDeg, vHiDeg, rows, r) * rad;
    for (let c = 0; c < cols; c++) {
      const az = lin(-hFovDeg / 2, hFovDeg / 2, cols, c) * rad;
      const d = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
      let t = Infinity, label = 0;
      for (let k = 0; k < boxes.length; k++) {
        const tk = slab(o, d, boxes[k]);
        if (tk < t) { t = tk; label = k + 1; }
      }
      const tg = d[2] < 0 ? -o[2] / d[2] : Infinity;
      if (tg < t) { t = tg; label = 0; }
      if (!Number.isFinite(t) || t >= MAX_RANGE || random() <= dropout) continue;
      t += normal(0, rangeNoiseM);
      pts.push(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
      labels.push(label);
      inten.push(Math.min(1, Math.max(0, (1 / (1 + t / 30)) * (label === 0 ? 0.5 : 0.9) + normal(0, 0.05))));
    }
  }
  // Stray returns (dust, rain, multipath) scattered in the field of view.
  for (let i = 0; i < noisePoints; i++) {
    const nx = uniform(1, 80);
    pts.push(nx, uniform(-0.6, 0.6) * nx, uniform(0.2, 6));
    labels.push(-1);
    inten.push(uniform(0, 0.2));
  }
  return { points: new Float32Array(pts), labels: new Int32Array(labels), intensity: new Float32Array(inten), boxes };
}
