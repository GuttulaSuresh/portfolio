import type { Cloud } from "./types";

/** Replace all points in each size³ cube with their centroid. Output is sorted by integer voxel key (x, then y, then z), like NumPy's unique. */
export function voxelDownsample(p: Cloud, size = 0.15): Cloud {
  const n = p.length / 3;
  if (n === 0) return new Float32Array(0);
  // Pack the three int keys into one exact integer (< 2^48): each axis gets 16 bits, about ±4.9 km at 15 cm.
  const OFF = 1 << 15, SPAN = 1 << 16;
  const map = new Map<number, number>(); // key → slot
  const sums: number[] = [];
  const counts: number[] = [];
  const keys: number[] = [];
  const s32 = Math.fround(size); // NumPy divides a float32 array by float32(size)
  for (let i = 0; i < n; i++) {
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2];
    // Divide in float32 like NumPy does on a float32 array, then floor.
    const kx = Math.floor(Math.fround(x / s32)), ky = Math.floor(Math.fround(y / s32)), kz = Math.floor(Math.fround(z / s32));
    const key = ((kx + OFF) * SPAN + (ky + OFF)) * SPAN + (kz + OFF);
    let slot = map.get(key);
    if (slot === undefined) { slot = counts.length; map.set(key, slot); counts.push(0); sums.push(0, 0, 0); keys.push(key); }
    counts[slot]++; sums[3 * slot] += x; sums[3 * slot + 1] += y; sums[3 * slot + 2] += z;
  }
  const order = keys.map((_, s) => s).sort((a, b) => keys[a] - keys[b]);
  const out = new Float32Array(order.length * 3);
  order.forEach((s, j) => {
    out[3 * j] = sums[3 * s] / counts[s]; out[3 * j + 1] = sums[3 * s + 1] / counts[s]; out[3 * j + 2] = sums[3 * s + 2] / counts[s];
  });
  return out;
}
