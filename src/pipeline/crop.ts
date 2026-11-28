import type { Cloud } from "./types";

export interface Roi { x: [number, number]; y: [number, number]; z: [number, number] }
export const DEFAULT_ROI: Roi = { x: [0.5, 80], y: [-15, 15], z: [-1, 5] };

/** Keep points inside the region in front of the vehicle (bounds inclusive, as in lidar-prep). */
export function crop(p: Cloud, roi: Roi = DEFAULT_ROI): Cloud {
  const out = new Float32Array(p.length);
  let k = 0;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    if (x >= roi.x[0] && x <= roi.x[1] && y >= roi.y[0] && y <= roi.y[1] && z >= roi.z[0] && z <= roi.z[1]) {
      out[k++] = x; out[k++] = y; out[k++] = z;
    }
  }
  return out.slice(0, k);
}
