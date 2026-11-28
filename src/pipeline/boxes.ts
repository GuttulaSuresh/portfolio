import type { Box, Cloud, Guess } from "./types";

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** Axis-aligned box per cluster (≥ minPoints) with lidar-prep's size-only class guess. Sorted by cluster id. */
export function boundingBoxes(p: Cloud, ids: Int32Array, minPoints = 8): Box[] {
  const acc = new Map<number, { lo: number[]; hi: number[]; points: number }>();
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (id < 0) continue;
    let a = acc.get(id);
    if (!a) acc.set(id, (a = { lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity], points: 0 }));
    a.points++;
    for (let k = 0; k < 3; k++) {
      const v = p[3 * i + k];
      if (v < a.lo[k]) a.lo[k] = v;
      if (v > a.hi[k]) a.hi[k] = v;
    }
  }
  const out: Box[] = [];
  for (const id of [...acc.keys()].sort((a, b) => a - b)) {
    const a = acc.get(id)!;
    if (a.points < minPoints) continue;
    const size = [0, 1, 2].map((k) => a.hi[k] - a.lo[k]);
    const footprint = Math.max(size[0], size[1]);
    let guess: Guess;
    if (size[2] > 4.5 || footprint > 12) guess = "structure";
    else if (footprint > 6) guess = "truck";
    else if (footprint > 2.5) guess = "car";
    else if (footprint < 0.9 && size[2] > 3.0) guess = "pole";
    else if (footprint < 1.2 && size[2] > 1.2) guess = "person";
    else guess = "object";
    out.push({ id, lo: a.lo.map(r3), hi: a.hi.map(r3), points: a.points, guess });
  }
  return out;
}
