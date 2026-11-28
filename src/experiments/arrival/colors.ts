import type { Kind } from "../../pipeline/scene";

// Vivid, well-separated hues for individual objects (cars, people, poles...), like a clustering result.
const OBJECT_PALETTE: [number, number, number][] = [
  [1.0, 0.42, 0.24], // orange
  [0.2, 0.85, 1.0], // cyan
  [1.0, 0.27, 0.62], // magenta
  [0.55, 1.0, 0.3], // lime
  [1.0, 0.82, 0.2], // amber
  [0.62, 0.45, 1.0], // violet
  [0.25, 1.0, 0.75], // mint
  [1.0, 0.35, 0.35], // coral
];
const WALL: [number, number, number][] = [[0.36, 0.42, 0.95], [0.55, 0.32, 0.85]];

/**
 * Per-point colours for the opening scene, from the scan's ground-truth labels
 * (0 = ground, -1 = stray return, k = boxes[k-1]). Objects get a palette colour each,
 * walls a softer tint, the road a dim blue fading with distance so text stays readable.
 */
export function arrivalColors(points: Float32Array, labels: Int32Array, kinds: Kind[]): Float32Array {
  const out = new Float32Array(points.length);
  let objectIdx = 0, wallIdx = 0;
  const colorOf = kinds.map((k) => (k === "wall" ? WALL[wallIdx++ % WALL.length] : OBJECT_PALETTE[objectIdx++ % OBJECT_PALETTE.length]));
  for (let i = 0; i < labels.length; i++) {
    const x = points[3 * i], y = points[3 * i + 1];
    const near = 1 / (1 + Math.hypot(x, y) / 25); // 1 at the sensor, falling with range
    const l = labels[i];
    let r: number, g: number, b: number;
    if (l > 0) {
      const c = colorOf[l - 1];
      const k = kinds[l - 1] === "wall" ? 0.5 + 0.35 * near : Math.min(1, 0.75 + 0.3 * near); // a step brighter (principal: "a little more visible")
      [r, g, b] = [c[0] * k, c[1] * k, c[2] * k];
    } else if (l === 0) {
      const k = 0.22 + 0.4 * near;
      [r, g, b] = [k * 0.35, k * 0.7, k];
    } else {
      [r, g, b] = [0.25, 0.25, 0.28];
    }
    out[3 * i] = r; out[3 * i + 1] = g; out[3 * i + 2] = b;
  }
  return out;
}
