// A lidar-style height colour map: low points blue, through cyan, green and yellow, to red at the top.
const STOPS: [number, [number, number, number]][] = [
  [0.0, [0.19, 0.29, 0.95]], [0.25, [0.10, 0.75, 0.95]], [0.5, [0.25, 0.92, 0.45]], [0.72, [0.98, 0.86, 0.22]], [1.0, [0.98, 0.33, 0.22]],
];
/** Colour for a height in metres (ground ~0 m, roofs and poles a few metres up). */
export function heightColor(z: number, lo = -0.3, hi = 4): [number, number, number] {
  const t = Math.min(1, Math.max(0, (z - lo) / (hi - lo)));
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i];
    if (t <= t1) {
      const [t0, c0] = STOPS[i - 1], k = (t - t0) / (t1 - t0);
      return [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k];
    }
  }
  return STOPS[STOPS.length - 1][1];
}
